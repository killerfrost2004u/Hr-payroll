import React from 'react';

type BadgeTone = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

/** Maps common domain statuses to semantic visual tones automatically. */
function inferTone(label: string): BadgeTone {
  const upper = label.toUpperCase();
  if (
    upper === 'ACTIVE' ||
    upper === 'COMMITTED' ||
    upper === 'SUCCESS' ||
    upper === 'COMPATIBLE' ||
    upper === 'PREVENTED'
  ) {
    return 'success';
  }
  if (
    upper === 'FROZEN' ||
    upper === 'FAILED' ||
    upper === 'ABORTED' ||
    upper === 'DEADLOCK' ||
    upper === 'ERROR' ||
    upper === 'CONFLICT'
  ) {
    return 'danger';
  }
  if (
    upper === 'ROLLED_BACK' ||
    upper === 'WAITING' ||
    upper === 'TX ACTIVE' ||
    upper === 'HOLDING_LOCK' ||
    upper === 'POSSIBLE'
  ) {
    return 'warning';
  }
  if (upper === 'RUNNING' || upper === 'INFO' || upper === 'COMPANY') {
    return 'info';
  }
  return 'neutral';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, tone }) => {
  const resolvedTone = tone ?? inferTone(label);
  return <span className={`badge badge--${resolvedTone}`}>{label}</span>;
};
