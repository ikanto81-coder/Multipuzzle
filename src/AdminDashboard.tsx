type Props = { onOpenStudio: () => void; onOpenFigures: () => void; onOpenTests: () => void; onOpenTemplates: () => void; onOpenComposer: () => void; onOpenReferences: () => void; onOpenCompositeAnimal: () => void };

const modules = [
  { title: "Puzzle Studio", description: "Görsel, siluet ve kesim geometrisini birleştir.", status: "Hazır · prototip", tone: "ready", icon: "✳", action: "studio" },
  { title: "Kesim motoru", description: "Grid, Classic, Angular, Organic, Maze, Dendrite, Handcrafted ve Voronoi.", status: "Önizleme motorları", tone: "progress", icon: "⌘", action: "studio" },
  { title: "Figür kütüphanesi", description: "Siluet ve iç parça figürlerini yönet.", status: "Yerel prototip", tone: "draft", icon: "◇", action: "figures" },
  { title: "Geometri test merkezi", description: "Motor, figural parça, ortak kenar ve üretim ön kontrolleri.", status: "Yerel testler", tone: "progress", icon: "⌗", action: "tests" },
  { title: "Sabit şablon kataloğu", description: "Dış siluet ve iç tema kategorilerini bağımsız incele.", status: "9 / 9 siluet · iç geometri prototip", tone: "draft", icon: "▧", action: "templates" },
  { title: "Kompozisyon editörü", description: "Hazır şablon yerleşimlerini aynı tahtada ölçekle ve döndür.", status: "Çoklu yerleşim · önizleme", tone: "progress", icon: "▦", action: "composer" },
  { title: "Tasarım referans galerisi", description: "Amoeba, Coral ve birleşik hayvan figürü örneklerini incele.", status: "Canlı vektör örnekleri", tone: "ready", icon: "✧", action: "references" },
  { title: "Birleşik hayvan puzzle", description: "Hayvan biçimli gerçek parçaları seç ve kalan alanı geometriyle tamamla.", status: "Kompozisyon prototipi", tone: "progress", icon: "♧", action: "composite-animal" },
  { title: "Dışa aktarma", description: "PNG, SVG ve JSON önizleme çıktıları.", status: "Prototip", tone: "draft", icon: "⇧", action: "studio" },
  { title: "Yayın kontrolü", description: "Yönetici onayı olmadan son kullanıcıya açılmaz.", status: "Kapalı · geliştirme", tone: "locked", icon: "◈", action: "studio" }
];

export default function AdminDashboard({ onOpenStudio, onOpenFigures, onOpenTests, onOpenTemplates, onOpenComposer, onOpenReferences, onOpenCompositeAnimal }: Props) {
  const open = (action: string) => action === "figures" ? onOpenFigures() : action === "tests" ? onOpenTests() : action === "templates" ? onOpenTemplates() : action === "composer" ? onOpenComposer() : action === "references" ? onOpenReferences() : action === "composite-animal" ? onOpenCompositeAnimal() : onOpenStudio();
  return <main className="admin-dashboard">
    <section className="dashboard-welcome"><div><p className="eyebrow">PRIVATE WORKSPACE · ADMIN CONTROL</p><h1>Geliştirme merkezine<br/><em>hoş geldin.</em></h1><p>Multipuzzle modüllerini kullanıcıya açılmadan önce burada incele, dene ve doğrula.</p></div><button className="primary-cta" onClick={onOpenStudio}>Studio'yu aç <span>↗</span></button></section>
    <section className="dashboard-stats"><article><span>PROJE DURUMU</span><strong>Geliştirme</strong><small>Ön yayın aşaması</small></article><article><span>AKTİF MODÜLLER</span><strong>10</strong><small>Farklı olgunluk seviyelerinde</small></article><article><span>YAYIN DURUMU</span><strong>Kapalı</strong><small>Yönetici onayı bekleniyor</small></article></section>
    <section className="dashboard-section"><div className="dashboard-section-head"><div><p className="eyebrow">CONTROL CENTER</p><h2>Modüller ve çalışma alanları</h2></div><span className="private-pill">● Yalnızca yönetici önizlemesi</span></div><div className="module-grid">{modules.map(item => <button className="module-card" key={item.title} onClick={() => open(item.action)}><span className="module-icon">{item.icon}</span><span className={"module-status " + item.tone}>{item.status}</span><strong>{item.title}</strong><small>{item.description}</small><span className="module-open">Çalışma alanını aç ↗</span></button>)}</div></section>
    <section className="dashboard-bottom"><div><p className="eyebrow">DEVELOPMENT GATE</p><h2>Test etmeden yayınlama.</h2><p>Her yeni özellik önce bu yönetici alanında test edilir. Geometri doğrulaması, arayüz kontrolü ve yayın onayı tamamlanmadan kullanıcı sürümüne aktarılmaz.</p></div><div className="gate-steps"><span><b>01</b> Geliştirme</span><span><b>02</b> Yönetici testi</span><span><b>03</b> Onay</span><span><b>04</b> Yayın</span></div></section>
  </main>;
}
