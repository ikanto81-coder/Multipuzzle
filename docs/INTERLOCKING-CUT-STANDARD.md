# Multipuzzle – Standard Internal Cut Geometry Library

## Product decision

The first priority is a reusable library of **interlocking internal cut patterns**. Figure artwork and outer silhouettes are separate systems. A cut pattern must remain valid when clipped to a supported outer silhouette.

## Geometry families

| Family | Key | Intended geometry |
|---|---|---|
| Classic Jigsaw | classic | Four-sided cells with complementary rounded tabs and sockets |
| Angular / Zigzag | angular | Complementary stepped or angular shared boundaries |
| Grid / Square | grid | Rectangular or square cells with straight shared cuts |
| Organic | organic | Smooth, irregular, flowing shared boundaries |
| Maze | maze | Long, winding, interlocking paths; not merely noisy Voronoi |
| Voronoi | voronoi | Irregular polygonal cells with shared straight or softened edges |
| Handcrafted | handcrafted | Controlled variation in tab, neck, curve and piece silhouette |
| Figural / Whimsy | figural | Recognizable motif-shaped pieces integrated into a complete partition |
| Dendrite | dendrite | Branching, crystal-growth-inspired shared boundaries |
| Radial | radial | Concentric/radial sectors with interlocking boundaries where required |

## Non-negotiable topology rules

1. Every internal boundary is one canonical edge shared by exactly two neighboring pieces.
2. No independently generated duplicate edges: both sides must use the same coordinates and reverse traversal.
3. The union of all pieces must equal the board/silhouette; gaps, overlaps and spill are rejected.
4. Outer silhouette clipping must not alter the internal pattern's topology unpredictably. Boundary pieces are trimmed only at the outer boundary.
5. A style is not considered implemented because its label exists. Each style needs its own generator, deterministic fixtures, visual samples and validation tests.
6. A style can be mixed with another only through an explicit transition seam. The seam is a shared boundary graph; it cannot be a visual overlay or two overlapping tessellations.
7. Piece minimum/maximum area, narrow neck width, minimum feature radius and minimum paintable area are checked after clipping and merging.
8. Exported geometry is not described as laser-ready until kerf, material, minimum radius and machine constraints have been verified.

## Compatibility model

- **Compatible by default:** Grid ↔ Classic, Grid ↔ Angular, Classic ↔ Handcrafted.
- **Compatible with transition adapter:** Voronoi ↔ Organic, Voronoi ↔ Figural, Organic ↔ Handcrafted, Maze ↔ Organic.
- **Specialized transition required:** Maze ↔ Classic, Dendrite ↔ Grid, Radial ↔ non-radial families.
- These are product design targets, not claims that the current generator already supports these joins.

A transition adapter must construct one shared seam and subdivide both sides from that seam. It must preserve a valid planar partition and minimum manufacturable feature sizes.

## Standard template dimensions and presets

The library should be parameterized by board size and target piece count, not tied to a single SVG. Initial preview presets:
- Beginner: 12–30 pieces, large piece area, low contour complexity.
- Standard: 40–120 pieces, medium variation.
- Advanced: 150–300 pieces, higher contour complexity.
- Collector: lower count with handcrafted/figural motif pieces.

The presets are starting points only. Physical dimensions are evaluated after the user selects the real board size.

## Implementation sequence

1. Build canonical shared-edge graph and classic grid generator.
2. Add Grid and Angular generators.
3. Add Organic and Handcrafted generators.
4. Add Voronoi with shared-edge smoothing.
5. Add Figural motif insertion and remainder fill.
6. Add Maze and Dendrite as dedicated growth/flow generators.
7. Add radial patterns and transition adapters.
8. Add silhouette clipping, piece-size constraints, SVG/HPGL export and manufacturing checks.

## Current status

- The shared-edge cut engine implements Grid, Angular, Classic, Organic-style grid seams and Handcrafted-style grid seams over a rectangular adjacency graph. The Organic and Handcrafted grid modes are still variations of rectangular adjacency, not independent irregular tessellations.
- Voronoi cells are converted into a canonical edge graph. Internal Voronoi boundaries are represented once and rendered as shared cubic curves; the board perimeter remains uncurved.
- The cut validator checks reciprocal edge use, owner metadata consistency, duplicate edge IDs, non-finite coordinates and incomplete curve definitions. Tests also check that organic curve control points remain within the board.
- A new independent cut-engine module now provides four separate preview generators: Organic uses a staggered seed field with centroidal relaxation; Maze uses an orthogonal room partition with deterministic irregular row/column boundaries; Dendrite uses recursive branching polygon splits; Handcrafted uses a jittered seed field with controlled irregularity and its own curved shared seams. Their outputs are converted to a canonical shared-edge graph, including T-junction subdivision so long edges are split wherever neighboring polygons introduce a vertex.
- These three generators are connected to the Puzzle Studio shared-edge selector and the administrator's geometry test center. The legacy `generatePuzzle` function remains unchanged and still produces Voronoi-like cells for its legacy styles.
- Organic exposes two deterministic preview profiles: **Amoeba** uses a more relaxed seed field and smooth rounded shared seams; **Coral** uses a less-relaxed, warped seed field and stronger S-shaped shared seams. Both retain the canonical shared-edge graph. These are approved visual profiles, not yet a curated hand-authored pattern library or manufacturing-certified geometry.
- The independent-engine tests cover deterministic output, distinct geometry output, reciprocal edge ownership, board bounds and stress fixtures across multiple piece counts/seeds. Area coverage and convex-piece overlap are checked by the current preview validator, but exact polygon-union proof for arbitrary concave/curved outputs and SVG-rendered fixture review are still required before claiming geometric correctness.
- Figural motif insertion, silhouette clipping with topology preservation, transition adapters, kerf compensation and machine-specific manufacturing validation remain future work.
- Figural motif insertion, silhouette clipping with topology preservation, true irregular Organic tessellation, transition adapters, kerf compensation and machine-specific manufacturing validation remain future work.

A style must not be described as production-ready or laser-ready until its own geometry, visual fixtures, coverage/overlap validation and manufacturing constraints have been verified.


## Manufacturing preflight additions

- Minimum piece width is measured using convex-hull caliper widths, so narrow diagonal pieces are not incorrectly accepted by an axis-aligned bounding box.
- Manufacturing profile values (kerf, minimum area, minimum piece width and minimum feature) must be finite and positive.
- The laser paint-color rule is enforced as metadata validation: no merged piece may be assigned more than three distinct paint colors. Automatic raster artwork color segmentation and assignment are not implemented yet.
- Kerf compensation remains fail-closed for unsupported curved or non-rectangular toolpaths; passing the preview geometry validator does not mean the output is machine-ready.
