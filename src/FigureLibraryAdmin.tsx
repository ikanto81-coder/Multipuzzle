import { useEffect, useState } from "react";
import {
  figureCategories, inspectSvgMarkup, validateFigureAsset,
  type FigureAsset, type FigureManifest, type SvgInspection
} from "./figureLibrary";
import { standardSilhouettes, standardSilhouetteGroups } from "./standardSilhouettes";
import { createFigureGroup, validateFigureGroupManifest, type FigureGroupManifest, type FigureGroup } from "./figureGroups";
import { generateFigureGroupPartition, type FigureGroupPartition } from "./figureGroupComposer";
import { multiPolygonToSvgPath } from "./figuralGeometry";

type DraftFigure = FigureAsset & { previewUrl: string };
const isHttpsUrl = (value: string) => {
  try { return new URL(value).protocol === "https:"; }
  catch { return false; }
};
const emptyManifest: FigureManifest = { schemaVersion: 1, figures: [] };
const emptyGroupManifest: FigureGroupManifest = { schemaVersion: 1, groups: [] };

export default function FigureLibraryAdmin({ onClose }: { onClose: () => void }) {
  const [manifest, setManifest] = useState<FigureManifest>(emptyManifest);
  const [groupManifest, setGroupManifest] = useState<FigureGroupManifest>(emptyGroupManifest);
  const [groupsLoaded, setGroupsLoaded] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupDescription, setGroupDescription] = useState("");
  const [groupOuter, setGroupOuter] = useState("guitar");
  const [groupInner, setGroupInner] = useState<string[]>(["saxophone", "electric-guitar", "piano"]);
  const [groupMessage, setGroupMessage] = useState("Yeni tematik puzzle paketi oluşturabilirsin.");
  const [groupPackage, setGroupPackage] = useState<FigureGroupPartition | null>(null);
  const [drafts, setDrafts] = useState<DraftFigure[]>([]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<(typeof figureCategories)[number]>("african");
  const [role, setRole] = useState<FigureAsset["roles"][number]>("outer-silhouette");
  const [sourceUrl, setSourceUrl] = useState("");
  const [creator, setCreator] = useState("");
  const [license, setLicense] = useState<FigureAsset["source"]["license"]>("unknown");
  const [licenseUrl, setLicenseUrl] = useState("");
  const [svgInspection, setSvgInspection] = useState<SvgInspection | null>(null);
  const [commercial, setCommercial] = useState(false);
  const [svgText, setSvgText] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [message, setMessage] = useState("Henüz dosya seçilmedi.");

  useEffect(() => {
    fetch("/figures/manifest.json")
      .then(response => response.ok ? response.json() : emptyManifest)
      .then((data: FigureManifest) => setManifest(data))
      .catch(() => setManifest(emptyManifest));
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("multipuzzle.figure-groups.v1");
      if (saved) setGroupManifest(JSON.parse(saved) as FigureGroupManifest);
    } catch { setGroupMessage("Kayıtlı grup verisi okunamadı; boş katalog açıldı."); }
    finally { setGroupsLoaded(true); }
  }, []);

  useEffect(() => {
    if (!groupsLoaded) return;
    try { localStorage.setItem("multipuzzle.figure-groups.v1", JSON.stringify(groupManifest)); }
    catch { setGroupMessage("Tarayıcı depolaması dolu veya kullanılamıyor; grubu JSON olarak dışa aktar."); }
  }, [groupManifest, groupsLoaded]);

  function addFigureGroup() {
    try {
      let savedGroup: FigureGroup;
      if (editingGroupId) {
        if (!groupName.trim()) throw new Error("Grup adı zorunludur.");
        const nextId = groupName.toLowerCase().trim().replaceAll("ı", "i").replaceAll("ğ", "g")
          .replaceAll("ü", "u").replaceAll("ş", "s").replaceAll("ö", "o").replaceAll("ç", "c")
          .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        if (!nextId) throw new Error("Grup adı geçersiz.");
        if (groupManifest.groups.some(group => group.id === nextId && group.id !== editingGroupId)) {
          throw new Error("Bu grup adı başka bir kayıtta kullanılıyor.");
        }
        savedGroup = {
          ...groupManifest.groups.find(group => group.id === editingGroupId)!,
          id: nextId, name: groupName.trim(), description: groupDescription.trim(),
          outerSilhouetteId: groupOuter, innerFigureIds: [...new Set(groupInner)],
          updatedAt: new Date().toISOString()
        };
        const updated = { ...groupManifest, groups: groupManifest.groups.map(group =>
          group.id === editingGroupId ? savedGroup : group
        ) };
        setGroupManifest(updated);
        setEditingGroupId(null);
      } else {
        const updated = createFigureGroup(groupManifest, {
          name: groupName, description: groupDescription,
          outerSilhouetteId: groupOuter, innerFigureIds: groupInner
        });
        savedGroup = updated.groups[updated.groups.length - 1];
        setGroupManifest(updated);
      }
      const generated = generateFigureGroupPartition(savedGroup, 72, 17);
      setGroupPackage(generated);
      setGroupName(""); setGroupDescription("");
      setGroupMessage(generated.validation.valid
        ? "Puzzle grubu kaydedildi; geometri yeniden üretildi ve kontrol edildi."
        : "Grup kaydedildi ancak geometri ön kontrolü başarısız: " + generated.validation.issues.join(" "));
    } catch (error) {
      setGroupMessage(error instanceof Error ? error.message : "Grup oluşturulamadı.");
    }
  }

  function previewFigureGroup(group: FigureGroup) {
    try {
      const generated = generateFigureGroupPartition(group, 72, 17);
      setGroupPackage(generated);
      setGroupMessage(generated.validation.valid
        ? group.name + " grubu görsel olarak önizlemeye hazır."
        : group.name + " grubu önizlendi ancak geometri kontrolü başarısız: " + generated.validation.issues.join(" "));
    } catch (error) {
      setGroupMessage(error instanceof Error ? error.message : "Grup önizlemesi oluşturulamadı.");
    }
  }

  function editFigureGroup(groupId: string) {
    const group = groupManifest.groups.find(item => item.id === groupId);
    if (!group) return;
    setEditingGroupId(group.id);
    setGroupName(group.name); setGroupDescription(group.description);
    setGroupOuter(group.outerSilhouetteId); setGroupInner([...group.innerFigureIds]);
    setGroupPackage(generateFigureGroupPartition(group, 72, 17));
    setGroupMessage(group.name + " düzenleme için açıldı.");
  }

  function deleteFigureGroup(groupId: string) {
    const group = groupManifest.groups.find(item => item.id === groupId);
    if (!group) return;
    setGroupManifest(current => ({ ...current, groups: current.groups.filter(item => item.id !== groupId) }));
    if (editingGroupId === groupId) {
      setEditingGroupId(null); setGroupName(""); setGroupDescription(""); setGroupPackage(null);
    }
    setGroupMessage(group.name + " grubu silindi.");
  }

  function exportGroupPuzzle() {
    if (!groupPackage) { setGroupMessage("Önce bir tematik puzzle paketi oluştur."); return; }
    if (!groupPackage.validation.valid) { setGroupMessage("Geometri ön kontrolü geçmediği için puzzle çıktısı engellendi."); return; }
    const payload = {
      schemaVersion: 1, groupId: groupPackage.groupId,
      validation: groupPackage.validation,
      pieces: groupPackage.pieces.map(piece => ({ id: piece.id, label: piece.label, kind: piece.kind, geometry: piece.geometry }))
    };
    const jsonUrl = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const jsonAnchor = document.createElement("a"); jsonAnchor.href = jsonUrl;
    jsonAnchor.download = groupPackage.groupId + "-puzzle-package.json"; jsonAnchor.click(); URL.revokeObjectURL(jsonUrl);
    const paths = groupPackage.pieces.map(piece => `<path d="${multiPolygonToSvgPath(piece.geometry)}" fill="none" stroke="#263c35" stroke-width="2"/>`).join("");
    const outer = `<path d="${multiPolygonToSvgPath(groupPackage.outer)}" fill="none" stroke="#263c35" stroke-width="5"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700">${outer}${paths}</svg>`;
    const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const svgAnchor = document.createElement("a"); svgAnchor.href = svgUrl;
    svgAnchor.download = groupPackage.groupId + "-puzzle-preview.svg"; svgAnchor.click(); URL.revokeObjectURL(svgUrl);
  }

  function exportGroups() {
    const errors = validateFigureGroupManifest(groupManifest);
    if (errors.length) { setGroupMessage(errors.join(" ")); return; }
    const blob = new Blob([JSON.stringify(groupManifest, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "multipuzzle-figure-groups.json"; anchor.click();
    URL.revokeObjectURL(url);
  }

  function loadSvg(file?: File) {
    if (!file) return;
    setSvgText("");
    setSvgInspection(null);
    setPreviewUrl("");
    if (!file.name.toLowerCase().endsWith(".svg") || file.size > 2_000_000) {
      setMessage("Yalnızca 2 MB altındaki SVG dosyaları kabul edilir.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result);
      const inspection = inspectSvgMarkup(text);
      if (!inspection.valid) {
        setMessage("SVG doğrulanamadı: " + inspection.issues.join(" "));
        return;
      }
      if (inspection.componentCount > 5000) {
        setMessage("SVG dosyası 5.000 vektör şekli sınırını aşıyor.");
        return;
      }
      setSvgInspection(inspection);
      setSvgText(text);
      setPreviewUrl(URL.createObjectURL(new Blob([text], { type: "image/svg+xml" })));
      setName(current => current || file.name.replace(/\.svg$/i, "").replace(/[-_]/g, " "));
      setMessage("Güvenli SVG yüklendi. Kaynak ve lisans bilgilerini doldur.");
    };
    reader.onerror = () => setMessage("SVG dosyası okunamadı.");
    reader.readAsText(file);
  }

  function addDraft() {
    if (!svgText || !svgInspection || !name.trim() || !sourceUrl.trim()) {
      setMessage("İsim, güvenli SVG dosyası ve kaynak URL zorunlu.");
      return;
    }
    if (!isHttpsUrl(sourceUrl.trim())) {
      setMessage("Kaynak URL https:// ile başlamalı.");
      return;
    }
    if (license === "custom" && !isHttpsUrl(licenseUrl.trim())) {
      setMessage("Özel lisans için https:// ile başlayan lisans URL'si zorunlu.");
      return;
    }
    const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!slug) {
      setMessage("Figür adı geçerli bir katalog kimliğine dönüştürülemedi.");
      return;
    }
    if (manifest.figures.some(item => item.id === slug) || drafts.some(item => item.id === slug)) {
      setMessage("Bu figür kimliği katalogda zaten mevcut.");
      return;
    }
    const now = new Date().toISOString();
    const asset: FigureAsset = {
      id: slug, version: 1, name: name.trim(), slug, category, tags: [slug],
      roles: [role], format: "svg",
      assetPath: `/figures/${category}/${slug}.svg`,
      previewPath: `/figures/${category}/${slug}-preview.svg`,
      source: {
        name: "User supplied source", url: sourceUrl.trim(),
        creator: creator.trim() || undefined, license,
        licenseUrl: license === "custom" ? licenseUrl.trim() : undefined,
        commercialUseAllowed: commercial
      },
      geometry: {
        viewBox: svgInspection.viewBox,
        closedContour: svgInspection.closedContour,
        componentCount: svgInspection.componentCount,
        hasHoles: /fill-rule\s*=\s*["']evenodd["']/i.test(svgText),
        normalized: svgInspection.normalized
      },
      status: "draft", createdAt: now, updatedAt: now
    };
    const errors = validateFigureAsset(asset);
    setDrafts(current => [...current, { ...asset, previewUrl }]);
    setMessage(errors.length
      ? "Güvenli SVG taslağı eklendi; geometri/lisans kontrolleri tamamlanmadan yayımlanamaz. " + errors.join(" ")
      : "Güvenli SVG taslağı eklendi. Yayın öncesi geometrik inceleme zorunludur.");
    setSvgText("");
    setSvgInspection(null);
    setPreviewUrl("");
    setName("");
  }

  function exportManifest() {
    const output: FigureManifest = {
      ...manifest,
      figures: [...manifest.figures, ...drafts.map(({ previewUrl: _preview, ...asset }) => asset)]
    };
    const blob = new Blob([JSON.stringify(output, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "figure-manifest-draft.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return <div className="figure-admin-backdrop" role="presentation" onMouseDown={event => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className="figure-admin" role="dialog" aria-modal="true" aria-label="Figür kütüphanesi yönetimi">
      <div className="figure-admin-head">
        <div><span className="eyebrow">MULTIPUZZLE · CATALOG</span><h2>Figür kütüphanesi</h2></div>
        <button className="clear-photo" onClick={onClose}>Kapat ✕</button>
      </div>
      <div className="figure-admin-warning">
        Bu ekran yerel katalog hazırlama prototipidir. Sunucu tarafı admin yetkilendirmesi ve kalıcı dosya yükleme servisi bağlı değildir; taslakları manifest olarak dışa aktarır.
      </div>
      <p>SVG figür ekle; kategori, kullanım rolü ve lisans kaydını oluştur. Güvenli SVG alt kümesi dışındaki öğeler reddedilir.</p>
      <section className="figure-group-builder">
        <div><span className="eyebrow">THEMATIC PUZZLE PACKS</span><h3>Tematik figür grupları</h3>
          <p>Bir dış siluet seç; içine yerleşecek sabit figürleri belirle. Örneğin gitar dış silueti + saksafon, elektro gitar ve piyano iç figürleri.</p></div>
        <div className="figure-admin-grid">
          <label>Grup adı<input value={groupName} onChange={event => setGroupName(event.target.value)} placeholder="Müzik grubu"/></label>
          <label>Açıklama<input value={groupDescription} onChange={event => setGroupDescription(event.target.value)} placeholder="Müzik aletleri temalı puzzle paketi"/></label>
          <label>Dış siluet<select value={groupOuter} onChange={event => setGroupOuter(event.target.value)}>
            {standardSilhouettes.map(item => <option key={item.id} value={item.id}>{item.name} · {standardSilhouetteGroups.find(group => group.id === item.group)?.label}</option>)}
          </select></label>
        </div>
        <strong>İç parça figürleri</strong>
        <div className="figure-group-options">
          {standardSilhouettes.filter(item => item.id !== groupOuter).map(item => <label key={item.id}>
            <input type="checkbox" checked={groupInner.includes(item.id)} onChange={event => setGroupInner(current => event.target.checked ? [...current, item.id] : current.filter(id => id !== item.id))}/>
            {item.name}
          </label>)}
        </div>
        <div className="figure-admin-actions"><button onClick={addFigureGroup}>{editingGroupId ? "Grup değişikliklerini kaydet" : "Puzzle grubunu oluştur"}</button>{editingGroupId && <button className="secondary" onClick={() => { setEditingGroupId(null); setGroupName(""); setGroupDescription(""); setGroupPackage(null); setGroupMessage("Yeni grup oluşturma moduna geçildi."); }}>Düzenlemeyi iptal et</button>}<button className="secondary" onClick={exportGroups}>Grupları JSON dışa aktar ({groupManifest.groups.length})</button><button className="secondary" onClick={exportGroupPuzzle} disabled={!groupPackage || !groupPackage.validation.valid}>Son puzzle paketini indir</button></div>
        <p role="status">{groupMessage}</p>{groupPackage && <div className="figure-group-package"><strong>{groupPackage.pieces.length} parça üretildi</strong><span>{groupPackage.validation.valid ? "Geometri ön kontrolü geçti" : "Geometri ön kontrolü başarısız"}</span><small>Boşluk: {groupPackage.validation.gapArea.toFixed(2)} · Çakışma: {groupPackage.validation.overlapArea.toFixed(2)}</small><svg className="figure-group-preview" viewBox="0 0 1000 700" role="img" aria-label={groupPackage.groupId + " tematik puzzle önizlemesi"}><path d={multiPolygonToSvgPath(groupPackage.outer)} fill="#f2efe8" fillRule="evenodd" stroke="#263c35" strokeWidth="5"/>{groupPackage.pieces.map(piece => <path key={piece.id} d={multiPolygonToSvgPath(piece.geometry)} fill={piece.kind === "inner-figure" ? "#d9e5d6" : "#f8f6ef"} fillRule="evenodd" stroke="#52665a" strokeWidth="2.2" strokeLinejoin="round"/>)}</svg></div>}
        <div className="figure-group-saved">{groupManifest.groups.map(group => <article key={group.id}>
          <strong>{group.name}</strong><span>Dış: {standardSilhouettes.find(item => item.id === group.outerSilhouetteId)?.name}</span>
          <small>İç figürler: {group.innerFigureIds.map(id => standardSilhouettes.find(item => item.id === id)?.name ?? id).join(", ")}</small>
          <div className="figure-admin-actions"><button className="secondary" onClick={() => previewFigureGroup(group)}>Önizle</button><button className="secondary" onClick={() => editFigureGroup(group.id)}>Aç / düzenle</button><button className="secondary" onClick={() => deleteFigureGroup(group.id)}>Sil</button></div>
        </article>)}</div>
      </section>

      <div className="figure-admin-grid">
        <label>Figür adı<input value={name} onChange={event => setName(event.target.value)} placeholder="African elephant"/></label>
        <label>Kategori<select value={category} onChange={event => setCategory(event.target.value as typeof category)}>
          {figureCategories.map(item => <option key={item} value={item}>{item}</option>)}
        </select></label>
        <label>Rol<select value={role} onChange={event => setRole(event.target.value as typeof role)}>
          <option value="outer-silhouette">Dış siluet</option>
          <option value="inner-piece">İç puzzle parçası</option>
          <option value="both">Her ikisi</option>
        </select></label>
        <label>SVG dosyası<input type="file" accept=".svg,image/svg+xml" onChange={event => loadSvg(event.target.files?.[0])}/></label>
        <label>Kaynak URL<input value={sourceUrl} onChange={event => setSourceUrl(event.target.value)} placeholder="https://..."/></label>
        <label>Üretici / sanatçı<input value={creator} onChange={event => setCreator(event.target.value)} placeholder="Creator name"/></label>
        <label>Lisans<select value={license} onChange={event => setLicense(event.target.value as typeof license)}>
          <option value="unknown">Bilinmiyor</option>
          <option value="CC0-1.0">CC0 1.0</option>
          <option value="PDM-1.0">Public Domain Mark</option>
          <option value="CC-BY-4.0">CC BY 4.0</option>
          <option value="CC-BY-SA-4.0">CC BY-SA 4.0</option>
          <option value="custom">Özel izin</option>
        </select></label>
        {license === "custom" && <label>Lisans URL<input value={licenseUrl} onChange={event => setLicenseUrl(event.target.value)} placeholder="https://..."/></label>}
        <label>Ticari kullanım<select value={commercial ? "yes" : "no"} onChange={event => setCommercial(event.target.value === "yes")}>
          <option value="no">Onaylanmadı</option><option value="yes">İzinli</option>
        </select></label>
      </div>
      {previewUrl && <div className="figure-admin-item"><img src={previewUrl} alt="Yüklenen SVG önizlemesi"/><span>{message}</span></div>}
      <div className="figure-admin-actions">
        <button onClick={addDraft} disabled={!svgInspection}>Taslağa ekle</button>
        <button className="secondary" onClick={exportManifest}>Manifest taslağını indir ({drafts.length})</button>
      </div>
      <p role="status">{message}</p>
      <div className="figure-admin-list">
        {manifest.figures.map(item => <article className="figure-admin-item" key={item.id}>
          <strong>{item.name}</strong><p>{item.category} · {item.status}</p><small>{item.source.license}</small>
        </article>)}
        {drafts.map(item => <article className="figure-admin-item" key={item.id}>
          <img src={item.previewUrl} alt=""/><strong>{item.name}</strong><p>{item.category} · draft</p><small>{item.source.license}</small>
        </article>)}
      </div>
    </section>
  </div>;
}
