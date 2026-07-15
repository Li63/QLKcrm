import { calculateRule, type BusinessType, type RuleDefinition } from './rules';

export type SimulationReceipt = {
  beneficiaryId: string;
  confirmedReceiptCents: number;
  businessType: BusinessType;
  occurredAt: Date;
};

export type SimulationResult = {
  teamTotalCents: number;
  byBeneficiary: Record<string, number>;
};

export function simulateRule(receipts: SimulationReceipt[], rule: RuleDefinition): SimulationResult {
  return receipts.reduce<SimulationResult>((result, receipt) => {
    const calculation = calculateRule(receipt, rule);
    if (!calculation.matched) return result;

    result.teamTotalCents += calculation.amountCents;
    result.byBeneficiary[receipt.beneficiaryId] = (result.byBeneficiary[receipt.beneficiaryId] ?? 0) + calculation.amountCents;
    return result;
  }, { teamTotalCents: 0, byBeneficiary: {} });
}
