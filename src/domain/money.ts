export function toCents(value: string): number {
  const normalized = value.trim();
  const [yuan, fraction = ''] = normalized.split('.');
  return Number(yuan) * 100 + Number((fraction + '00').slice(0, 2));
}

export function formatCents(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}
