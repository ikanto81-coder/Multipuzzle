import { useMemo, useState } from "react";
import { generateCompositePuzzleFromStyle } from "./compositePuzzle";
import { generateNorthAmericanWildlifePartition } from "./northAmericanWildlife";
import { REINDEER_SILHOUETTE_GEOMETRY, REINDEER_SILHOUETTE_PATH } from "./reindeerTemplate";
import { multiPolygonToSvgPath } from "./figuralGeometry";
import type { UniformInnerStyle } from "./puzzleDesign";
import type { MultiPolygon } from "./figuralGeometry";

const STYLE_OPTIONS: Array<{ value: UniformInnerStyle; label: string }> = [
  { value: "organic-amoeba", label: "Organic · Amoeba" },
  { value: "organic-coral", label: "Organic · Coral" },
  { value: "voronoi", label: "Voronoi" },
  { value: "maze", label: "Maze" },
  { value: "dendrite", label: "Dendrite" },
  { value: "handcrafted", label: "Handcrafted" }
];

function transformMotif(geometry: MultiPolygon, transform: { x: number; y: number; scale: number; rotation: number }): MultiPolygon {
  const points = geometry.flatMap(polygon => polygon.flatMap(ring => ring));
  if (!points.length) return geometry;
  const cx = (Math.min(...points.map(point => point[0])) + Math.max(...points.map(point => point[0]))) / 2;
  const cy = (Math.min(...points.map(point => point[1])) + Math.max(...points.map(point => point[1]))) / 2;
  const radians = transform.rotation * Math.PI / 180;
  const cos = Math.cos(radians), sin = Math.sin(radians);
  return geometry.map(polygon => polygon.map(ring => ring.map(([x, y]) => {
    const sx = (x - cx) * transform.scale, sy = (y - cy) * transform.scale;
    return [cx + transform.x + sx * cos - sy * sin, cy + transform.y + sx * sin + sy * cos] as [number, number];
  })));
}
function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function CompositeAnimalComposer({ onBack }: { onBack: () => void }) {
  const [fillerStyle, setFillerStyle] = useState<UniformInnerStyle>("organic-amoeba");
  const [pieceCount, setPieceCount] = useState(72);
  const prepared = useMemo(
    () => generateNorthAmericanWildlifePartition(REINDEER_SILHOUETTE_GEOMETRY, 72, 17),
    []
  );
  const motifs = useMemo(
    () => prepared.pieces.filter(piece => piece.kind === "animal-motif"),
    [prepared]
  );
  const [selectedMotifIds, setSelectedMotifIds] = useState<string[]>(() => motifs.map(piece => piece.id));
  const [motifTransforms, setMotifTransforms] = useState<Record<string, { x: number; y: number; scale: number; rotation: number }>>({});
  const activeMotifs = motifs.filter(piece => selectedMotifIds.includes(piece.id)).map(piece => ({ ...piece, geometry: transformMotif(piece.geometry, motifTransforms[piece.id] ?? { x: 0, y: 0, scale: 1, rotation: 0 }) }));
  const composition = useMemo(() => generateCompositePuzzleFromStyle({
    outer: REINDEER_SILHOUETTE_GEOMETRY,
    animalMotifs: activeMotifs.map(piece => ({
      id: piece.id,
      label: piece.label ?? piece.id,
      geometry: piece.geometry
    })),
    fillerStyle,
    pieceCount,
    seed: 17,
    width: 1000,
    height: 700
  }), [activeMotifs, fillerStyle, pieceCount]);
  const paths = useMemo(() => composition.pieces.map(piece => ({
    ...piece,
    path: multiPolygonToSvgPath(piece.geometry)
  })), [composition]);

  function updateMotifTransform(id: string, patch: Partial<{ x: number; y: number; scale: number; rotation: number }>) {
    setMotifTransforms(current => { const previous = current[id] ?? { x: 0, y: 0, scale: 1, rotation: 0 }; return { ...current, [id]: { x: patch.x ?? previous.x, y: patch.y ?? previous.y, scale: patch.scale ?? previous.scale, rotation: patch.rotation ?? previous.rotation } }; });
  }

  function toggleMotif(id: string, checked: boolean) {
    setSelectedMotifIds(current => {
      if (checked) return current.includes(id) ? current : [...current, id];
      if (current.length <= 1) return current;
      return current.filter(item => item !== id);
    });
  }

  function exportSvg() {
    const pieces = paths.map(piece => {
      const fill = piece.role === "animal-motif" ? "#e5d1b5" : "#f2efe8";
      return `<path d="${piece.path}" fill="${fill}" fill-rule="evenodd" stroke="#34483d" stroke-width="2.2" stroke-linejoin="round"/>`;
    }).join("");
    download("multipuzzle-animal-composite.svg",
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700"><path d="${REINDEER_SILHOUETTE_PATH}" fill="#f2efe8" fill-rule="evenodd"/>${pieces}<path d="${REINDEER_SILHOUETTE_PATH}" fill="none" stroke="#263d35" stroke-width="5" fill-rule="evenodd"/></svg>`,
      "image/svg+xml");
  }

  function exportJson() {
    download("multipuzzle-animal-composite.json", JSON.stringify({
      outerSilhouetteId: "na-mountain.reindeer.v1",
      designMode: "animal-figures-and-fill",
      fillerStyle,
      selectedAnimalMotifs: activeMotifs.map(piece => ({ id: piece.id, label: piece.label, transform: motifTransforms[piece.id] ?? { x: 0, y: 0, scale: 1, rotation: 0 }, geometry: piece.geometry })),
      validation: composition.validation,
      sharedEdges: composition.sharedEdges,
      pieces: composition.pieces
    }, null, 2), "application/json");
  }

  return <main className="admin-dashboard composite-animal-composer">
    <div className="test-center-toolbar"><button className="test-back" onClick={onBack}>← Dashboard</button><span className="private-pill">Birleşik hayvan puzzle · prototip</span></div>
    <section className="dashboard-welcome"><div><p className="eyebrow">MULTIPUZZLE · FIGURAL COMPOSER</p><h1>Hayvanlar birleşsin,<br/><em>ana figür tamamlansın.</em></h1><p>Hayvan siluetleri gerçek kesim parçalarıdır. Kalan alan, seçtiğin tek geometri stiliyle tamamlanır.</p></div></section>
    <div className="composite-layout">
      <aside className="composite-controls">
        <div className="section-heading"><span>01</span><h2>Tamamlayıcı geometri</h2></div>
        <label className="field-label">İç parça stili</label>
        <select value={fillerStyle} onChange={event => setFillerStyle(event.target.value as UniformInnerStyle)}>
          {STYLE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <label className="field-label">Tamamlayıcı parça sayısı <b>{pieceCount}</b></label>
        <input type="range" min="24" max="160" step="4" value={pieceCount} onChange={event => setPieceCount(Number(event.target.value))}/>
        <div className="section-heading"><span>02</span><h2>Hayvan figürlü parçalar</h2></div>
        <p className="engine-note">Her hayvan ayrı bir kesim parçası olarak kalır. En az bir figür seçili olmalıdır.</p>
        <div className="composite-motif-list">{motifs.map(piece => {
          const transform = motifTransforms[piece.id] ?? { x: 0, y: 0, scale: 1, rotation: 0 };
          return <article className="composite-motif-editor" key={piece.id}>
            <label><input type="checkbox" checked={selectedMotifIds.includes(piece.id)} onChange={event => toggleMotif(piece.id, event.target.checked)}/><span>{piece.label}</span></label>
            {selectedMotifIds.includes(piece.id) && <div className="composite-motif-transform">
              <label>Yatay konum <b>{transform.x}px</b><input type="range" min="-180" max="180" step="2" value={transform.x} onChange={event => updateMotifTransform(piece.id, {x:Number(event.target.value)})}/></label>
              <label>Dikey konum <b>{transform.y}px</b><input type="range" min="-140" max="140" step="2" value={transform.y} onChange={event => updateMotifTransform(piece.id, {y:Number(event.target.value)})}/></label>
              <label>Ölçek <b>{Math.round(transform.scale*100)}%</b><input type="range" min=".5" max="1.5" step=".05" value={transform.scale} onChange={event => updateMotifTransform(piece.id, {scale:Number(event.target.value)})}/></label>
              <label>Döndürme <b>{transform.rotation}°</b><input type="range" min="-180" max="180" step="5" value={transform.rotation} onChange={event => updateMotifTransform(piece.id, {rotation:Number(event.target.value)})}/></label>
            </div>}
          </article>;
        })}</div>
        <div className="export-actions"><button onClick={exportSvg} disabled={!composition.valid}>SVG dışa aktar</button><button className="secondary" onClick={exportJson} disabled={!composition.valid}>JSON</button></div>
      </aside>
      <section className="preview-panel composite-preview">
        <div className="preview-head"><div><span className="eyebrow">CANLI KOMPOZİSYON</span><h2>Ren geyiği dış silueti</h2></div><span className={composition.valid ? "status ok" : "status error"}>{composition.valid ? "GEOMETRİ GEÇERLİ" : "KONTROL GEREKLİ"}</span></div>
        <div className="canvas-wrap figural-canvas">
          <svg viewBox="0 0 1000 700" role="img" aria-label="Hayvan biçimli gerçek kesim parçalarıyla tamamlanan ren geyiği puzzle">
            <path d={REINDEER_SILHOUETTE_PATH} fill="#f2efe8" fillRule="evenodd"/>
            {paths.map(piece => <path key={piece.id} d={piece.path} fill={piece.role === "animal-motif" ? "#e5d1b5" : "none"} stroke="#34483d" strokeWidth="2.2" strokeLinejoin="round" fillRule="evenodd"/>)}
            <path d={REINDEER_SILHOUETTE_PATH} fill="none" stroke="#263d35" strokeWidth="5" fillRule="evenodd"/>
          </svg>
        </div>
        <div className="preview-meta"><span><b>{composition.pieces.length}</b> toplam parça</span><span><b>{activeMotifs.length}</b> hayvan figürü</span><span><b>{composition.sharedEdges.internalEdgeCount}</b> ortak iç kenar</span></div>
        <p className="validation-note">{composition.valid ? `Tüm hayvan figürleri ayrı kesim parçaları olarak korunuyor. Kalan alan ${fillerStyle} stiliyle dolduruldu; alan dengesi ve ortak kenar kontrolü geçti. Makineye uygunluk ayrıca doğrulanmalıdır.` : composition.validation.issues.join(" ")}</p>
      </section>
    </div>
  </main>;
}
