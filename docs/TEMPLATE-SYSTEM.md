# Fixed Template System

## Product model

A ready-to-use figural puzzle template is a fixed bundle of three coordinated layers:

1. **Outer silhouette:** the real, closed outside cut contour of the complete puzzle.
2. **Inner puzzle geometry:** the prebuilt piece boundaries that completely fill the outer silhouette.
3. **Visual artwork:** one or more images aligned to the silhouette, or a user-uploaded photo.

These layers are independently selectable at the catalog level but are packaged together only when their dimensions and geometry are validated as compatible.

## Independent choices

- Outer silhouette choice determines the overall puzzle shape (for example, reindeer).
- Inner geometry choice determines the motif/category represented by the puzzle pieces (for example, North American mountain animals).
- Artwork choice determines what image appears inside the silhouette.

This allows combinations such as:

**Reindeer outer silhouette + North American wildlife-shaped inner pieces + mountain-and-forest thematic artwork.**

The same silhouette may offer a second artwork option: a complete reindeer image prepared to the exact same silhouette mask and dimensions.

## Artwork modes

1. **Thematic fill:** a scene such as mountains, forest, ocean or sky is clipped to the outer silhouette.
2. **Full-figure artwork:** a complete animal image whose canvas, proportions, crop and mask are prepared to match the outer silhouette exactly.
3. **User upload:** the user's own photo is fitted and clipped using the selected template's stored mask and fit rules.

Artwork never creates or changes geometry.

## Fixed bundle contents

Every bundle stores:
- stable bundle ID and version;
- outer silhouette asset ID, SVG path, viewBox and dimensions;
- inner geometry asset ID, piece paths, piece count and adjacency/shared-edge data;
- artwork option IDs, source assets, mode and exact crop/fit transforms;
- canonical canvas dimensions and aspect ratio;
- minimum feature width, bridge width and piece-area constraints;
- validation status for contour validity, coverage, gaps, overlaps, connectivity, artwork alignment and asset licensing;
- provenance and license metadata for each silhouette and artwork asset.

## Catalog rules

- V1 contains nine animal categories: farm, forest, aquatic/marine, birds, African, Antarctic, North American mountain animals, insects/ground-dwelling/underground creatures, and dinosaurs.
- The same categories can supply outer silhouettes or inner-piece themes.
- Outer and inner categories are independent; they do not need to match.
- Only prebuilt, dimension-compatible and validated bundles are selectable.
- Users select a finished template and may upload a photo. They cannot create, edit or request AI-generated silhouettes in V1.
- New template authoring is an offline curation process. Once validated, the assets and manifest are stored and reused.

## Preparation sequence

1. Create and normalize an outer silhouette.
2. Prepare the inner puzzle partition to fill that exact silhouette.
3. Create thematic-fill and/or full-figure artwork options at the same canonical dimensions.
4. Validate geometry, topology, artwork fit and asset provenance/license.
5. Store the bundle manifest and assets in the fixed catalog.
6. Expose the bundle to the user only after all required validation passes.

## Example bundle

A reindeer bundle can contain:
- reindeer outer contour;
- inner geometry themed with North American mountain animals;
- mountain-and-forest scene clipped to the reindeer mask;
- optional full reindeer artwork aligned to the same mask;
- normalized dimensions and validated piece topology.

This example defines the intended structure. It is not a claim that the assets have already been produced.


## Current implementation checkpoint

The repository now contains the first reindeer outer-silhouette SVG, a mountain/forest thematic artwork SVG, a full-figure reindeer artwork SVG, a typed fixed-template catalog entry and a Figural preview workflow.

**Current geometry implementation:** the reindeer preview now uses six separate stylized North American animal motif pieces (mountain goat, bighorn sheep, grizzly bear, mountain lion, elk and lynx), with the remaining silhouette area filled by deterministic Voronoi pieces. The default preset uses a fixed seed and piece target; uploaded outer silhouettes are parsed separately and can be used with the same inner motif family. The generator checks area coverage, connected components, motif overlap and reciprocal shared-edge ownership.

**Release limitation:** the generated geometry is still a deterministic preview preset, not yet a persisted, hand-curated static bundle. It is not yet persisted as a reviewed static bundle, and its complete topology, artwork alignment and asset-license review remain outstanding. Machine-specific kerf/bridge checks and per-piece paint-color limits are outside the standalone Multipuzzle scope. The nine-category catalog is not populated with validated bundles. Keep the template marked preview-only until the standalone geometry, artwork, provenance and static-asset gates are complete.


## Multi-style template composition

Figural/Whimsy is one optional geometry family, not the product's required entry point. Users may start with a regular style such as Handcrafted, Voronoi or Maze and use its prepared template directly.

Prepared templates are reusable modules. A composition can place multiple template assets on one canonical board using scale, rotation and translation. The source template assets remain immutable; the composition stores references plus transforms. Each placed piece retains its source template ID and source piece index.

A composition is accepted only when the transformed piece set forms a valid partition of the target board: no uncovered area, no overlaps and no geometry outside the board. Style boundaries are not required to match; the composed output is a single shared cut layout. Artwork is applied only after geometry is finalized and never changes the cut lines.

The first implementation provides the typed composition model, deterministic transforms and area-based partition validation. It is a geometry foundation, not yet a user-facing drag-and-drop composition editor or a manufacturing certification.
