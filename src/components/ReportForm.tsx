import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ImagePlus,
  Loader2,
  MapPin,
  RefreshCw,
  Send,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { APPROVED_LOCATIONS } from '../config/dsatmLocations';
import {
  CATEGORIES,
  type CampusLocationId,
  type Category,
  type DuplicateMatch,
  type IssuePhoto,
  type IssueReport,
} from '../types/echo';
import { findDuplicateCandidates, suggestCategory } from '../utils/clustering';
import { formatFileSize, processImageFile } from '../utils/format';
import { QUICK_REPORT_SCENARIOS } from '../data/sampleReports';
import { SEVERITY_META, STATUS_META } from './categoryMeta';

interface ReportFormProps {
  existingIssues: IssueReport[];
  clientId: string;
  onCreateIssue: (payload: {
    location: CampusLocationId;
    locationDetail?: string;
    category: Category;
    description: string;
    photo?: IssuePhoto;
  }) => void;
  onConfirmExisting: (issueId: string) => void;
  onInspectIssue: (issue: IssueReport) => void;
}

export function ReportForm({
  existingIssues,
  clientId,
  onCreateIssue,
  onConfirmExisting,
  onInspectIssue,
}: ReportFormProps) {
  const [location, setLocation] = useState<CampusLocationId>('A Block');
  const [locationDetail, setLocationDetail] = useState('');
  const [category, setCategory] = useState<Category>('Water Supply');
  const [categoryManuallyPicked, setCategoryManuallyPicked] = useState(false);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<IssuePhoto | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDuplicate, setPendingDuplicate] = useState<DuplicateMatch | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const suggestion = useMemo(
    () => (description.trim().length >= 4 ? suggestCategory(description) : null),
    [description]
  );

  const liveDuplicates = useMemo(() => {
    if (description.trim().length < 10) return [];
    const activeCat = categoryManuallyPicked
      ? category
      : suggestion?.category ?? category;
    return findDuplicateCandidates(
      { location, category: activeCat, description, locationDetail },
      existingIssues
    );
  }, [
    location,
    locationDetail,
    category,
    categoryManuallyPicked,
    suggestion,
    description,
    existingIssues,
  ]);

  const handleDescriptionChange = (val: string) => {
    setDescription(val);
    setFormError(null);
    setPendingDuplicate(null);
    if (!categoryManuallyPicked && val.trim().length >= 6) {
      const next = suggestCategory(val);
      if (next.matchType !== 'fallback') {
        setCategory(next.category);
      }
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setProcessingPhoto(true);
    try {
      const processed = await processImageFile(file);
      setPhoto(processed);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Could not process the selected image.'
      );
    } finally {
      setProcessingPhoto(false);
    }
  };

  const resetForm = () => {
    setDescription('');
    setLocationDetail('');
    setPhoto(null);
    setPhotoError(null);
    setFormError(null);
    setPendingDuplicate(null);
    setCategoryManuallyPicked(false);
  };

  const commitNewIssue = () => {
    onCreateIssue({
      location,
      locationDetail: locationDetail.trim() || undefined,
      category,
      description: description.trim(),
      photo: photo ?? undefined,
    });
    resetForm();
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = description.trim();
    if (cleaned.length < 8) {
      setFormError('Please describe the issue in at least a short sentence (8+ characters).');
      return;
    }

    setFormError(null);
    const matches = findDuplicateCandidates(
      { location, category, description: cleaned, locationDetail },
      existingIssues
    );

    if (matches.length > 0 && !pendingDuplicate) {
      setPendingDuplicate(matches[0]);
      return;
    }

    commitNewIssue();
  };

  const applyScenario = (scenario: (typeof QUICK_REPORT_SCENARIOS)[number]) => {
    setLocation(scenario.location);
    setLocationDetail(scenario.locationDetail);
    setCategory(scenario.category);
    setCategoryManuallyPicked(true);
    setDescription(scenario.description);
    setFormError(null);
    setPendingDuplicate(null);
  };

  const duplicateIssue = pendingDuplicate?.issue ?? null;
  const duplicateAlreadyConfirmed = duplicateIssue
    ? duplicateIssue.confirmedBy.includes(clientId)
    : false;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Quick Demo Scenarios */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-400">Quick fill:</span>
        {QUICK_REPORT_SCENARIOS.map((sc) => (
          <button
            key={sc.label}
            type="button"
            onClick={() => applyScenario(sc)}
            className="min-h-[34px] rounded-lg border border-[#2A3A5E] bg-[#131C33] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 hover:bg-[#192644] hover:text-cyan-200"
          >
            {sc.label}
          </button>
        ))}
      </div>

      {/* Duplicate Detection Interception Panel */}
      {pendingDuplicate && duplicateIssue && (
        <section
          role="alert"
          aria-live="assertive"
          className="animate-fade-in rounded-2xl border border-amber-500/45 bg-gradient-to-br from-amber-950/60 to-[#1B1826] p-5 shadow-xl sm:p-6"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/35">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold text-white">
                An issue like this has already been reported at this location!
              </h2>
              <p className="mt-1 text-xs text-amber-100/80">
                Confirm the existing report below to boost its priority instead
                of creating a duplicate ticket.
              </p>

              <div className="mt-4 rounded-xl border border-amber-500/30 bg-[#0D1528] p-4">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                      <span className="font-mono font-semibold text-cyan-300">
                        {duplicateIssue.id}
                      </span>
                      <span>·</span>
                      <span className="text-slate-200">{duplicateIssue.category}</span>
                      <span>·</span>
                      <span className={`font-semibold ${SEVERITY_META[duplicateIssue.severity].textClass}`}>
                        {duplicateIssue.severity}
                      </span>
                      <span>·</span>
                      <span className={STATUS_META[duplicateIssue.status].textClass}>
                        {duplicateIssue.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-white">
                      {duplicateIssue.description}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                        {duplicateIssue.location}
                        {duplicateIssue.locationDetail ? ` — ${duplicateIssue.locationDetail}` : ''}
                      </span>
                      <span className="font-mono font-semibold text-amber-300">
                        {duplicateIssue.confirmations} confirmations
                      </span>
                    </p>
                    <p className="mt-2 text-[11px] text-slate-400">
                      Matched on: {pendingDuplicate.reasons.join(' · ')}
                    </p>
                  </div>

                  {duplicateIssue.photo && (
                    <div className="shrink-0 sm:w-40">
                      <img
                        src={duplicateIssue.photo.dataUrl}
                        alt={`Existing photo for ${duplicateIssue.id}`}
                        referrerPolicy="no-referrer"
                        className="h-28 w-full rounded-lg border border-slate-700 object-cover"
                      />
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={duplicateAlreadyConfirmed}
                    onClick={() => {
                      onConfirmExisting(duplicateIssue.id);
                      resetForm();
                    }}
                    className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                      duplicateAlreadyConfirmed
                        ? 'cursor-default border border-cyan-400/35 bg-cyan-500/15 text-cyan-200'
                        : 'bg-cyan-500 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)] hover:bg-cyan-400'
                    }`}
                  >
                    {duplicateAlreadyConfirmed ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Already Confirmed by You (+1)</span>
                      </>
                    ) : (
                      <>
                        <ThumbsUp className="h-4 w-4" />
                        <span>+1 — I am experiencing this too</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={commitNewIssue}
                    className="min-h-[44px] rounded-lg border border-slate-600 bg-[#16213A] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-[#1E2C4D] hover:text-white"
                  >
                    Submit as Separate Issue
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Dark Reporting Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-[#243252] bg-[#131C33] p-5 shadow-xl sm:p-7"
      >
        <div className="border-b border-[#202C49] pb-4">
          <h2 className="text-lg font-bold tracking-tight text-white">
            Submit a Campus Issue
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Select one of the 11 approved DSATM locations. Duplicates are detected
            automatically before saving.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="report-location" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Building / Location <span className="text-rose-400">*</span>
            </label>
            <select
              id="report-location"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value as CampusLocationId);
                setPendingDuplicate(null);
              }}
              className="min-h-[44px] w-full rounded-lg border border-[#2B3B5E] bg-[#0B1224] px-3 text-sm font-medium text-white transition hover:border-cyan-500/50 focus:border-cyan-400 focus:outline-none"
            >
              {APPROVED_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-category" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Issue Category <span className="text-rose-400">*</span>
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as Category);
                setCategoryManuallyPicked(true);
                setPendingDuplicate(null);
              }}
              className="min-h-[44px] w-full rounded-lg border border-[#2B3B5E] bg-[#0B1224] px-3 text-sm font-medium text-white transition hover:border-cyan-500/50 focus:border-cyan-400 focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="report-detail" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Additional Location Details{' '}
              <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="report-detail"
              type="text"
              maxLength={100}
              value={locationDetail}
              onChange={(e) => {
                setLocationDetail(e.target.value);
                setPendingDuplicate(null);
              }}
              placeholder="e.g., 2nd floor near Room 204, west staircase, outdoor seating"
              className="min-h-[44px] w-full rounded-lg border border-[#2B3B5E] bg-[#0B1224] px-3.5 text-sm text-white placeholder:text-slate-500 transition hover:border-cyan-500/50 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="report-description" className="block text-xs font-semibold text-slate-300">
                Detailed Description <span className="text-rose-400">*</span>
              </label>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                {description.length}/400
              </span>
            </div>
            <textarea
              id="report-description"
              rows={4}
              maxLength={400}
              value={description}
              onChange={(e) => handleDescriptionChange(e.target.value)}
              placeholder="Describe what happened, which floor or fixture is affected, and how urgently it needs attention..."
              aria-invalid={Boolean(formError)}
              className={`w-full resize-y rounded-lg border bg-[#0B1224] px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-slate-500 transition focus:outline-none ${
                formError
                  ? 'border-rose-500 focus:border-rose-400'
                  : 'border-[#2B3B5E] hover:border-cyan-500/50 focus:border-cyan-400'
              }`}
            />

            {formError && (
              <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{formError}</span>
              </p>
            )}

            {suggestion?.safetyEscalated && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Potential safety hazard detected — will be escalated to Critical automatically.
                </span>
              </p>
            )}

            {!pendingDuplicate && liveDuplicates.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                <span>
                  Possible match at <strong className="text-white">{location}</strong>:{' '}
                  <span className="font-mono font-semibold text-cyan-300">
                    {liveDuplicates[0].issue.id}
                  </span>{' '}
                  ({liveDuplicates[0].issue.confirmations} confirmations)
                </span>
                <button
                  type="button"
                  onClick={() => onInspectIssue(liveDuplicates[0].issue)}
                  className="font-semibold text-cyan-300 underline underline-offset-2 hover:text-cyan-200"
                >
                  Inspect match
                </button>
              </div>
            )}
          </div>

          {/* Photo Upload */}
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Photograph Evidence{' '}
              <span className="font-normal text-slate-500">
                (optional · JPG, PNG, or WEBP up to 5 MB)
              </span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload photograph of campus issue"
            />

            {!photo ? (
              <button
                type="button"
                disabled={processingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[120px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#344872] bg-[#0B1224] px-4 py-6 text-center transition hover:border-cyan-400 hover:bg-[#101B35] disabled:cursor-wait"
              >
                {processingPhoto ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
                    <span className="mt-2 text-sm font-medium text-slate-200">
                      Processing image...
                    </span>
                  </>
                ) : (
                  <>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#16223D] text-cyan-400 ring-1 ring-[#2B3B5E]">
                      <ImagePlus className="h-5 w-5" />
                    </div>
                    <span className="mt-3 text-sm font-semibold text-white">
                      Tap or click to attach a photo
                    </span>
                    <span className="mt-0.5 text-xs text-slate-400">
                      Automatically resized for reliable local saving
                    </span>
                  </>
                )}
              </button>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#2B3B5E] bg-[#0B1224]">
                <img
                  src={photo.dataUrl}
                  alt="Preview of uploaded campus issue photograph"
                  referrerPolicy="no-referrer"
                  className="max-h-64 w-full object-contain"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#202C49] bg-[#131C33] px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      {photo.fileName}
                    </p>
                    <p className="font-mono text-[11px] text-slate-400">
                      {formatFileSize(photo.sizeBytes)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#2B3B5E] bg-[#192440] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-[#223156]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhoto(null);
                        setPhotoError(null);
                      }}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {photoError && (
              <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{photoError}</span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#202C49] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-400">
            Zero personal details collected. Saved locally in your browser.
          </p>
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(37,99,235,0.35)] transition hover:from-blue-500 hover:to-cyan-400"
          >
            <Send className="h-4 w-4" />
            <span>Submit Issue Report</span>
          </button>
        </div>
      </form>
    </div>
  );
}
