import { useMemo, useRef, useState } from "react";
import { composeTemplates, transformTemplateGeometry, type TemplatePlacement, type ComposableTemplate } from "./templateComposition";
import { multiPolygonArea, multiPolygonToSvgPath, unionMotifs } from "./figuralGeometry";
import { generateReindeerWildlifePartition } from "./northAmericanWildlife";
import { REINDEER_SILHOUETTE_GEOMETRY } from "./reindeerTemplate";

const BOARD = { width: 2400, height: 1600 };
type PlacementState = TemplatePlacement & { id: string };

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function TemplateComposer({ onClose }: { onClose: () => void }) {
  const [placements, setPlacements] = useState<PlacementState[]>([
    { id: "placement-1", templateId: "na-mountain.reindeer.v1", transform: { x: 100, y: 100, scale: .6, rotation: 0 } }
  ]);
  const boardRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ pointerId: number; placementId: string; startX: number; startY: number; originX: number; originY: number } | null>(null);
  const partition = useMemo(() => generateReindeerWildlifePartition(72, 17), []);
  const template: ComposableTemplate = useMemo(() => ({
    id: "na-mountain.reindeer.v1", version: 1, name: "Ren geyiği · Kuzey Amerika yaban hayatı",
    style: "figural", width: 1000, height: 700,
    pieces: partition.pieces.map(piece => piece.geometry)
  }), [partition]);
  const composition = useMemo(() => composeTemplates(
    [template],
    placements.map(({ templateId, transform }) => ({ templateId, transform })),
    BOARD.width, BOARD.height
  ), [template, placements]);
  const outerGeometries = useMemo(() => placements.map(placement =>
    transformTemplateGeometry(REINDEER_SILHOUETTE_GEOMETRY, placement.transform)
  ), [placements]);
  const boundsValid = outerGeometries.every(geometry => {
    const points = geometry.flatMap(polygon => polygon.flatMap(ring => ring));
    return points.length > 0 && points.every(([x, y]) => x >= 0 && y >= 0 && x <= BOARD.width && y <= BOARD.height);
  });
  const sumOuterArea = outerGeometries.reduce((sum, geometry) => sum + multiPolygonArea(geometry), 0);
  const outerUnion = useMemo(() => {
    if (!outerGeometries.length) return [];
    try { return unionMotifs(outerGeometries[0], outerGeometries.slice(1)); }
    catch { return []; }
  }, [outerGeometries]);
  const unionValid = outerUnion.length > 0;
  const overlapArea = unionValid ? Math.max(0, sumOuterArea - multiPolygonArea(outerUnion)) : Infinity;
  const noOverlap = unionValid && overlapArea < 1;
  const valid = partition.validation.valid && partition.sharedEdges.issues.length === 0 && boundsValid && noOverlap;
  const piecePaths = composition.pieces.map(piece => multiPolygonToSvgPath(piece.geometry));
  const outerPaths = outerGeometries.map(multiPolygonToSvgPath);

  function updatePlacement(id: string, patch: Partial<PlacementState["transform"]>) {
    setPlacements(current => current.map(item => item.id === id
      ? { ...item, transform: { ...item.transform, ...patch } }
      : item));
  }

  function addPlacement() {
    if (placements.length >= 6) return;
    const index = Math.max(0, ...placements.map(item => Number(item.id.split("-").at(-1)) || 0));
    const next = index + 1;
    const slot = placements.length;
    setPlacements(current => [...current, {
      id: `placement-${next}`,
      templateId: "na-mountain.reindeer.v1",
      transform: { x: 80 + (slot % 3) * 760, y: 80 + Math.floor(slot / 3) * 680, scale: .42, rotation: 0 }
    }]);
  }

  function exportSvg() {
    const outlines = outerPaths.map(path => `<path d="${path}" fill="#f4f6ef" fill-rule="evenodd" stroke="#294b3d" stroke-width="5"/>`).join("");
    const cuts = piecePaths.map(path => `<path d="${path}" fill="none" stroke="#34433d" stroke-width="2"/>`).join("");
    download("multipuzzle-composition.svg",
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOARD.width} ${BOARD.height}">${outlines}${cuts}</svg>`,
      "image/svg+xml");
  }

  function exportJson() {
    download("multipuzzle-composition.json", JSON.stringify({
      board: BOARD, placements, validation: { valid, boundsValid, noOverlap, overlapArea },
      pieces: composition.pieces.map(piece => ({ sourceTemplateId: piece.sourceTemplateId, sourcePieceIndex: piece.sourcePieceIndex, geometry: piece.geometry }))
    }, null, 2), "application/json");
  }

  return <div className="composer-backdrop" role="presentation" onMouseDown={event => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className="composer-panel" role="dialog" aria-modal="true" aria-label="Çoklu şablon kompozisyon editörü">
      <header className="composer-head">
        <div><span className="eyebrow">MULTIPUZZLE · LAYOUT</span><h2>Çoklu şablon kompozisyonu</h2><p>Hazır puzzle şablonlarını tek üretim tahtasında ölçekle, döndür ve yerleştir.</p></div>
        <button className="clear-photo" onClick={onClose}>Kapat ✕</button>
      </header>
      <div className="composer-toolbar">
        <button onClick={addPlacement} disabled={placements.length >= 6}>＋ Şablon ekle ({placements.length}/6)</button>
        <span className={valid ? "composer-valid" : "composer-warning"}>{valid ? "Yerleşim geometrisi geçerli" : "Yerleşim kontrolü gerekli"}</span>
        <span>{composition.pieces.length} toplam parça</span>
      </div>
      <div className="composer-workspace">
        <div className="composer-board">
          <svg
            ref={boardRef}
            viewBox={`0 0 ${BOARD.width} ${BOARD.height}`}
            role="img"
            aria-label="Birleşik puzzle üretim tahtası. Şablonları sürükleyerek taşıyabilirsin."
            onPointerMove={event => {
              const drag = dragRef.current;
              const rect = boardRef.current?.getBoundingClientRect();
              if (!drag || drag.pointerId !== event.pointerId || !rect || rect.width === 0 || rect.height === 0) return;
              const x = (event.clientX - rect.left) * BOARD.width / rect.width;
              const y = (event.clientY - rect.top) * BOARD.height / rect.height;
              updatePlacement(drag.placementId, { x: drag.originX + x - drag.startX, y: drag.originY + y - drag.startY });
            }}
            onPointerUp={event => { if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null; }}
            onPointerCancel={event => { if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null; }}
          >
            <rect width={BOARD.width} height={BOARD.height} fill="#f5f7f1"/>
            {placements.map((placement, placementIndex) => {
              const start = placementIndex * partition.pieces.length;
              const placedPieces = composition.pieces.slice(start, start + partition.pieces.length);
              return <g
                key={placement.id}
                style={{ cursor: "grab", touchAction: "none" }}
                onPointerDown={event => {
                  if (event.button !== 0) return;
                  const rect = boardRef.current?.getBoundingClientRect();
                  if (!rect || rect.width === 0 || rect.height === 0) return;
                  dragRef.current = {
                    pointerId: event.pointerId,
                    placementId: placement.id,
                    startX: (event.clientX - rect.left) * BOARD.width / rect.width,
                    startY: (event.clientY - rect.top) * BOARD.height / rect.height,
                    originX: placement.transform.x,
                    originY: placement.transform.y
                  };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
              >
                <path d={outerPaths[placementIndex]} fill="#e8eee4" fillRule="evenodd" stroke="#294b3d" strokeWidth="5"/>
                {placedPieces.map((piece, pieceIndex) => <path key={`${placement.id}-piece-${pieceIndex}`} d={multiPolygonToSvgPath(piece.geometry)} fill="none" stroke="#4b5d51" strokeWidth="2.2"/>) }
              </g>;
            })}
          </svg>
        </div>
        <aside className="composer-controls">
          {placements.map((placement, index) => <article className="composer-placement" key={placement.id}>
            <div className="composer-placement-head"><strong>Şablon {index + 1} · Ren geyiği</strong>
              <button className="clear-photo" disabled={placements.length === 1} onClick={() => setPlacements(current => current.filter(item => item.id !== placement.id))}>Kaldır</button>
            </div>
            <div className="composer-number-grid">
              <label>X<input type="number" value={placement.transform.x} onChange={event => updatePlacement(placement.id, { x: Number(event.target.value) })}/></label>
              <label>Y<input type="number" value={placement.transform.y} onChange={event => updatePlacement(placement.id, { y: Number(event.target.value) })}/></label>
            </div>
            <label>Ölçek <b>{Math.round(placement.transform.scale * 100)}%</b><input type="range" min=".25" max=".7" step=".01" value={placement.transform.scale} onChange={event => updatePlacement(placement.id, { scale: Number(event.target.value) })}/></label>
            <label>Döndürme <b>{placement.transform.rotation}°</b><input type="range" min="-180" max="180" step="5" value={placement.transform.rotation} onChange={event => updatePlacement(placement.id, { rotation: Number(event.target.value) })}/></label>
          </article>)}
        </aside>
      </div>
      <div className="composer-validation">
        <span>{boundsValid ? "✓ Tahta sınırları içinde" : "✕ Tahta dışına taşan şablon var"}</span>
        <span>{noOverlap ? "✓ Şablonlar çakışmıyor" : `✕ ${overlapArea.toFixed(2)} px² şablon çakışması`}</span>
        <span>{partition.sharedEdges.internalEdgeCount} doğrulanmış ortak iç kenar / şablon</span>
      </div>
      <footer className="composer-footer">
        <small>Şu anda katalogda yalnızca ren geyiği paketi mevcut; birden fazla yerleşim aynı sabit paketin kopyalarını kullanır. Yeni farklı şablonlar eklendikçe seçilebilir hale gelir.</small>
        <div><button className="secondary" disabled={!valid} onClick={exportJson}>JSON dışa aktar</button><button disabled={!valid} onClick={exportSvg}>SVG dışa aktar</button></div>
      </footer>
    </section>
  </div>;
}
