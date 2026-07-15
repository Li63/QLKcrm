import type { StoredRuleDefinition } from '@/server/rules';

export type SalaryRuleForm = {
  baseType: 'CONFIRMED_RECEIPT' | 'VALID_LEAD_COUNT' | 'FIXED';
  method: 'FIXED_AMOUNT' | 'FIXED_RATE' | 'FULL_TIER' | 'PROGRESSIVE_TIER';
  businessType: '' | 'OPERATIONS' | 'SOFTWARE';
  fixedAmountYuan: string;
  ratePercent: string;
  tiers: { upToYuan: string; ratePercent: string }[];
  beneficiaries: { userId: string; sharePercent: string }[];
};

function toCents(value: string) { return Math.round(Number(value) * 100); }
function toBps(value: string) { return Math.round(Number(value) * 100); }

export function toStoredRuleDefinition(form: SalaryRuleForm): StoredRuleDefinition {
  const beneficiaries = form.beneficiaries.filter((item) => item.userId && Number(item.sharePercent) > 0).map((item) => ({ userId: item.userId, shareBps: toBps(item.sharePercent) }));
  const definition: StoredRuleDefinition = {
    baseType: form.baseType,
    method: form.method,
    conditions: form.businessType ? { businessType: form.businessType } : {},
    beneficiaries
  };
  if (form.method === 'FIXED_AMOUNT') definition.fixedAmountCents = toCents(form.fixedAmountYuan);
  if (form.method === 'FIXED_RATE') definition.rateBps = toBps(form.ratePercent);
  if (form.method === 'FULL_TIER' || form.method === 'PROGRESSIVE_TIER') definition.tiers = form.tiers.filter((item) => item.ratePercent !== '').map((item) => ({ upToCents: item.upToYuan === '' ? null : toCents(item.upToYuan), rateBps: toBps(item.ratePercent) }));
  return definition;
}
