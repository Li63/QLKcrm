import { describe, expect, it } from 'vitest';
import { validateTransferEvidence, validateTechnicalMembers } from './workflows';

describe('workflow validation', () => {
  it('requires all three transfer handover evidence items', () => {
    expect(() => validateTransferEvidence({ handoverChecklistDone: true, customerIntroDone: false, materialsDelivered: true })).toThrow('TRANSFER_EVIDENCE_INCOMPLETE');
  });
  it('requires technical member weights to add up to 100%', () => {
    expect(() => validateTechnicalMembers([{ userId: 'a', roleLabel: '开发', weightBps: 9900 }])).toThrow('ALLOCATION_WEIGHT_INVALID');
  });
});
