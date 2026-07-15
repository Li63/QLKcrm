export type RuleStatus = 'DRAFT' | 'SIMULATED' | 'PENDING_APPROVAL' | 'ACTIVE' | 'RETIRED';
export type RuleMethod = 'FIXED_AMOUNT' | 'FIXED_RATE' | 'FULL_TIER' | 'PROGRESSIVE_TIER';
export type BusinessType = 'OPERATIONS' | 'SOFTWARE';

export type Tier = { upToCents: number | null; rateBps: number };

export type RuleDefinition = {
  id: string;
  status: RuleStatus;
  effectiveFrom: Date;
  baseType: 'CONFIRMED_RECEIPT' | 'VALID_LEAD_COUNT' | 'FIXED';
  method: RuleMethod;
  conditions: { businessType?: BusinessType };
  tiers?: Tier[];
  fixedAmountCents?: number;
  rateBps?: number;
  capCents?: number;
  floorCents?: number;
};

export type CalculationInput = {
  confirmedReceiptCents: number;
  businessType: BusinessType;
  occurredAt: Date;
};

export type CalculationResult = { amountCents: number; matched: boolean };

export function calculateRule(input: CalculationInput, rule: RuleDefinition): CalculationResult {
  if (rule.status !== 'ACTIVE' || input.occurredAt < rule.effectiveFrom) return { amountCents: 0, matched: false };
  if (rule.conditions.businessType && rule.conditions.businessType !== input.businessType) return { amountCents: 0, matched: false };

  const amountCents = calculateByMethod(input.confirmedReceiptCents, rule);
  return { amountCents: clamp(amountCents, rule.floorCents, rule.capCents), matched: true };
}

function calculateByMethod(baseCents: number, rule: RuleDefinition): number {
  switch (rule.method) {
    case 'FIXED_AMOUNT':
      return rule.fixedAmountCents ?? 0;
    case 'FIXED_RATE':
      return Math.floor((baseCents * (rule.rateBps ?? 0)) / 10000);
    case 'FULL_TIER':
      return calculateFullTier(baseCents, rule.tiers ?? []);
    case 'PROGRESSIVE_TIER':
      return calculateProgressive(baseCents, rule.tiers ?? []);
  }
}

function calculateFullTier(baseCents: number, tiers: Tier[]): number {
  const tier = tiers.find((candidate) => candidate.upToCents === null || baseCents <= candidate.upToCents);
  return tier ? Math.floor((baseCents * tier.rateBps) / 10000) : 0;
}

function calculateProgressive(baseCents: number, tiers: Tier[]): number {
  let remaining = baseCents;
  let previousCeiling = 0;
  let amount = 0;

  for (const tier of tiers) {
    if (remaining <= 0) break;
    const width = tier.upToCents === null ? remaining : Math.max(tier.upToCents - previousCeiling, 0);
    const taxableCents = Math.min(remaining, width);
    amount += Math.floor((taxableCents * tier.rateBps) / 10000);
    remaining -= taxableCents;
    if (tier.upToCents !== null) previousCeiling = tier.upToCents;
  }

  return amount;
}

function clamp(value: number, floor?: number, cap?: number): number {
  const withFloor = floor === undefined ? value : Math.max(value, floor);
  return cap === undefined ? withFloor : Math.min(withFloor, cap);
}
