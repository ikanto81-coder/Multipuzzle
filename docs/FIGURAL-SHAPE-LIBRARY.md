# Figural Shape Library — Fixed Animal Template Specification

## Purpose

This library contains fixed, curated animal silhouettes and inner puzzle-piece geometry. It is independent of the user's photograph. A selected outer silhouette defines the real outside cut contour; a separately selected inner geometry set fills that contour with connected puzzle pieces.

The artwork is applied only after the geometry is finalized.

## V1 scope: nine animal categories

1. **Farm animals** — horse, cow, sheep, goat, pig, chicken, duck.
2. **Forest animals** — fox, wolf, deer, bear, rabbit, squirrel, hedgehog.
3. **Aquatic and marine animals** — whale, dolphin, shark, sea turtle, octopus, seahorse, jellyfish.
4. **Birds** — eagle, owl, raven, swan, penguin, flamingo, hummingbird.
5. **African animals** — elephant, giraffe, lion, zebra, rhinoceros, hippopotamus, meerkat.
6. **Antarctic animals** — emperor penguin, seal, orca, albatross.
7. **North American mountain animals** — reindeer/caribou, mountain goat, bighorn sheep, mountain lion, grizzly bear, lynx, elk.
8. **Insects and ground-dwelling / underground creatures** — butterfly, bee, ladybug, ant, dragonfly, spider, scorpion, earthworm, centipede, mole.
9. **Dinosaurs** — T. rex, triceratops, stegosaurus, brachiosaurus, ankylosaurus, velociraptor.

These are proposed starter families, not a claim that every listed asset already exists. V1 uses only a curated fixed selection; users cannot create or edit new silhouettes.

## Three coordinated template layers

### A. Outer silhouette

The outside contour of the complete puzzle. Examples include a reindeer, wolf, eagle, butterfly or dinosaur.

Requirements:
- One valid, closed, cut-ready outer contour.
- Normalized viewBox and canonical dimensions.
- Minimum feature/bridge width and minimum manufacturable detail.
- Stable ID and version.
- Preview and asset provenance.

### B. Inner puzzle geometry

The actual puzzle-piece boundaries inside the selected outer silhouette.

Requirements:
- Pieces completely fill the outer silhouette.
- No gaps, overlaps, invalid slivers or disconnected fragments.
- Every piece has a closed valid contour.
- Adjacent pieces reference the exact same shared boundary in opposite directions.
- Piece count, adjacency graph and validation report are stored.
- The inner piece theme is independent of the outer silhouette category.

Example: reindeer outer silhouette + North American mountain animals inner piece set.

### C. Visual artwork

Each template bundle may provide compatible artwork options:

1. **Thematic fill:** a mountain, forest, ocean or other scene clipped to the outer silhouette.
2. **Full-figure artwork:** a complete animal image prepared to match the outer silhouette's exact dimensions, aspect ratio, composition and mask.
3. **User photo:** the user's uploaded image, fitted and clipped to the selected outer silhouette.

The artwork is a visual layer only. It must not affect the piece boundaries.

## Template bundle manifest

Each selectable bundle is stored as a fixed, versioned manifest. Suggested structure:

    {
      "id": "na-mountain.reindeer.north-american-wildlife.v1",
      "version": 1,
      "category": "north-american-mountain-animals",
      "outerSilhouette": {
        "id": "animal.reindeer.outer.v1",
        "asset": "silhouettes/reindeer.svg",
        "viewBox": "0 0 1200 800"
      },
      "innerGeometry": {
        "id": "pieces.north-american-wildlife.v1",
        "asset": "geometry/north-american-wildlife.json",
        "pieceCount": 48
      },
      "dimensions": {
        "width": 1200,
        "height": 800,
        "aspectRatio": 1.5,
        "unit": "normalized"
      },
      "artworkOptions": [
        {
          "id": "art.mountain-forest.v1",
          "mode": "thematic-fill",
          "asset": "artwork/mountain-forest.webp",
          "fit": "cover"
        },
        {
          "id": "art.reindeer-full-figure.v1",
          "mode": "full-figure",
          "asset": "artwork/reindeer-full-figure.webp",
          "fit": "silhouette-aligned"
        }
      ],
      "validation": {
        "geometry": "pending",
        "coverage": "pending",
        "artworkFit": "pending"
      }
    }

This is an illustrative schema. Actual assets and validation statuses must be recorded only after they are created and tested.

## Compatibility and selection rules

- Outer silhouette, inner geometry theme and artwork are independent selection axes.
- Only dimensionally compatible, validated combinations are exposed as ready-to-use template bundles.
- A shared normalized coordinate system is used for the silhouette, inner pieces and artwork mask.
- Artwork variants must include their exact fit/crop transform; do not assume two images fit merely because their filenames or subject names match.
- A user upload uses the selected outer silhouette's mask and fit rules.
- The template registry stores a finite, curated catalog. No user-defined template builder or AI template generator is included in V1.

## Standard dimensions

Every template records:
- canonical viewBox, width and height;
- aspect ratio;
- normalized geometry coordinates;
- supported output size presets;
- minimum feature width and bridge width;
- minimum piece area;
- artwork mask and crop/fit transform.

All geometry and artwork variants in a bundle must resolve to the same canonical canvas dimensions.

## Geometry validation

A bundle cannot be marked selectable until:
1. The outer contour is closed, simple and valid.
2. Every inner piece has a closed, valid contour.
3. Every piece lies within the outer silhouette.
4. The union of pieces equals the outer silhouette within defined numeric tolerance.
5. No gaps or overlaps exist.
6. Shared boundaries match exactly and adjacency is connected as intended.
7. Minimum piece area and geometric quality constraints pass.
8. Artwork dimensions, mask and fit transform match the bundle.

## Asset and license policy

Before importing each silhouette or artwork asset, record:
- exact upstream source and file path;
- SPDX license and attribution requirements;
- commercial-use and modification permissions;
- whether it is suitable for a closed cut contour or only for visual artwork;
- any cleanup or transformation applied.

Do not import assets with unclear licensing. Silhouette licensing and artwork licensing must be tracked independently.

## V1 workflow

1. Curate the finite animal category catalog.
2. Prepare each outer silhouette as a normalized, cut-ready vector.
3. Prepare compatible inner puzzle geometry for the chosen theme.
4. Create thematic-fill and full-figure artwork variants at the bundle's canonical dimensions.
5. Validate geometry, coverage, topology and artwork fit.
6. Save the complete bundle manifest and assets in the fixed template library.
7. In the product, the user selects a ready bundle and optionally uploads a personal photo.

No dynamic shape authoring, AI-generated template creation or user editing of silhouette geometry is part of V1.


## Implementation checkpoint — 2026-12-25

- The catalog taxonomy defines all nine categories, but only the reindeer / North American wildlife preview bundle is populated.
- The reindeer preset uses a separate forest-category outer silhouette and North American mountain wildlife inner theme.
- The deterministic inner preview contains six stylized motif pieces (mountain goat, bighorn sheep, grizzly bear, mountain lion, elk and lynx) plus Voronoi remainder pieces. Its fixed app preset targets 72 pieces with seed 17.
- The generator audits area coverage, motif overlap, connected components and shared-edge ownership. It is still a preview generator; the complete geometry is not yet persisted as a versioned static JSON asset.
- Uploaded PNG/JPG/WebP outer silhouettes can be extracted, reviewed over the source image, adjusted through alpha/background thresholds and explicitly approved. Direct contour-node editing is not implemented.
- A typed bundle contract requires provenance, commercial-use permission and explicit geometry/artwork/license validation gates before a bundle can be marked selectable.
- The other eight categories remain unpopulated. The current reindeer bundle remains preview-only until artwork-fit, static asset persistence, topology and license review are complete. Machine-specific manufacturing and per-piece paint-color checks are outside the standalone product.
