import { Database, GitMerge, MapPin, ShieldCheck } from 'lucide-react';
import { APPROVED_LOCATIONS } from '../config/dsatmLocations';

export function AboutView() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-2xl border border-[#243252] bg-[#131C33] p-6 shadow-lg shadow-black/20 sm:p-7">
        <h2 className="text-xl font-bold tracking-tight text-white">
          ECHO Campus Intelligence Platform
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
          ECHO connects student issue reports with administrative action at
          Dayananda Sagar Academy of Technology and Management (DSATM),
          Bengaluru. Instead of flooding staff with duplicate tickets about the
          same fault, ECHO identifies matching unresolved complaints at the same
          location and lets students collectively confirm them with a single{' '}
          <strong className="text-cyan-400">+1</strong>.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 border-t border-[#243252] pt-6 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
              <GitMerge className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Intelligent Duplicate Detection
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Strictly matches unresolved issues inside the same building,
                checking category, meaningful keywords, phrase overlap, and
                explicit floor/room references so distinct problems are never
                merged accidentally.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30">
              <MapPin className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Preserved 11-Location Campus Map
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Follows the DSATM satellite layout, road loop, central avenue,
                and relative building positions with pan, zoom, reset, filters,
                and live confirmation radar markers.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Anonymous &amp; Duplicate-Safe Voting
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                No names, emails, or roll numbers are requested. Each browser
                receives a local anonymous confirmation ID so the same issue
                cannot be +1 confirmed repeatedly.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
              <Database className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Browser-Local Persistence (Backend-Ready)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                For this hackathon demo, issues, photos, confirmations, and
                statuses persist in{' '}
                <code className="rounded bg-[#0B1222] px-1.5 py-0.5 font-mono text-cyan-300">
                  localStorage
                </code>
                . Data does not sync across separate phones or browsers. The
                storage adapter interface in{' '}
                <code className="rounded bg-[#0B1222] px-1.5 py-0.5 font-mono text-cyan-300">
                  storage.ts
                </code>{' '}
                is ready to swap in Firebase Firestore or Supabase.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#243252] bg-[#131C33] p-6 shadow-lg shadow-black/20">
        <h3 className="text-sm font-bold text-white">
          Approved DSATM Campus Locations ({APPROVED_LOCATIONS.length})
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Only these 11 locations appear on the campus map and reporting form.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm font-medium text-slate-200 sm:grid-cols-3 md:grid-cols-4">
          {APPROVED_LOCATIONS.map((loc, idx) => (
            <div
              key={loc}
              className="flex items-center gap-2 rounded-lg border border-[#1E2B48] bg-[#0B1222]/60 px-3 py-2"
            >
              <span className="font-mono text-xs text-cyan-400">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              <span>{loc}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
