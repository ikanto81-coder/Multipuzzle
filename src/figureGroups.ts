import { standardSilhouettes } from "./standardSilhouettes";

export type FigureGroup = {
  id: string;
  name: string;
  description: string;
  outerSilhouetteId: string;
  innerFigureIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type FigureGroupManifest = { schemaVersion: 1; groups: FigureGroup[] };

const slug = (value: string) => value.toLowerCase().trim()
  .replaceAll("ı", "i").replaceAll("ğ", "g").replaceAll("ü", "u")
  .replaceAll("ş", "s").replaceAll("ö", "o").replaceAll("ç", "c")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function createFigureGroup(
  manifest: FigureGroupManifest,
  input: { name: string; description?: string; outerSilhouetteId: string; innerFigureIds: string[] },
  now = new Date().toISOString()
): FigureGroupManifest {
  const name = input.name.trim();
  const id = slug(name);
  if (!id) throw new Error("Grup adı zorunludur.");
  if (manifest.groups.some(group => group.id === id)) throw new Error("Bu grup zaten mevcut.");
  if (!standardSilhouettes.some(item => item.id === input.outerSilhouetteId)) throw new Error("Dış siluet katalogda bulunamadı.");
  if (!input.innerFigureIds.length) throw new Error("En az bir iç figür seçilmelidir.");
  const known = new Set<string>(standardSilhouettes.map(item => item.id));
  if (input.innerFigureIds.some(item => !known.has(item))) throw new Error("Bilinmeyen iç figür seçildi.");
  if (input.innerFigureIds.includes(input.outerSilhouetteId)) throw new Error("Dış siluet aynı pakette iç figür olarak kullanılamaz.");
  const group: FigureGroup = {
    id, name, description: input.description?.trim() ?? "",
    outerSilhouetteId: input.outerSilhouetteId,
    innerFigureIds: [...new Set(input.innerFigureIds)],
    createdAt: now, updatedAt: now
  };
  return { ...manifest, groups: [...manifest.groups, group] };
}

export function validateFigureGroupManifest(manifest: FigureGroupManifest): string[] {
  const errors: string[] = [];
  if (manifest.schemaVersion !== 1) errors.push("Desteklenmeyen grup şeması.");
  const ids = new Set<string>();
  for (const group of manifest.groups) {
    if (!group.id || ids.has(group.id)) errors.push("Grup kimliği eksik veya tekrarlı: " + group.id);
    ids.add(group.id);
    if (!standardSilhouettes.some(item => item.id === group.outerSilhouetteId)) errors.push(group.id + ": dış siluet bulunamadı.");
    if (!group.innerFigureIds.length) errors.push(group.id + ": en az bir iç figür gerekli.");
    for (const id of group.innerFigureIds) if (!standardSilhouettes.some(item => item.id === id)) errors.push(group.id + ": bilinmeyen iç figür " + id);
  }
  return errors;
}
