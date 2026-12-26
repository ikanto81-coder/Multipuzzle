# Composite Animal Puzzle Geometry

## Product modes

Multipuzzle supports two distinct internal-piece design modes. The outer silhouette is always selected independently.

### 1. Uniform internal style

A single internal geometry family partitions the entire selected outer silhouette. Examples:

- Cat outer silhouette + Organic / Amoeba.
- Cat outer silhouette + Organic / Coral.
- Cat outer silhouette + Maze.
- Cat outer silhouette + Dendrite.
- Cat outer silhouette + Voronoi.
- Cat outer silhouette + Handcrafted.

Every internal cut belongs to the same selected style family. The artwork is a separate visual layer and never changes the geometry.

### 2. Animal-figure composite

Recognizable animal silhouettes are actual cut pieces, not decorative overlays. The animal pieces are placed so their shapes and positions contribute to a larger composition. The remaining area is partitioned with a selected filler geometry:

- Organic / Amoeba or Organic / Coral.
- Voronoi.
- Maze.
- Dendrite.
- Handcrafted.

A composition may use one consistent filler style or explicit per-region style overrides. Any transition between different styles must be built as one shared geometric seam; two overlapping tessellations are not acceptable.

## Organic profiles

Organic is one geometry family with two approved initial profiles:

- **Amoeba:** smooth, rounded, flowing and asymmetrical boundaries.
- **Coral:** more irregular, branching-flow character with stronger S-shaped shared seams.

Both profiles use the same canonical shared-edge ownership model. A boundary is generated once and referenced in reverse by its neighboring piece. Profile choice must be deterministic for a fixed seed and parameter set.

## Geometry invariants

1. The outside silhouette is a closed, reviewed cut contour.
2. Each animal motif remains an independent, closed cut piece with a stable id.
3. Animal motifs must be connected and fully contained by the outer silhouette.
4. Animal motifs may not overlap one another.
5. Filler pieces are generated only inside the remaining uncovered region.
6. The union of animal motifs and filler pieces must cover the outer silhouette within the configured tolerance.
7. No filler may overlap a motif or another filler piece.
8. Every internal cut edge has exactly two owners; every external boundary edge belongs to the selected silhouette.
9. Shared edges are canonical and traversed in opposite directions by adjacent pieces.
10. Artwork is applied only after the geometry has passed validation.

## Composition sequence

1. Select the outer silhouette.
2. Choose Uniform internal style or Animal-figure composite.
3. For Uniform, select exactly one style profile.
4. For Animal-figure composite, select real animal motif assets and place them in the intended composition.
5. Select the filler style and any explicit region overrides.
6. Subtract the animal motifs from the silhouette to calculate the remaining area.
7. Generate filler cells from the selected style and clip them to the remaining area.
8. Validate connected pieces, full coverage, overlap, bounds and shared-edge ownership.
9. Review the visual reference and geometry preview.
10. Apply artwork and prepare exports.

## Current implementation scope

The repository now contains typed design modes, Organic profile selection (Amoeba / Coral), a uniform-style silhouette clipping pipeline connected to Puzzle Studio, and a composite partition builder that keeps animal motifs as separate cut pieces. Tests cover overlap, containment, coverage and canonical shared-edge ownership with opposite traversal checks. These are geometry-core foundations. A live reference gallery now shows Cat/Amoeba, Cat/Coral and the existing animal-motif composite/Voronoi example. A first Composite Animal Composer is now connected to the admin dashboard: it lets the user include/exclude prepared North American animal motifs and choose one filler style for the remaining silhouette. Per-motif drag/rotate/scale, mixed-style region transitions, a curated licensed animal library, stress fixtures for arbitrary concave/holed compositions and manufacturing certification remain outstanding.
