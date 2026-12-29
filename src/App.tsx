import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActivityEvent,
  CampusLocationId,
  Category,
  EchoDatabaseState,
  IssuePhoto,
  IssueReport,
  NavTab,
  Severity,
  Status,
} from './types/echo';
import {
  computeSeverity,
  suggestCategory,
} from './utils/clustering';
import { localEchoStorage } from './utils/storage';
import { testConnection } from './utils/firebase';
import {
  clearAllFirestoreData,
  confirmIssueInFirestore,
  createIssueInFirestore,
  deleteIssueInFirestore,
  loadSamplesToFirestore,
  subscribeToActivities,
  subscribeToIssues,
  updateIssueSeverityInFirestore,
  updateIssueStatusInFirestore,
} from './utils/firestoreSync';
import { createSeedDatabaseState } from './data/sampleReports';
import { Sidebar } from './components/Sidebar';
import { MobileNavBar } from './components/MobileNavBar';
import { Header } from './components/Header';
import { KpiBar } from './components/KpiBar';
import { CampusMap } from './components/CampusMap';
import { IntelligenceRail } from './components/IntelligenceRail';
import { RecentReportsTable } from './components/RecentReportsTable';
import { CategoryDonutChart } from './components/CategoryDonutChart';
import { ReportForm } from './components/ReportForm';
import { AnalyticsView } from './components/AnalyticsView';
import { AboutView } from './components/AboutView';
import { HotspotDrawer } from './components/HotspotDrawer';
import { ToastBanner, type ToastMessage } from './components/ToastBanner';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Footer } from './components/Footer';

export default function App() {
  const clientId = useMemo(() => localEchoStorage.getClientId(), []);

  const [db, setDb] = useState<EchoDatabaseState>(() => {
    const saved = localEchoStorage.load();
    if (saved) return saved;
    return {
      version: 2,
      issues: [],
      activities: [],
      nextSequence: 1001,
    };
  });

  const [cloudReady, setCloudReady] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedMapIssueId, setSelectedMapIssueId] = useState<string | null>(null);
  const [drawerIssueId, setDrawerIssueId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IssueReport | null>(null);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const toastTimerRef = useRef<number | null>(null);

  // Cache latest synced snapshot locally for instant startup on weak campus Wi-Fi
  useEffect(() => {
    if (cloudReady) {
      localEchoStorage.save(db);
    }
  }, [db, cloudReady]);

  // Real-time cross-device Firestore listeners (single source of truth)
  useEffect(() => {
    let active = true;

    testConnection().then((ok) => {
      if (!active) return;
      if (!ok) {
        setCloudError('Offline — changes will sync when reconnected.');
      }
    });

    const unsubIssues = subscribeToIssues(
      (issues) => {
        if (!active) return;
        setCloudReady(true);
        setCloudError(null);
        setDb((prev) => ({
          ...prev,
          issues,
        }));
      },
      () => {
        if (!active) return;
        setCloudError('Unable to reach live database. Showing cached view.');
      }
    );

    const unsubActivities = subscribeToActivities(
      (activities) => {
        if (!active) return;
        setDb((prev) => ({
          ...prev,
          activities,
        }));
      },
      () => {
        // Error already surfaced by issues listener
      }
    );

    return () => {
      active = false;
      unsubIssues();
      unsubActivities();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (
      title: string,
      detail?: string,
      tone: ToastMessage['tone'] = 'success'
    ) => {
      setToast({ id: Date.now(), title, detail, tone });
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4800);
    },
    []
  );

  // Derived KPI metrics (always synced across map, table, analytics, sidebar)
  const kpis = useMemo(() => {
    let activeIssues = 0;
    let resolvedIssues = 0;
    let criticalIssues = 0;
    let totalConfirmations = 0;

    for (const issue of db.issues) {
      totalConfirmations += issue.confirmations;
      if (issue.status === 'Resolved') {
        resolvedIssues++;
      } else {
        activeIssues++;
        if (issue.severity === 'Critical') {
          criticalIssues++;
        }
      }
    }

    return {
      totalIssues: db.issues.length,
      activeIssues,
      resolvedIssues,
      criticalIssues,
      totalConfirmations,
    };
  }, [db.issues]);

  const priorityIssues = useMemo(() => {
    const rank = (s: Severity) => (s === 'Critical' ? 3 : s === 'High' ? 2 : 1);
    return db.issues
      .filter((i) => i.status !== 'Resolved')
      .sort(
        (a, b) =>
          rank(b.severity) - rank(a.severity) ||
          b.confirmations - a.confirmations
      );
  }, [db.issues]);

  const drawerIssue = useMemo(
    () => db.issues.find((i) => i.id === drawerIssueId) ?? null,
    [db.issues, drawerIssueId]
  );

  const hasOnlyUserIssues = useMemo(
    () => db.issues.length > 0 && db.issues.every((i) => !i.isSample),
    [db.issues]
  );

  const handleInspectIssue = useCallback((issue: IssueReport) => {
    setSelectedMapIssueId(issue.id);
    setDrawerIssueId(issue.id);
  }, []);

  const handleInspectById = useCallback(
    (issueId: string) => {
      const found = db.issues.find((i) => i.id === issueId);
      if (found) {
        handleInspectIssue(found);
      }
    },
    [db.issues, handleInspectIssue]
  );

  const handleCreateIssue = useCallback(
    async (payload: {
      location: CampusLocationId;
      locationDetail?: string;
      category: Category;
      description: string;
      photo?: IssuePhoto;
    }) => {
      const now = new Date().toISOString();
      const classified = suggestCategory(payload.description);
      const severity = computeSeverity(1, classified.safetyEscalated);

      try {
        const created = await createIssueInFirestore(
          (id) => ({
            id,
            location: payload.location,
            locationDetail: payload.locationDetail,
            category: payload.category,
            description: payload.description,
            normalizedText: classified.normalizedText,
            matchedKeywords: classified.matchedKeywords,
            matchType: classified.matchType === 'fallback' ? 'manual' : classified.matchType,
            severity,
            safetyEscalated: classified.safetyEscalated,
            status: 'Reported',
            confirmations: 1,
            confirmedBy: [clientId],
            photo: payload.photo,
            isSample: false,
            createdAt: now,
            updatedAt: now,
          }),
          (issue) => ({
            id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
            issueId: issue.id,
            type: 'reported',
            location: issue.location,
            category: issue.category,
            message: `New ${issue.category.toLowerCase()} report submitted at ${issue.location}${issue.photo ? ' with photo' : ''}`,
            timestamp: now,
          })
        );

        setActiveTab('dashboard');
        setSelectedMapIssueId(created.id);

        showToast(
          classified.safetyEscalated
            ? `Safety issue ${created.id} logged as Critical`
            : `Report ${created.id} submitted at ${payload.location}`,
          'Synced live across all devices and plotted on the DSATM map.',
          classified.safetyEscalated ? 'warning' : 'success'
        );
      } catch {
        showToast(
          'Could not submit report',
          'Please check your internet connection and try again.',
          'warning'
        );
      }
    },
    [clientId, showToast]
  );

  const handleConfirmIssue = useCallback(
    async (issueId: string) => {
      const target = db.issues.find((i) => i.id === issueId);
      if (!target) return;

      if (target.confirmedBy.includes(clientId)) {
        showToast(
          'Already confirmed',
          `You have already added +1 to ${issueId}.`,
          'info'
        );
        return;
      }

      try {
        const result = await confirmIssueInFirestore(
          issueId,
          clientId,
          (nextCount, existing) =>
            existing.safetyEscalated
              ? 'Critical'
              : existing.severity === 'Critical'
                ? 'Critical'
                : computeSeverity(nextCount, false)
        );
        if (!result) return;

        if (result.alreadyConfirmed) {
          showToast(
            'Already confirmed',
            `You have already added +1 to ${issueId}.`,
            'info'
          );
          return;
        }

        setSelectedMapIssueId(issueId);
        if (activeTab === 'report') {
          setActiveTab('dashboard');
        }

        showToast(
          `+1 recorded for ${issueId}`,
          `${target.location} now has ${result.nextCount} student confirmations${
            result.nextSeverity !== target.severity
              ? ` · Escalated to ${result.nextSeverity}`
              : ''
          }.`,
          'success'
        );
      } catch {
        showToast(
          'Confirmation failed',
          'Please check your connection and try again.',
          'warning'
        );
      }
    },
    [db.issues, clientId, activeTab, showToast]
  );

  const handleUpdateStatus = useCallback(
    async (issueId: string, status: Status) => {
      const target = db.issues.find((i) => i.id === issueId);
      if (!target || target.status === status) return;

      try {
        await updateIssueStatusInFirestore(target, status);
        showToast(
          `${issueId} marked as ${status}`,
          'Updated live across all devices.',
          'info'
        );
      } catch {
        showToast(
          'Could not update status',
          'Please check your connection and try again.',
          'warning'
        );
      }
    },
    [db.issues, showToast]
  );

  const handleUpdateSeverity = useCallback(
    async (issueId: string, severity: Severity) => {
      const target = db.issues.find((i) => i.id === issueId);
      if (!target || target.severity === severity) return;

      try {
        await updateIssueSeverityInFirestore(target, severity);
        showToast(
          `${issueId} severity set to ${severity}`,
          'Updated live across all devices.',
          'info'
        );
      } catch {
        showToast(
          'Could not update severity',
          'Please check your connection and try again.',
          'warning'
        );
      }
    },
    [db.issues, showToast]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    const deletedId = pendingDelete.id;
    setPendingDelete(null);

    try {
      await deleteIssueInFirestore(deletedId, db.activities);
      if (selectedMapIssueId === deletedId) setSelectedMapIssueId(null);
      if (drawerIssueId === deletedId) setDrawerIssueId(null);

      showToast(
        `Deleted ${deletedId}`,
        'Removed across all devices and dashboard stats updated.',
        'info'
      );
    } catch {
      showToast(
        'Could not delete issue',
        'Please check your connection and try again.',
        'warning'
      );
    }
  }, [pendingDelete, db.activities, selectedMapIssueId, drawerIssueId, showToast]);

  const handleLoadSamples = useCallback(async () => {
    const seed = createSeedDatabaseState();
    try {
      const added = await loadSamplesToFirestore(
        db.issues,
        seed.issues,
        seed.activities,
        seed.nextSequence
      );
      setActiveTab('dashboard');
      showToast(
        added > 0 ? 'Demo data synced live' : 'Demo data already loaded',
        'Illustrative reports are labeled Demo across the 11 DSATM buildings.',
        'info'
      );
    } catch {
      showToast(
        'Could not load demo data',
        'Please check your connection and try again.',
        'warning'
      );
    }
  }, [db.issues, showToast]);

  const handleConfirmReset = useCallback(async () => {
    setResetDialogOpen(false);
    try {
      await clearAllFirestoreData();
      localEchoStorage.clear();
      setSelectedMapIssueId(null);
      setDrawerIssueId(null);
      showToast(
        'All synced data cleared',
        'Submit a new issue or load demo data to repopulate all devices.',
        'info'
      );
    } catch {
      showToast(
        'Could not clear data',
        'Please check your connection and try again.',
        'warning'
      );
    }
  }, [showToast]);

  return (
    <div className="min-h-screen bg-[#070D1A] text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeIssueCount={kpis.activeIssues}
        criticalCount={kpis.criticalIssues}
        totalIssues={kpis.totalIssues}
        hasOnlyUserIssues={hasOnlyUserIssues}
        onLoadSamples={handleLoadSamples}
        onRequestReset={() => setResetDialogOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <Header
          activeTab={activeTab}
          totalIssues={kpis.totalIssues}
          hasOnlyUserIssues={hasOnlyUserIssues}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigateReport={() => setActiveTab('report')}
          onLoadSamples={handleLoadSamples}
          onRequestReset={() => setResetDialogOpen(true)}
        />

        <main className="w-full flex-1 space-y-5 px-3.5 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
          {cloudError && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-950/35 px-4 py-2.5 text-xs text-amber-200">
              {cloudError}
            </div>
          )}

          {/* CAMPUS OVERVIEW (DASHBOARD) */}
          {activeTab === 'dashboard' && (
            <>
              <KpiBar
                totalIssues={kpis.totalIssues}
                activeIssues={kpis.activeIssues}
                resolvedIssues={kpis.resolvedIssues}
                criticalIssues={kpis.criticalIssues}
                totalConfirmations={kpis.totalConfirmations}
              />

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <div className="min-w-0 xl:col-span-8">
                  <CampusMap
                    issues={db.issues}
                    selectedIssueId={selectedMapIssueId}
                    clientId={clientId}
                    onSelectIssue={(issue) =>
                      setSelectedMapIssueId(issue ? issue.id : null)
                    }
                    onInspectIssue={handleInspectIssue}
                    onConfirmIssue={handleConfirmIssue}
                  />
                </div>

                <div className="min-w-0 xl:col-span-4">
                  <IntelligenceRail
                    priorityIssues={priorityIssues}
                    activities={db.activities}
                    onInspectIssue={handleInspectIssue}
                    onInspectById={handleInspectById}
                    onViewAllIssues={() => setActiveTab('issues')}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <div className="min-w-0 xl:col-span-8">
                  <RecentReportsTable
                    issues={db.issues}
                    clientId={clientId}
                    maxRows={5}
                    title="Recent Reports"
                    onViewAll={() => setActiveTab('issues')}
                    onInspectIssue={handleInspectIssue}
                    onConfirmIssue={handleConfirmIssue}
                    onUpdateStatus={handleUpdateStatus}
                    onRequestDelete={setPendingDelete}
                  />
                </div>

                <div className="min-w-0 xl:col-span-4">
                  <CategoryDonutChart
                    issues={db.issues}
                    onSelectCategory={() => setActiveTab('issues')}
                  />
                </div>
              </div>
            </>
          )}

          {/* REPORT AN ISSUE */}
          {activeTab === 'report' && (
            <ReportForm
              existingIssues={db.issues}
              clientId={clientId}
              onCreateIssue={handleCreateIssue}
              onConfirmExisting={handleConfirmIssue}
              onInspectIssue={handleInspectIssue}
            />
          )}

          {/* ISSUE MANAGER (ADMINISTRATION) */}
          {activeTab === 'issues' && (
            <RecentReportsTable
              issues={db.issues}
              clientId={clientId}
              showFilters
              title="Issue Management Console"
              subtitle="Search, filter across the 11 DSATM buildings, update status, or manage confirmations"
              onInspectIssue={handleInspectIssue}
              onConfirmIssue={handleConfirmIssue}
              onUpdateStatus={handleUpdateStatus}
              onRequestDelete={setPendingDelete}
            />
          )}

          {/* ANALYTICS */}
          {activeTab === 'analytics' && (
            <AnalyticsView
              issues={db.issues}
              onInspectIssue={handleInspectIssue}
            />
          )}

          {/* ABOUT */}
          {activeTab === 'about' && <AboutView />}
        </main>

        <Footer />
      </div>

      {/* Issue Details Slide-Over Drawer */}
      <HotspotDrawer
        issue={drawerIssue}
        clientId={clientId}
        onClose={() => setDrawerIssueId(null)}
        onConfirmIssue={handleConfirmIssue}
        onUpdateStatus={handleUpdateStatus}
        onUpdateSeverity={handleUpdateSeverity}
        onRequestDelete={setPendingDelete}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete ${pendingDelete?.id ?? 'issue'}?`}
        description="This removes the issue record, its photo attachment, and its confirmation count from browser storage."
        confirmLabel="Delete Issue"
        tone="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      {/* Reset Demo Confirmation Dialog */}
      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset all local demo data?"
        description="This clears all saved issues, confirmations, activity history, and uploaded photos from this browser."
        confirmLabel="Clear All Data"
        tone="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetDialogOpen(false)}
      />

      {/* Mobile Bottom Navigation Bar */}
      <MobileNavBar
        activeTab={activeTab}
        activeIssueCount={kpis.activeIssues}
        onSelectTab={setActiveTab}
      />

      {/* Toast Notification */}
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
