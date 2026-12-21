# Page Transition Animations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every App Router page switch a visible enter/exit transition while preserving fixed-element anchoring and reduced-motion behavior.

**Architecture:** Wrap the existing remounting `template.tsx` in React 19.3's `ViewTransition` with a named `page-swap` transition. Add opacity/blur-only CSS for old/new snapshots and broaden the existing reduced-motion override to all view-transition pseudo-elements. Keep the current `.page-transition` CSS enter animation as a no-JS fallback.

**Tech Stack:** Next.js 16.5.1 App Router `template.tsx`, React 19.3.1 `ViewTransition`, CSS View Transitions API, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-21-apply-center-roles-and-transitions-design.md`

## Global Constraints

- Deploy only `root@5.175.245.13:/opt/phoenix-rp`; restart only `phoenix-rp.service`; never touch PM2 `site`/`bot`/`tunnel` or `phoenixrp.online`.
- Required checks before deploy: `npx tsc --noEmit`, `npx eslint --max-warnings=0`, `npm run test`, `npm run build`.
- Animations must be opacity/filter-only; do not reintroduce the removed horizontal page shift that blocked mobile tap targets.
- Preserve reduced-motion behavior and the existing theme view transition.
- Read `node_modules/next/dist/docs/app/guides/view-transitions.md` and `node_modules/next/dist/docs/app/api-reference/file-conventions/template.md` before coding, per `AGENTS.md`.
- Update `README.md`, `CHANGELOG.md`, and in-site docs when behavior changes.

## Review Focus

- Browser without `ViewTransition` support: must still show the existing `.page-transition` enter fade; pinned by the template test's class assertion.
- Reduced motion enabled: all view-transition animations must be off, not only `(root)`; pinned by the CSS review step.
- Client-side `<Link>` navigation: must animate because React treats navigations as transitions; pinned by manual smoke.
- Browser history navigation: does not trigger React view transitions by design; must not break navigation.
- Fixed chrome (header/mobile nav/context menu): must not shift horizontally; pinned by opacity/filter-only CSS and manual mobile smoke.

---

### Task 1: Named ViewTransition wrapper in the route template

**Files:**
- Modify: `src/app/template.tsx`
- Test: `src/app/__tests__/template.test.tsx`

**Interfaces:**
- Consumes: React 19.3.1 `ViewTransition` from `react`.
- Produces: default `Template({ children }: { children: ReactNode })` that wraps `<div className="page-transition">{children}</div>` in `<ViewTransition name="page-swap">`.

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Template from "@/app/template";

describe("Template", () => {
  it("keeps the page-enter wrapper inside the named page swap", () => {
    const { container } = render(<Template><p>Page body</p></Template>);
    expect(screen.getByText("Page body")).toBeInTheDocument();
    expect(container.querySelector(".page-transition")).not.toBeNull();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails if the wrapper is changed incorrectly**

Run: `npx vitest run src/app/__tests__/template.test.tsx`
Expected: PASS with current code, FAIL only after a careless wrapper removal; this test pins the fallback class and must stay green after adding `ViewTransition`.

- [ ] **Step 3: Implement the wrapper**

Modify `src/app/template.tsx` to:

```tsx
import type { ReactNode } from "react";
import { ViewTransition } from "react";

export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition name="page-swap">
      <div className="page-transition">{children}</div>
    </ViewTransition>
  );
}
```

Do not add `default="none"`; this is the route-level swap and should run on every App Router transition.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/app/__tests__/template.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/template.tsx src/app/__tests__/template.test.tsx
git commit -m "feat(ui): add named page swap transition"
```

---

### Task 2: Page-swap CSS and reduced-motion override

**Files:**
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: `ViewTransition name="page-swap"` from Task 1.
- Produces: CSS rules for `::view-transition-old(page-swap)` and `::view-transition-new(page-swap)`, plus broad reduced-motion disable.

- [ ] **Step 1: Add the transition CSS**

Immediately after the existing `@keyframes theme-fade-in` block, add:

```css
::view-transition-old(page-swap) {
  animation: 150ms ease-in both page-swap-out;
}

::view-transition-new(page-swap) {
  animation: 240ms ease-out 150ms both page-swap-in;
}

@keyframes page-swap-out {
  from { opacity: 1; filter: blur(0); }
  to { opacity: 0; filter: blur(2px); }
}

@keyframes page-swap-in {
  from { opacity: 0; filter: blur(2px); }
  to { opacity: 1; filter: blur(0); }
}
```

Keep `.page-transition { animation: page-enter 320ms ease-out; }` unchanged as the fallback.

- [ ] **Step 2: Broaden reduced motion**

In the existing `@media (prefers-reduced-motion: reduce)` block, replace the `(root)`-only rule with:

```css
::view-transition-group(*),
::view-transition-image-pair(*),
::view-transition-old(*),
::view-transition-new(*) {
  animation: none !important;
}
```

Keep the existing global `animation-duration: 0.01ms !important` and `transition-duration: 0.01ms !important`.

- [ ] **Step 3: Verify no transform-based page motion was added**

Run: `git diff -- src/app/globals.css | Select-String -Pattern "translate|transform|page-swap"`
Expected: only `page-swap` keyframe/rule lines appear; no `translate` or page-level `transform`.

- [ ] **Step 4: Commit**

```bash
git add src/app/globals.css
git commit -m "feat(ui): animate page swaps with reduced-motion coverage"
```

---

### Task 3: Documentation and manual motion smoke

**Files:**
- Modify: `README.md`
- Modify: `CHANGELOG.md`
- Modify: `src/components/DocsContent.tsx` (User guide and Developer docs views)

**Interfaces:**
- Consumes: completed transition implementation.
- Produces: user-facing note that page changes fade/blur in, with a reduced-motion note; developer note that `template.tsx` owns the named `page-swap` wrapper.

- [ ] **Step 1: Update docs**

Add a 2026-12-21 changelog entry for page-switch animations. In the User guide, say navigation now has a subtle fade/blur and respects reduced motion. In Developer docs, name `src/app/template.tsx`, the `page-swap` transition name, and the reduced-motion override in `globals.css`. In `README.md`, mention page transitions in key features.

- [ ] **Step 2: Run the required checks**

Run in order:
- `npx tsc --noEmit`
- `npx eslint --max-warnings=0`
- `npm run test`
- `npm run build`

Expected: all pass.

- [ ] **Step 3: Commit**

```bash
git add README.md CHANGELOG.md src/components/DocsContent.tsx
git commit -m "docs: document page transition animations"
```
