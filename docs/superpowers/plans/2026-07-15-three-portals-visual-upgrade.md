# Three Portals Visual Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver role-specific company, management, and employee portals while preserving all existing CRM business workflows.

**Architecture:** Add a role-portal utility and protected server-rendered portal pages to the existing Next.js App Router app. Query personal and aggregate data server-side through the current Prisma client, then apply one shared responsive application shell with token-driven styling and a client-side theme switcher.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Prisma/SQLite, Vitest, CSS.

## Global Constraints

- Do not alter current business-service behavior, API route semantics, database fields, or Chinese business copy.
- Preserve all existing feature routes and require server-side role validation for portal data.
- Support `html[data-theme="dark"]` and persist the selected theme locally.
- Use the supplied GEO CRM visual language: indigo brand, neutral enterprise surfaces, semantic state colors, 4px spacing rhythm, accessible focus styles.

---

### Task 1: Role portal policy and route guard

**Files:**
- Create: `src/lib/portal.ts`
- Create: `src/lib/portal.test.ts`
- Modify: `src/app/(app)/layout.tsx`

**Interfaces:**
- Produces `portalForRole(role: Role): '/company' | '/management' | '/employee'` and `canAccessPortal(role: Role, portal: Portal): boolean`.

- [ ] Write tests that map OWNER/HR to company, MANAGER to management, and SALES/OPERATIONS/TECH to employee; test access boundaries.
- [ ] Run `npm test -- src/lib/portal.test.ts` and confirm the missing-module failure.
- [ ] Implement the two pure helpers and retain existing authentication protection.
- [ ] Run `npm test -- src/lib/portal.test.ts` and confirm passing tests.

### Task 2: Data-safe portal queries and portal pages

**Files:**
- Create: `src/server/portal-data.ts`
- Create: `src/server/portal-data.test.ts`
- Create: `src/app/(app)/company/page.tsx`
- Create: `src/app/(app)/management/page.tsx`
- Create: `src/app/(app)/employee/page.tsx`
- Modify: `src/app/(app)/page.tsx`

**Interfaces:**
- Produces `getCompanySnapshot()`, `getManagementSnapshot()`, and `getEmployeeSnapshot(userId: string)`.
- `getEmployeeSnapshot` must query payslips, ledgers, owned leads and allocation membership using `userId` filters.

- [ ] Write a test for the employee query-shape helper that requires the actor ID in every personal-data filter.
- [ ] Run its Vitest file and confirm failure because the helper is absent.
- [ ] Implement snapshots and server-rendered portal cards/tables using existing Prisma models.
- [ ] Change `/` to redirect to the authenticated user’s default portal.
- [ ] Run portal tests and `npx tsc --noEmit`.

### Task 3: Shared portal shell, navigation, and theme toggle

**Files:**
- Create: `src/components/theme-toggle.tsx`
- Create: `src/components/portal-shell.tsx`
- Create: `src/components/portal-shell.test.tsx`
- Modify: `src/components/sidebar.tsx`
- Modify: `src/app/(app)/layout.tsx`
- Modify: `src/app/layout.tsx`

**Interfaces:**
- `ThemeToggle` applies `data-theme` to `document.documentElement` and persists `geo-crm-theme`.
- `PortalShell` takes `role` and current user identity, renders role-specific navigation, topbar and the application content.

- [ ] Write a rendering test that asserts company and employee navigation expose different primary links.
- [ ] Run it and confirm failure before components exist.
- [ ] Implement the shell, accessible theme button, and responsive navigation.
- [ ] Run component tests and type check.

### Task 4: Token-driven visual system and page polish

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/login/login.module.css`
- Modify: `src/components/status-badge.tsx`
- Modify: `src/components/*-workbench.tsx`

**Interfaces:**
- Existing class names remain valid; styles use CSS variables instead of legacy hard-coded colors.

- [ ] Add a test for stable status-badge semantic classes if it is not already covered.
- [ ] Replace global tokens with supplied light/dark values, and add input, button, card, table, empty-state, mobile, and focus states.
- [ ] Update portal and workbench views to use semantic visual classes without changing request handlers or form fields.
- [ ] Run all tests and type checks.

### Task 5: Build, protected-route checks, and design QA

**Files:**
- Create: `design-qa.md`

- [ ] Run `npm test -- --run` and `npx tsc --noEmit`.
- [ ] Stop the local dev process, run `npm run build`, then restart it on port 3000.
- [ ] Verify unauthenticated portal access redirects to login and authenticated admin access renders `/company`.
- [ ] Capture/compare the supplied visual reference and rendered app if browser capture is available; otherwise record the capture blocker in `design-qa.md` with `final result: blocked`.
