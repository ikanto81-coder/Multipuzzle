import { useMemo, useState } from "react";
import { generatePuzzle, validateGeometry, type PuzzleStyle } from "./geometry";
import { generateCutPattern, generateVoronoiCutPattern, validateCutPattern, type CutStyle } from "./cutGeometry";
import { generateIndependentCutPattern, validateIndependentCutPattern, type IndependentStyle } from "./independentCutEngines";
import { validateManufacturingPreflight, validatePiecePaintColorBudget } from "./manufacturingPreflight";
import { segmentArtworkByPiece } from "./artworkColorSegmentation";
import { generateReindeerWildlifePartition } from "./northAmericanWildlife";
import { animalCategories, fixedTemplates } from "./templateCatalog";
import type { MultiPolygon } from "./figuralGeometry";

type Result = { name: string; family: string; passed: boolean; details: string; caveat: string };

function runGeometryChecks(seed: number): Result[] {
  const results: Result[] = [];
  const legacyStyles: PuzzleStyle[] = ["organic", "maze", "dendrite", "handcrafted", "voronoi"];
  for (const style of legacyStyles) {
    const geometry = generatePuzzle(style, 48, seed);
    const validation = validateGeometry(geometry);
    results.push({
      name: style[0].toUpperCase() + style.slice(1) + " · legacy partition",
      family: "Alan kapsamı ve kapalı poligon",
      passed: validation.valid,
      details: validation.valid
        ? `${geometry.pieces.length} parça · %${(validation.coverage * 100).toFixed(3)} alan kapsamı`
        : validation.issues.join(" "),
      caveat: "Bu üretici stil başına ayrı tessellation motoru sağlamaz; sonuçlar bağımsız stil doğrulaması değildir."
    });
  }

  const independentStyles: IndependentStyle[] = ["organic", "maze", "dendrite", "handcrafted"];
  for (const style of independentStyles) {
    const pattern = generateIndependentCutPattern(style, 48, seed);
    const validation = validateIndependentCutPattern(pattern);
    results.push({
      name: style[0].toUpperCase() + style.slice(1) + " · independent engine",
      family: style === "organic" ? "Centroidal organic cell relaxation" : style === "maze" ? "Orthogonal maze-room partition" : style === "dendrite" ? "Recursive branching partition" : "Controlled irregular Voronoi seed field with curved seams",
      passed: validation.valid,
      details: validation.valid ? `${validation.pieceCount} parça · ${validation.edgeCount} ortak kenar · %${(validation.coverage * 100).toFixed(3)} kapsam · ${validation.overlapArea.toFixed(5)} çakışma alanı` : validation.issues.join(" "),
      caveat: "Önizleme motorlarının doğrulaması; dışbükey parça poligonlarında kapsam, çakışma, sınır ve kenar sahipliğini denetler. Kerf veya makine toleransını doğrulamaz."
    });
  }

  const cutStyles: CutStyle[] = ["grid", "angular", "classic"];
  for (const style of cutStyles) {
    const pattern = generateCutPattern(style, 6, 8, 1000, 700, seed);
    const validation = validateCutPattern(pattern);
    results.push({
      name: style[0].toUpperCase() + style.slice(1) + " · shared-edge grid",
      family: "Kanonik kenar sahipliği ve ters yönlü paylaşım",
      passed: validation.valid,
      details: validation.valid
        ? `${validation.pieceCount} parça · ${validation.edgeCount} kenar`
        : validation.issues.join(" "),
      caveat: "Bu kontrol topolojiyi doğrular; fiziksel kesim toleranslarını doğrulamaz."
    });
  }

  const voronoi = generateVoronoiCutPattern(48, seed);
  const voronoiValidation = validateCutPattern(voronoi);
  results.push({
    name: "Voronoi · canonical shared graph",
    family: "Hücresel komşuluk ve ortak kenar grafiği",
    passed: voronoiValidation.valid,
    details: voronoiValidation.valid
      ? `${voronoiValidation.pieceCount} hücre · ${voronoiValidation.edgeCount} kenar`
      : voronoiValidation.issues.join(" "),
    caveat: "Organik eğriler Voronoi hücre sınırlarına uygulanır; gerçek Organic motoru değildir."
  });
  const wildlife = generateReindeerWildlifePartition(72, seed);
  results.push({
    name: "Figural · Reindeer / North American wildlife",
    family: "Six animal motifs, Voronoi remainder and reciprocal shared-edge audit",
    passed: wildlife.validation.valid,
    details: `${wildlife.pieces.filter(piece => piece.kind === "animal-motif").length} animal motifs · ${wildlife.pieces.filter(piece => piece.kind === "filler").length} filler pieces · ${wildlife.sharedEdges.internalEdgeCount} shared internal edges · ${wildlife.sharedEdges.boundaryEdgeCount} silhouette edges`,
    caveat: "Deterministic preview geometry only. Static bundle persistence, kerf/bridge limits, paint-color budget and machine calibration are separate release gates."
  });

  const threeColorPass = validatePiecePaintColorBudget({ sample: ["#ffffff", "#222222", "#cc6633"] });
  const fourColorReject = validatePiecePaintColorBudget({ sample: ["#ffffff", "#222222", "#cc6633", "#00aa88"] });
  const artworkSegmentation = segmentArtworkByPiece(
    { width: 6, height: 1, data: new Uint8ClampedArray([255,0,0,255, 240,10,10,255, 0,255,0,255, 0,0,255,255, 255,255,0,255, 0,0,0,255]) },
    [{ pieceId: "segmentation-sample", mask: new Uint8Array([1,1,1,1,1,1]) }]
  );
  results.push({
    name: "Artwork · automatic three-color segmentation",
    family: "Per-piece deterministic palette reduction",
    passed: artworkSegmentation.valid && artworkSegmentation.pieces[0]?.palette.length <= 3,
    details: artworkSegmentation.valid ? `${artworkSegmentation.pieces[0].sourceColorCount} source colors → ${artworkSegmentation.pieces[0].palette.length} paint colors` : artworkSegmentation.issues.join(" "),
    caveat: "Core algorithm is connected to uploaded artwork and generated piece masks in the editor; full-resolution print separations remain outstanding."
  });

  results.push({
    name: "Laser · 3-color piece budget",
    family: "Merged-piece paint color count",
    passed: threeColorPass.valid && !fourColorReject.valid,
    details: "3 distinct colors accepted · 4 distinct colors rejected",
    caveat: "The metadata gate and deterministic palette reducer are connected to the editor; this sample check is not a physical paint or laser certification."
  });

  const outerCoverage = new Set<string>(fixedTemplates.map(template => template.outerCategory));
  const innerCoverage = new Set<string>(fixedTemplates.map(template => template.innerCategory));
  results.push({
    name: "Fixed template catalog coverage",
    family: "Nine animal categories · outer and inner theme coverage",
    passed: animalCategories.every(category => outerCoverage.has(category.id) && innerCoverage.has(category.id)),
    details: `${fixedTemplates.length} fixed template(s) · ${outerCoverage.size}/${animalCategories.length} outer categories · ${innerCoverage.size}/${animalCategories.length} inner categories`,
    caveat: "Only the reindeer / North American wildlife preview bundle is populated. Other categories are taxonomy entries, not release-ready templates."
  });

  const samplePiece: MultiPolygon = [[[[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]]]];
  const preflight = validateManufacturingPreflight(
    [samplePiece],
    { units: "mm", kerfMm: 0.2, minimumPieceAreaMm2: 100, minimumPieceWidthMm: 5, minimumFeatureMm: 1 }
  );
  results.push({
    name: "Manufacturing · dimensional preflight",
    family: "Nominal mm dimensions, minimum area, width and contour checks",
    passed: preflight.valid,
    details: preflight.valid ? `Örnek parça geçti · ${preflight.totalAreaMm2.toFixed(0)} mm²` : preflight.issues.join(" "),
    caveat: "Yalnızca nominal ölçü ön kontrolüdür. Kerf offset uygulanmaz; makine/kontrplak kalibrasyonu ve kesim kuponu testi gereklidir."
  });
  return results;
}

export default function AdminTestCenter({ onBack }: { onBack: () => void }) {
  const [seed, setSeed] = useState(17);
  const [runId, setRunId] = useState(0);
  const results = useMemo(() => runGeometryChecks(seed), [seed, runId]);
  const passed = results.filter(item => item.passed).length;
  const failed = results.length - passed;

  return <main className="admin-dashboard test-center">
    <div className="test-center-toolbar">
      <button className="test-back" onClick={onBack}>← Dashboard</button>
      <span className="private-pill">Yerel yönetici test alanı</span>
    </div>
    <section className="dashboard-welcome">
      <div><p className="eyebrow">GEOMETRY QUALITY GATE</p><h1>Geometri<br/><em>test merkezi.</em></h1><p>Bu testler mevcut üreticileri deterministik olarak çalıştırır ve kod içindeki doğrulayıcıların sonucunu gösterir.</p></div>
      <button className="primary-cta" onClick={() => setRunId(value => value + 1)}>Testleri yeniden çalıştır ↻</button>
    </section>
    <section className="dashboard-stats">
      <article><span>TEST SENARYOSU</span><strong>{results.length}</strong><small>Mevcut geometri kontrolleri</small></article>
      <article><span>BAŞARILI</span><strong>{passed}</strong><small>Doğrulayıcı hatasız geçti</small></article>
      <article><span>BAŞARISIZ</span><strong>{failed}</strong><small>İnceleme gerektiren senaryo</small></article>
    </section>
    <section className="test-controls">
      <label>Deterministik seed <input type="number" min="1" max="999999" value={seed} onChange={event => setSeed(Math.max(1, Number(event.target.value) || 1))}/></label>
      <span>Seed değişince testler otomatik yeniden hesaplanır.</span>
    </section>
    <section className="dashboard-section">
      <div className="dashboard-section-head"><div><p className="eyebrow">TEST RAPORU</p><h2>Geometri doğrulama sonuçları</h2></div><span className="private-pill">Tarayıcı içinde çalışır</span></div>
      <div className="test-results">{results.map(result => <article className="test-result" key={result.name}>
        <div className="test-result-head"><div><strong>{result.name}</strong><small>{result.family}</small></div><span className={result.passed ? "test-badge passed" : "test-badge failed"}>{result.passed ? "GEÇTİ" : "HATA"}</span></div>
        <p>{result.details}</p><small className="test-caveat">{result.caveat}</small>
      </article>)}</div>
    </section>
    <section className="dashboard-bottom"><div><p className="eyebrow">TEST SINIRLARI</p><h2>Başarılı test, üretim onayı değildir.</h2><p>Bu panel; bağımsız motorlarda kapalı kontur, kenar sahipliği, tahta sınırları, alan kapsamı ve dışbükey poligonlar arası çakışmayı denetler. Siluet kırpma için ayrı bileşim testleri vardır; bu kontrol henüz burada birleştirilmiş üretim akışı değildir. Boyutsal ön kontrol eklendi; gerçek kerf offset, minimum boğaz ölçüsünün tam geometrik analizi ve makineye özel üretim doğrulaması henüz uygulanmamıştır.</p></div></section>
  </main>;
}
