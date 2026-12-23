# User Image Silhouette Import

## Product behavior
The outer silhouette is independent from inner cut geometry and artwork. It may come from the fixed catalog or a user upload: transparent logo, flat-background illustration, or photograph.

1. Decode the upload without changing the original.
2. Prefer meaningful alpha transparency.
3. Otherwise sample border colors and flood-fill only background pixels connected to the image border.
4. Trace the foreground boundary into a closed contour.
5. Preview the contour over the source and require user approval.
6. Normalize the approved contour to the puzzle board coordinate system.
7. Fit the selected inner cut geometry to the contour and validate complete coverage.
8. Clip the independently selected artwork to the approved contour.

## Layer separation
- Silhouette source controls only the outside boundary.
- Inner geometry controls piece boundaries.
- Artwork controls the image beneath cut lines.
- One upload may be assigned to silhouette, artwork, or both by explicit user choice.

## Current implementation
src/silhouetteExtraction.ts provides a deterministic raster-mask core for transparent images and simple flat-background logos/illustrations, plus closed external contour tracing. This is not general semantic image segmentation. Gradients, shadows, complex photographs, holes, and multiple disconnected objects need stronger segmentation or manual contour refinement. The user must review the result. It is not manufacturing-certified.

## Acceptance criteria
- Transparent logo imports use alpha.
- Flat-background logos isolate foreground from border-connected background.
- User can preview, approve, reject, and refine the contour.
- Confirmed silhouette is used by both geometry clipping and artwork masking.
- Final partition is validated for gaps, overlaps, and out-of-bound pieces.
