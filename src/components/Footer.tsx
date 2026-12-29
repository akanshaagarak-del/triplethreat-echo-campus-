export function Footer() {
  return (
    <footer className="mt-10 border-t border-[#1E2942] bg-[#0B1124] pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <div className="flex flex-col gap-2 px-4 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>
          ECHO — Campus Intelligence for DSATM, Bengaluru. Sample records are
          labeled <strong className="text-slate-200">Demo</strong> to
          distinguish them from student submissions.
        </p>
        <p className="shrink-0 text-slate-500">
          Saved locally in this browser (no cross-device sync).
        </p>
      </div>
    </footer>
  );
}
