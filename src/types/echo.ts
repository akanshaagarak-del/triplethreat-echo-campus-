/**
 * Core TypeScript types for ECHO Campus Intelligence (DSATM Bengaluru).
 * Preserves backward-compatibility types while adding first-class +1 confirmations,
 * photo attachments, editable severity/status, and activity logs.
 */

export const APPROVED_LOCATIONS = [
  'A Block',
  'B Block',
  'M Block',
  'C Block',
  'Girls Hostel',
  'Boys Hostel 1',
  'Boys Hostel 2',
  'Canteen',
  'Library',
  'Activity Center',
  'Auditorium',
] as const;

export type CampusLocationId = (typeof APPROVED_LOCATIONS)[number];
export type Block = CampusLocationId;

export const CATEGORIES = [
  'Water Supply',
  'Electricity',
  'Wi-Fi & Internet',
  'Cleanliness',
  'Washroom Maintenance',
  'Infrastructure',
  'Classroom Maintenance',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type CategoryFilter = 'All' | Category;
export const FILTER_OPTIONS: readonly CategoryFilter[] = ['All', ...CATEGORIES];

export const SEVERITIES = ['Critical', 'High', 'Medium'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const STATUSES = [
  'Reported',
  'Under Review',
  'In Progress',
  'Resolved',
] as const;
export type Status = (typeof STATUSES)[number];

export type NavTab = 'dashboard' | 'report' | 'issues' | 'analytics' | 'about';

export interface IssuePhoto {
  /** Base64 data URL (compressed client-side for reliable localStorage persistence). */
  dataUrl: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
  uploadedAt: string;
}

export interface IssueReport {
  id: string;
  /** Building/location — strictly one of the 11 approved DSATM locations. */
  location: CampusLocationId;
  /** Optional room, floor, or corner note. */
  locationDetail?: string;
  category: Category;
  description: string;
  normalizedText: string;
  /** Original matched keywords for explainability. */
  matchedKeywords: string[];
  matchType: 'manual' | 'phrase' | 'keyword' | 'fallback';
  severity: Severity;
  /** True if escalated by safety/hazard keyword rule. */
  safetyEscalated: boolean;
  status: Status;
  /** Total student confirmation count (starts at 1 for the original reporter). */
  confirmations: number;
  /** Unique anonymous client IDs that have confirmed (+1) this issue. */
  confirmedBy: string[];
  /** Optional attached photograph of the campus issue. */
  photo?: IssuePhoto;
  /** True when the issue came from illustrative demo seed data. */
  isSample?: boolean;
  sampleKey?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  lastConfirmedAt?: string;
}

export type ActivityType =
  | 'reported'
  | 'confirmed'
  | 'status_changed'
  | 'severity_changed'
  | 'resolved';

export interface ActivityEvent {
  id: string;
  issueId: string;
  type: ActivityType;
  location: CampusLocationId;
  category: Category;
  message: string;
  timestamp: string;
}

export interface DuplicateMatch {
  issue: IssueReport;
  score: number;
  reasons: string[];
}

export interface EchoDatabaseState {
  version: number;
  issues: IssueReport[];
  activities: ActivityEvent[];
  /** Next sequence number for readable IDs like ECHO-1024. */
  nextSequence: number;
}
