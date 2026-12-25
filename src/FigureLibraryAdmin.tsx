import { useEffect, useState } from "react";
import { figureCategories, inspectSvgMarkup, validateFigureAsset, type FigureAsset, type FigureManifest, type SvgInspection } from "./figureLibrary";

type DraftFigure = FigureAsset & { previewUrl: string };
const isHttpsUrl = (value: string) => { try { return new URL(value).protocol === "https:"; } catch { return false; } };
const emptyManifest: FigureManifest = { schemaVersion: 1, figures: [] };

export default function FigureLibraryAdmin({ onClose }: { onClose: () => void }) {
  const [manifest, setManifest] = useState<FigureManifest>(emptyManifest);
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
    fetch("/figures/manifest.json").then(response => response.ok ? response.json() : emptyManifest)
      .then((data: FigureManifest) => setManifest(data)).catch(() => setManifest(emptyManifest));
  }, []);

  function loadSvg(file?: File) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".svg") || file.size > 2_000_000) {
      setMessage("Yalnızca 2 MB altındaki SVG dosyaları kabul edilir."); return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result);
      const inspection = inspectSvgMarkup(text);
      if (!inspection.valid) {
        setSvgInspection(null);
        setMessage("SVG doğrulanamadı: " + inspection.issues.join(" "));
        return;
      }
      setSvgInspection(inspection);
      setSvgText(text);
      const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
      setPreviewUrl(url);
      setName(name || file.name.replace(/\\.svg$/i, "").replace(/[-_]/g, " "));
      setMessage("Güvenli SVG yüklendi. Kaynak ve lisans bilgilerini doldur.");
    };
    reader.readAsText(file);
  }

  function addDraft() {
    if (!svgText || !svgInspection || !name.trim() || !sourceUrl.trim()) {
      setMessage("İsim, güvenli SVG dosyası ve kaynak URL zorunlu."); return;
    }
    if (!isHttpsUrl(sourceUrl.trim())) {
      setMessage("Kaynak URL https:// ile başlamalı."); return;
    }
    if (license === "custom" && !isHttpsUrl(licenseUrl.trim())) {
      setMessage("Özel lisans için https:// ile başlayan lisans URL'si zorunlu."); return;
    }
    const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (manifest.figures.some(item => item.id === slug) || drafts.some(item => item.id === slug)) {
      setMessage("Bu figür kimliği katalogda zaten mevcut."); return;
    }
    const now = new Date().toISOString();
    const asset: FigureAsset = {
      id: slug, version: 1, name: name.trim(), slug, category, tags: [slug],
      roles: [role], format: "svg", assetPath: `/figures/${category}/${slug}.svg`,
      previewPath: `/figures/${category}/${slug}-preview.svg`,
      source: { name: "User supplied source", url: sourceUrl.trim(), creator: creator.trim() || undefined, license,
        licenseUrl: license === "custom" ? licenseUrl.trim() : undefined, commercialUseAllowed: commercial },
      geometry: { viewBox: svgInspection.viewBox, closedContour: svgInspection.closedContour,
        componentCount: svgInspection.componentCount, hasHoles: /fill-rule\\s*=\\s*["']evenodd["']/i.test(svgText),
        normalized: svgInspection.normalized },
      status: "draft", createdAt: now, updatedAt: now
    };
    const errors = validateFigureAsset(asset);
    setDrafts(current => [...current, { ...asset, previewUrl }]);
    setMessage(errors.length ? "Güvenli SVG taslağı eklendi; geometri/lisans kontrolleri tamamlanmadan yayımlanamaz. " + errors.join(" ")
      : "Güvenli SVG taslağı eklendi. Yayın öncesi geometrik inceleme zorunludur.");
    setSvgText(""); setPreviewUrl(""); setSvgInspection(null); setName("");
  }

