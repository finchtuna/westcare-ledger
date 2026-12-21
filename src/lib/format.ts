export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactUsd(amount: number): string {
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `$${Math.round(amount / 1_000)}K`;
  return `$${Math.round(amount)}`;
}

export function formatCashShort(amount: number): string {
  if (amount >= 1000) {
    const k = amount / 1000;
    return `$${k >= 10 || Number.isInteger(k) ? Math.round(k) : k.toFixed(1)}K`;
  }
  return `$${Math.round(amount)}`;
}

export function markupTier(ratio: number): 'low' | 'moderate' | 'high' {
  if (ratio <= 3.0) return 'low';
  if (ratio <= 4.5) return 'moderate';
  return 'high';
}

export function renderStars(rating: number | null): string {
  if (!rating) return 'Unrated';
  return `${'★'.repeat(rating)}${'☆'.repeat(5 - rating)} (${rating}/5)`;
}
