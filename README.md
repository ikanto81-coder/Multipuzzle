# Multipuzzle

A modular photo-to-puzzle studio. Uploaded or selected artwork is a visual layer only; puzzle geometry is prepared independently and never inferred from image contents.

## Puzzle styles
- Organic
- Maze
- Dendrite
- Handcrafted
- Voronoi
- Figural / Whimsy

## Fixed animal template system

Figural puzzles use three coordinated but independently selectable layers:

1. **Outer silhouette** — the actual outside cut contour of the complete puzzle (for example, a reindeer).
2. **Inner puzzle geometry** — a validated set of connected puzzle pieces that completely fills that silhouette (for example, North American wildlife-themed pieces).
3. **Visual artwork** — either a thematic image clipped to the silhouette (for example, a mountain-and-forest scene) or a full animal image prepared to match the silhouette's exact canvas, dimensions and mask.

The selected outer silhouette, inner geometry and artwork are stored as a dimension-matched, versioned template bundle. A bundle may offer compatible artwork alternatives. The user may instead upload a personal photo, which is clipped to the selected outer silhouette after geometry is finalized.

Outer silhouette category and inner-piece animal category are independent choices. For example, a reindeer-shaped puzzle may contain pieces shaped as North American animals.

### Animal categories
1. Farm animals
2. Forest animals
3. Aquatic and marine animals
4. Birds
5. African animals
6. Antarctic animals
7. Dinosaurs
8. North American mountain animals
9. Insects and ground-dwelling / underground creatures

All V1 templates are curated, fixed assets. Users select and use them; they do not create or edit new silhouettes in V1. AI-generated templates and user-authored shape creation are deferred to a later version.

See:
- [Fixed Template System](docs/TEMPLATE-SYSTEM.md)
- [Figural Shape Library](docs/FIGURAL-SHAPE-LIBRARY.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)

## Product rules
- Multipuzzle Studio has no per-piece three-color rule. That constraint belongs only to a separately scoped future combined application.
- Laser-machine file preparation and device-specific manufacturing rules are not part of this standalone product.
- Uploaded photos and selected artwork never affect geometry generation.
- Outer silhouette, inner geometry and artwork are separate assets joined by a fixed template manifest.
- The outer silhouette is a real closed cut contour, not a decorative illustration.
- Inner pieces must fill the silhouette without gaps or overlaps and share exact common boundaries.
- Templates are validated and stored before users can select them.

## Initial development scope
1. Canonical template manifest and fixed-template registry.
2. Dimensioned outer silhouette library.
3. Inner puzzle geometry and topology validation.
4. Artwork variants with matching mask, aspect ratio and crop metadata.
5. Browser template selection, photo upload and preview.
6. PNG, SVG and JSON export.

## Current prototype status

- Four independent preview engines are available for Organic, Maze, Dendrite and Handcrafted; Voronoi and legacy styles remain supported.
- The first reindeer figural preset generates six stylized North American animal-shaped pieces plus deterministic Voronoi filler, clipped to the outer silhouette.
- Uploaded outer silhouettes have a separate extraction/review flow; artwork upload, scale, rotation and PNG/SVG/JSON export are separate from cut geometry.
- Per-piece paint-color limits and laser/manufacturing preparation are intentionally excluded from the standalone Multipuzzle Studio. Optional future combined-app adapters are isolated under `src/integrations/future-combined/` and are not loaded by the Studio.
- Only the reindeer / North American wildlife preview bundle is populated. The other eight animal categories are taxonomy entries, not ready-made templates.
- The fixed-template bundle remains preview-only until its geometry is persisted as a reviewed versioned asset and its topology, artwork alignment and licenses are validated. The standalone product does not require laser-machine preflight or per-piece paint-color budgets. Different template types and server-side persistence remain separate catalog/backend work.
- CI runs `npm ci`, tests, production build and a full dependency audit; the latest verified audit reported zero vulnerabilities.

## Development
    npm install
    npm run dev
    npm run build
    npm test
