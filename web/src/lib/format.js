export const money = (value, { cents = false } = {}) =>
  `$${Number(value || 0).toLocaleString('en-NZ', {
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  })}`;

export const moneyCompact = (value) => {
  const n = Number(value || 0);
  if (n >= 1000) return `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return money(n);
};

export const pct = (value) => `${Math.round(Number(value || 0) * 100)}%`;

export const monthLabel = (iso) => {
  const [year, month] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-NZ', {
    month: 'short',
  });
};

export const dateLabel = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-NZ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const daysAgoLabel = (days) => {
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
