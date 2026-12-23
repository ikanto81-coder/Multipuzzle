export const animalCategories = [
  { id: "farm", label: "Çiftlik hayvanları" },
  { id: "forest", label: "Orman hayvanları" },
  { id: "aquatic", label: "Su altı / deniz hayvanları" },
  { id: "birds", label: "Kuşlar" },
  { id: "african", label: "Afrika hayvanları" },
  { id: "antarctic", label: "Antarktika hayvanları" },
  { id: "north-american-mountain", label: "Kuzey Amerika dağ hayvanları" },
  { id: "insects-underground", label: "Böcekler ve toprak altı canlıları" },
  { id: "dinosaurs", label: "Dinozorlar" }
] as const;

export type AnimalCategoryId = typeof animalCategories[number]["id"];
export type ArtworkMode = "thematic-fill" | "full-figure";

export const fixedTemplates = [
  {
    id: "na-mountain.reindeer.v1",
    name: "Ren geyiği",
    outerCategory: "north-american-mountain",
    outerSilhouette: "/templates/reindeer/silhouette.svg",
    dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
    innerCategory: "north-american-mountain",
    innerGeometryId: "north-american-wildlife-voronoi-poc",
    innerGeometryStatus: "preview-only",
    artworkOptions: [
      {
        id: "mountain-forest",
        label: "Dağ ve orman manzarası",
        mode: "thematic-fill" as const,
        src: "/templates/reindeer/mountain-forest.svg"
      },
      {
        id: "reindeer-full-figure",
        label: "Tam ren geyiği görseli",
        mode: "full-figure" as const,
        src: "/templates/reindeer/reindeer-full-figure.svg"
      }
    ],
    validation: {
      outerSilhouette: "asset-created",
      innerGeometry: "not-manufacturing-validated",
      artworkAlignment: "canvas-matched"
    }
  }
] as const;
