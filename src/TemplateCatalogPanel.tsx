import { useMemo, useState } from "react";
import { animalCategories, fixedTemplates } from "./templateCatalog";
import { generateStyleCellGeometry } from "./styleGeometry";
import { multiPolygonToSvgPath } from "./figuralGeometry";
import type { UniformInnerStyle } from "./puzzleDesign";
import { innerStyleCatalog } from "./innerStyleCatalog";
import { standardSilhouettes, standardSilhouetteGroups } from "./standardSilhouettes";

type Props = { onClose: () => void; onSelect: (templateId: string) => void; onSelectInnerStyle: (style: UniformInnerStyle) => void; onSelectStandardSilhouette: (silhouetteId: string) => void };

export default function TemplateCatalogPanel({ onClose, onSelect, onSelectInnerStyle, onSelectStandardSilhouette }: Props) {
  const [axis, setAxis] = useState<"outer" | "inner" | "standard">("outer");
  const [category, setCategory] = useState("all");
  const visible = fixedTemplates.filter(template => {
    const templateCategory = axis === "outer" ? template.outerCategory : template.innerCategory;
    return axis === "standard" || category === "all" || templateCategory === category;
  });
  const categoryName = (id: string) => animalCategories.find(item => item.id === id)?.label ?? id;
  const previews = useMemo(() => Object.fromEntries(innerStyleCatalog.map((style, index) => [
    style.id,
    generateStyleCellGeometry(style.id, 18, 41 + index * 13, 240, 160).map(multiPolygonToSvgPath)
  ])) as Record<UniformInnerStyle, string[]>, []);

  return <div className="template-catalog-backdrop" role="presentation" onMouseDown={event => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className="template-catalog-panel" role="dialog" aria-modal="true" aria-label="Sabit şablon kataloğu">
      <header className="template-catalog-head">
        <div><span className="eyebrow">MULTIPUZZLE · FIXED LIBRARY</span><h2>Sabit şablon kataloğu</h2><p>Dış siluet, iç kesim geometrisi ve artwork birbirinden bağımsızdır.</p></div>
        <button className="clear-photo" onClick={onClose}>Kapat ✕</button>
      </header>
      <div className="template-catalog-filters">
        <div className="template-axis-tabs">
          <button className={axis === "outer" ? "active" : ""} onClick={() => { setAxis("outer"); setCategory("all"); }}>Dış siluet şablonları</button>
          <button className={axis === "inner" ? "active" : ""} onClick={() => { setAxis("inner"); setCategory("all"); }}>İç parça stilleri</button>\n          <button className={axis === "standard" ? "active" : ""} onClick={() => { setAxis("standard"); setCategory("all"); }}>Standart siluetler</button>
        </div>
        <label>Kategori<select value={category} onChange={event => setCategory(event.target.value)}>
          <option value="all">Tüm kategoriler</option>
          {(axis === "standard" ? standardSilhouetteGroups : animalCategories).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select></label>
      </div>
      {axis === "standard" && <section className="standard-silhouette-library">
        <div className="inner-style-intro"><strong>Kalıcı standart siluet kütüphanesi</strong><span>Bu şekiller dış sınır olarak kullanılabilir. Admin ayrıca bunları kullanarak tematik iç figür paketleri oluşturabilir.</span></div>
        <div className="standard-silhouette-grid">
          {standardSilhouettes.filter(item => category === "all" || item.group === category).map(item => <article className="standard-silhouette-card" key={item.id}>
            <div><svg viewBox="0 0 1000 700" role="img" aria-label={item.name}><path d={item.path} fill="#e8eee5" stroke="#536f5b" strokeWidth="8" strokeLinejoin="round"/></svg></div>
            <strong>{item.name}</strong><small>{item.description}</small>
            <button type="button" onClick={() => onSelectStandardSilhouette(item.id)}>Dış siluet olarak kullan</button>
          </article>)}
        </div>
      </section>}
      {axis === "inner" && <section className="inner-style-library" aria-label="İç parça geometri kataloğu">
        <div className="inner-style-intro"><strong>İç parça geometri kataloğu</strong><span>Önizlemeler doğrudan ilgili geometri motorlarından üretilir; dış siluet görseli değildir.</span></div>
        <div className="inner-style-grid">
          {innerStyleCatalog.map(style => <article className="inner-style-card" key={style.id}>
            <div className="inner-style-art"><svg viewBox="0 0 240 160" role="img" aria-label={style.name + " iç kesim geometrisi"}>{previews[style.id].map((path, index) => <path key={index} d={path} fill="#e8eee5" stroke="#536f5b" strokeWidth="1.35" strokeLinejoin="round" />)}</svg></div>
            <div className="inner-style-copy"><div><h3>{style.name}</h3><span>{style.status}</span></div><p>{style.detail}</p><button type="button" onClick={() => onSelectInnerStyle(style.id)}>Bu stili Puzzle Studio’da kullan</button></div>
          </article>)}
        </div>
        <p className="inner-style-footnote">Amoeba ve Coral onaylı tasarım referanslarıdır. Diğer stiller çalışan geometri motorlarının temsili önizlemeleridir; lazer üretim onayı anlamına gelmez.</p>
      </section>}
      <div className="template-catalog-summary">
        <strong>{axis === "standard" ? standardSilhouettes.length + " standart siluet" : visible.length + " / " + fixedTemplates.length + " sabit hayvan şablonu"}</strong>
        <span>{axis === "outer" ? "Dış siluet" : "İç parça teması"} kategorisine göre filtreleniyor</span>
      </div>
      <div className="template-catalog-grid">
        {axis !== "standard" && visible.map(template => <article className="template-catalog-card" key={template.id}>
          <div className="template-catalog-preview">
            <img src={template.outerSilhouette} alt={template.name + " dış silueti"}/>
          </div>
          <div className="template-catalog-card-body">
            <div className="template-catalog-card-title"><h3>{template.name}</h3><span>Önizleme</span></div>
            <dl>
              <div><dt>Dış siluet</dt><dd>{categoryName(template.outerCategory)}</dd></div>
              <div><dt>İç parça teması</dt><dd>{categoryName(template.innerCategory)}</dd></div>
              <div><dt>Geometri</dt><dd>{template.innerGeometryStatus}</dd></div>
              <div><dt>Tuval</dt><dd>{template.dimensions.width} × {template.dimensions.height}</dd></div>
            </dl>
            <button onClick={() => onSelect(template.id)}>Bu şablonu Puzzle Studio'da aç</button>
          </div>
        </article>)}
        {axis !== "standard" && visible.length === 0 && <div className="template-catalog-empty">
          <strong>Bu kategoride henüz sabit hayvan şablonu yok.</strong>
          <p>Dokuz hayvan kategorisi tanımlı; mevcut sabit paket yalnızca ren geyiği önizlemesidir. Yeni türler doğrulanmış sabit asset olarak eklenecek.</p>
        </div>}
      </div>
      <footer className="template-catalog-foot">Yalnızca doğrulanmış ve lisansı onaylanmış paketler üretime hazır olarak işaretlenebilir. İç stil önizlemeleri geometri motorunu gösterir; makineye özel üretim doğrulaması değildir.</footer>
    </section>
  </div>;
}
