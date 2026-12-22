import React from 'react';

type BadgeTone = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

/** Maps domain and transaction statuses to clean visual pills. */
function inferTone(label: string): BadgeTone {
  const upper = label.toUpperCase();
  if (upper === 'ACTIVE' || upper === 'COMMITTED') {
    return 'success';
  }
  if (upper === 'FROZEN' || upper === 'FAILED') {
    return 'danger';
  }
  if (upper === 'IN PROGRESS' || upper === 'ROLLED BACK' || upper === 'ROLLED_BACK') {
    return 'warning';
  }
  if (upper === 'SALARY' || upper === 'BONUS') {
    return 'info';
  }
  return 'neutral';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, tone }) => {
  const resolvedTone = tone ?? inferTone(label);
  return <span className={`badge badge--${resolvedTone}`}>{label}</span>;
};
