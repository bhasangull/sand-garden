export type Lang = 'tr' | 'en';
export const labels = {
  "tr": {
    "lab.garden.sand": "Kum",
    "lab.garden.water": "Su",
    "lab.garden.rock": "Taş",
    "lab.garden.plant": "Filiz",
    "lab.garden.wood": "Odun",
    "lab.garden.fire": "Ateş",
    "lab.garden.lava": "Lav",
    "lab.garden.ice": "Buz",
    "lab.garden.oil": "Yağ",
    "lab.garden.erase": "Silgi",
    "lab.garden.size": "Fırça boyutu",
    "lab.garden.tools": "Malzemeler",
    "lab.garden.pause": "Duraklat",
    "lab.garden.play": "Devam et",
    "lab.garden.undo": "Geri al",
    "lab.garden.reset": "Bahçeyi yenile",
    "lab.garden.clear": "Temizle",
    "lab.garden.download": "PNG indir",
    "lab.garden.rain": "Yağmur",
    "lab.garden.canvas": "Kum bahçesi çizim alanı"
  },
  "en": {
    "lab.garden.sand": "Sand",
    "lab.garden.water": "Water",
    "lab.garden.rock": "Stone",
    "lab.garden.plant": "Sprout",
    "lab.garden.wood": "Wood",
    "lab.garden.fire": "Fire",
    "lab.garden.lava": "Lava",
    "lab.garden.ice": "Ice",
    "lab.garden.oil": "Oil",
    "lab.garden.erase": "Eraser",
    "lab.garden.size": "Brush size",
    "lab.garden.tools": "Materials",
    "lab.garden.pause": "Pause",
    "lab.garden.play": "Resume",
    "lab.garden.undo": "Undo",
    "lab.garden.reset": "Restore garden",
    "lab.garden.clear": "Clear",
    "lab.garden.download": "Download PNG",
    "lab.garden.rain": "Rain",
    "lab.garden.canvas": "Sand garden drawing area"
  }
};
export const useTranslations = (lang: Lang) => (key: keyof typeof labels.en) => labels[lang][key];
