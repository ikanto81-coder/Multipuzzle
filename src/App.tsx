import { useMemo, useState } from "react";
import { generatePuzzle, validateGeometry, type PuzzleStyle } from "./geometry";

const styles: { id: PuzzleStyle; name: string; detail: string }[] = [
  { id: "organic", name: "Organic", detail: "Akıcı ve doğal" },
  { id: "maze", name: "Maze", detail: "Labirent kıvrımları" },
  { id: "dendrite", name: "Dendrite", detail: "Dallanan dağılım" },
  { id: "handcrafted", name: "Handcrafted", detail: "Serbest ve sanatsal" },
  { id: "voronoi", name: "Voronoi", detail: "Hücresel çokgenler" },
  { id: "figural", name: "Figural / Whimsy", detail: "Hayvan ve obje siluetleri" }
];

export default function App() {
  const [style, setStyle] = useState<PuzzleStyle>("organic");
  const [count, setCount] = useState(80);
  const [seed, setSeed] = useState(17);
  const [photo, setPhoto] = useState<string | null>(null);
  const [showLines, setShowLines] = useState(true);
  const geometry = useMemo(() => generatePuzzle(style, count, seed), [style, count, seed]);
  const validation = useMemo(() => validateGeometry(geometry), [geometry]);

  function download(name: string, content: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  }

  function exportSvg() {
    const image = photo ? `<image href="${photo}" x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid slice"/>` : `<rect width="1000" height="700" fill="#e8e2d7"/>`;
    const clips = geometry.pieces.map(p => `<clipPath id="p${p.id}"><path d="${p.path}"/></clipPath>`).join("");
    const fills = geometry.pieces.map(p => `<path d="${p.path}" fill="none" stroke="#343a40" stroke-width="1.4"/>`).join("");
    const content = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1000 700"><defs>${clips}</defs><g>${geometry.pieces.map(p => `<g clip-path="url(#p${p.id})">${image}</g>`).join("")}</g>${fills}</svg>`;
    download("multipuzzle.svg", content, "image/svg+xml");
  }

  const svgMarkup = geometry.pieces.map(piece => (
    <g key={piece.id}>
      {photo ? <image href={photo} x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid slice" clipPath={`url(#clip-${piece.id})`} /> : null}
      <path d={piece.path} fill={photo ? "transparent" : "#e8e2d7"} stroke={showLines ? "#3d4850" : "transparent"} strokeWidth="1.8" />
    </g>
  ));

  return <main className="app-shell">
    <header className="topbar"><div className="brand-mark">M</div><div><strong>Multipuzzle</strong><span>IMAGE TO PUZZLE STUDIO</span></div><div className="topbar-spacer"/><span className="version">Prototype 0.1</span></header>
    <section className="intro"><p className="eyebrow">INDEPENDENT GEOMETRY ENGINE</p><h1>Fotoğrafını seç.<br/><em>Kesim stilini belirle.</em></h1><p>Fotoğraf yalnızca görsel katmandır. Puzzle parçaları seçtiğin geometri stiline göre bağımsız oluşturulur.</p></section>
    <section className="workspace">
      <aside className="controls">
        <div className="section-heading"><span>01</span><h2>Kesim stili</h2></div>
        <div className="style-grid">{styles.map(item => <button key={item.id} className={style === item.id ? "style-card selected" : "style-card"} onClick={() => setStyle(item.id)}><span className={`style-icon ${item.id}`}/><strong>{item.name}</strong><small>{item.detail}</small></button>)}</div>
        <div className="section-heading"><span>02</span><h2>Parça ayarları</h2></div>
        <label className="field-label">Parça sayısı <b>{count}</b></label><input type="range" min="12" max="240" step="4" value={count} onChange={e => setCount(Number(e.target.value))}/>
        <label className="field-label">Üretim tohumu <b>{seed}</b></label><input type="range" min="1" max="999" value={seed} onChange={e => setSeed(Number(e.target.value))}/>
        <div className="section-heading"><span>03</span><h2>Görsel katmanı</h2></div>
        <label className="upload-box"><input type="file" accept="image/*" onChange={e => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onload = () => setPhoto(String(reader.result)); reader.readAsDataURL(file); } }}/><span>＋</span><strong>{photo ? "Fotoğraf değiştir" : "Fotoğraf yükle"}</strong><small>JPG, PNG veya WebP</small></label>
        <label className="toggle"><input type="checkbox" checked={showLines} onChange={e => setShowLines(e.target.checked)}/> Parça çizgilerini göster</label>
        <div className="export-actions"><button onClick={exportSvg}>SVG dışa aktar</button><button className="secondary" onClick={() => download("multipuzzle.json", JSON.stringify(geometry, null, 2), "application/json")}>JSON</button></div>
      </aside>
      <section className="preview-panel"><div className="preview-head"><div><span className="eyebrow">CANLI ÖNİZLEME</span><h2>{styles.find(s => s.id === style)?.name} puzzle</h2></div><span className={validation.valid ? "status ok" : "status error"}>{validation.valid ? "GEOMETRİ GEÇERLİ" : "KONTROL GEREKLİ"}</span></div>
        <div className="canvas-wrap"><svg viewBox="0 0 1000 700" role="img" aria-label="Generated puzzle preview"><defs>{geometry.pieces.map(p => <clipPath id={`clip-${p.id}`} key={p.id}><path d={p.path}/></clipPath>)}</defs>{photo ? <image href={photo} x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid slice"/> : <rect width="1000" height="700" fill="#e8e2d7"/>}{svgMarkup}</svg>{!photo && <div className="canvas-hint">Fotoğraf yüklediğinde burada puzzle önizlemesini göreceksin.</div>}</div>
        <div className="preview-meta"><span><b>{geometry.pieces.length}</b> parça</span><span><b>{(validation.coverage * 100).toFixed(2)}%</b> alan kapsamı</span><span><b>{seed}</b> seed</span></div>
        {validation.issues.length > 0 && <p className="validation-note">{validation.issues.join(" ")}</p>}
      </section>
    </section>
    <footer>Multipuzzle · Geometry first, image second.</footer>
  </main>;
}