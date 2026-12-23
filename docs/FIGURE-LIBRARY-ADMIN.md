# Figure Library and Admin Curation

## Purpose
Multipuzzle maintains reusable, versioned figure assets independently from complete puzzle templates. A figure can be used as an outer silhouette, an inner figural piece motif, or both. Complete puzzle templates compose these figures with an inner cut style and an artwork layer.

## Standard asset layout
- `public/figures/manifest.json`: versioned catalog index.
- `public/figures/{category}/{slug}.svg`: normalized canonical vector contour.
- `public/figures/{category}/{slug}-preview.svg`: catalog thumbnail.
- `src/figureLibrary.ts`: manifest types, metadata validation and publication gate.

## Admin workflow
1. Admin uploads SVG, PNG or a supported raster image.
2. System sanitizes SVG or extracts a contour from raster; original upload is retained as source.
3. Admin assigns name, slug, category, tags and usage roles (outer silhouette, inner piece, both).
4. Admin records source URL, creator, exact license, attribution and commercial-use permission.
5. System checks SVG validity, closed contours, component count, holes, normalization and preview generation.
6. Figure enters Draft or Review. Admin inspects visual preview and contour.
7. Only eligible figures can be published to the user-facing catalog.
8. New revisions increment the figure version; existing templates pin the exact figure ID and version.
9. Admin may archive a figure without breaking templates that already reference its version.

## Admin panel sections
- Figure catalog: search, filters, preview, status and version.
- Add figure: upload, metadata, role and category.
- Contour review: inspect outer contour, components and holes; approve or return for correction.
- License review: source, creator, license URL, attribution and commercial permission.
- Publish controls: draft -> review -> published; archive.
- Template builder: combine silhouette figure, inner-piece figures, cut geometry and artwork as separate layers.

## Publication policy
Unknown or non-commercial licenses cannot enter the commercial user catalog. CC BY and CC BY-SA assets require attribution and share-alike obligations to be recorded and reviewed. Keep a provenance record per asset; do not infer a license from a download site's general statement. Verify the exact asset page and license before import.

## Initial sourcing shortlist
- Phylopic: strong source for organism silhouettes; each individual image has its own license, so filter and record CC0/PDM or reviewed permissive assets only.
- Openclipart: public-domain/CC0 SVG illustrations; useful for broad decorative and animal figures, with per-item review.
- Arcadia Science Free Organism Illustration Library (Zenodo): CC0 organism silhouettes and illustrations; useful for scientific organism coverage.
- PublicDomainVectors and FreeSVG: candidate discovery sources only; verify individual item provenance before catalog import.

## Current scope
This commit establishes the data contract, manifest, validation and publication rules. It does not yet provide an authenticated admin interface, binary upload/storage service, SVG sanitizer, or automated vectorizer. Those require the app's admin/auth and storage architecture and are separate implementation tasks.
