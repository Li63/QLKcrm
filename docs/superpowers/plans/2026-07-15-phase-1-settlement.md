# Phase 1 Settlement Reliability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make receipts, refunds, commission ledgers and payroll runs transaction-safe, idempotent and period-correct, while replacing JSON salary-rule entry with form cards.

**Architecture:** Persist business event date and idempotency keys on financial records. Build all financial writes in a transaction, calculate refund capacity from confirmed receipts, and select payroll ledger entries by occurred-at month. Keep the versioned rule payload in the database but build it exclusively from structured form data.

**Tech Stack:** Next.js 15, React 19, TypeScript, Prisma 6, SQLite development/PostgreSQL production, Vitest.

## Global Constraints

- Persist money as integer cents; display user-entered money as yuan.
- No salary JSON/script/code upload UI.
- Each production behavior starts with a focused failing Vitest test.
- Financial effects and their audit record are written in one transaction.

---

### Task 1: Financial event invariants

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `src/server/financial-validation.test.ts`
- Modify: `src/server/financials.ts`

- [ ] Add failing tests for duplicate receipt keys, refund capacity and partial-refund status.
- [ ] Add `idempotencyKey`, `occurredAt`, receipt/refund totals and ledger occurrence fields.
- [ ] Implement transaction-scoped receipt/refund validation and writes.
- [ ] Run `npx prisma generate && npm test src/server/financial-validation.test.ts`.

### Task 2: Payroll-period integrity

**Files:**
- Create: `src/server/payroll-runs.test.ts`
- Modify: `src/server/payroll-runs.ts`

- [ ] Add failing tests proving a July run includes July events and excludes August events.
- [ ] Select unassigned ledger rows by `occurredAt` in the target month and atomically claim them.
- [ ] Run the focused test and the full unit suite.

### Task 3: Form-based salary-rule editor

**Files:**
- Create: `src/domain/payroll/rule-form.test.ts`
- Create: `src/domain/payroll/rule-form.ts`
- Modify: `src/components/rule-workbench.tsx`
- Modify: `src/app/(app)/rules/page.tsx`

- [ ] Add failing conversion tests from rule-card fields to stored rule definition.
- [ ] Implement conversion and validation for fixed amount, fixed rate, full tier and progressive tier.
- [ ] Replace the JSON textarea with labeled Chinese inputs, beneficiary allocation rows and tier rows.
- [ ] Run component/domain tests, build and a browser workflow.

### Task 4: Migration and regression verification

**Files:**
- Create: `prisma/migrations/<timestamp>_settlement_reliability/migration.sql`
- Modify: `prisma/seed.cjs`

- [ ] Generate and review the migration.
- [ ] Seed deterministic local staff suitable for rule-form testing.
- [ ] Run migrate, seed, full tests and build.
- [ ] Commit the stage as `feat: harden settlement and simplify salary rules`.
