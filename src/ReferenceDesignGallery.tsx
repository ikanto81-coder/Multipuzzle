import { useMemo } from "react";
import { generateUniformSilhouettePuzzle } from "./uniformSilhouettePuzzle";
import { generateNorthAmericanWildlifePartition } from "./northAmericanWildlife";
import { REINDEER_SILHOUETTE_GEOMETRY, REINDEER_SILHOUETTE_PATH } from "./reindeerTemplate";
import { multiPolygonToSvgPath, svgPathToMultiPolygon } from "./figuralGeometry";

const CAT_REFERENCE_PATH = "M 155 250 C 110 205 105 145 145 82 L 285 176 C 410 135 590 135 715 176 L 855 82 C 895 145 890 205 845 250 C 925 360 900 520 790 600 C 710 655 615 645 500 600 C 385 645 290 655 210 600 C 100 520 75 360 155 250 Z";
const catOuter = svgPathToMultiPolygon(CAT_REFERENCE_PATH);

function PreviewCard({ title, detail, path, outerPath }: { title: string; detail: string; path: string[]; outerPath: string }) {
  return <article className="reference-card">
    <div className="reference-art">
      <svg viewBox="0 0 1000 700" role="img" aria-label={title}>
        <path d={outerPath} fill="#eee9df" fillRule="evenodd"/>
        {path.map((piece, index) => <path key={index} d={piece} fill="none" stroke="#34483d" strokeWidth="3" strokeLinejoin="round" fillRule="evenodd"/>)}
        <path d={outerPath} fill="none" stroke="#263d35" strokeWidth="7" strokeLinejoin="round" fillRule="evenodd"/>
      </svg>
    </div>
    <div className="reference-copy"><strong>{title}</strong><p>{detail}</p></div>
  </article>;
}

export default function ReferenceDesignGallery({ onBack }: { onBack: () => void }) {
  const amoeba = useMemo(() => generateUniformSilhouettePuzzle({
    outer: catOuter, style: "organic-amoeba", pieceCount: 46, seed: 17, width: 1000, height: 700
  }), []);
  const coral = useMemo(() => generateUniformSilhouettePuzzle({
    outer: catOuter, style: "organic-coral", pieceCount: 46, seed: 17, width: 1000, height: 700
  }), []);
  const composite = useMemo(() => generateNorthAmericanWildlifePartition(REINDEER_SILHOUETTE_GEOMETRY, 72, 17), []);
  const amoebaPaths = useMemo(() => amoeba.pieces.map(piece => multiPolygonToSvgPath(piece.geometry)), [amoeba]);
  const coralPaths = useMemo(() => coral.pieces.map(piece => multiPolygonToSvgPath(piece.geometry)), [coral]);
  const compositePaths = useMemo(() => composite.pieces.map(piece => multiPolygonToSvgPath(piece.geometry)), [composite]);

  return <main className="admin-dashboard reference-gallery">
    <div className="test-center-toolbar"><button className="test-back" onClick={onBack}>← Dashboard</button><span className="private-pill">Tasarım referansları · prototip</span></div>
    <section className="dashboard-welcome"><div><p className="eyebrow">MULTIPUZZLE · DESIGN REFERENCES</p><h1>Birleşen parçalar,<br/><em>bütün bir figür.</em></h1><p>Bu galeri, iç geometri motorunun nasıl kullanılacağını gösteren canlı vektör referanslarıdır. Her çizgi gerçek kesim sınırını temsil eder.</p></div></section>
    <section className="reference-grid">
      <PreviewCard title="Kedi · Organic / Amoeba" detail="Tek dış siluet; tüm iç parçalar yumuşak, yuvarlak ve akışkan Amoeba geometrisiyle üretilir." path={amoebaPaths} outerPath={CAT_REFERENCE_PATH}/>
      <PreviewCard title="Kedi · Organic / Coral" detail="Aynı dış siluet; tüm iç parçalar daha kıvrımlı ve dallanma karakterli Coral profiliyle üretilir." path={coralPaths} outerPath={CAT_REFERENCE_PATH}/>
      <PreviewCard title="Birleşik hayvan figürü · Figural + Voronoi" detail={`${composite.pieces.filter(piece => piece.kind === "animal-motif").length} gerçek hayvan biçimli kesim parçası, kalan alanı tamamlayan Voronoi parçalarıyla büyük ren geyiği siluetini oluşturur.`} path={compositePaths} outerPath={REINDEER_SILHOUETTE_PATH}/>
    </section>
    <section className="dashboard-bottom"><div><p className="eyebrow">GEOMETRY CHECK</p><h2>Referansların doğrulama durumu</h2><p>Amoeba: {amoeba.valid ? "geçerli" : amoeba.validation.issues.join(" ")} · Coral: {coral.valid ? "geçerli" : coral.validation.issues.join(" ")} · Birleşik figür: {composite.validation.valid && composite.sharedEdges.issues.length === 0 ? "geçerli" : "kontrol gerekli"}.</p><p>Bu görseller geometri prototipidir; lazer kesim sertifikası veya nihai lisanslı ürün paketi değildir.</p></div></section>
  </main>;
}
