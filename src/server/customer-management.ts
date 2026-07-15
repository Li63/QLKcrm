export function normalizeContactValue(value: string) {
  return value.trim().toLowerCase().replace(/[\s-]/g, '');
}

export function duplicateContactMessage(kind: 'phone' | 'email') {
  return kind === 'phone' ? 'DUPLICATE_CUSTOMER_PHONE' : 'DUPLICATE_CUSTOMER_EMAIL';
}
