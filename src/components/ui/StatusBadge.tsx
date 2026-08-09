import React from 'react';
import { getStatusConfig } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  showDot?: boolean;
}

export function StatusBadge({ status, showDot = true }: StatusBadgeProps) {
  const config = getStatusConfig(status);
  return (
    <span className={`badge ${config.badgeClass}`}>
      {showDot && <span className={`status-dot ${config.dotClass}`} />}
      {config.label}
    </span>
  );
}
