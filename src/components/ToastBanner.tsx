import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  title: string;
  detail?: string;
  tone: 'success' | 'info' | 'warning';
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  const toneStyles = {
    success: {
      wrap: 'border-emerald-500/40 bg-[#0D1E22] text-emerald-50',
      detail: 'text-emerald-200/80',
      icon: CheckCircle2,
      iconClass: 'text-emerald-400',
    },
    info: {
      wrap: 'border-cyan-500/40 bg-[#0E1A2F] text-white',
      detail: 'text-slate-300',
      icon: Info,
      iconClass: 'text-cyan-400',
    },
    warning: {
      wrap: 'border-amber-500/40 bg-[#211A10] text-amber-50',
      detail: 'text-amber-200/80',
      icon: AlertCircle,
      iconClass: 'text-amber-400',
    },
  }[toast.tone];

  const Icon = toneStyles.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 right-4 z-50 w-[calc(100vw-2rem)] max-w-md animate-fade-in lg:bottom-4"
    >
      <div
        className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 shadow-2xl shadow-black/50 backdrop-blur-md ${toneStyles.wrap}`}
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${toneStyles.iconClass}`} />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{toast.title}</p>
            {toast.detail && (
              <p className={`mt-0.5 text-xs ${toneStyles.detail}`}>
                {toast.detail}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
