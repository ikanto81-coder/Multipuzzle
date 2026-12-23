# Roadmap

## Phase 0 — repository foundation
- [x] Initialize repository and product rules.
- [x] Add React + TypeScript + Vite app shell.
- [x] Add deterministic polygon partition prototype.
- [x] Add image upload, style selection, preview, SVG/JSON export.
- [ ] Add automated geometry tests and CI.

## Phase 1 — geometry correctness
- [ ] Store each shared boundary once and reference it from both adjacent pieces.
- [ ] Build neighbor graph and topology checks.
- [ ] Verify no gaps, overlaps, disconnected pieces, or invalid outlines.
- [ ] Add deterministic visual regression fixtures.

## Phase 2 — distinct style engines
- [ ] Voronoi: robust baseline partition.
- [ ] Organic: smooth, flowing shared boundaries.
- [ ] Maze: elongated interlocking paths and maze-like growth.
- [ ] Dendrite: branching growth fields.
- [ ] Handcrafted: controlled irregularity and curated patterns.
- [ ] Figural/Whimsy: independent silhouette-shaped pieces inserted into a complete partition; no photo matching.

## Phase 3 — product workflow
- [ ] Piece count, dimensions, density and difficulty controls.
- [ ] Interactive preview and regeneration.
- [ ] PNG export and editable SVG/JSON export.
- [ ] Performance profiling for larger piece counts.

## Acceptance criteria
- The source image never affects geometry generation.
- Every piece has a valid closed outline.
- The board is fully covered without gaps or overlaps.
- Adjacent pieces use exactly the same shared boundary in opposite directions.
- Repeating the same style/settings/seed produces the same result.
