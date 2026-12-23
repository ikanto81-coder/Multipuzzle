# Multipuzzle Architecture

## Non-negotiable separation

- **Image layer:** user-provided bitmap, displayed and clipped after geometry generation.
- **Geometry layer:** style-driven piece boundaries. It does not inspect the image or identify its contents.
- **Export layer:** vector paths and geometry metadata; image embedding is optional.

## Engine layers

1. **Style adapters:** Organic, Maze, Dendrite, Handcrafted, Voronoi, Figural/Whimsy.
2. **Geometry core:** normalized board coordinates, deterministic seeds, polygon generation.
3. **Topology:** shared edges and neighbor graph (next implementation milestone).
4. **Validation:** closed paths, positive area, coverage, overlap and connectivity checks.
5. **Renderer:** image clipped by generated piece boundaries.
6. **Exporters:** SVG, JSON, and raster output.

## Current prototype

The first implementation uses deterministic seed placement and convex half-plane clipping to create a Voronoi-family partition. Style adapters currently influence seed distributions; the named styles are not yet fully distinct cutting algorithms. The preview and JSON/SVG export are an initial scaffold, not production-ready manufacturing output.

## Deliberately excluded

- Object detection or semantic analysis of the uploaded image.
- Matching an animal/object in the photo to a cut line.
- Laser machine control, kerf compensation, and physical production management.
