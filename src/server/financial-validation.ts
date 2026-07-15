const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

export function refundCapacityCents(confirmedCents: number, refundedCents: number) {
  return Math.max(0, confirmedCents - refundedCents);
}

export function validateRefundRequest(input: { requestedCents: number; confirmedCents: number; refundedCents: number }) {
  if (!Number.isInteger(input.requestedCents) || input.requestedCents <= 0) throw new Error('REFUND_AMOUNT_INVALID');
  if (input.requestedCents > refundCapacityCents(input.confirmedCents, input.refundedCents)) throw new Error('REFUND_EXCEEDS_CONFIRMED_RECEIPTS');
}

export function financialMonthBounds(month: string) {
  if (!monthPattern.test(month)) throw new Error('PAYROLL_MONTH_INVALID');
  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(start); end.setUTCMonth(end.getUTCMonth() + 1);
  return { start, end };
}
