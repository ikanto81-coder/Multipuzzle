# Roadmap

## Phase 0 — repository foundation
- [x] Initialize repository and product rules.
- [x] Add React + TypeScript + Vite app shell.
- [x] Add deterministic polygon partition prototype.
- [x] Add image upload, style selection, preview, SVG/JSON export scaffold.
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
- [ ] Figural/Whimsy: fixed outer silhouette with a validated complete inner partition.

## Phase 3 — fixed animal template library
- [x] Define the three-layer template concept: outer silhouette, inner geometry and artwork.
- [x] Define independent selection of outer silhouette and inner-piece animal category.
- [x] Define nine fixed animal categories.
- [x] Define thematic-fill, full-figure and user-upload artwork modes.
- [x] Define dimensioned, versioned template bundle metadata.
- [ ] Implement the fixed template manifest schema and registry.
- [x] Define a composition model for placing multiple prepared templates on one shared board.
- [x] Add deterministic scale, rotation and translation transforms for reusable template geometry.
- [x] Add composition validation for complete coverage, gaps, overlaps and out-of-board pieces.
- [x] Create the first reindeer outer-silhouette SVG and two dimension-matched artwork options (thematic landscape and full-figure illustration).
- [x] Add the first fixed-template catalog entry and Figural UI preview selector.
- [ ] Replace the temporary clipped Voronoi preview with real, closed animal-shaped inner-piece geometry for the North American wildlife theme.
- [ ] Validate the complete reindeer bundle for closed contours, coverage, overlaps, shared edges and artwork alignment.
- [ ] Validate closed contours, coverage, overlaps, shared edges and artwork alignment.
- [ ] Curate and license-audit the V1 silhouette and artwork assets.
- [ ] Prepare the remaining fixed template bundles category by category.

## Phase 4 — product workflow
- [ ] Browse fixed templates by style (Handcrafted, Voronoi, Maze, Figural) and motif/category.
- [ ] Let users combine multiple prepared templates into one puzzle composition.
- [ ] Select a compatible artwork option or upload a personal photo.
- [ ] Preview the image clipped to the selected outer silhouette and partitioned by inner pieces.
- [ ] Export PNG, editable SVG and template/geometry JSON.
- [ ] Profile performance for larger piece counts.

## Acceptance criteria
- The source image never affects geometry generation.
- Users can select a geometry style without choosing a Figural template.
- Multiple prepared templates can be placed and composed on one shared board, with complete coverage and no overlaps.
- Outer silhouette and inner-piece category can be selected independently.
- Every selectable template bundle has dimension-matched silhouette, geometry and artwork metadata.
- Every piece has a valid closed outline.
- The inner pieces fill the outer silhouette without gaps or overlaps.
- Adjacent pieces use exactly the same shared boundary in opposite directions.
- Artwork is clipped using the stored outer mask and fit transform.
- Repeating the same fixed template selection produces the same geometry.
- V1 contains curated fixed templates only; user-created and AI-generated templates are deferred.
