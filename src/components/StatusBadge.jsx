import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { STATUS_META } from '../utils/readinessEngine.js';

export function StatusBadge({ status, showCode = false }) {
  const meta = STATUS_META[status] || STATUS_META.AMBER;

  if (status === 'GREEN') {
    return (
      <span className="badge badge-green">
        <CheckCircle2 size={12} strokeWidth={2.4} />
        {showCode ? 'GREEN — ' : ''}
        {meta.label}
      </span>
    );
  }

  if (status === 'RED') {
    return (
      <span className="badge badge-red">
        <XCircle size={12} strokeWidth={2.4} />
        {showCode ? 'RED — ' : ''}
        {meta.label}
      </span>
    );
  }

  return (
    <span className="badge badge-amber">
      <AlertTriangle size={12} strokeWidth={2.4} />
      {showCode ? 'AMBER — ' : ''}
      {meta.label}
    </span>
  );
}
