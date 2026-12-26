export type StandardSilhouetteId =
  | "square" | "rectangle" | "circle" | "ellipse" | "triangle" | "pentagon" | "hexagon"
  | "diamond" | "amoeba" | "star" | "sun" | "apple" | "pear" | "car" | "grader"
  | "guitar" | "saxophone" | "electric-guitar" | "piano";

export type StandardSilhouette = {
  id: StandardSilhouetteId; name: string;
  group: "geometric" | "organic" | "nature" | "vehicle" | "musical";
  path: string; description: string;
};

const polygon = (points: Array<[number, number]>) =>
  "M " + points.map(point => point.join(" ")).join(" L ") + " Z";
const ellipsePoints = (cx: number, cy: number, rx: number, ry: number, count = 40) =>
  Array.from({ length: count }, (_, i) => {
    const angle = Math.PI * 2 * i / count;
    return [Math.round(cx + Math.cos(angle) * rx), Math.round(cy + Math.sin(angle) * ry)] as [number, number];
  });
const regularPolygon = (cx: number, cy: number, radius: number, sides: number, rotation = -Math.PI / 2) =>
  Array.from({ length: sides }, (_, i) => {
    const angle = rotation + Math.PI * 2 * i / sides;
    return [Math.round(cx + Math.cos(angle) * radius), Math.round(cy + Math.sin(angle) * radius)] as [number, number];
  });
const starPoints = (cx: number, cy: number, outer: number, inner: number, count = 5) =>
  Array.from({ length: count * 2 }, (_, i) => {
    const angle = -Math.PI / 2 + Math.PI * i / count;
    const radius = i % 2 === 0 ? outer : inner;
    return [Math.round(cx + Math.cos(angle) * radius), Math.round(cy + Math.sin(angle) * radius)] as [number, number];
  });
const standard = (id: StandardSilhouetteId, name: string, group: StandardSilhouette["group"], points: Array<[number, number]>, description: string): StandardSilhouette =>
  ({ id, name, group, path: polygon(points), description });

export const standardSilhouettes: StandardSilhouette[] = [
  standard("square", "Kare", "geometric", [[180,90],[820,90],[820,610],[180,610]], "Dört eşit kenarlı temel şekil."),
  standard("rectangle", "Dikdörtgen", "geometric", [[100,190],[900,190],[900,510],[100,510]], "Karşılıklı kenarları eşit dikdörtgen."),
  standard("circle", "Daire", "geometric", ellipsePoints(500,350,300,300), "Dairesel dış sınır."),
  standard("ellipse", "Elips", "geometric", ellipsePoints(500,350,410,250), "Yatay elips dış sınırı."),
  standard("triangle", "Üçgen", "geometric", [[500,70],[930,620],[70,620]], "Üç köşeli temel şekil."),
  standard("pentagon", "Beşgen", "geometric", regularPolygon(500,350,310,5), "Beş kenarlı çokgen."),
  standard("hexagon", "Altıgen", "geometric", regularPolygon(500,350,310,6,0), "Altı kenarlı çokgen."),
  standard("diamond", "Karo", "geometric", [[500,55],[930,350],[500,645],[70,350]], "Eşkenar dörtgen / karo."),
  standard("amoeba", "Ameba", "organic", [[500,70],[620,95],[690,175],[820,190],[900,280],[850,390],[900,490],[820,590],[700,600],[610,650],[500,620],[390,680],[270,620],[160,590],[180,470],[90,340],[130,230],[230,190],[300,120],[410,100]], "Akışkan organik dış sınır."),
  standard("star", "Yıldız", "nature", starPoints(500,350,310,135), "Beş uçlu yıldız."),
  standard("sun", "Güneş", "nature", [...starPoints(500,350,310,255,16)], "Işınlı güneş silueti."),
  standard("apple", "Elma", "nature", [[500,190],[430,145],[330,150],[230,205],[170,310],[180,440],[250,560],[360,640],[450,650],[500,620],[550,650],[640,640],[750,560],[820,440],[830,310],[770,205],[670,150],[570,145]], "Yapraklı elma silueti."),
  standard("pear", "Armut", "nature", [[500,70],[570,100],[590,190],[620,260],[720,350],[790,470],[750,570],[650,640],[500,670],[350,640],[250,570],[210,470],[280,350],[380,260],[410,190],[430,100]], "Armut dış sınırı."),
  standard("car", "Araba", "vehicle", [[100,430],[150,310],[300,300],[410,190],[680,190],[790,300],[870,310],[920,430],[900,540],[100,540]], "Binek otomobil dış silueti."),
  standard("grader", "Grayder", "vehicle", [[70,420],[250,420],[310,300],[590,300],[700,390],[920,390],[950,500],[840,540],[120,540],[70,500]], "İş makinesi / grayder silueti."),
  standard("guitar", "Gitar", "musical", [[500,90],[590,110],[630,190],[610,260],[700,240],[790,280],[830,370],[800,470],[730,530],[640,540],[570,500],[530,440],[500,400],[470,440],[430,500],[360,540],[270,530],[200,470],[170,370],[210,280],[300,240],[390,260],[370,190],[410,110]], "Akustik gitar dış silueti."),
  standard("saxophone", "Saksafon", "musical", [[600,60],[700,90],[770,170],[760,250],[700,330],[650,400],[650,470],[720,520],[830,540],[870,600],[820,660],[710,650],[600,600],[540,520],[540,450],[580,370],[650,280],[650,210],[600,170],[520,170],[470,220],[500,280],[420,310],[360,250],[360,160],[420,90],[500,60]], "Saksafon dış silueti."),
  standard("electric-guitar", "Elektro gitar", "musical", [[500,90],[550,180],[650,180],[740,230],[790,320],[750,410],[680,460],[620,470],[600,630],[530,630],[500,470],[470,630],[400,630],[380,470],[320,460],[250,410],[210,320],[260,230],[350,180],[450,180]], "Elektro gitar dış silueti."),
  standard("piano", "Klasik kuyruklu piyano", "musical", [[170,115],[770,115],[845,150],[900,225],[920,330],[895,435],[840,510],[760,555],[720,585],[755,675],[690,690],[650,585],[390,585],[350,690],[285,675],[320,585],[245,555],[165,510],[105,435],[80,330],[100,225],[145,150],[170,115],[170,55],[230,55],[230,115],[710,115],[710,55],[770,55],[770,115]], "Klasik kuyruklu piyano; kıvrımlı gövde, klavye çıkıntısı ve üç ayrı ayaklı dış siluet.")
];

export const standardSilhouetteGroups = [
  { id: "geometric", label: "Geometrik şekiller" },
  { id: "organic", label: "Organik şekiller" },
  { id: "nature", label: "Doğa ve semboller" },
  { id: "vehicle", label: "Araçlar ve iş makineleri" },
  { id: "musical", label: "Müzik aletleri" }
] as const;

export function getStandardSilhouette(id: string): StandardSilhouette | undefined {
  return standardSilhouettes.find(item => item.id === id);
}
