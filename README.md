# Multipuzzle

A modular image-to-puzzle geometry studio. The uploaded image is a visual layer; puzzle geometry is generated independently and never inferred from objects in the photo.

## Puzzle styles

- Organic
- Maze
- Dendrite
- Handcrafted
- Voronoi
- Figural / Whimsy

## Product rule

The source image is clipped by the generated piece geometry after the geometry is created. Image understanding, object detection, and object-to-piece matching are intentionally outside the core workflow.

## Initial development scope

1. Shared geometry model and deterministic seeded generation.
2. Style-specific geometry engines.
3. Shared-edge topology and validation.
4. Browser preview with image as a separate layer.
5. PNG, SVG, and JSON export.

## Development

```bash
npm install
npm run dev
npm run build
npm test
```

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/ROADMAP.md](docs/ROADMAP.md).
