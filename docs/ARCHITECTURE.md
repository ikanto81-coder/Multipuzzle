# Multipuzzle Architecture

## Non-negotiable separation

- **Geometry layer:** creates or loads puzzle piece boundaries. It never inspects image pixels or identifies objects in an image.
- **Outer silhouette layer:** defines the real outside cut contour and the normalized coordinate space of a figural puzzle.
- **Inner piece layer:** contains the prevalidated piece boundaries and adjacency topology that fill the selected outer silhouette.
- **Artwork layer:** contains a built-in visual asset or user-uploaded image. It is clipped/masked only after geometry and template selection are complete.
- **Export layer:** exports the same canonical geometry and artwork placement as SVG, JSON or raster output.

## Fixed template bundle

A figural template is a versioned bundle, not a single shape file. Its manifest references:

1. **outerSilhouette:** stable silhouette ID and closed SVG path.
2. **innerGeometry:** stable geometry ID, piece paths and shared-edge topology.
3. **artworkOptions:** one or more compatible visual assets and their display mode.
4. **dimensions:** canonical width, height, viewBox, aspect ratio and physical-size presets.
5. **maskAndFit:** silhouette mask reference, fit mode, crop/position metadata and normalized transform.
6. **validation:** geometry, coverage, connectivity and artwork-fit results.
7. **provenance:** source, author, license, attribution and version for every imported asset.

The registry stores references and metadata; it must not duplicate or silently regenerate the source geometry.

## Three independent selection axes

### 1. Outer silhouette
The user chooses the overall outside shape. Examples: reindeer, wolf, eagle, butterfly, dinosaur.

### 2. Inner puzzle theme / piece geometry
The user chooses the family of shapes used by the pieces inside the outline. This is independent of the outer silhouette. Example: a reindeer outer contour can be filled with North American mountain-animal piece shapes.

### 3. Visual artwork
Compatible artwork options are attached to the template bundle:

- **Thematic fill:** a landscape or scene (such as mountains and forest) clipped to the outer silhouette.
- **Full-figure artwork:** a complete animal image composed and cropped to the exact silhouette canvas and mask.
- **User photo:** a personal upload fitted and clipped to the selected outer silhouette.

Artwork is never analyzed to create, move, or alter puzzle boundaries.

## Animal catalog

V1 has nine fixed categories:

1. Farm animals
2. Forest animals
3. Aquatic and marine animals
4. Birds
5. African animals
6. Antarctic animals
7. North American mountain animals
8. Insects and ground-dwelling / underground creatures
9. Dinosaurs

The same category catalog can supply outer silhouettes, inner-piece themes, or both. A category selection in one layer does not force the same category in another.

## Geometry and validation pipeline

1. Select a fixed outer silhouette and its normalized coordinate system.
2. Load a compatible, prebuilt inner geometry set.
3. Validate that all piece contours are closed, valid and inside the outer domain.
4. Validate full coverage, no gaps, no overlaps, connectivity and shared-edge identity.
5. Load a compatible artwork option or user upload.
6. Apply the stored fit/crop transform and clip artwork to the outer mask.
7. Render preview and export.

For a new template, the geometry is prepared and validated offline before it enters the selectable library. V1 does not generate new animal silhouettes or user-defined figure templates at runtime.

## Internal-piece design modes

The design model has two mutually exclusive modes, independent of the selected outer silhouette:

- **Uniform style:** one internal geometry family partitions the complete silhouette. Supported selections include Organic/Amoeba, Organic/Coral, Voronoi, Maze, Dendrite and Handcrafted. A cat silhouette can therefore contain only Dendrite cuts, only Maze cuts, or another single selected style.
- **Animal-figure composite:** prepared animal silhouettes are independent real cut pieces. The remaining area is filled with one selected geometry family or explicit per-region style overrides. Animal motifs are not artwork overlays and may not overlap.

Organic has two approved initial profiles: **Amoeba** (smooth, rounded, flowing boundaries) and **Coral** (more irregular, branching-flow character with stronger S-shaped shared seams). The profile is selected under the Organic family.

The uniform-style silhouette pipeline now clips canonical straight cell domains to a reviewed outer contour and is connected to Puzzle Studio for supported styles. Organic subprofile selection is exposed in the Studio. The composite geometry core clips motifs to the outer domain, rejects disconnected/out-of-bounds/overlapping motifs, subtracts their union, clips filler candidates into the remainder and validates area conservation plus shared-edge ownership. The visual Composer controls for placing multiple animal motifs and assigning mixed filler regions, and stress fixtures for arbitrary concave/holed layouts, are still outstanding.

## Geometry engine layers
1. **Style adapters:** Organic, Maze, Dendrite, Handcrafted, Voronoi and Figural/Whimsy.
2. **Geometry core:** normalized coordinates, deterministic operations and polygon processing.
3. **Topology:** shared edges, piece adjacency and connected components.
4. **Validation:** closed paths, positive area, full coverage, overlap and connectivity checks.
5. **Renderer:** renders artwork clipped by the finalized geometry.
6. **Exporters:** SVG, JSON and raster output.

## Current prototype status

The repository contains an early deterministic polygon-partition prototype and a browser scaffold. The current implementation is not yet a production-ready fixed-template registry or manufacturing pipeline. The documentation describes the target architecture, not completed functionality.

## Deliberately excluded from V1
- Object detection or semantic analysis of uploaded images.
- Deriving puzzle geometry from objects in a photo.
- User-created or AI-generated animal silhouettes.
- Runtime generation of new curated animal template bundles.
- Laser-machine control, kerf compensation and physical production management.
