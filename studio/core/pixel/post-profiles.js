// Output pixels only. Changing the look should not retime a performance.
export const fxProfiles = {
  vga: {
    name:"VGA ’92", size:128,
    hint:"Przygodówka PC. Ciepła skóra i delikatny raster w półcieniach.",
    fx:{palette:"vga", dither:"bayer", amount:70, contrast:9, saturation:12, edges:75, depth:true, alpha:128, stability:80, features:62},
  },
  amiga: {
    name:"Amiga ’91", size:96,
    hint:"16 kolorów. Miedziane światło, fioletowe cienie i wyraźna kratka.",
    fx:{palette:"amiga", dither:"bayer2", amount:96, contrast:13, saturation:22, edges:85, depth:true, alpha:128, stability:85, features:78},
  },
  psx: {
    name:"PSX ’95", size:192,
    hint:"Kolor 15-bitowy. Macierz PSX 4 × 4 zostawia drobne ziarno na gładkich powierzchniach.",
    fx:{palette:"none", levels:32, dither:"psx", amount:100, contrast:12, saturation:14, edges:28, depth:true, alpha:128, stability:45, features:25},
  },
  neon: {
    name:"Neon ’97", size:128,
    hint:"Nocne światło. Róż i turkus ze stałym ziarnem bez regularnej siatki.",
    fx:{palette:"neon", dither:"blue", amount:85, contrast:14, saturation:24, edges:80, depth:true, alpha:128, stability:75, features:67},
  },
  lcd: {
    name:"LCD · 4 tony", size:64,
    hint:"Cztery odcienie zieleni i mocne kontury na małym ekranie.",
    fx:{palette:"handheld", dither:"bayer", amount:72, contrast:20, saturation:-100, edges:95, depth:true, alpha:128, stability:92, features:95},
  },
  ink: {
    name:"Tusz · 1 bit", size:128,
    hint:"Dwa kolory. Atkinson daje mocne plamy tuszu. Najlepszy do pojedynczych klatek.",
    fx:{palette:"ink", dither:"atkinson", amount:100, contrast:8, saturation:-100, edges:65, depth:true, alpha:128, stability:90, features:84},
  },
};
