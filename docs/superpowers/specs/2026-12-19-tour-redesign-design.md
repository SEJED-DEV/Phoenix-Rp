# Tour section redesign — short design

## Intent
The current “Take the tour” block reads as three generic cards. The owner wants it to feel like a cinematic preview of the city and to move visitors toward Discord and direct connect.

## Goals
- Keep all tour copy DB-driven from `site_settings` (`tour_kicker`, `tour_title`, `tour_subtitle`, `tour_items`).
- Add visible Discord and connect calls to action inside the tour section.
- Preserve reduced-motion behavior, full-screen hero, mobile layout, and existing theme animations.

## Non-goals
- No new page or route.
- No hardcoded tour copy in the component.
- No change to the hero, city, or join sections.

## Constraints
- Next.js App Router, CSS Modules, existing design tokens and `data-reveal` motion system.
- Public site data must come from `getSiteConfig()`; only legal footer structure is fixed.
- Must pass typecheck, lint, tests, and production build before deploy.

## Approaches considered
1. **Cinematic split-screen (chosen)** — left: sticky kicker/title/subtitle, numbered itinerary, CTA pair; right: tall visual panel using the existing banner image with layered overlays and connect code. Most visual impact and clearest next action; costs a larger CSS block.
2. Bold editorial cards — lower effort, but keeps the generic card feel the owner rejected.
3. Horizontal storyboard — attractive but adds horizontal scrolling complexity on mobile and more testing surface.

## Design
- Replace `styles.tourGrid` with a two-column `styles.tourLayout`.
- Left column: existing `data-reveal` header, an ordered list of `site.tourItems` rendered as `01/02/03` rows with title + description, then `Join the Discord` and `Connect to server` links plus the connect code.
- Right column: a tall `styles.tourVisual` card using `site.bannerUrl` as background, with a subtle gradient, a status chip (`site.serverStatusLabel`), and a floating `site.connectCode` chip. Decorative only; no new data source.
- On narrow screens, stack columns, keep the visual card above the itinerary, and make CTAs full width.
- Add a component test asserting the tour region contains Discord/connect links and the connect code.
- Update README, CHANGELOG, and in-site docs in the same change.
