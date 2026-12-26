# Roadmap

## Phase 0 — repository foundation
- [x] Initialize repository and product rules.
- [x] Add React + TypeScript + Vite app shell.
- [x] Add deterministic polygon partition prototype.
- [x] Add image upload, style selection, preview, SVG/JSON export scaffold.
- [x] Add automated geometry tests and CI (15 suites, 97 tests at the last verified checkpoint; count may change as tests grow).

## Phase 1 — geometry correctness
- [x] Store each shared boundary once and reference it from both adjacent pieces for the current polygon preview engines.
- [x] Build canonical edge ownership and reciprocal neighbor topology checks.
- [ ] Verify no gaps, overlaps, disconnected pieces, or invalid outlines.
- [ ] Add deterministic visual regression fixtures.

## Phase 2 — distinct style engines
- [x] Voronoi: canonical shared-edge baseline with curved internal seams (preview scope).
- [x] Organic: relaxed cells with smooth shared boundaries (preview scope).
- [x] Organic subprofiles: Amoeba (smooth rounded flow) and Coral (stronger irregular S-curve flow), deterministic preview profiles.
- [x] Maze: independent orthogonal room partition and connected passage topology (preview scope; passage overlay is not a cut line).
- [x] Dendrite: recursive branching polygon partition (preview scope).
- [x] Handcrafted: independent jittered-cell field with controlled irregularity and curved shared seams (preview scope; not yet a curated library of hand-authored patterns).
- [x] Figural/Whimsy: deterministic reindeer outer silhouette with six animal-shaped motif pieces and Voronoi remainder fill; preview validation only, not manufacturing-certified.

## Phase 2.5 — composite animal design architecture
- [x] Separate Uniform internal style from Animal-figure composite design mode.
- [x] Add typed design specification with independent outer silhouette selection.
- [x] Add Organic subprofiles: Amoeba and Coral, with deterministic geometry selection.
- [x] Add a composite partition builder that preserves animal silhouettes as real individual cut pieces.
- [x] Clip filler geometry into the remaining silhouette area after animal motifs are placed.
- [x] Reject animal motifs that overlap, cross the outer silhouette or are disconnected.
- [x] Add tests for motif preservation, motif-overlap rejection and containment.
- [ ] Prove arbitrary piece-to-piece overlap and exact union coverage for every generated composite partition; current aggregate area check is not a sufficient proof.
- [x] Add uniform-style silhouette clipping so a custom animal outline can be filled by one selected internal style.
- [x] Keep canonical straight cell geometry for boolean clipping, applying smooth Organic seams only in the rendering path.
- [x] Connect the Amoeba / Coral selector and custom silhouette import flow to Puzzle Studio.
- [x] Include the clipped uniform silhouette geometry in JSON export.
- [ ] Add visual regression fixtures for Amoeba, Coral and mixed animal/filler compositions.
- [x] Add canonical shared-edge ownership and opposite-direction diagnostics for composite pieces.
- [ ] Promote shared-edge diagnostics to a strict topology/export gate after tolerance-safe matching is validated.
- [ ] Stress-test shared-edge validation on arbitrary concave and holed composite pieces.
- [x] Connect uniform-style silhouette selection and Organic subprofile selector to Puzzle Studio.
- [x] Add a live reference gallery for Cat/Amoeba, Cat/Coral and animal-motif composite/Voronoi examples.
- [x] Add a composite animal Composer for selecting prepared animal motifs and choosing a single filler style.
- [ ] Add drag/rotate/scale placement for each motif and explicit mixed-style region transitions.

## Phase 3 — fixed animal template library
- [x] Define the three-layer template concept: outer silhouette, inner geometry and artwork.
- [x] Define independent selection of outer silhouette and inner-piece animal category.
- [x] Define nine fixed animal categories.
- [x] Define thematic-fill, full-figure and user-upload artwork modes.
- [x] Define dimensioned, versioned template bundle metadata.
- [x] Implement the typed fixed-template bundle schema and validation gate; the persisted catalog registry still needs completion.
- [x] Define a composition model for placing multiple prepared templates on one shared board.
- [x] Add deterministic scale, rotation and translation transforms for reusable template geometry.
- [x] Add composition validation for complete coverage, gaps, overlaps and out-of-board pieces.
- [x] Create the first reindeer outer-silhouette SVG and two dimension-matched artwork options (thematic landscape and full-figure illustration).
- [x] Add the first fixed-template catalog entry and Figural UI preview selector.
- [x] Replace the temporary clipped Voronoi preview with six closed stylized animal-shaped inner pieces for the North American wildlife theme, plus deterministic filler geometry.
- [ ] Persist and review the six motif assets as a fixed, versioned, license-audited bundle; current composer output remains a generated preview.
- [ ] Validate the complete reindeer bundle for closed contours, coverage, overlaps, shared edges and artwork alignment.
- [x] Add a versioned, deterministic geometry snapshot schema with checksum validation, safe JSON import/export and a size limit.
- [x] Expose a figural-only versioned geometry snapshot export, gated by partition and shared-edge validation.
- [ ] Validate closed contours, coverage, overlaps, shared edges and artwork alignment.
- [ ] Curate and license-audit the V1 silhouette and artwork assets.
- [ ] Prepare the remaining fixed template bundles category by category.

## Phase 4 — product workflow
- [x] Browse the fixed catalog by independent outer-silhouette and inner-theme categories; only the reindeer preview bundle is currently populated.
- [x] Show six geometry-engine-generated inner-style previews (Amoeba, Coral, Voronoi, Maze, Dendrite, Handcrafted) in the catalog.
- [ ] Connect style cards to an actual design selection; machine-specific manufacturing profiles are outside the standalone product.
- [x] Add a multi-placement composer with transforms, overlap/bounds checks and SVG/JSON export for the current reindeer bundle.
- [ ] Populate distinct fixed templates across all nine categories and allow the composer to select different template types.
- [x] Select a compatible artwork option or upload a personal photo; scale and rotation controls are available.
- [x] Preview artwork clipped to the selected outer silhouette and partitioned by the animal-motif/filler geometry.
- [x] Export PNG, editable SVG and template/geometry JSON.
- [ ] Profile performance for larger piece counts.

## Phase 4.5 — standard silhouette and thematic group library
- [x] Add the permanent 19-shape standard silhouette catalog (geometric, organic, nature, vehicle and musical).
- [x] Connect standard silhouette selection to the standalone Puzzle Studio outer-boundary workflow.
- [x] Allow admin to create named thematic groups with one outer silhouette and multiple inner figure silhouettes.
- [x] Generate motif pieces plus filler geometry for an admin-defined group and export SVG/JSON previews.
- [x] Persist admin-created group manifests locally with JSON portability.
- [ ] Add responsive visual review and editing of saved groups and motif placements.
- [ ] Move group manifests and approved assets to authenticated server-side persistence.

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


## Current implementation notes

- The uploaded-silhouette workflow now has a separate image input, contour extraction, threshold controls, source-overlay review and explicit approve/reject actions. It supports alpha-based and border-connected flat-background extraction, including multiple loops; direct contour-node editing and complex-photo segmentation remain future work.
- Artwork scale and rotation are independent from the outer silhouette and inner cut geometry.
- The figure-library SVG intake uses a strict passive-element allowlist and records source/license metadata. The catalog admin is still a local prototype; server-side authorization and persistent uploads are not implemented.
- CI audits production dependencies and reports all advisories. The last audit found no high/critical production dependency issues, but the Vite/Vitest toolchain has been upgraded to Vite 6.4.6 and Vitest 5.1.2, the lockfile is refreshed, and the latest npm audit reports zero vulnerabilities across production and development dependencies.
- Versioned figural geometry snapshots include the outer silhouette and piece polygons, can be exported as JSON, and are checked for deterministic checksums, closed contours, connectivity and area consistency. This is an export/persistence format; the curated static geometry asset still needs to be generated, reviewed and committed to the template library.
- Per-piece artwork color segmentation is connected to uploaded artwork and generated piece masks in the editor. It samples the displayed crop/scale/rotation at reduced resolution and reports each piece palette; full-resolution print separations and physical color validation remain separate production work.\n- Handcrafted, Organic, Maze, Dendrite and Figural are preview engines, not manufacturing-certified cut styles. The reindeer generator now produces six stylized animal-shaped motifs plus Voronoi filler and audits coverage, motif overlap, connectivity and reciprocal shared edges. A persisted static bundle, complete artwork-alignment checks, populated licensed animal catalog and multi-template editor remain release blockers. Machine-specific kerf/bridge validation and per-piece paint-color budgets are outside the standalone Multipuzzle scope. The three-color-per-piece budget validator is implemented for assigned color metadata; automatic artwork color segmentation is still outstanding.


## Updated composite design decisions

- A single-style design selects one internal style for the entire outer silhouette (for example, cat + Dendrite or cat + Organic/Amoeba).
- A composite animal design uses animal silhouettes as actual cut pieces, then fills the remaining silhouette with a selected geometry family. Artwork remains independent and cannot create or modify cut geometry.
- Approved Organic profiles are Amoeba and Coral. They are selectable variants of the Organic family, not separate top-level geometry families.
- The first composite geometry core is implemented and unit-tested, but visual composition UI, curated animal assets, stress fixtures for arbitrary concave layouts and manufacturing validation remain outstanding.
