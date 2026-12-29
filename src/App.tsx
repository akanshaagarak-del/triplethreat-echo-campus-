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
import { formatIssueId } from './utils/format';
import { localEchoStorage } from './utils/storage';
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
    return createSeedDatabaseState();
  });

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedMapIssueId, setSelectedMapIssueId] = useState<string | null>(null);
  const [drawerIssueId, setDrawerIssueId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IssueReport | null>(null);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const toastTimerRef = useRef<number | null>(null);

  // Persist every state change cleanly to localStorage
  useEffect(() => {
    localEchoStorage.save(db);
  }, [db]);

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
    (payload: {
      location: CampusLocationId;
      locationDetail?: string;
      category: Category;
      description: string;
      photo?: IssuePhoto;
    }) => {
      const now = new Date().toISOString();
      const classified = suggestCategory(payload.description);
      const id = formatIssueId(db.nextSequence);
      const severity = computeSeverity(1, classified.safetyEscalated);

      const newIssue: IssueReport = {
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
      };

      const activity: ActivityEvent = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        issueId: id,
        type: 'reported',
        location: payload.location,
        category: payload.category,
        message: `New ${payload.category.toLowerCase()} report submitted at ${payload.location}${payload.photo ? ' with photo' : ''}`,
        timestamp: now,
      };

      setDb((prev) => ({
        version: 2,
        issues: [newIssue, ...prev.issues],
        activities: [activity, ...prev.activities].slice(0, 50),
        nextSequence: prev.nextSequence + 1,
      }));

      setActiveTab('dashboard');
      setSelectedMapIssueId(id);

      showToast(
        classified.safetyEscalated
          ? `Safety issue ${id} logged as Critical`
          : `Report ${id} submitted at ${payload.location}`,
        'Plotted live on the DSATM campus map and dashboard.',
        classified.safetyEscalated ? 'warning' : 'success'
      );
    },
    [clientId, db.nextSequence, showToast]
  );

  const handleConfirmIssue = useCallback(
    (issueId: string) => {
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

      const now = new Date().toISOString();
      const nextConfirmations = target.confirmations + 1;
      const nextSeverity = target.safetyEscalated
        ? 'Critical'
        : target.severity === 'Critical'
          ? 'Critical'
          : computeSeverity(nextConfirmations, false);

      const activity: ActivityEvent = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        issueId,
        type: 'confirmed',
        location: target.location,
        category: target.category,
        message: `+1 confirmation added to ${target.category} at ${target.location} (${nextConfirmations} affected)`,
        timestamp: now,
      };

      setDb((prev) => ({
        ...prev,
        issues: prev.issues.map((i) =>
          i.id === issueId
            ? {
                ...i,
                confirmations: nextConfirmations,
                confirmedBy: [...i.confirmedBy, clientId],
                severity: nextSeverity,
                updatedAt: now,
                lastConfirmedAt: now,
              }
            : i
        ),
        activities: [activity, ...prev.activities].slice(0, 50),
      }));

      setSelectedMapIssueId(issueId);
      if (activeTab === 'report') {
        setActiveTab('dashboard');
      }

      showToast(
        `+1 recorded for ${issueId}`,
        `${target.location} now has ${nextConfirmations} student confirmations${
          nextSeverity !== target.severity ? ` · Escalated to ${nextSeverity}` : ''
        }.`,
        'success'
      );
    },
    [db.issues, clientId, activeTab, showToast]
  );

  const handleUpdateStatus = useCallback(
    (issueId: string, status: Status) => {
      const target = db.issues.find((i) => i.id === issueId);
      if (!target || target.status === status) return;

      const now = new Date().toISOString();
      const isResolved = status === 'Resolved';

      const activity: ActivityEvent = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        issueId,
        type: isResolved ? 'resolved' : 'status_changed',
        location: target.location,
        category: target.category,
        message: isResolved
          ? `${target.category} at ${target.location} marked as Resolved`
          : `${issueId} status updated to ${status}`,
        timestamp: now,
      };

      setDb((prev) => ({
        ...prev,
        issues: prev.issues.map((i) =>
          i.id === issueId
            ? {
                ...i,
                status,
                updatedAt: now,
                resolvedAt: isResolved ? now : undefined,
              }
            : i
        ),
        activities: [activity, ...prev.activities].slice(0, 50),
      }));

      showToast(
        `${issueId} marked as ${status}`,
        'Map hotspot indicator and dashboard stats updated.',
        'info'
      );
    },
    [db.issues, showToast]
  );

  const handleUpdateSeverity = useCallback(
    (issueId: string, severity: Severity) => {
      const target = db.issues.find((i) => i.id === issueId);
      if (!target || target.severity === severity) return;

      const now = new Date().toISOString();
      const activity: ActivityEvent = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        issueId,
        type: 'severity_changed',
        location: target.location,
        category: target.category,
        message: `${issueId} severity updated from ${target.severity} to ${severity}`,
        timestamp: now,
      };

      setDb((prev) => ({
        ...prev,
        issues: prev.issues.map((i) =>
          i.id === issueId
            ? {
                ...i,
                severity,
                safetyEscalated: severity === 'Critical' ? i.safetyEscalated : false,
                updatedAt: now,
              }
            : i
        ),
        activities: [activity, ...prev.activities].slice(0, 50),
      }));

      showToast(
        `${issueId} severity set to ${severity}`,
        'Map marker color and severity breakdown updated.',
        'info'
      );
    },
    [db.issues, showToast]
  );

  const handleConfirmDelete = useCallback(() => {
    if (!pendingDelete) return;
    const deletedId = pendingDelete.id;

    setDb((prev) => ({
      ...prev,
      issues: prev.issues.filter((i) => i.id !== deletedId),
      activities: prev.activities.filter((a) => a.issueId !== deletedId),
    }));

    if (selectedMapIssueId === deletedId) setSelectedMapIssueId(null);
    if (drawerIssueId === deletedId) setDrawerIssueId(null);
    setPendingDelete(null);

    showToast(
      `Deleted ${deletedId}`,
      'Dashboard statistics and campus map recalculated.',
      'info'
    );
  }, [pendingDelete, selectedMapIssueId, drawerIssueId, showToast]);

  const handleLoadSamples = useCallback(() => {
    const seed = createSeedDatabaseState();
    setDb((prev) => {
      const existingKeys = new Set(prev.issues.map((i) => i.sampleKey).filter(Boolean));
      const newSeeds = seed.issues.filter((s) => s.sampleKey && !existingKeys.has(s.sampleKey));
      if (newSeeds.length === 0) return prev;
      return {
        version: 2,
        issues: [...prev.issues, ...newSeeds],
        activities: [...seed.activities, ...prev.activities].slice(0, 50),
        nextSequence: Math.max(prev.nextSequence, seed.nextSequence),
      };
    });
    setActiveTab('dashboard');
    showToast(
      'Demo data loaded',
      'Illustrative reports are labeled Demo across the 11 DSATM buildings.',
      'info'
    );
  }, [showToast]);

  const handleConfirmReset = useCallback(() => {
    localEchoStorage.clear();
    setDb({
      version: 2,
      issues: [],
      activities: [],
      nextSequence: 1001,
    });
    setSelectedMapIssueId(null);
    setDrawerIssueId(null);
    setResetDialogOpen(false);
    showToast(
      'All local data cleared',
      'Browser storage reset. Submit a new issue or load demo data.',
      'info'
    );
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
