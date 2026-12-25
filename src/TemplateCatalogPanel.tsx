import { useState } from "react";
import { animalCategories, fixedTemplates } from "./templateCatalog";

type Props = { onClose: () => void; onSelect: (templateId: string) => void };

export default function TemplateCatalogPanel({ onClose, onSelect }: Props) {
  const [axis, setAxis] = useState<"outer" | "inner">("outer");
  const [category, setCategory] = useState("all");
  const visible = fixedTemplates.filter(template => {
    const templateCategory = axis === "outer" ? template.outerCategory : template.innerCategory;
    return category === "all" || templateCategory === category;
  });
  const categoryName = (id: string) => animalCategories.find(item => item.id === id)?.label ?? id;

  return <div className="template-catalog-backdrop" role="presentation" onMouseDown={event => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className="template-catalog-panel" role="dialog" aria-modal="true" aria-label="Sabit şablon kataloğu">
      <header className="template-catalog-head">
        <div><span className="eyebrow">MULTIPUZZLE · FIXED LIBRARY</span><h2>Sabit şablon kataloğu</h2><p>Dış siluet ve iç parça teması bağımsız filtrelenir.</p></div>
        <button className="clear-photo" onClick={onClose}>Kapat ✕</button>
      </header>
      <div className="template-catalog-filters">
        <div className="template-axis-tabs">
          <button className={axis === "outer" ? "active" : ""} onClick={() => { setAxis("outer"); setCategory("all"); }}>Dış siluet kategorisi</button>
          <button className={axis === "inner" ? "active" : ""} onClick={() => { setAxis("inner"); setCategory("all"); }}>İç parça teması</button>
        </div>
        <label>Kategori<select value={category} onChange={event => setCategory(event.target.value)}>
          <option value="all">Tüm kategoriler</option>
          {animalCategories.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select></label>
      </div>
      <div className="template-catalog-summary">
        <strong>{visible.length} / {fixedTemplates.length} sabit şablon</strong>
        <span>{axis === "outer" ? "Dış siluet" : "İç parça"} kategorisine göre filtreleniyor</span>
      </div>
      <div className="template-catalog-grid">
        {visible.map(template => <article className="template-catalog-card" key={template.id}>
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
        {visible.length === 0 && <div className="template-catalog-empty">
          <strong>Bu kategoride henüz sabit şablon yok.</strong>
          <p>Dokuz kategori kataloğa tanımlı; yalnızca doğrulama aşamasındaki ren geyiği önizleme paketi şu anda mevcut.</p>
        </div>}
      </div>
      <footer className="template-catalog-foot">Yalnızca doğrulanmış ve lisansı onaylanmış paketler üretime hazır olarak işaretlenebilir. Bu katalogdaki mevcut paket henüz önizleme durumundadır.</footer>
    </section>
  </div>;
}
