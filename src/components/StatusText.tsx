import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import React from 'react';

export type SemanticTone = 'nominal' | 'warning' | 'critical' | 'neutral';

interface StatusTextProps {
  label: string;
  tone: SemanticTone;
}

export const StatusText: React.FC<StatusTextProps> = ({ label, tone }) => {
  const toneClasses: Record<SemanticTone, string> = {
    nominal: 'text-emerald-700 dark:text-emerald-400',
    warning: 'text-amber-700 dark:text-amber-400',
    critical: 'text-red-700 dark:text-red-400',
    neutral: 'text-slate-600 dark:text-slate-400',
  };

  const Icon =
    tone === 'nominal'
      ? CheckCircle2
      : tone === 'warning'
        ? Clock
        : tone === 'critical'
          ? XCircle
          : AlertTriangle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${toneClasses[tone]}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
