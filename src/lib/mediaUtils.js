export const VALIDITY_PRESETS = [
  { value: '180', label: '6 Months (180 Days)' },
  { value: '365', label: '1 Year (365 Days)' },
  { value: '90', label: '3 Months (90 Days)' },
  { value: '30', label: '1 Month (30 Days)' },
  { value: '0', label: 'Lifetime (No Expiry)' },
  { value: 'custom', label: 'Custom Days' },
];

export function extractYouTubeId(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([A-Za-z0-9_-]{11})/,
    /^([A-Za-z0-9_-]{11})$/,
  ];
  for (const re of patterns) {
    const match = trimmed.match(re);
    if (match && match[1]) return match[1];
  }
  return null;
}

export function getYouTubeEmbedUrl(url) {
  const id = extractYouTubeId(url);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
}

export function getYouTubeThumbnail(url) {
  const id = extractYouTubeId(url);
  if (!id) return null;
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

export function formatRupees(value) {
  const num = Number(value) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

export function formatValidityLabel(validityDays, isFree = false) {
  if (isFree) return 'Free Access';
  const days = Number(validityDays);
  if (!days || days <= 0) return 'Lifetime Validity';
  if (days === 30) return '1 Month Validity';
  if (days === 90) return '3 Months Validity';
  if (days === 180) return '6 Months Validity';
  if (days === 365) return '1 Year Validity';
  return `${days} Days Validity`;
}

export function computeExpiryDate(validityDays, baseDate = new Date()) {
  const days = Number(validityDays);
  if (!days || days <= 0) return null;
  return new Date(baseDate.getTime() + days * 86400000);
}

export function toJsDate(tsOrDate) {
  if (!tsOrDate) return null;
  if (typeof tsOrDate.toDate === 'function') return tsOrDate.toDate();
  if (tsOrDate instanceof Date) return tsOrDate;
  if (typeof tsOrDate.seconds === 'number') return new Date(tsOrDate.seconds * 1000);
  const d = new Date(tsOrDate);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatShortDate(tsOrDate) {
  const d = toJsDate(tsOrDate);
  if (!d) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function getEnrollmentStatus(enrollment) {
  if (!enrollment) {
    return { active: false, expired: false, expiresDate: null, daysLeft: null };
  }
  const expiresDate = toJsDate(enrollment.expiresAt);
  if (!expiresDate) {
    return { active: true, expired: false, expiresDate: null, daysLeft: null };
  }
  const diffMs = expiresDate.getTime() - Date.now();
  if (diffMs <= 0) {
    return { active: false, expired: true, expiresDate, daysLeft: 0 };
  }
  const daysLeft = Math.max(1, Math.ceil(diffMs / 86400000));
  return { active: true, expired: false, expiresDate, daysLeft };
}
