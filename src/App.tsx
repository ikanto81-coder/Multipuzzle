import { useMemo, useState } from "react";
import { generatePuzzle, validateGeometry, type PuzzleStyle } from "./geometry";
import type { CutStyle } from "./cutGeometry";
import type { OrganicVariant } from "./independentCutEngines";
import { generateUniformSilhouettePuzzle } from "./uniformSilhouettePuzzle";
import type { UniformInnerStyle } from "./puzzleDesign";
import { generateStyleCutPattern, validateStyleCutPattern } from "./styleAdapters";
import { animalCategories, fixedTemplates, type ArtworkMode } from "./templateCatalog";
import FigureLibraryAdmin from "./FigureLibraryAdmin";
import AdminDashboard from "./AdminDashboard";
import AdminTestCenter from "./AdminTestCenter";
import ReferenceDesignGallery from "./ReferenceDesignGallery";
import CompositeAnimalComposer from "./CompositeAnimalComposer";
import TemplateCatalogPanel from "./TemplateCatalogPanel";
import TemplateComposer from "./TemplateComposer";
import SilhouetteImporter from "./SilhouetteImporter";
import type { ExtractedSilhouette } from "./silhouetteExtraction";
import { generateNorthAmericanWildlifePartition } from "./northAmericanWildlife";
import { REINDEER_SILHOUETTE_PATH } from "./reindeerTemplate";
import { getTemplateSilhouettePath } from "./templateSilhouettePaths";
import { getStandardSilhouette } from "./standardSilhouettes";
import { multiPolygonToSvgPath, svgPathToMultiPolygon } from "./figuralGeometry";
import { createGeometrySnapshot, serializeGeometrySnapshot } from "./geometrySnapshot";
import { mazePassagePaths as buildMazePassagePaths } from "./mazeTopology";

const styles: { id: PuzzleStyle; name: string; detail: string }[] = [
  { id: "organic", name: "Organic", detail: "Akıcı ve doğal" },
  { id: "maze", name: "Maze", detail: "Bağlantılı koridor labirenti" },
  { id: "dendrite", name: "Dendrite", detail: "Dallanan dağılım" },
  { id: "handcrafted", name: "Handcrafted", detail: "Serbest ve sanatsal" },
  { id: "voronoi", name: "Voronoi", detail: "Hücresel çokgenler" },
  { id: "figural", name: "Figural / Whimsy", detail: "Hazır hayvan şablonları" }
];



export default function App() {
  const [showFigureAdmin, setShowFigureAdmin] = useState(false);
  const [showTemplateCatalog, setShowTemplateCatalog] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [view, setView] = useState<"dashboard" | "studio" | "tests" | "references" | "composite-animal">("dashboard");
  const [style, setStyle] = useState<PuzzleStyle>("organic");
  const [useSharedEdgeEngine, setUseSharedEdgeEngine] = useState(true);
  const [cutStyle, setCutStyle] = useState<CutStyle>("organic");
  const [organicVariant, setOrganicVariant] = useState<OrganicVariant>("amoeba");
  const [count, setCount] = useState(80);
  const [seed, setSeed] = useState(17);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [customSilhouette, setCustomSilhouette] = useState<ExtractedSilhouette | null>(null);

  const [showLines, setShowLines] = useState(true);
  const [artScale, setArtScale] = useState(100);
  const [artRotation, setArtRotation] = useState(0);
  const [artworkMode, setArtworkMode] = useState<ArtworkMode>("thematic-fill");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(fixedTemplates[0].id);
  const [selectedStandardSilhouetteId, setSelectedStandardSilhouetteId] = useState<string | null>(null);
  const activeOuterPath = customSilhouette?.path ?? (selectedStandardSilhouetteId ? getStandardSilhouette(selectedStandardSilhouetteId)?.path ?? REINDEER_SILHOUETTE_PATH : style === "figural" ? getTemplateSilhouettePath(selectedTemplateId) : REINDEER_SILHOUETTE_PATH);
  const template = fixedTemplates.find(item => item.id === selectedTemplateId) ?? fixedTemplates[0];
  const artwork = template.artworkOptions.find(item => item.mode === artworkMode) ?? template.artworkOptions[0];
  const geometry = useMemo(() => generatePuzzle(style === "figural" ? "voronoi" : style, count, seed), [style, count, seed]);
  const validation = useMemo(() => validateGeometry(geometry), [geometry]);
  const cutPattern = useMemo(() => generateStyleCutPattern(cutStyle, count, seed, 1000, 700, organicVariant), [cutStyle, count, seed, organicVariant]);
  const figuralPartition = useMemo(() => {
    if (style !== "figural") return null;
    const outer = svgPathToMultiPolygon(activeOuterPath, 20);
    return generateNorthAmericanWildlifePartition(outer, 72, 17, 1000, 700);
  }, [style, customSilhouette, activeOuterPath]);
  const figuralPaths = useMemo(
    () => figuralPartition?.pieces.map(piece => multiPolygonToSvgPath(piece.geometry)) ?? [],
    [figuralPartition]
  );
  const uniformStyle: UniformInnerStyle | null = cutStyle === "organic"
    ? `organic-${organicVariant}` as UniformInnerStyle
    : (["maze", "dendrite", "handcrafted", "voronoi"].includes(cutStyle) ? cutStyle as UniformInnerStyle : null);
  const uniformPartition = useMemo(() => {
    if (style === "figural" || (!customSilhouette && !selectedStandardSilhouetteId) || !uniformStyle) return null;
    return generateUniformSilhouettePuzzle({
      outer: svgPathToMultiPolygon(activeOuterPath),
      style: uniformStyle,
      pieceCount: count,
      seed,
      width: 1000,
      height: 700
    });
  }, [style, customSilhouette, selectedStandardSilhouetteId, activeOuterPath, uniformStyle, count, seed]);
  const uniformPaths = useMemo(
    () => uniformPartition?.pieces.map(piece => multiPolygonToSvgPath(piece.geometry)) ?? [],
    [uniformPartition]
  );
  const cutValidation = useMemo(() => validateStyleCutPattern(cutPattern), [cutPattern]);
  const activeValidation = uniformPartition
    ? { valid: uniformPartition.valid, issues: uniformPartition.validation.issues }
    : useSharedEdgeEngine ? cutValidation : validation;
  const mazeTopology = cutPattern.mazeTopology;
  const mazePassagePaths = useMemo(() => mazeTopology ? buildMazePassagePaths(mazeTopology, 1000, 700) : [], [mazeTopology]);

  function download(name: string, content: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  }

  function buildSvgContent(): string {
    const image = photo ?? (style === "figural" ? artwork.src : "");
    const silhouetteMode = style === "figural" || !!uniformPartition;
    const clipAttribute = silhouetteMode ? ` clip-path="url(#outer-mask)"` : "";
    const artworkMarkup = image
      ? `<g transform="translate(500 350) rotate(${artRotation}) scale(${artScale / 100}) translate(-500 -350)"><image href="${image}" x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid slice"${clipAttribute}/></g>`
      : `<rect width="1000" height="700" fill="#e8e2d7"/>`;
    const pieceLines = !showLines ? "" : style === "figural"
      ? figuralPaths.map(path => `<path d="${path}" fill="none" stroke="#34433d" stroke-width="2" fill-rule="evenodd"/>`).join("")
      : uniformPartition
        ? uniformPaths.map(path => `<path d="${path}" fill="none" stroke="#34433d" stroke-width="2" fill-rule="evenodd"/>`).join("")
        : (useSharedEdgeEngine ? cutPattern.pieces : geometry.pieces).map(piece => `<path d="${piece.path}" fill="none" stroke="#34433d" stroke-width="2"/>`).join("");
    const mazeOverlay = showLines && !uniformPartition && useSharedEdgeEngine && cutStyle === "maze"
      ? `<g fill="none" stroke="#b36b3d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">${mazePassagePaths.map(path => `<path d="${path}"/>`).join("")}</g>`
      : "";
    const outer = silhouetteMode ? `<path d="${activeOuterPath}" fill="none" stroke="#263c35" stroke-width="5"/>` : "";
    const mask = silhouetteMode ? `<clipPath id="outer-mask"><path d="${activeOuterPath}" fill-rule="evenodd"/></clipPath>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700"><defs>${mask}</defs>${silhouetteMode ? `<g clip-path="url(#outer-mask)">${artworkMarkup}${pieceLines}</g>${outer}` : `${artworkMarkup}${pieceLines}${mazeOverlay}`}</svg>`;
  }

  function exportSvg() {
    download(style === "figural" ? "multipuzzle-template.svg" : "multipuzzle.svg", buildSvgContent(), "image/svg+xml");
  }

  function exportGeometrySnapshot() {
    if (!figuralPartition) return;
    const snapshot = createGeometrySnapshot(figuralPartition, {
      templateId: customSilhouette ? "user-silhouette.v1" : "na-mountain.reindeer",
      templateVersion: 1, seed: 17, requestedPieceCount: 72, width: 1000, height: 700
    });
    download("multipuzzle-geometry-v1.json", serializeGeometrySnapshot(snapshot), "application/json");
  }

  function exportPng() {
    const svgBlob = new Blob([buildSvgContent()], { type: "image/svg+xml" });
    const svgUrl = URL.createObjectURL(svgBlob);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 2000;
      canvas.height = 1400;
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(svgUrl);
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => {
        URL.revokeObjectURL(svgUrl);
        if (!blob) return;
        const pngUrl = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = pngUrl;
        anchor.download = "multipuzzle-preview.png";
        anchor.click();
        URL.revokeObjectURL(pngUrl);
      }, "image/png");
    };
    image.onerror = () => URL.revokeObjectURL(svgUrl);
    image.src = svgUrl;
  }


  function handlePhoto(file?: File) {
    if (!file) return;
    setPhoto(null); setPhotoError(null);
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowedTypes.has(file.type)) {
      setPhotoError("Yalnızca JPG, PNG veya WebP görsel yükleyebilirsin. SVG ve diğer dosya türleri kabul edilmez.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setPhotoError("Görsel dosyası 12 MB sınırını aşıyor.");
      return;
    }
    setPhotoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== "string") { setPhotoError("Görsel okunamadı. Başka bir dosya dene."); return; }
      const preview = new Image();
      preview.onload = () => {
        if (preview.width * preview.height > 40_000_000) { setPhotoError("Görsel 40 megapiksel sınırını aşıyor."); return; }
        setPhoto(dataUrl);
      };
      preview.onerror = () => setPhotoError("Dosya geçerli bir görsel olarak çözümlenemedi.");
      preview.src = dataUrl;
    };
    reader.onerror = () => setPhotoError("Görsel okunurken hata oluştu.");
    reader.readAsDataURL(file);
  }

  return <main className="app-shell">
    <header className="topbar"><div className="brand-mark">M</div><div><strong>Multipuzzle</strong><span>IMAGE TO PUZZLE STUDIO</span></div><div className="topbar-spacer"/><nav className="top-nav"><button className={view === "dashboard" ? "nav-active" : ""} onClick={() => setView("dashboard")}>Yönetim paneli</button><button className={view === "studio" ? "nav-active" : ""} onClick={() => setView("studio")}>Puzzle Studio</button></nav><button className="admin-launch" onClick={() => setShowTemplateCatalog(true)}>Şablon kataloğu</button><button className="admin-launch" onClick={() => setShowComposer(true)}>Kompozisyon</button><button className="admin-launch" onClick={() => setShowFigureAdmin(true)}>Figür kütüphanesi</button><span className="version">Admin Preview</span></header>
    {showFigureAdmin && <FigureLibraryAdmin onClose={() => setShowFigureAdmin(false)} /> }
    {showTemplateCatalog && <TemplateCatalogPanel onClose={() => setShowTemplateCatalog(false)} onSelect={templateId => { const selected = fixedTemplates.find(item => item.id === templateId); setSelectedTemplateId(templateId); setSelectedStandardSilhouetteId(null); setArtworkMode(selected?.artworkOptions[0]?.mode ?? "full-figure"); setCustomSilhouette(null); setStyle("figural"); setUseSharedEdgeEngine(false); setShowTemplateCatalog(false); setView("studio"); }} onSelectInnerStyle={selected => { if (selected === "organic-amoeba" || selected === "organic-coral") { setCutStyle("organic"); setOrganicVariant(selected === "organic-amoeba" ? "amoeba" : "coral"); } else { setCutStyle(selected); } setStyle("organic"); setUseSharedEdgeEngine(true); setCustomSilhouette(null); setShowTemplateCatalog(false); setView("studio"); }} onSelectStandardSilhouette={silhouetteId => { setSelectedStandardSilhouetteId(silhouetteId); setCustomSilhouette(null); if (style === "figural") setStyle("organic"); setUseSharedEdgeEngine(false); setShowTemplateCatalog(false); setView("studio"); }} /> }
    {showComposer && <TemplateComposer onClose={() => setShowComposer(false)} /> }
    {view === "dashboard" ? <AdminDashboard onOpenStudio={() => setView("studio")} onOpenFigures={() => setShowFigureAdmin(true)} onOpenTests={() => setView("tests")} onOpenTemplates={() => setShowTemplateCatalog(true)} onOpenComposer={() => setShowComposer(true)} onOpenReferences={() => setView("references")} onOpenCompositeAnimal={() => setView("composite-animal")} /> : view === "tests" ? <AdminTestCenter onBack={() => setView("dashboard")} /> : view === "references" ? <ReferenceDesignGallery onBack={() => setView("dashboard")} /> : view === "composite-animal" ? <CompositeAnimalComposer onBack={() => setView("dashboard")} /> : <>
    <section className="intro"><p className="eyebrow">INDEPENDENT GEOMETRY ENGINE</p><h1>Fotoğrafını seç.<br/><em>Kesim stilini belirle.</em></h1><p>Fotoğraf yalnızca görsel katmandır. Puzzle parçaları seçtiğin geometri stiline göre bağımsız oluşturulur.</p></section>
    <section className="workspace">
      <aside className="controls">
        <div className="section-heading"><span>01</span><h2>Kesim stili</h2></div>
        <div className="style-grid">{styles.map(item => <button key={item.id} className={style === item.id ? "style-card selected" : "style-card"} onClick={() => { setStyle(item.id); if (item.id === "figural") { setUseSharedEdgeEngine(false); } else { setCutStyle(item.id as CutStyle); setUseSharedEdgeEngine(true); } }}><span className={`style-icon ${item.id}`}/><strong>{item.name}</strong><small>{item.detail}</small></button>)}</div>
        {style !== "figural" && <div className="engine-switch">
          <div className="section-heading"><span>01B</span><h2>Ortak kenar kesim motoru</h2></div>
          <label className="field-label">Kesim geometrisi</label>
          <select value={cutStyle} onChange={e => { setCutStyle(e.target.value as CutStyle); setUseSharedEdgeEngine(true); }}>
            <option value="grid">Grid · Kare hücre</option><option value="voronoi">Voronoi · Organik eğrili hücreler</option><option value="angular">Angular · Zigzag</option><option value="classic">Classic · Klasik geçme</option><option value="organic">Organic · Akışkan organik hücreler</option><option value="maze">Maze · Koridor labirenti</option><option value="dendrite">Dendrite · Dallanan bölünme</option><option value="handcrafted">Handcrafted · Asimetrik</option>
          </select>
          {cutStyle === "organic" && <>
            <label className="field-label">Organic alt stili</label>
            <select value={organicVariant} onChange={e => { setOrganicVariant(e.target.value as OrganicVariant); }}>
              <option value="amoeba">Amoeba · Yumuşak ve yuvarlak</option>
              <option value="coral">Coral · Dallanan ve kıvrımlı</option>
            </select>
          </>}
          <button className={useSharedEdgeEngine ? "engine-toggle active" : "engine-toggle"} onClick={() => { setUseSharedEdgeEngine(!useSharedEdgeEngine); }}>{useSharedEdgeEngine ? "Yeni kesim motoru aktif" : "Yeni kesim motorunu önizle"}</button>
          <small className="engine-note">Bu motor, komşu parçaların ortak kenarını tek kez tanımlar. Organic için Amoeba ve Coral alt profilleri bulunur. Siluet kırpma işlemleri eğri çizgiler uygulanmadan önce kanonik hücre geometrisi üzerinde yapılır.</small>
        </div>}
        {style !== "figural" && <div className="engine-switch">
          <div className="section-heading"><span>02</span><h2>Dış siluet</h2></div>
          <p className="engine-note">Kedi, köpek, at veya başka bir hayvan siluetini yükle. Seçtiğin tek iç kesim stili bu konturun tamamını doldurur.</p>
          <SilhouetteImporter onUse={value => { setCustomSilhouette(value); }}/>
          {customSilhouette && <button className="clear-photo" onClick={() => { setCustomSilhouette(null); }}>Dikdörtgen çalışma alanına dön</button>}
          {customSilhouette && !uniformStyle && <p className="validation-note">Bu kesim türü henüz özel siluet kırpmasını desteklemiyor. Organic, Voronoi, Maze, Dendrite veya Handcrafted seç.</p>}
        </div>}

        {style === "figural" ? <>
          <div className="section-heading"><span>02</span><h2>Dış siluet şablonu</h2></div>
          <label className="field-label">Hazır hayvan silueti</label>
          <select value={selectedTemplateId} onChange={e => { const selected = fixedTemplates.find(item => item.id === e.target.value); setSelectedTemplateId(e.target.value); setArtworkMode(selected?.artworkOptions[0]?.mode ?? "full-figure"); }}>
            {fixedTemplates.map(item => <option key={item.id} value={item.id}>{item.name} · {animalCategories.find(c => c.id === item.outerCategory)?.label}</option>)}
          </select>
          <div className="template-info"><strong>{customSilhouette ? "Yüklenen özel dış kontur" : `${template.name} dış konturu`}</strong><small>Bağımsız dış siluet katmanı · 1000 × 700</small></div>
          <SilhouetteImporter onUse={value => { setCustomSilhouette(value); }}/>
          {customSilhouette && <button className="clear-photo" onClick={() => { setCustomSilhouette(null); }}>Hazır şablon siluetine dön</button>}

          <div className="section-heading"><span>03</span><h2>İç parça teması</h2></div>
          <div className="template-info"><strong>{animalCategories.find(c => c.id === template.innerCategory)?.label}</strong><small>Bu şablonun sabit tema kategorisi. İç figür geometrileri ayrı doğrulama aşamasındadır.</small></div>
          <label className="field-label">Önizleme parça sayısı <b>{count}</b></label>
          <input type="range" min="12" max="180" step="4" value={count} onChange={e => { setCount(Number(e.target.value)); }}/>

          <div className="section-heading"><span>04</span><h2>Görsel katmanı</h2></div>
          <label className="field-label">Hazır görsel seçeneği</label>
          <select value={artworkMode} onChange={e => { setArtworkMode(e.target.value as ArtworkMode); }}>
            <option value="thematic-fill">Tema görseli</option>
            <option value="full-figure">Tam figür görseli</option>
          </select>
          <label className="upload-box"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => handlePhoto(e.target.files?.[0])}/><span>＋</span><strong>{photo ? "Kişisel fotoğraf yüklendi · değiştir" : "Kendi fotoğrafını yükle"}</strong><small>JPG, PNG veya WebP · en fazla 12 MB</small></label>{photoError && <p className="validation-note" role="alert">{photoError}</p>}
          {photo && <><button className="clear-photo" onClick={() => { setPhoto(null); }}>Hazır görsele dön</button></>}
          <div className="template-status"><b>Şablon hazırlık durumu</b><span>✓ Dış siluet dosyası hazır</span><span>✓ İki görsel katmanı hazır</span><span>{figuralPartition?.validation.valid ? `✓ ${figuralPartition.pieces.filter(piece => piece.kind === "animal-motif").length} hayvan biçimli iç parça · ${figuralPartition.sharedEdges.internalEdgeCount} ortak kenar` : "◷ İç geometri kontrol gerektiriyor"}</span><span>◷ Lazer üretim ön kontrolü bekliyor</span></div>
        </> : <>
          <div className="section-heading"><span>02</span><h2>Parça ayarları</h2></div>
          <label className="field-label">Parça sayısı <b>{count}</b></label><input type="range" min="12" max="240" step="4" value={count} onChange={e => { setCount(Number(e.target.value)); }}/>
          <label className="field-label">Üretim tohumu <b>{seed}</b></label><input type="range" min="1" max="999" value={seed} onChange={e => { setSeed(Number(e.target.value)); }}/>
          <div className="section-heading"><span>03</span><h2>Görsel katmanı</h2></div>
          <label className="upload-box"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => handlePhoto(e.target.files?.[0])}/><span>＋</span><strong>{photo ? "Fotoğraf değiştir" : "Fotoğraf yükle"}</strong><small>JPG, PNG veya WebP · en fazla 12 MB</small></label>{photoError && <p className="validation-note" role="alert">{photoError}</p>}
          {photo && <><button className="clear-photo" onClick={() => { setPhoto(null); }}>Fotoğrafı kaldır</button></>}
        </>}
        <div className="section-heading"><span>05</span><h2>Görsel ölçeği ve açısı</h2></div>
        <label className="field-label">Ölçek <b>{artScale}%</b></label><input type="range" min="60" max="180" step="5" value={artScale} onChange={e => { setArtScale(Number(e.target.value)); }}/>
        <label className="field-label">Döndürme <b>{artRotation}°</b></label><input type="range" min="-180" max="180" step="5" value={artRotation} onChange={e => { setArtRotation(Number(e.target.value)); }}/>
        <label className="toggle"><input type="checkbox" checked={showLines} onChange={e => setShowLines(e.target.checked)}/> Parça çizgilerini göster</label>
        <div className="export-actions"><button onClick={exportSvg}>SVG dışa aktar</button><button className="secondary" onClick={exportPng}>PNG dışa aktar</button>{style === "figural" && <button className="secondary" disabled={!figuralPartition?.validation.valid || (figuralPartition?.sharedEdges.issues.length ?? 1) > 0} onClick={exportGeometrySnapshot}>Sürümlü geometri JSON</button>}<button className="secondary" onClick={() => download("multipuzzle.json", JSON.stringify({ ...(useSharedEdgeEngine ? cutPattern : geometry), mazeTopology: useSharedEdgeEngine && cutStyle === "maze" ? mazeTopology : null, template: style === "figural" ? { ...template, selectedOuterSilhouette: customSilhouette, innerPartition: figuralPartition } : null, uniformSilhouette: uniformPartition ? { outer: customSilhouette, style: uniformStyle, pieces: uniformPartition.pieces, validation: uniformPartition.validation, sharedEdges: uniformPartition.sharedEdges } : null, artwork: { source: photo ? "user-uploaded-not-embedded" : artwork.src, scale: artScale, rotation: artRotation } }, null, 2), "application/json")}>JSON</button></div>
      </aside>

      <section className="preview-panel">
        <div className="preview-head"><div><span className="eyebrow">CANLI ÖNİZLEME</span><h2>{style === "figural" ? `${template.name} · ${artwork.label}` : uniformPartition ? `${uniformStyle} · özel dış siluet` : `${styles.find(s => s.id === style)?.name} puzzle`}</h2></div><span className={(style === "figural" ? !!figuralPartition?.validation.valid : uniformPartition ? uniformPartition.valid : (useSharedEdgeEngine ? cutValidation.valid : validation.valid)) ? "status ok" : "status error"}>{style === "figural" ? (figuralPartition?.validation.valid ? "FİGÜRAL GEOMETRİ GEÇERLİ" : "KONTROL GEREKLİ") : (uniformPartition ? uniformPartition.valid ? "SİLUET GEOMETRİSİ GEÇERLİ" : "KONTROL GEREKLİ" : (useSharedEdgeEngine ? cutValidation.valid : validation.valid) ? "GEOMETRİ GEÇERLİ" : "KONTROL GEREKLİ")}</span></div>
        <div className={style === "figural" || uniformPartition ? "canvas-wrap figural-canvas" : "canvas-wrap"}>
          {style === "figural" ? <svg viewBox="0 0 1000 700" role="img" aria-label="Seçili hayvan dış siluetli puzzle şablonu">
            <defs><clipPath id="template-outer"><path d={activeOuterPath} fillRule="evenodd"/></clipPath></defs>
            <g transform={`translate(500 350) rotate(${artRotation}) scale(${artScale / 100}) translate(-500 -350)`}><image href={photo ?? artwork.src} x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid slice" clipPath="url(#template-outer)"/></g>
            {showLines && <g clipPath="url(#reindeer-outer)">{figuralPaths.map((path, index) => <path key={index} d={path} fill="none" stroke="#263d35" strokeWidth="2.2" opacity=".88" fillRule="evenodd"/>)}</g>}
            <path d={activeOuterPath} fill="none" stroke="#263d35" strokeWidth="5" strokeLinejoin="round" fillRule="evenodd"/>
          </svg> : uniformPartition ? <svg viewBox="0 0 1000 700" role="img" aria-label="Hayvan dış silueti içinde tek tip kesim geometrisi">
            <defs><clipPath id="uniform-outer"><path d={activeOuterPath} fillRule="evenodd"/></clipPath></defs>
            {photo ? <g transform={`translate(500 350) rotate(${artRotation}) scale(${artScale / 100}) translate(-500 -350)`}><image href={photo} x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid slice" clipPath="url(#uniform-outer)"/></g> : <path d={activeOuterPath} fill="#e8e2d7" fillRule="evenodd"/>}
            {showLines && <g clipPath="url(#uniform-outer)">{uniformPaths.map((path, index) => <path key={index} d={path} fill="none" stroke="#263d35" strokeWidth="2.2" opacity=".9" fillRule="evenodd"/>)}</g>}
            <path d={activeOuterPath} fill="none" stroke="#263d35" strokeWidth="5" strokeLinejoin="round" fillRule="evenodd"/>
          </svg> : <svg viewBox="0 0 1000 700" role="img" aria-label="Generated puzzle preview"><defs>{geometry.pieces.map(p => <clipPath id={`clip-${p.id}`} key={p.id}><path d={p.path}/></clipPath>)}</defs>{photo ? <g transform={`translate(500 350) rotate(${artRotation}) scale(${artScale / 100}) translate(-500 -350)`}><image href={photo} x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid slice"/></g> : <rect width="1000" height="700" fill="#e8e2d7"/>}{(useSharedEdgeEngine ? cutPattern.pieces : geometry.pieces).map(piece => <path key={piece.id} d={piece.path} fill="none" stroke={showLines ? "#3d4850" : "transparent"} strokeWidth="1.8"/>)}{showLines && useSharedEdgeEngine && cutStyle === "maze" && <g fill="none" stroke="#b36b3d" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" opacity=".95">{mazePassagePaths.map((path, index) => <path key={index} d={path}/>)}</g>}</svg>}
          {style !== "figural" && !photo && !uniformPartition && <div className="canvas-hint">Fotoğraf yüklediğinde burada puzzle önizlemesini göreceksin.</div>}
        </div>
        <div className="preview-meta"><span><b>{style === "figural" ? figuralPartition?.pieces.length ?? 0 : uniformPartition ? uniformPartition.pieces.length : useSharedEdgeEngine ? cutPattern.pieces.length : geometry.pieces.length}</b> önizleme parçası</span><span><b>{style === "figural" ? figuralPartition?.validation.valid ? (figuralPartition.validation.unionArea / figuralPartition.validation.outerArea * 100).toFixed(2) + "%" : "kontrol" : uniformPartition ? (uniformPartition.validation.piecesArea / uniformPartition.validation.outerArea * 100).toFixed(2) + "%" : useSharedEdgeEngine ? cutPattern.edges.length : (validation.coverage * 100).toFixed(2) + "%"}</b> {style === "figural" || uniformPartition ? "siluet kapsamı" : useSharedEdgeEngine ? "paylaşılan kenar" : "alan kapsamı"}</span><span><b>{seed}</b> seed</span></div>
        {style === "figural" ? <p className="validation-note">{figuralPartition?.validation.valid ? `${figuralPartition.pieces.filter(piece => piece.kind === "animal-motif").length} hayvan biçimli parça ve ${figuralPartition.pieces.filter(piece => piece.kind === "filler").length} tamamlayıcı parça üretildi. Alan kapsamı, motif çakışması ve ${figuralPartition.sharedEdges.internalEdgeCount} ortak iç kenar kontrolü geçti; makineye uygunluk ayrıca doğrulanmalıdır.` : figuralPartition?.validation.issues.join(" ") ?? "Figural geometri hazırlanıyor."}</p> : uniformPartition ? <p className="validation-note">{uniformPartition.valid ? `Dış siluet, yalnızca ${uniformStyle} stiliyle ${uniformPartition.pieces.length} gerçek kesim parçasına bölündü. Alan kapsamı ve ${uniformPartition.sharedEdges.internalEdgeCount} ortak iç kenar kontrolü geçti; makineye uygunluk ayrıca doğrulanmalıdır.` : uniformPartition.validation.issues.join(" ")}</p> : activeValidation.issues.length > 0 && <p className="validation-note">{activeValidation.issues.join(" ")}</p>}
        {useSharedEdgeEngine && <p className="validation-note">Ortak kenar topolojisi doğrulanır; fiziksel kesim toleransları ve gerçek eğri alanı doğrulaması henüz yapılmamıştır.</p>}{useSharedEdgeEngine && cutStyle === "maze" && <p className="validation-note">Maze koridorları ayrı bir görsel/topolojik katmandır; turuncu bağlantılar kesim çizgisi değildir. Puzzle parça sınırları gri çizgilerle gösterilir.</p>}
      </section>
    </section>
    </>}
    <footer>Multipuzzle · Private development workspace · Geometry first, image second.</footer>
  </main>;
}
