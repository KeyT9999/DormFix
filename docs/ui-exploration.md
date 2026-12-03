# Lab 06 – UI Exploration, Design System & Accessibility Audit (M2)

## 1. Two UI Options Explored (Part A)
Prompt used for the key screen (**DormFix Maintenance Requests Board**):
> Design the "Maintenance Requests Board" screen for DormFix, a web app for Vietnamese university dorm residents (blocks A–H) and maintenance staff. Users need to: (1) sign in and submit a room repair ticket with AI-assisted category/priority suggestion, (2) filter/search tickets by room or status, (3) edit, delete, or view technician notes. Sample data: `"Máy lạnh phòng A-304 bị chảy nước"`, `"Hỏng bóng đèn bàn học B-205"`, `"Mất Wi-Fi khu C-102"`. Style: clean, friendly, mobile-first (`375 px`), high contrast, 1 primary blue + 1 teal accent.

| Aspect | Option A – Dense Data Table + Modal Form | Option B – Split-Pane Cards + Inline Form + KPI Strip *(Chosen)* |
|--------|------------------------------------------|-------------------------------------------------------------------|
| Mobile (`375 px`) usability | Horizontal table scroll hides status/action buttons | Stacks cleanly into 1 column with zero horizontal scroll |
| Speed to report an issue | Requires opening a modal first | Form is immediately visible above/beside the feed |
| Room & urgency visibility | Buried inside uniform table cells | Room badge, priority pill, and status pill stand out at a glance |
| Decision | Rejected for mobile dorm users | **Selected & integrated** into `client/src/` using real Express/Prisma APIs |

## 2. Mini Design System (`client/src/styles/tokens.css`)
- **Primary colour:** `--color-primary: #1d4ed8` (hover `#1e40af`, soft `#eff6ff`)
- **Accent colour:** `--color-accent: #0f766e` (soft `#f0fdfa`)
- **Neutral greys:** `--neutral-50` through `--neutral-900` (WCAG AA text contrast ≥ 4.5:1)
- **Typography scale:** 2 heading sizes (`--font-size-h1: 1.75rem`, `--font-size-h2: 1.0625rem`) + 1 body size (`--font-size-body: 0.9375rem`)
- **Spacing scale:** `--space-1` (`4px`) to `--space-8` (`36px`)

## 3. Accessibility & Responsive Audit (Top 5 Fixes Applied)
1. **Skip-to-content navigation:** Added a keyboard-accessible `.skip-link` in `RequestsPage.tsx` jumping directly to `#main-content`.
2. **Visible keyboard focus rings (`:focus-visible`):** Added consistent `--shadow-focus` focus indicators on every button, tab, select, input, and link.
3. **WCAG AA text contrast:** Darkened muted secondary text from `#586577` to `--neutral-600: #475569` and danger/high priority badges (`#b91c1c`, `#9a3412`) for ≥ 4.5:1 contrast.
4. **Semantic landmarks & KPI definitions:** Upgraded header stats from raw `<span>` chips to a semantic `<dl>` (`DashboardHero.tsx`) with `aria-label="Request status summary"`, and ensured every input/select has an explicit `<label>` or `aria-label`.
5. **Verified `375 px` mobile layout (iPhone SE):** Added a dedicated Playwright responsive E2E test (`e2e/responsive-a11y.spec.ts`) asserting zero horizontal overflow (`scrollWidth <= clientWidth`) and keyboard Tab reachability at `375 × 667`.
