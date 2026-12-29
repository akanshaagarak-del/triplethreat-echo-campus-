import {
  CATEGORIES,
  type ActivityEvent,
  type Category,
  type EchoDatabaseState,
  type IssueReport,
  type Status,
} from '../types/echo';
import {
  isApprovedLocation,
  normalizeLegacyLocation,
} from '../config/dsatmLocations';
import { computeSeverity, detectSafetyEscalation, normalizeText } from './clustering';

export const STORAGE_KEY = 'echo_dsatm_v2_state';
const LEGACY_STORAGE_KEY = 'echo_dsatm_reports_v1';
const CLIENT_ID_KEY = 'echo_dsatm_client_id';

/**
 * Clean storage adapter interface so Firebase Firestore or Supabase can be
 * dropped in later without refactoring dashboard, map, or form components.
 */
export interface EchoStorageAdapter {
  mode: 'local';
  load(): EchoDatabaseState | null;
  save(state: EchoDatabaseState): void;
  clear(): void;
  getClientId(): string;
}

function mapLegacyCategory(raw: string): Category {
  if ((CATEGORIES as readonly string[]).includes(raw)) {
    return raw as Category;
  }
  const lower = raw.toLowerCase();
  if (lower.includes('water')) return 'Water Supply';
  if (lower.includes('power') || lower.includes('electric')) return 'Electricity';
  if (lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('tech')) {
    return 'Wi-Fi & Internet';
  }
  if (lower.includes('clean') || lower.includes('waste')) return 'Cleanliness';
  if (lower.includes('washroom') || lower.includes('restroom')) {
    return 'Washroom Maintenance';
  }
  if (lower.includes('lab') || lower.includes('classroom')) {
    return 'Classroom Maintenance';
  }
  if (lower.includes('maint') || lower.includes('infra')) return 'Infrastructure';
  return 'Other';
}

function mapLegacyStatus(raw: string): Status {
  if (raw === 'Under Review' || raw === 'In Progress' || raw === 'Resolved') {
    return raw;
  }
  return 'Reported';
}

function isValidIssue(item: unknown): item is IssueReport {
  if (!item || typeof item !== 'object') return false;
  const obj = item as Partial<IssueReport>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.location === 'string' &&
    isApprovedLocation(obj.location) &&
    typeof obj.description === 'string' &&
    typeof obj.category === 'string' &&
    typeof obj.confirmations === 'number' &&
    Array.isArray(obj.confirmedBy)
  );
}

/**
 * Migrates older v1 localStorage format into the v2 single-issue + confirmation schema
 * so existing user data is never lost.
 */
function migrateLegacyState(): EchoDatabaseState | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      reports?: Array<{
        id: string;
        block: string;
        description: string;
        category: string;
        matchedKeywords?: string[];
        matchType?: 'phrase' | 'keyword' | 'fallback';
        createdAt: string;
        isSample?: boolean;
        sampleKey?: string;
      }>;
      statuses?: Record<string, string>;
    };
    if (!parsed.reports || !Array.isArray(parsed.reports) || parsed.reports.length === 0) {
      return null;
    }

    const migratedIssues: IssueReport[] = [];
    const activities: ActivityEvent[] = [];
    let seq = 1001;

    for (const r of parsed.reports) {
      const location = normalizeLegacyLocation(r.block);
      if (!location) continue;
      const category = mapLegacyCategory(r.category);
      const legacyKey = `${r.block}::${r.category}`;
      const status = mapLegacyStatus(parsed.statuses?.[legacyKey] ?? 'Open');
      const safetyEscalated = detectSafetyEscalation(r.description);
      const id = `ECHO-${String(seq++).padStart(4, '0')}`;

      migratedIssues.push({
        id,
        location,
        category,
        description: r.description,
        normalizedText: normalizeText(r.description),
        matchedKeywords: Array.isArray(r.matchedKeywords) ? r.matchedKeywords : [],
        matchType: r.matchType ?? 'keyword',
        severity: computeSeverity(1, safetyEscalated),
        safetyEscalated,
        status,
        confirmations: 1,
        confirmedBy: [],
        isSample: r.isSample,
        sampleKey: r.sampleKey,
        createdAt: r.createdAt || new Date().toISOString(),
        updatedAt: r.createdAt || new Date().toISOString(),
        resolvedAt: status === 'Resolved' ? r.createdAt : undefined,
      });

      activities.push({
        id: `act-${id}`,
        issueId: id,
        type: status === 'Resolved' ? 'resolved' : 'reported',
        location,
        category,
        message: `${id} migrated from previous local data`,
        timestamp: r.createdAt || new Date().toISOString(),
      });
    }

    if (migratedIssues.length === 0) return null;
    return {
      version: 2,
      issues: migratedIssues,
      activities: activities.slice(0, 40),
      nextSequence: seq,
    };
  } catch {
    return null;
  }
}

export const localEchoStorage: EchoStorageAdapter = {
  mode: 'local',

  load(): EchoDatabaseState | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<EchoDatabaseState>;
        if (parsed && Array.isArray(parsed.issues)) {
          const validIssues = parsed.issues.filter(isValidIssue);
          const validActivities = Array.isArray(parsed.activities)
            ? parsed.activities
            : [];
          return {
            version: 2,
            issues: validIssues,
            activities: validActivities,
            nextSequence:
              typeof parsed.nextSequence === 'number'
                ? parsed.nextSequence
                : 1001 + validIssues.length,
          };
        }
      }
      return migrateLegacyState();
    } catch {
      return null;
    }
  },

  save(state: EchoDatabaseState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Gracefully handle quota exceeded (e.g., many large photos)
      console.warn('ECHO storage limit reached. Consider removing older photos.');
    }
  },

  clear(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  },

  getClientId(): string {
    if (typeof window === 'undefined') return 'local-browser';
    try {
      let existing = window.localStorage.getItem(CLIENT_ID_KEY);
      if (!existing) {
        existing = `stu-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 8)}`;
        window.localStorage.setItem(CLIENT_ID_KEY, existing);
      }
      return existing;
    } catch {
      return 'local-session';
    }
  },
};
