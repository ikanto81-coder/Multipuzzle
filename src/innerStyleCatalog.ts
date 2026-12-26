import type { UniformInnerStyle } from "./puzzleDesign";

export const innerStyleCatalog: { id: UniformInnerStyle; name: string; detail: string; status: string }[] = [
  { id: "organic-amoeba", name: "Organic · Amoeba", detail: "Yumuşak, dengeli ve akışkan hücre sınırları.", status: "Onaylı referans" },
  { id: "organic-coral", name: "Organic · Coral", detail: "Daha kıvrımlı, dallanma hissi veren hücre sınırları.", status: "Onaylı referans" },
  { id: "voronoi", name: "Voronoi", detail: "Düz kenarlı, çokgen hücrelerden oluşan kesim.", status: "Geometri motoru hazır" },
  { id: "maze", name: "Maze", detail: "Düzenli bölümlenmiş, labirent karakterli kesim.", status: "Geometri motoru hazır" },
  { id: "dendrite", name: "Dendrite", detail: "Dallanan, organik bölge dağılımı.", status: "Geometri motoru hazır" },
  { id: "handcrafted", name: "Handcrafted", detail: "Serbest yerleşimli, el yapımı hissi veren sınırlar.", status: "Geometri motoru hazır" }
];
