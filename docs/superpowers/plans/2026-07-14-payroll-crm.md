# 薪酬驱动 CRM 首版实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 交付一个可持久化、可审批、可追溯的内部 Web CRM，用受控配置的薪酬规则计算并发放工资。

**Architecture:** 使用 Next.js App Router 将页面、受保护 API 与服务端权限校验放在同一应用中。Prisma 管理 SQLite 开发数据库；薪酬计算封装在无副作用的领域服务中，由回款、退款、线索裁决和工资核算流程调用。所有已发生的提成通过不可修改的流水、取消流水或冲正流水表达。

**Tech Stack:** Next.js、React、TypeScript、Prisma、SQLite（开发）/ PostgreSQL（部署）、Auth.js 凭据登录、Zod、bcryptjs、Vitest、Testing Library。

## Global Constraints

- 使用中文界面并复刻现有原型的深色侧栏、浅色卡片、表格与弹窗风格。
- GEO、考勤、发票、银行自动对账、企业微信和自由表达式脚本均不进入首版。
- 不允许通过更新或删除历史提成改变工资；错误只能通过取消、调整或冲正流水修正。
- 已生效薪酬规则不可编辑；规则草稿必须模拟、审批并设置生效日期。
- 所有金额使用整数分；所有分配比例使用基点（10000 = 100%）。

---

## 文件结构

| 路径 | 责任 |
| --- | --- |
| `prisma/schema.prisma` | 业务实体、枚举和关系约束。 |
| `src/lib/auth.ts` | 当前用户会话与角色/数据范围校验。 |
| `src/lib/db.ts` | Prisma 单例。 |
| `src/domain/payroll/*.ts` | 规则匹配、提成计算、流水冲正与工资单汇总；不依赖 UI。 |
| `src/server/*.ts` | 数据库事务、审批状态机和 API 用例。 |
| `src/app/api/**/route.ts` | 经认证的 HTTP 边界。 |
| `src/app/(app)/**/page.tsx` | 受保护的 CRM 页面。 |
| `src/components/*` | 侧栏、表格、状态徽标、弹窗和表单。 |
| `src/app/globals.css` | 原型视觉令牌与响应式样式。 |
| `src/**/*.test.ts` | 领域和服务端单元测试。 |

### Task 1: 初始化应用、测试环境与数据模型

**Files:**

- Create: `package.json`
- Create: `prisma/schema.prisma`
- Create: `src/lib/db.ts`
- Create: `vitest.config.ts`
- Create: `src/domain/money.ts`
- Test: `src/domain/money.test.ts`

**Interfaces:**

- Produces `toCents(value: string): number`、`formatCents(cents: number): string`。
- Produces Prisma 枚举 `Role`、`BusinessType`、`CommissionStatus`、`PayrollStatus` 与 `ApprovalStatus`。

- [ ] **Step 1: 写金额转换的失败测试。**

```ts
import { describe, expect, it } from 'vitest';
import { formatCents, toCents } from './money';

describe('money', () => {
  it('stores decimal yuan as integer cents', () => {
    expect(toCents('152.05')).toBe(15205);
    expect(formatCents(15205)).toBe('¥152.05');
  });
});
```

- [ ] **Step 2: 运行失败测试。**

Run: `npm test -- src/domain/money.test.ts`

Expected: FAIL，提示无法解析 `./money`。

- [ ] **Step 3: 创建 Next.js、Vitest 与 Prisma 配置，并实现最小金额模块。**

```ts
export function toCents(value: string): number {
  const [yuan, fraction = ''] = value.trim().split('.');
  return Number(yuan) * 100 + Number((fraction + '00').slice(0, 2));
}

export function formatCents(cents: number): string {
  return `¥${(cents / 100).toFixed(2)}`;
}
```

`schema.prisma` 至少定义 User、Department、Lead、LeadInvalidation、LeadAppeal、Customer、Contract、Order、Receipt、Refund、CommissionRuleVersion、CommissionLedger、PayrollRun、Payslip、Approval、Transfer、TechnicalAllocation 与 AuditLog，并在 `CommissionLedger` 中保存 `amountCents`、`beneficiaryId`、`sourceReceiptId`、`sourceRefundId`、`ruleVersionId`、`snapshotJson`、`status`。

- [ ] **Step 4: 运行测试、生成 Prisma Client，并执行迁移。**

Run: `npm test -- src/domain/money.test.ts && npx prisma generate && npx prisma migrate dev --name init`

Expected: 测试通过，Prisma Client 已生成，SQLite 数据库已有初始表。

- [ ] **Step 5: 提交。**

```bash
git add package.json prisma src vitest.config.ts
git commit -m "feat: initialize payroll CRM foundation"
```

### Task 2: 认证、权限和审计日志

**Files:**

- Create: `src/lib/auth.ts`
- Create: `src/auth.ts`
- Create: `src/app/login/page.tsx`
- Create: `src/server/audit.ts`
- Create: `src/server/users.ts`
- Test: `src/lib/auth.test.ts`

**Interfaces:**

- Consumes `Role` 与 `PrismaClient`。
- Produces Auth.js 的凭据登录、`requireRole(actor, roles)`、`canAccessEmployee(actor, employeeId)`、`writeAudit(entry)`。

- [ ] **Step 1: 写权限失败测试。**

```ts
it('does not allow a sales user to read another employee payslip', () => {
  const actor = { id: 'sales-a', role: 'SALES', departmentId: 'sales' };
  expect(canAccessEmployee(actor, 'sales-b')).toBe(false);
});
```

- [ ] **Step 2: 运行失败测试。**

Run: `npm test -- src/lib/auth.test.ts`

Expected: FAIL，`canAccessEmployee` 未定义。

- [ ] **Step 3: 实现凭据登录、角色校验与审计写入。**

```ts
export function canAccessEmployee(actor: Actor, employeeId: string): boolean {
  return actor.id === employeeId || ['OWNER', 'HR', 'MANAGER'].includes(actor.role);
}

export function requireRole(actor: Actor, roles: Role[]) {
  if (!roles.includes(actor.role)) throw new Error('FORBIDDEN');
}
```

Auth.js Credentials Provider 使用用户名和 bcrypt 哈希密码查询启用账号；会话 JWT 包含用户 ID、角色和部门 ID。未认证用户重定向至 `/login`，停用账号无法建立会话。所有会改变审批、回款、退款、规则、分配或工资单状态的服务端用例调用 `writeAudit`，写入操作者、对象类型、对象 ID、动作、前后快照和时间。

- [ ] **Step 4: 运行权限测试与完整测试。**

Run: `npm test`

Expected: 所有测试通过。

- [ ] **Step 5: 提交。**

```bash
git add src/lib src/server src/**/*.test.ts prisma/schema.prisma
git commit -m "feat: add access control and audit trail"
```

### Task 3: 受控薪酬规则、版本与模拟器

**Files:**

- Create: `src/domain/payroll/rules.ts`
- Create: `src/domain/payroll/simulate.ts`
- Create: `src/server/rules.ts`
- Test: `src/domain/payroll/rules.test.ts`
- Test: `src/domain/payroll/simulate.test.ts`

**Interfaces:**

- Produces `calculateRule(input: CalculationInput, rule: RuleDefinition): CalculationResult`。
- Produces `simulateRule(receipts, rule): SimulationResult`。
- RuleDefinition 包含 `baseType`、`method`、`fixedAmountCents`、`rateBps`、`tiers`、`conditions`、`capCents`、`floorCents`、`effectiveFrom`。

- [ ] **Step 1: 写固定比例和超额累进阶梯的失败测试。**

```ts
it('calculates progressive tiers using confirmed receipt cents', () => {
  const rule = progressiveRule([{ upToCents: 300000, rateBps: 600 }, { upToCents: null, rateBps: 900 }]);
  expect(calculateRule({ confirmedReceiptCents: 500000 }, rule).amountCents).toBe(36000);
});
```

- [ ] **Step 2: 运行失败测试。**

Run: `npm test -- src/domain/payroll/rules.test.ts`

Expected: FAIL，`calculateRule` 未定义。

- [ ] **Step 3: 实现四种受控计算方式及版本状态机。**

```ts
export type RuleMethod = 'FIXED_AMOUNT' | 'FIXED_RATE' | 'FULL_TIER' | 'PROGRESSIVE_TIER';

export function calculateRule(input: CalculationInput, rule: RuleDefinition): CalculationResult {
  if (!matchesConditions(input, rule.conditions)) return { amountCents: 0, matched: false };
  const amountCents = calculateByMethod(input, rule);
  return { amountCents: clamp(amountCents, rule.floorCents, rule.capCents), matched: true };
}
```

规则版本状态固定为 `DRAFT → SIMULATED → PENDING_APPROVAL → ACTIVE → RETIRED`。只有 `ACTIVE` 且 `effectiveFrom <= receipt.confirmedAt` 的版本可用于新流水；ACTIVE 版本 API 不提供更新操作。

- [ ] **Step 4: 运行规则测试和模拟器测试。**

Run: `npm test -- src/domain/payroll/rules.test.ts src/domain/payroll/simulate.test.ts`

Expected: 全部通过，模拟结果包含个人与团队合计变化。

- [ ] **Step 5: 提交。**

```bash
git add src/domain/payroll src/server/rules.ts prisma/schema.prisma
git commit -m "feat: add versioned commission rule engine"
```

### Task 4: 线索、无效客资、申诉和运营提成

**Files:**

- Create: `src/server/leads.ts`
- Create: `src/app/api/leads/route.ts`
- Create: `src/app/api/leads/[id]/invalidations/route.ts`
- Create: `src/app/api/appeals/[id]/decision/route.ts`
- Test: `src/server/leads.test.ts`

**Interfaces:**

- Produces `submitInvalidation(actor, leadId, payload)` 与 `decideAppeal(actor, appealId, decision)`。
- `InvalidationPayload` 必须有 `reason`、`contactCheckResult` 和非空 `touches`。

- [ ] **Step 1: 写无效客资校验的失败测试。**

```ts
it('rejects an invalidation without a contact check and touch record', async () => {
  await expect(submitInvalidation(salesActor, 'lead-1', { reason: 'EMPTY_NUMBER', contactCheckResult: '', touches: [] }))
    .rejects.toThrow('INVALID_INVALIDATION_EVIDENCE');
});
```

- [ ] **Step 2: 运行失败测试。**

Run: `npm test -- src/server/leads.test.ts`

Expected: FAIL，`submitInvalidation` 未定义。

- [ ] **Step 3: 实现无效证据、运营申诉、主管裁决及有效线索流水。**

主管裁决有效时，将线索置为 `VALID_CONFIRMED`，按当前运营有效线索规则创建待结算流水；裁决无效时取消已有待结算流水。每一个状态变更写审计日志。

- [ ] **Step 4: 运行测试。**

Run: `npm test -- src/server/leads.test.ts`

Expected: 有效、无效、申诉和裁决路径均通过。

- [ ] **Step 5: 提交。**

```bash
git add src/server/leads.ts src/app/api/leads src/app/api/appeals src/server/leads.test.ts prisma/schema.prisma
git commit -m "feat: add lead invalidation and appeals"
```

### Task 5: 回款、退款与不可变提成流水

**Files:**

- Create: `src/domain/payroll/ledger.ts`
- Create: `src/server/receipts.ts`
- Create: `src/app/api/receipts/route.ts`
- Create: `src/app/api/refunds/route.ts`
- Test: `src/domain/payroll/ledger.test.ts`
- Test: `src/server/receipts.test.ts`

**Interfaces:**

- Produces `createCommissionEntries(receipt, activeRules)` 和 `reverseForRefund(refund, ledgers)`。
- Each returned entry has a signed `amountCents`, immutable `snapshotJson`, `sourceReceiptId` or `sourceRefundId`.

- [ ] **Step 1: 写退款冲正失败测试。**

```ts
it('creates negative entries using original beneficiaries and split ratios', () => {
  const reversal = reverseForRefund({ amountCents: 100000 }, [
    { beneficiaryId: 'a', amountCents: 6000, paid: true },
    { beneficiaryId: 'b', amountCents: 4000, paid: true },
  ]);
  expect(reversal.map((entry) => entry.amountCents)).toEqual([-6000, -4000]);
});
```

- [ ] **Step 2: 运行失败测试。**

Run: `npm test -- src/domain/payroll/ledger.test.ts`

Expected: FAIL，`reverseForRefund` 未定义。

- [ ] **Step 3: 实现到账确认、按生效规则建流水和退款处理。**

确认到账在一个数据库事务内保存 Receipt、查找适用 ACTIVE 规则、保存每笔 CommissionLedger 和审计日志。退款在同一事务内取消所有未支付关联流水，对已支付流水建立相同受益人/金额比例的负向流水，并将订单标记为 `REFUNDED`，阻止新流水产生。

- [ ] **Step 4: 运行测试。**

Run: `npm test -- src/domain/payroll/ledger.test.ts src/server/receipts.test.ts`

Expected: 部分退款、全额退款、待发取消与已发冲正均通过。

- [ ] **Step 5: 提交。**

```bash
git add src/domain/payroll/ledger.ts src/server/receipts.ts src/app/api/receipts src/app/api/refunds src/**/*.test.ts
git commit -m "feat: add receipt ledger and refund reversals"
```

### Task 6: 代运营交接、离职与技术分配审批

**Files:**

- Create: `src/server/transfers.ts`
- Create: `src/server/technical-allocations.ts`
- Create: `src/app/api/transfers/route.ts`
- Create: `src/app/api/technical-allocations/route.ts`
- Test: `src/server/transfers.test.ts`
- Test: `src/server/technical-allocations.test.ts`

**Interfaces:**

- Produces `approveTransfer(actor, transferId)` 与 `submitTechnicalAllocation(actor, orderId, allocations)`。
- Transfer creates a recipient rule override valid from approval date through `contract.endDate`.

- [ ] **Step 1: 写交接证明和技术权重的失败测试。**

```ts
it('does not approve a transfer until all three handover confirmations exist', async () => {
  await expect(approveTransfer(manager, 'transfer-without-docs')).rejects.toThrow('HANDOVER_INCOMPLETE');
});

it('rejects allocations whose weights are not 100 percent', async () => {
  await expect(submitTechnicalAllocation(manager, 'software-order', [{ userId: 'tech-a', weightBps: 9000 }]))
    .rejects.toThrow('WEIGHTS_MUST_EQUAL_10000');
});
```

- [ ] **Step 2: 运行失败测试。**

Run: `npm test -- src/server/transfers.test.ts src/server/technical-allocations.test.ts`

Expected: FAIL，对应服务尚不存在。

- [ ] **Step 3: 实现交接与技术分配版本。**

交接仅接受代运营订单，三项确认和审批齐备后，为一个合同周期创建 50/50 受益版本。技术分配单保存主管提报、每位成员确认和 HR/财务审批状态；新版本只服务于生效日之后的确认回款。离职员工的账号状态为 DISABLED，并不再进入未来技术分配。

- [ ] **Step 4: 运行测试。**

Run: `npm test -- src/server/transfers.test.ts src/server/technical-allocations.test.ts`

Expected: 交接、期限、离职、权重和审批路径均通过。

- [ ] **Step 5: 提交。**

```bash
git add src/server/transfers.ts src/server/technical-allocations.ts src/app/api/transfers src/app/api/technical-allocations src/server/*.test.ts
git commit -m "feat: add transfer and technical allocation workflows"
```

### Task 7: 工资核算批次、工资单与审批

**Files:**

- Create: `src/server/payroll-runs.ts`
- Create: `src/app/api/payroll-runs/route.ts`
- Create: `src/app/api/payroll-runs/[id]/approve/route.ts`
- Test: `src/server/payroll-runs.test.ts`

**Interfaces:**

- Produces `createPayrollRun(month: string)`、`approvePayrollRun(actor, runId)`、`getPayslip(actor, userId, month)`。
- Final approval makes linked ledgers `PAID` and payslips immutable.

- [ ] **Step 1: 写终审不可编辑的失败测试。**

```ts
it('locks a payslip after owner final approval', async () => {
  const run = await createAndFinalApproveRun('2026-07');
  await expect(addPayslipAdjustment(run.id, 'sales-a', 100)).rejects.toThrow('PAYSLIP_LOCKED');
});
```

- [ ] **Step 2: 运行失败测试。**

Run: `npm test -- src/server/payroll-runs.test.ts`

Expected: FAIL，核算服务尚不存在。

- [ ] **Step 3: 实现按月汇总、三段审批和锁定。**

核算批次只选取该月可结算且未被其他批次引用的流水。主管复核、HR/财务核算、老板终审三阶段按顺序推进；终审事务中创建不可改写工资单、标记关联正向和负向流水为 PAID，并写审计日志。

- [ ] **Step 4: 运行测试。**

Run: `npm test -- src/server/payroll-runs.test.ts`

Expected: 流水汇总、负向抵扣、越权审批和终审锁定均通过。

- [ ] **Step 5: 提交。**

```bash
git add src/server/payroll-runs.ts src/app/api/payroll-runs src/server/payroll-runs.test.ts
git commit -m "feat: add payroll runs and approvals"
```

### Task 8: 复刻原型的应用页面与端到端验收

**Files:**

- Create: `src/app/layout.tsx`
- Create: `src/app/login/page.tsx`
- Create: `src/app/(app)/layout.tsx`
- Create: `src/app/(app)/page.tsx`
- Create: `src/app/(app)/leads/page.tsx`
- Create: `src/app/(app)/rules/page.tsx`
- Create: `src/app/(app)/payroll/page.tsx`
- Create: `src/app/(app)/transfers/page.tsx`
- Create: `src/components/sidebar.tsx`
- Create: `src/components/status-badge.tsx`
- Create: `src/components/payslip-drawer.tsx`
- Create: `src/app/globals.css`
- Test: `src/components/status-badge.test.tsx`

**Interfaces:**

- Sidebar routes to dashboard, leads, rules, receipts, transfers, technical allocations and payroll.
- StatusBadge consumes `status` and returns Chinese label plus accessible text.

- [ ] **Step 1: 写状态徽标失败测试。**

```tsx
it('renders a readable refund reversal status', () => {
  render(<StatusBadge status="REVERSED" />);
  expect(screen.getByText('已冲正')).toBeInTheDocument();
});
```

- [ ] **Step 2: 运行失败测试。**

Run: `npm test -- src/components/status-badge.test.tsx`

Expected: FAIL，`StatusBadge` 尚不存在。

- [ ] **Step 3: 实现页面、表单与原型视觉令牌。**

使用 CSS 变量定义 `--brand: #1f6feb`、`--ink: #1f2937`、`--line: #e6eaf0`、深色侧栏和 14px 圆角卡片。登录页使用账号密码表单；仪表盘只显示薪酬相关 KPI；线索页包含无效证据与申诉表单；规则页包含版本、模拟与审批入口；工资页包含工资单下钻与终审状态；交接页包含三项确认清单。所有突变请求调用相应 API，成功与失败均显示可访问提示。

- [ ] **Step 4: 运行前端测试、生产构建和完整测试。**

Run: `npm test && npm run build`

Expected: 所有测试通过，Next.js production build 退出码为 0。

- [ ] **Step 5: 提交。**

```bash
git add src/app src/components src/app/globals.css
git commit -m "feat: add payroll CRM interface"
```

## 计划自检

- 规格中的七项验收标准分别由 Task 4、6、6、5、5、3、7 覆盖。
- 规则计算、退款、交接、技术权重与工资锁定均在实现前有失败测试。
- 计划未包含自由表达式、GEO、考勤、发票或银行自动对账。
- 所有跨模块金额字段均使用分，比例均使用基点。
