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
    innerGeometryId: "north-american-wildlife-figural-v1",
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
,
  {
    id: "farm.cow.v1",
    name: "Çiftlik ineği",
    outerCategory: "farm",
    outerSilhouette: "/templates/farm/cow-silhouette.svg",
    dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
    innerCategory: "farm",
    innerGeometryId: "farm-figural-preview-v1",
    innerGeometryStatus: "preview-only",
    artworkOptions: [{ id: "silhouette-preview", label: "Siluet önizlemesi", mode: "full-figure" as const, src: "/templates/farm/cow-silhouette.svg" }],
    validation: {
      outerSilhouette: "asset-created",
      innerGeometry: "not-manufacturing-validated",
      artworkAlignment: "not-configured"
    }
  },
  {
    id: "forest.fox.v1",
    name: "Tilki",
    outerCategory: "forest",
    outerSilhouette: "/templates/forest/fox-silhouette.svg",
    dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
    innerCategory: "forest",
    innerGeometryId: "forest-figural-preview-v1",
    innerGeometryStatus: "preview-only",
    artworkOptions: [{ id: "silhouette-preview", label: "Siluet önizlemesi", mode: "full-figure" as const, src: "/templates/forest/fox-silhouette.svg" }],
    validation: {
      outerSilhouette: "asset-created",
      innerGeometry: "not-manufacturing-validated",
      artworkAlignment: "not-configured"
    }
  },
  {
    id: "aquatic.whale.v1",
    name: "Balina",
    outerCategory: "aquatic",
    outerSilhouette: "/templates/aquatic/whale-silhouette.svg",
    dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
    innerCategory: "aquatic",
    innerGeometryId: "aquatic-figural-preview-v1",
    innerGeometryStatus: "preview-only",
    artworkOptions: [{ id: "silhouette-preview", label: "Siluet önizlemesi", mode: "full-figure" as const, src: "/templates/aquatic/whale-silhouette.svg" }],
    validation: {
      outerSilhouette: "asset-created",
      innerGeometry: "not-manufacturing-validated",
      artworkAlignment: "not-configured"
    }
  },
  {
    id: "birds.owl.v1",
    name: "Baykuş",
    outerCategory: "birds",
    outerSilhouette: "/templates/birds/owl-silhouette.svg",
    dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
    innerCategory: "birds",
    innerGeometryId: "birds-figural-preview-v1",
    innerGeometryStatus: "preview-only",
    artworkOptions: [{ id: "silhouette-preview", label: "Siluet önizlemesi", mode: "full-figure" as const, src: "/templates/birds/owl-silhouette.svg" }],
    validation: {
      outerSilhouette: "asset-created",
      innerGeometry: "not-manufacturing-validated",
      artworkAlignment: "not-configured"
    }
  },
  {
    id: "african.elephant.v1",
    name: "Fil",
    outerCategory: "african",
    outerSilhouette: "/templates/african/elephant-silhouette.svg",
    dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
    innerCategory: "african",
    innerGeometryId: "african-figural-preview-v1",
    innerGeometryStatus: "preview-only",
    artworkOptions: [{ id: "silhouette-preview", label: "Siluet önizlemesi", mode: "full-figure" as const, src: "/templates/african/elephant-silhouette.svg" }],
    validation: {
      outerSilhouette: "asset-created",
      innerGeometry: "not-manufacturing-validated",
      artworkAlignment: "not-configured"
    }
  },
  {
    id: "antarctic.penguin.v1",
    name: "Penguen",
    outerCategory: "antarctic",
    outerSilhouette: "/templates/antarctic/penguin-silhouette.svg",
    dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
    innerCategory: "antarctic",
    innerGeometryId: "antarctic-figural-preview-v1",
    innerGeometryStatus: "preview-only",
    artworkOptions: [{ id: "silhouette-preview", label: "Siluet önizlemesi", mode: "full-figure" as const, src: "/templates/antarctic/penguin-silhouette.svg" }],
    validation: {
      outerSilhouette: "asset-created",
      innerGeometry: "not-manufacturing-validated",
      artworkAlignment: "not-configured"
    }
  },
  {
    id: "insects-underground.butterfly.v1",
    name: "Kelebek",
    outerCategory: "insects-underground",
    outerSilhouette: "/templates/insects-underground/butterfly-silhouette.svg",
    dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
    innerCategory: "insects-underground",
    innerGeometryId: "insects-underground-figural-preview-v1",
    innerGeometryStatus: "preview-only",
    artworkOptions: [{ id: "silhouette-preview", label: "Siluet önizlemesi", mode: "full-figure" as const, src: "/templates/insects-underground/butterfly-silhouette.svg" }],
    validation: {
      outerSilhouette: "asset-created",
      innerGeometry: "not-manufacturing-validated",
      artworkAlignment: "not-configured"
    }
  },
  {
    id: "dinosaurs.triceratops.v1",
    name: "Triceratops",
    outerCategory: "dinosaurs",
    outerSilhouette: "/templates/dinosaurs/triceratops-silhouette.svg",
    dimensions: { width: 1000, height: 700, viewBox: "0 0 1000 700" },
    innerCategory: "dinosaurs",
    innerGeometryId: "dinosaurs-figural-preview-v1",
    innerGeometryStatus: "preview-only",
    artworkOptions: [{ id: "silhouette-preview", label: "Siluet önizlemesi", mode: "full-figure" as const, src: "/templates/dinosaurs/triceratops-silhouette.svg" }],
    validation: {
      outerSilhouette: "asset-created",
      innerGeometry: "not-manufacturing-validated",
      artworkAlignment: "not-configured"
    }
  }
] as const;
