import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  FileCheck2,
  X,
} from 'lucide-react';

export function BrandMark({ light = false, size = 'md' }: { light?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-9 w-9' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="8"
          fill={light ? '#FFFFFF' : '#0F172A'}
        />
        <path
          d="M18 6.5L27.5 10.6V17.8C27.5 23.6 23.5 28.4 18 30C12.5 28.4 8.5 23.6 8.5 17.8V10.6L18 6.5Z"
          fill={light ? '#312E81' : '#4338CA'}
        />
        <path
          d="M14 18.2L16.9 21.1L22.5 15"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-display font-bold tracking-tight ${textSize} ${
          light ? 'text-white' : 'text-[#0F172A]'
        }`}
      >
        SkillProof <span className={light ? 'text-indigo-300' : 'text-[#4338CA]'}>AI</span>
      </span>
    </span>
  );
}

export function UserAvatar({
  src,
  name,
  size = 'md',
}: {
  src?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const [failed, setFailed] = useState(false);
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
      ? 'h-12 w-12 text-sm'
      : size === 'xl'
      ? 'h-20 w-20 text-xl'
      : 'h-9 w-9 text-xs';

  const initials = (name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover object-top shrink-0 border border-slate-200`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-indigo-50 text-[#312E81] border border-indigo-100 font-display font-semibold flex items-center justify-center shrink-0`}
      aria-label={name}
    >
      {initials}
    </div>
  );
}

// Quiet inline status label (no pill boxes; pairs text + icon for WCAG color-blind safety)
export function VerificationStatusText({ status }: { status: string }) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        Verified
      </span>
    );
  }
  if (status === 'assessed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4338CA] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Assessed
      </span>
    );
  }
  if (status === 'evidence_submitted') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 whitespace-nowrap">
        <FileCheck2 className="h-3.5 w-3.5 shrink-0" />
        Evidence Submitted
      </span>
    );
  }
  if (status === 'self_declared') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        Self-Declared
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      Not Assessed
    </span>
  );
}

export function GapStatusText({ status }: { status: string }) {
  if (status === 'above_target') {
    return <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">Above Target</span>;
  }
  if (status === 'at_target') {
    return <span className="text-xs font-medium text-[#4338CA] whitespace-nowrap">At Target</span>;
  }
  if (status === 'below_target') {
    return <span className="text-xs font-medium text-amber-700 whitespace-nowrap">Below Target</span>;
  }
  return <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Not Assessed</span>;
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
      <div className="min-w-0">
        <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[#0F172A]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex items-center gap-2.5 shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center bg-white border border-slate-200 rounded-xl">
      <Icon className="h-8 w-8 mx-auto text-slate-400" />
      <h3 className="mt-3 font-display text-base font-semibold text-[#0F172A]">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-12 bg-slate-100 rounded-lg animate-pulse"
        />
      ))}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { type: 'success' | 'error'; message: string } | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] max-w-sm">
      <div
        className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm ${
          toast.type === 'success'
            ? 'bg-[#0F172A] text-white border-slate-800'
            : 'bg-red-700 text-white border-red-800'
        }`}
        role="status"
      >
        {toast.type === 'success' ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <AlertCircle className="h-4 w-4 text-red-200 shrink-0 mt-0.5" />
        )}
        <span className="leading-snug flex-1">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="text-white/70 hover:text-white shrink-0"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
