# GEO CRM 三门户视觉 QA

## Comparison target

- Source visual truth: `D:\workbuddy\2026-07-14-15-14-21\GEO-CRM美化设计预览.html`
- Intended viewport: desktop application shell, light theme.
- Implementation routes: `/company`, `/management`, `/employee`.

## Capture status

The in-app Browser runtime could not be initialized in this desktop session: `Cannot redefine property: process`. The browser integration therefore could not capture either the supplied HTML preview or the rendered local application. This report does not substitute HTTP status checks or build output for visual comparison.

## Implemented comparison points

- Fonts and typography: uses PingFang SC / Microsoft YaHei / Noto Sans SC system fallbacks, a clear dashboard heading hierarchy, and tabular numbers through `.num`.
- Spacing and layout rhythm: uses a 4px token scale, 248px sidebar, 64px glass-effect top bar, 12–20px radii, and responsive single-column breakpoints.
- Colors and visual tokens: maps the supplied indigo, purple accent, semantic success/warning/danger colors, and complete dark-theme token set.
- Image and asset fidelity: no image assets are required by the supplied enterprise SaaS reference; the implementation uses standard layout and semantic controls.
- Copy and content: business fields, routes, and CRM workflow copy are preserved; the new portals only add role context labels and personal-data framing.

## Primary interactions checked without visual capture

- Build completed successfully using `npm run build`.
- Anonymous request to `/company` redirected to the login page.
- Authenticated OWNER request to `/` reached the company portal.
- Authenticated OWNER request to `/company` rendered the company dashboard heading.

## Findings

- [P1] Visual capture unavailable.
  Location: in-app browser integration.
  Evidence: Browser runtime initialization fails before a tab can be captured.
  Impact: pixel-level comparison of the source preview, responsive layout, and dark theme cannot be certified in this session.
  Fix: restore the in-app Browser runtime, then capture the source preview and local `/company` at the same desktop viewport, compare them, and resolve any P1/P2 mismatches.

## Implementation Checklist

- [x] Three role-specific portals and navigation.
- [x] Server-side personal-data query filters for employee views.
- [x] Light/dark design tokens and persisted theme selection.
- [x] Responsive shell, forms, tables, badges, focus states, and login refresh.
- [x] Unit tests, type checks, production build, and protected-route verification.
- [ ] Browser-rendered source/implementation visual comparison.

## Final result

final result: blocked
