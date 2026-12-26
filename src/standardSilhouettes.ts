export type StandardSilhouetteId =
  | "square" | "rectangle" | "circle" | "ellipse" | "triangle" | "pentagon" | "hexagon"
  | "diamond" | "amoeba" | "star" | "sun" | "apple" | "pear" | "car" | "grader"
  | "guitar" | "saxophone" | "electric-guitar" | "piano";

export type StandardSilhouette = {
  id: StandardSilhouetteId;
  name: string;
  group: "geometric" | "organic" | "nature" | "vehicle" | "musical";
  path: string;
  description: string;
};

const standard = (id: StandardSilhouetteId, name: string, group: StandardSilhouette["group"], path: string, description: string): StandardSilhouette =>
  ({ id, name, group, path, description });

export const standardSilhouettes: StandardSilhouette[] = [
  standard("square", "Kare", "geometric", "M180 90 H820 V610 H180 Z", "Dört eşit kenarlı temel şekil."),
  standard("rectangle", "Dikdörtgen", "geometric", "M100 190 H900 V510 H100 Z", "Karşılıklı kenarları eşit dikdörtgen."),
  standard("circle", "Daire", "geometric", "M500 70 A310 310 0 1 1 499.9 70 Z", "Dairesel dış sınır."),
  standard("ellipse", "Elips", "geometric", "M500 350 A410 250 0 1 1 499.9 350 Z", "Yatay elips dış sınırı."),
  standard("triangle", "Üçgen", "geometric", "M500 70 L930 620 H70 Z", "Üç köşeli temel şekil."),
  standard("pentagon", "Beşgen", "geometric", "M500 55 L925 365 L760 650 H240 L75 365 Z", "Beş kenarlı çokgen."),
  standard("hexagon", "Altıgen", "geometric", "M260 80 H740 L950 350 L740 620 H260 L50 350 Z", "Altı kenarlı çokgen."),
  standard("diamond", "Karo", "geometric", "M500 55 L930 350 L500 645 L70 350 Z", "Eşkenar dörtgen / karo."),
  standard("amoeba", "Ameba", "organic", "M500 70 C650 30 690 180 820 190 C970 250 860 390 900 490 C900 630 700 600 610 650 C460 710 390 590 270 620 C100 590 180 430 90 340 C30 210 230 190 300 120 C360 60 430 110 500 70 Z", "Akışkan organik dış sınır."),
  standard("star", "Yıldız", "nature", "M500 45 L610 280 L870 300 L670 470 L730 690 L500 560 L270 690 L330 470 L130 300 L390 280 Z", "Beş uçlu yıldız."),
  standard("sun", "Güneş", "nature", "M500 170 L555 55 L610 170 L735 100 L730 235 L875 250 L780 350 L875 450 L730 465 L735 600 L610 530 L555 645 L500 530 L445 645 L390 530 L265 600 L270 465 L125 450 L220 350 L125 250 L270 235 L265 100 L390 170 L445 55 Z", "Işınlı güneş silueti."),
  standard("apple", "Elma", "nature", "M500 190 C390 110 230 150 170 300 C100 470 250 650 390 650 C450 650 470 620 500 620 C530 620 550 650 610 650 C750 650 900 470 830 300 C770 150 610 110 500 190 Z M500 190 C480 110 510 65 590 45", "Yapraklı elma silueti."),
  standard("pear", "Armut", "nature", "M500 70 C390 70 430 220 350 300 C220 410 170 600 350 650 C460 680 540 680 650 650 C830 600 780 410 650 300 C570 220 610 70 500 70 Z", "Armut dış sınırı."),
  standard("car", "Araba", "vehicle", "M120 430 L170 300 H330 L420 190 H680 L790 300 H850 L900 430 V540 H120 Z M280 540 A75 75 0 1 0 430 540 A75 75 0 1 0 280 540 Z M650 540 A75 75 0 1 0 800 540 A75 75 0 1 0 650 540 Z", "Binek otomobil dış silueti."),
  standard("grader", "Grayder", "vehicle", "M90 420 H260 L330 300 H590 L700 390 H900 V520 H90 Z M180 520 A75 75 0 1 0 330 520 A75 75 0 1 0 180 520 Z M650 520 A75 75 0 1 0 800 520 A75 75 0 1 0 650 520 Z", "İş makinesi / grayder silueti."),
  standard("guitar", "Gitar", "musical", "M500 90 C390 90 350 190 390 280 C270 240 170 330 190 440 C210 560 350 600 440 520 C480 490 490 450 500 420 C510 450 520 490 560 520 C650 600 790 560 810 440 C830 330 730 240 610 280 C650 190 610 90 500 90 Z", "Akustik gitar dış silueti."),
  standard("saxophone", "Saksafon", "musical", "M600 60 C760 90 790 220 700 330 C630 420 660 500 790 540 C900 580 850 680 730 650 C560 610 500 500 580 370 C650 250 650 190 570 170 C500 150 470 220 500 280 L420 310 C350 190 430 50 600 60 Z", "Saksafon dış silueti."),
  standard("electric-guitar", "Elektro gitar", "musical", "M500 100 L550 245 L680 220 L760 300 L720 390 L650 450 L610 610 H520 L500 450 L480 610 H390 L350 450 L280 390 L240 300 L320 220 L450 245 Z", "Elektro gitar dış silueti."),
  standard("piano", "Piyano", "musical", "M130 170 H870 V620 H130 Z M220 170 V430 H310 V170 M400 170 V430 H490 V170 M580 170 V430 H670 V170 M760 170 V430 H850 V170", "Dik piyano dış sınırı.")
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
