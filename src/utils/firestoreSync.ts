import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { APPROVED_LOCATIONS } from '../config/dsatmLocations';
import type {
  ActivityEvent,
  CampusLocationId,
  Category,
  IssuePhoto,
  IssueReport,
  Severity,
  Status,
} from '../types/echo';
import { formatIssueId } from './format';
import { db, handleFirestoreError, OperationType } from './firebase';

const ISSUES_COL = 'issues';
const ACTIVITIES_COL = 'activities';
const META_COL = 'meta';
const META_DOC_ID = 'echo_state';

/** Removes undefined values so Firestore writes never fail or introduce shadow keys. */
function serializeIssue(issue: IssueReport): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: issue.id,
    location: issue.location,
    category: issue.category,
    description: issue.description.slice(0, 1000),
    normalizedText: issue.normalizedText.slice(0, 1200),
    matchedKeywords: issue.matchedKeywords.slice(0, 20).map((k) => k.slice(0, 64)),
    matchType: issue.matchType,
    severity: issue.severity,
    safetyEscalated: Boolean(issue.safetyEscalated),
    status: issue.status,
    confirmations: Math.max(1, Math.min(10000, Math.round(issue.confirmations))),
    confirmedBy: issue.confirmedBy.slice(0, 500).map((id) => id.slice(0, 80)),
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
  };

  if (issue.locationDetail) {
    payload.locationDetail = issue.locationDetail.slice(0, 120);
  }
  if (issue.photo && issue.photo.dataUrl.length <= 350_000) {
    payload.photo = {
      dataUrl: issue.photo.dataUrl,
      fileName: issue.photo.fileName.slice(0, 160),
      mimeType: issue.photo.mimeType,
      sizeBytes: issue.photo.sizeBytes,
      uploadedAt: issue.photo.uploadedAt,
    };
  }
  if (typeof issue.isSample === 'boolean') {
    payload.isSample = issue.isSample;
  }
  if (issue.sampleKey) {
    payload.sampleKey = issue.sampleKey.slice(0, 80);
  }
  if (issue.resolvedAt) {
    payload.resolvedAt = issue.resolvedAt;
  }
  if (issue.lastConfirmedAt) {
    payload.lastConfirmedAt = issue.lastConfirmedAt;
  }
  return payload;
}

function serializeActivity(activity: ActivityEvent): Record<string, unknown> {
  return {
    id: activity.id.slice(0, 80),
    issueId: activity.issueId.slice(0, 64),
    type: activity.type,
    location: activity.location,
    category: activity.category,
    message: activity.message.slice(0, 300),
    timestamp: activity.timestamp,
  };
}

function docToIssue(data: DocumentData): IssueReport | null {
  if (!data || typeof data.id !== 'string' || typeof data.location !== 'string') {
    return null;
  }
  if (!(APPROVED_LOCATIONS as readonly string[]).includes(data.location)) {
    return null;
  }
  return {
    id: data.id,
    location: data.location as CampusLocationId,
    locationDetail: typeof data.locationDetail === 'string' ? data.locationDetail : undefined,
    category: data.category as Category,
    description: String(data.description ?? ''),
    normalizedText: String(data.normalizedText ?? ''),
    matchedKeywords: Array.isArray(data.matchedKeywords) ? data.matchedKeywords : [],
    matchType: data.matchType ?? 'manual',
    severity: (data.severity as Severity) ?? 'Medium',
    safetyEscalated: Boolean(data.safetyEscalated),
    status: (data.status as Status) ?? 'Reported',
    confirmations: typeof data.confirmations === 'number' ? data.confirmations : 1,
    confirmedBy: Array.isArray(data.confirmedBy) ? data.confirmedBy : [],
    photo: data.photo as IssuePhoto | undefined,
    isSample: typeof data.isSample === 'boolean' ? data.isSample : undefined,
    sampleKey: typeof data.sampleKey === 'string' ? data.sampleKey : undefined,
    createdAt: String(data.createdAt ?? new Date().toISOString()),
    updatedAt: String(data.updatedAt ?? new Date().toISOString()),
    resolvedAt: typeof data.resolvedAt === 'string' ? data.resolvedAt : undefined,
    lastConfirmedAt: typeof data.lastConfirmedAt === 'string' ? data.lastConfirmedAt : undefined,
  };
}

function docToActivity(data: DocumentData): ActivityEvent | null {
  if (!data || typeof data.id !== 'string' || typeof data.issueId !== 'string') {
    return null;
  }
  if (!(APPROVED_LOCATIONS as readonly string[]).includes(data.location)) {
    return null;
  }
  return {
    id: data.id,
    issueId: data.issueId,
    type: data.type,
    location: data.location as CampusLocationId,
    category: data.category as Category,
    message: String(data.message ?? ''),
    timestamp: String(data.timestamp ?? new Date().toISOString()),
  };
}

/** Subscribes live to all issues across the 11 approved DSATM buildings (bounded to 150 docs). */
export function subscribeToIssues(
  onData: (issues: IssueReport[]) => void,
  onError: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, ISSUES_COL),
    where('location', 'in', [...APPROVED_LOCATIONS]),
    limit(150)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: IssueReport[] = [];
      snapshot.forEach((snap) => {
        const parsed = docToIssue(snap.data());
        if (parsed) list.push(parsed);
      });
      list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(list);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, ISSUES_COL);
    }
  );
}

/** Subscribes live to the Recent Activity feed (bounded to 60 docs). */
export function subscribeToActivities(
  onData: (activities: ActivityEvent[]) => void,
  onError: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, ACTIVITIES_COL),
    where('location', 'in', [...APPROVED_LOCATIONS]),
    limit(60)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: ActivityEvent[] = [];
      snapshot.forEach((snap) => {
        const parsed = docToActivity(snap.data());
        if (parsed) list.push(parsed);
      });
      list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      onData(list.slice(0, 50));
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, ACTIVITIES_COL);
    }
  );
}

/** Atomically allocates a unique ECHO-XXXX ID and creates the issue + activity docs. */
export async function createIssueInFirestore(
  buildIssue: (allocatedId: string) => IssueReport,
  buildActivity: (issue: IssueReport) => ActivityEvent
): Promise<IssueReport> {
  try {
    const metaRef = doc(db, META_COL, META_DOC_ID);
    return await runTransaction(db, async (tx) => {
      const metaSnap = await tx.get(metaRef);
      const currentSeq = metaSnap.exists()
        ? Number(metaSnap.data().nextSequence ?? 1001)
        : 1001;
      const allocatedSeq = Number.isFinite(currentSeq) && currentSeq >= 1001 ? Math.floor(currentSeq) : 1001;
      const issueId = formatIssueId(allocatedSeq);

      const issue = buildIssue(issueId);
      const activity = buildActivity(issue);

      const issueRef = doc(db, ISSUES_COL, issueId);
      const activityRef = doc(db, ACTIVITIES_COL, activity.id);

      tx.set(metaRef, { nextSequence: allocatedSeq + 1 });
      tx.set(issueRef, serializeIssue(issue));
      tx.set(activityRef, serializeActivity(activity));

      return issue;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, ISSUES_COL);
  }
}

/** Atomically increments +1 confirmation and prevents duplicate votes from the same browser. */
export async function confirmIssueInFirestore(
  issueId: string,
  clientId: string,
  computeNextSeverity: (nextCount: number, existing: IssueReport) => Severity
): Promise<{ alreadyConfirmed: boolean; nextCount: number; nextSeverity: Severity } | null> {
  const path = `${ISSUES_COL}/${issueId}`;
  try {
    const issueRef = doc(db, ISSUES_COL, issueId);
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(issueRef);
      if (!snap.exists()) return null;
      const current = docToIssue(snap.data());
      if (!current) return null;

      if (current.confirmedBy.includes(clientId)) {
        return {
          alreadyConfirmed: true,
          nextCount: current.confirmations,
          nextSeverity: current.severity,
        };
      }

      const now = new Date().toISOString();
      const nextCount = current.confirmations + 1;
      const nextSeverity = computeNextSeverity(nextCount, current);
      const nextConfirmedBy =
        current.confirmedBy.length < 500
          ? [...current.confirmedBy, clientId.slice(0, 80)]
          : current.confirmedBy;

      tx.update(issueRef, {
        confirmations: nextCount,
        confirmedBy: nextConfirmedBy,
        severity: nextSeverity,
        updatedAt: now,
        lastConfirmedAt: now,
      });

      const actId = `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      const activityRef = doc(db, ACTIVITIES_COL, actId);
      tx.set(
        activityRef,
        serializeActivity({
          id: actId,
          issueId,
          type: 'confirmed',
          location: current.location,
          category: current.category,
          message: `+1 confirmation added to ${current.category} at ${current.location} (${nextCount} affected)`,
          timestamp: now,
        })
      );

      return {
        alreadyConfirmed: false,
        nextCount,
        nextSeverity,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateIssueStatusInFirestore(
  issue: IssueReport,
  status: Status
): Promise<void> {
  const path = `${ISSUES_COL}/${issue.id}`;
  try {
    const now = new Date().toISOString();
    const isResolved = status === 'Resolved';
    const batch = writeBatch(db);
    const issueRef = doc(db, ISSUES_COL, issue.id);

    batch.update(issueRef, {
      status,
      updatedAt: now,
      resolvedAt: isResolved ? now : deleteField(),
    });

    const actId = `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    batch.set(
      doc(db, ACTIVITIES_COL, actId),
      serializeActivity({
        id: actId,
        issueId: issue.id,
        type: isResolved ? 'resolved' : 'status_changed',
        location: issue.location,
        category: issue.category,
        message: isResolved
          ? `${issue.category} at ${issue.location} marked as Resolved`
          : `${issue.id} status updated to ${status}`,
        timestamp: now,
      })
    );

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateIssueSeverityInFirestore(
  issue: IssueReport,
  severity: Severity
): Promise<void> {
  const path = `${ISSUES_COL}/${issue.id}`;
  try {
    const now = new Date().toISOString();
    const batch = writeBatch(db);

    batch.update(doc(db, ISSUES_COL, issue.id), {
      severity,
      safetyEscalated: severity === 'Critical' ? issue.safetyEscalated : false,
      updatedAt: now,
    });

    const actId = `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    batch.set(
      doc(db, ACTIVITIES_COL, actId),
      serializeActivity({
        id: actId,
        issueId: issue.id,
        type: 'severity_changed',
        location: issue.location,
        category: issue.category,
        message: `${issue.id} severity updated from ${issue.severity} to ${severity}`,
        timestamp: now,
      })
    );

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteIssueInFirestore(
  issueId: string,
  activities: ActivityEvent[]
): Promise<void> {
  const path = `${ISSUES_COL}/${issueId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, ISSUES_COL, issueId));
    for (const act of activities) {
      if (act.issueId === issueId) {
        batch.delete(doc(db, ACTIVITIES_COL, act.id));
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadSamplesToFirestore(
  existingIssues: IssueReport[],
  seedIssues: IssueReport[],
  seedActivities: ActivityEvent[],
  seedNextSequence: number
): Promise<number> {
  try {
    const existingKeys = new Set(
      existingIssues.map((i) => i.sampleKey).filter(Boolean)
    );
    const existingIds = new Set(existingIssues.map((i) => i.id));
    const toInsert = seedIssues.filter(
      (s) => s.sampleKey && !existingKeys.has(s.sampleKey) && !existingIds.has(s.id)
    );
    if (toInsert.length === 0) return 0;

    const metaRef = doc(db, META_COL, META_DOC_ID);
    const metaSnap = await getDoc(metaRef);
    const currentSeq = metaSnap.exists()
      ? Number(metaSnap.data().nextSequence ?? 1001)
      : 1001;
    const targetSeq = Math.max(currentSeq, seedNextSequence);

    const batch = writeBatch(db);
    for (const issue of toInsert) {
      batch.set(doc(db, ISSUES_COL, issue.id), serializeIssue(issue));
    }
    const insertedIds = new Set(toInsert.map((i) => i.id));
    for (const act of seedActivities) {
      if (insertedIds.has(act.issueId)) {
        batch.set(doc(db, ACTIVITIES_COL, act.id), serializeActivity(act));
      }
    }
    batch.set(metaRef, { nextSequence: targetSeq });

    await batch.commit();
    return toInsert.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ISSUES_COL);
  }
}

export async function clearAllFirestoreData(): Promise<void> {
  try {
    const issuesQ = query(
      collection(db, ISSUES_COL),
      where('location', 'in', [...APPROVED_LOCATIONS]),
      limit(150)
    );
    const actsQ = query(
      collection(db, ACTIVITIES_COL),
      where('location', 'in', [...APPROVED_LOCATIONS]),
      limit(150)
    );
    const [issuesSnap, actsSnap] = await Promise.all([
      getDocs(issuesQ),
      getDocs(actsQ),
    ]);

    const batch = writeBatch(db);
    issuesSnap.forEach((d) => batch.delete(d.ref));
    actsSnap.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    // Fallback single delete error handling
    try {
      const issuesSnap = await getDocs(
        query(collection(db, ISSUES_COL), where('location', 'in', [...APPROVED_LOCATIONS]), limit(25))
      );
      for (const d of issuesSnap.docs) {
        await deleteDoc(d.ref);
      }
    } catch {
      handleFirestoreError(error, OperationType.DELETE, ISSUES_COL);
    }
  }
}
