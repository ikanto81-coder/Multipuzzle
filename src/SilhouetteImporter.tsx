import { useState } from "react";
import { extractSilhouette, type ExtractedSilhouette, type RasterImage } from "./silhouetteExtraction";

type Props = {
  onUse: (silhouette: ExtractedSilhouette) => void;
};

const MAX_FILE_BYTES = 12 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export default function SilhouetteImporter({ onUse }: Props) {
  const [raster, setRaster] = useState<RasterImage | null>(null);
  const [result, setResult] = useState<ExtractedSilhouette | null>(null);
  const [sourcePreview, setSourcePreview] = useState<string | null>(null);
  const [alphaThreshold, setAlphaThreshold] = useState(16);
  const [colorTolerance, setColorTolerance] = useState(36);
  const [approved, setApproved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function analyze(source: RasterImage, alpha = alphaThreshold, tolerance = colorTolerance) {
    try {
      const extracted = extractSilhouette(source, { alphaThreshold: alpha, colorTolerance: tolerance });
      setResult(extracted);
      setApproved(false);
      setError(null);
    } catch (cause) {
      setResult(null);
      setApproved(false);
      setError(cause instanceof Error ? cause.message : "Siluet çıkarılamadı.");
    }
  }

  function loadFile(file?: File) {
    if (!file) return;
    setResult(null); setApproved(false); setRaster(null); setSourcePreview(null); setError(null);
    if (!ACCEPTED_TYPES.has(file.type)) {
      setResult(null); setApproved(false); setRaster(null); setSourcePreview(null);
      setError("Yalnızca JPG, PNG veya WebP dosyaları kabul edilir. SVG dosyaları yüklenemez.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setResult(null); setApproved(false); setRaster(null); setSourcePreview(null);
      setError("Dosya boyutu 12 MB sınırını aşıyor.");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (image.width * image.height > 40_000_000) {
        setResult(null); setApproved(false); setError("Görsel 40 megapiksel sınırını aşıyor.");
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 700;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) {
        setError("Görsel işleme alanı oluşturulamadı.");
        return;
      }
      context.clearRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min(canvas.width / image.width, canvas.height / image.height);
      const drawWidth = image.width * scale;
      const drawHeight = image.height * scale;
      context.drawImage(image, (canvas.width - drawWidth) / 2, (canvas.height - drawHeight) / 2, drawWidth, drawHeight);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const source: RasterImage = { width: canvas.width, height: canvas.height, data: pixels.data };
      setRaster(source);
      setSourcePreview(canvas.toDataURL("image/png"));
      analyze(source);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setError("Görsel açılamadı. Dosyanın bozuk olmadığını kontrol et.");
    };
    image.src = objectUrl;
  }

  function updateThreshold(value: number) {
    setAlphaThreshold(value);
    if (raster) analyze(raster, value, colorTolerance);
  }

  function updateTolerance(value: number) {
    setColorTolerance(value);
    if (raster) analyze(raster, alphaThreshold, value);
  }

  return <section className="silhouette-importer" aria-label="Dış siluet yükleme ve inceleme">
    <div className="section-heading"><span>02A</span><h2>Dış siluet yükle</h2></div>
    <label className="upload-box">
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => loadFile(event.target.files?.[0])}/>
      <span>＋</span><strong>PNG, JPG veya WebP siluet seç</strong>
      <small>Şeffaf PNG veya sade arka planlı görsel · en fazla 12 MB</small>
    </label>
    {error && <p className="validation-note" role="alert">{error}</p>}
    {result && <>
      <div className="silhouette-preview">
        <svg viewBox="0 0 1000 700" role="img" aria-label="Yüklenen görsel üzerinde çıkarılan dış siluet konturu">
          {sourcePreview && <image href={sourcePreview} x="0" y="0" width="1000" height="700"/>}
          <path d={result.path} fill="#9dbba2" fillOpacity=".16" fillRule="evenodd" stroke="#245c3a" strokeWidth="3" strokeLinejoin="round"/>
        </svg>
      </div>
      <div className="silhouette-metadata">
        <span>{result.width} × {result.height}</span>
        <span>{result.occupiedPixels.toLocaleString("tr-TR")} ön plan pikseli</span>
        <span>{result.method === "alpha" ? "Alfa kanalı" : "Arka plan ayrıştırma"}</span>
      </div>
      <label className="field-label">Şeffaflık eşiği <b>{alphaThreshold}</b></label>
      <input type="range" min="1" max="128" value={alphaThreshold} onChange={event => updateThreshold(Number(event.target.value))}/>
      <label className="field-label">Arka plan renk toleransı <b>{colorTolerance}</b></label>
      <input type="range" min="8" max="100" value={colorTolerance} onChange={event => updateTolerance(Number(event.target.value))}/>
      <label className="toggle">
        <input type="checkbox" checked={approved} onChange={event => setApproved(event.target.checked)}/>
        Çıkarılan dış konturu inceledim ve onaylıyorum.
      </label>
      <div className="silhouette-actions"><button className="primary-cta" type="button" disabled={!approved} onClick={() => onUse(result)}>Onaylı silueti kullan</button><button className="clear-photo" type="button" onClick={() => { setRaster(null); setResult(null); setSourcePreview(null); setApproved(false); setError(null); }}>Silueti reddet</button></div>
      <small className="silhouette-note">Kontur, fotoğraf katmanından bağımsızdır. Bu işlem önizleme içindir; üretime uygunluk ayrıca doğrulanmalıdır.</small>
    </>}
  </section>;
}
