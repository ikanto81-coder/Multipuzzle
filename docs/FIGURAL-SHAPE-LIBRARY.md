# Figural Shape Library — Standard Specification

## Purpose

The Figural Shape Library is an independent source of recognizable puzzle-piece outlines. It is not driven by the uploaded photograph. A selected animal, object, plant, human, or abstract motif becomes a cut-shape candidate and is inserted into a valid complete puzzle partition.

The uploaded image remains a separate visual layer and is clipped by the final geometry.

## Top-level categories and starter families

### 1. Animals
- Mammals: cat, dog, fox, bear, rabbit, deer, elephant, whale.
- Birds: owl, bird-in-flight, penguin, flamingo, swan.
- Aquatic: fish, shark, turtle, octopus, seahorse, jellyfish.
- Insects: butterfly, bee, dragonfly, ladybug, beetle.
- Reptiles and amphibians: snake, lizard, frog, chameleon.
- Animal parts / tracks: paw, feather, wing, shell, footprint.

### 2. Objects
- Everyday: cup, teapot, key, lamp, chair, umbrella, clock.
- Tools: hammer, scissors, brush, wrench, pencil.
- Transport: bicycle, car, train, boat, airplane, rocket.
- Toys and games: kite, ball, teddy bear, spinning top, blocks.
- Symbols and accessories: crown, heart-lock, musical note, camera, book.

### 3. Plants
- Flowers: daisy, rose, tulip, sunflower, orchid.
- Leaves: oak, maple, fern, monstera, palm.
- Trees: pine, oak, willow, bonsai, fruit tree.
- Fruits and vegetables: apple, pear, citrus, strawberry, pumpkin, mushroom.
- Botanical structures: branch, vine, seed pod, cactus, sprout.

### 4. Abstract
- Geometric: starburst, spiral, wave, knot, ring, polygon cluster.
- Organic: blob, amoeba, flowing ribbon, droplet, cellular form.
- Fractal / branching: coral, dendritic branch, recursive leaf, radial burst.
- Symbolic: infinity, labyrinth mark, orbit, sun, moon.
- Parametric: lissajous loop, Voronoi cell motif, curve lattice.

### 5. Humans
- Full-body poses: standing, walking, running, sitting, dancing, jumping.
- Activities: cycling, swimming, playing music, reading, painting, sports poses.
- Silhouette styles: profile, front, back, paired figures, group silhouette.
- Body / gesture motifs: hand, face profile, head-and-shoulders, hand gesture.
- Character archetypes: explorer, musician, athlete, worker, fantasy character.

These are initial catalog families, not a promise that every listed shape is already included as an asset.

## Template families

Every category should support a shared set of template families:

1. **Classic silhouette** — immediately recognizable outer contour.
2. **Minimal silhouette** — reduced contour with fewer narrow details.
3. **Rounded / soft** — softened corners and smooth Bézier transitions.
4. **Detailed contour** — more distinctive anatomy or object features.
5. **Geometric stylization** — figure reconstructed from controlled primitives.
6. **Organic stylization** — flowing, asymmetric contour.
7. **Segmented silhouette** — optional internal regions, but still one outer puzzle-piece boundary unless explicitly configured otherwise.
8. **Parametric variant** — adjustable proportions, pose, rotation, scale and detail level.

A shape can have multiple template variants. Do not create a separate algorithm for every animal or object; use category-specific templates plus reusable geometry operations.

## Canonical shape template schema

Each template is stored as normalized vector geometry in a unit coordinate space.

Required fields:
- `id`: stable identifier, e.g. `animal.fox.classic.v1`
- `category`: `animal | object | plant | abstract | human`
- `family`: subcategory such as `mammal`, `flower`, `tool`, `pose`
- `name`: display name
- `variant`: `classic | minimal | rounded | detailed | geometric | organic | segmented | parametric`
- `viewBox`: normalized coordinate bounds
- `outline`: closed SVG path or equivalent canonical path commands
- `anchor`: semantic placement anchor (center by default)
- `parameters`: allowed safe adjustments such as scale, aspect ratio, rotation, smoothing and detail level
- `constraints`: minimum feature width, minimum neck/bridge width, minimum area, maximum curvature and minimum separation
- `metadata`: tags, source, author, license, attribution and version

Optional fields:
- `holes`: interior cutouts, only if supported by the selected output format
- `landmarks`: named points used for controlled deformation
- `preview`: thumbnail reference
- `variants`: related template IDs

## Geometry rules

1. A figure outline must be a real closed cut contour, not a decorative drawing over a normal puzzle piece.
2. Figure pieces must be integrated into the complete board partition; surrounding regions must fill the remaining domain.
3. Shared boundaries are stored once and referenced by adjacent pieces in opposite directions.
4. Reject or simplify fragile features below configured minimum width.
5. Reject self-intersections, zero-area paths, open contours and invalid topology.
6. Maintain a recognizability score separately from geometric validity.
7. Every generated result must be deterministic for the same template, parameters and seed.
8. The image layer is applied only after geometry is finalized; image pixels must never influence template selection or placement.

## Template acquisition policy

Prefer reusable parametric templates or assets with explicit permissive licenses. Before importing any asset, record:
- exact upstream repository and file path;
- SPDX license and any attribution/share-alike obligations;
- whether commercial use and modification are allowed;
- whether the asset is an actual silhouette suitable for a closed cut contour;
- any required transformation or cleanup.

Do not copy assets from repositories with unclear licensing. Do not assume an illustration SVG is cut-ready: simplify it, normalize it, validate its outline, and record provenance.

## Initial implementation strategy

1. Implement the canonical schema and template registry.
2. Add a small curated starter set across all five categories.
3. Build import/normalization and SVG path validation.
4. Add template variants through parameterized transforms and controlled Bézier deformation.
5. Integrate figure outlines into the geometry core and fill the remaining board with the selected base style (Organic, Maze, Dendrite, Handcrafted or Voronoi).
6. Add a browser catalog with category, family, variant and difficulty filters.

## Candidate open-source references to evaluate

These are research candidates, not approved dependencies or imported assets:

- Grida Standard Library: https://github.com/gridaco/library — CC0 asset catalog; inspect individual shape/illustration suitability.
- Kitbitz assets: https://github.com/CaptExcellent/kits-library-assets — CC0 illustrated kits; illustrations may need conversion to cut-safe silhouettes.
- Animal Icons: https://github.com/jonnymccullagh/animal_icons — animal SVG source; reported share-alike/copyleft obligation means review exact license before reuse.
- Patterin: https://github.com/neurofuzzy/patterin — procedural 2D vector geometry, patterns and tessellations; useful for abstract and generative families.
- expressive-shapes: https://github.com/amansxcalibur/expressive-shapes — 30+ parametric shape presets and Bézier morphing; GPL-3.0, so evaluate compatibility before adoption.
- Geomerative: https://github.com/rikrd/geomerative — SVG/font contour extraction and geometry reference; GPL-3.0 and Processing-oriented.

No candidate should be adopted solely because it contains SVG files. License compatibility, cut-contour quality and topology integration must be verified first.
