/*
  Warnings:

  - Added the required column `idempotencyKey` to the `Receipt` table without a default value. This is not possible if the table is not empty.
  - Added the required column `idempotencyKey` to the `Refund` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CommissionLedger" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "beneficiaryId" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "snapshotJson" TEXT NOT NULL,
    "receiptId" TEXT,
    "refundId" TEXT,
    "orderId" TEXT,
    "ruleVersionId" TEXT,
    "payrollRunId" TEXT,
    "occurredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CommissionLedger_beneficiaryId_fkey" FOREIGN KEY ("beneficiaryId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CommissionLedger_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "Receipt" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CommissionLedger_refundId_fkey" FOREIGN KEY ("refundId") REFERENCES "Refund" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CommissionLedger_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CommissionLedger_ruleVersionId_fkey" FOREIGN KEY ("ruleVersionId") REFERENCES "CommissionRuleVersion" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CommissionLedger_payrollRunId_fkey" FOREIGN KEY ("payrollRunId") REFERENCES "PayrollRun" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_CommissionLedger" ("amountCents", "beneficiaryId", "createdAt", "id", "orderId", "payrollRunId", "receiptId", "refundId", "ruleVersionId", "snapshotJson", "status") SELECT "amountCents", "beneficiaryId", "createdAt", "id", "orderId", "payrollRunId", "receiptId", "refundId", "ruleVersionId", "snapshotJson", "status" FROM "CommissionLedger";
DROP TABLE "CommissionLedger";
ALTER TABLE "new_CommissionLedger" RENAME TO "CommissionLedger";
CREATE TABLE "new_Receipt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderId" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "confirmedAt" DATETIME NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Receipt_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Receipt" ("amountCents", "confirmedAt", "createdAt", "id", "idempotencyKey", "orderId", "status") SELECT "amountCents", "confirmedAt", "createdAt", "id", 'legacy-receipt-' || "id", "orderId", "status" FROM "Receipt";
DROP TABLE "Receipt";
ALTER TABLE "new_Receipt" RENAME TO "Receipt";
CREATE UNIQUE INDEX "Receipt_idempotencyKey_key" ON "Receipt"("idempotencyKey");
CREATE TABLE "new_Refund" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderId" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "refundedAt" DATETIME NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Refund_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Refund" ("amountCents", "createdAt", "id", "idempotencyKey", "orderId", "refundedAt") SELECT "amountCents", "createdAt", "id", 'legacy-refund-' || "id", "orderId", "refundedAt" FROM "Refund";
DROP TABLE "Refund";
ALTER TABLE "new_Refund" RENAME TO "Refund";
CREATE UNIQUE INDEX "Refund_idempotencyKey_key" ON "Refund"("idempotencyKey");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
