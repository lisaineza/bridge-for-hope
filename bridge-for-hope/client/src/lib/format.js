export function formatMoney(amount, currency = 'RWF', locale = 'en') {
  if (amount === null || amount === undefined) return '—';
  const localeTag = { en: 'en-GB', fr: 'fr-FR', rw: 'rw-RW' }[locale] ?? 'en-GB';
  return new Intl.NumberFormat(localeTag, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0
  }).format(amount);
}

export function formatDate(value, locale = 'en') {
  if (!value) return '—';
  const localeTag = { en: 'en-GB', fr: 'fr-FR', rw: 'rw-RW' }[locale] ?? 'en-GB';
  return new Intl.DateTimeFormat(localeTag, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(value));
}

export function percentFunded(raised, goal) {
  if (!goal || goal <= 0) return 0;
  return Math.min(100, Math.round((raised / goal) * 100));
}

const TONES = {
  VERIFIED: 'verified',
  PUBLISHED: 'verified',
  SUCCESSFUL: 'verified',
  GRANTED: 'verified',
  FUNDED: 'default',
  DRAFT: 'pending',
  PENDING: 'pending',
  CLOSED: 'halt',
  SUSPENDED: 'halt',
  REJECTED: 'halt',
  FAILED: 'halt',
  WITHDRAWN: 'halt',
  EXPIRED: 'halt'
};

export function toneFor(status) {
  return TONES[status] ?? 'default';
}
