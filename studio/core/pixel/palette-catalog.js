// Shared by the portrait and walking-sprite editors. Keep the browns, reds
// and highlights in short ramps so skin can cross several stops in shadow.
export const palettes = {
  vga: [
    "#141326", "#25213c", "#3b354e", "#584e64", "#807884", "#aca7a9", "#d9d3c5", "#fff4df",
    "#391f30", "#59303a", "#7d4142", "#a35342", "#bd6950", "#d6825d", "#ed9e70", "#ffbe83",
    "#775350", "#986a5e", "#b68771", "#d2a087", "#eab99b", "#f7d1b3", "#ffe4c7", "#ffdf85",
    "#192d47", "#304865", "#45678b", "#748fb4", "#1a404b", "#29616a", "#429190", "#89c8af",
  ],
  // Sixteen 12-bit RGB swatches, expanded by repeating each nibble.
  amiga: [
    "#111122", "#332244", "#554477", "#886688", "#cc9988", "#ffeedd",
    "#552233", "#883344", "#bb5544", "#dd7744", "#ee9966", "#ffcc88",
    "#223355", "#335577", "#448899", "#88ccbb",
  ],
  neon: [
    "#110e29", "#262056", "#50318c", "#954297", "#db539c", "#ff84a0",
    "#ffbaaa", "#fff0cd", "#184278", "#256e98", "#25b5bb", "#75f5db",
  ],
  ink: ["#181724", "#f8edd3"],
  handheld: ["#102f32", "#326051", "#87ac67", "#e7efac"],
  dusk: [
    "#18152d", "#373158", "#505689", "#7d89ae", "#bfb3ce", "#fff1da",
    "#613951", "#925064", "#c56c76", "#ee977e", "#ffcb99", "#618b90",
  ],
  retro: [
    "#151827", "#333653", "#52649b", "#5a9dbb", "#96dbd2", "#fcf4da",
    "#355552", "#67935d", "#b2cb72", "#f6ca63", "#e88945", "#c14450",
    "#623749", "#945443", "#cc8262", "#f7b990",
  ],
  mono: ["#121212", "#414141", "#737373", "#a3a3a3", "#d0d0d0", "#fafafa"],
  cga4: ["#000000", "#55FFFF", "#FF55FF", "#FFFFFF"],
  tri3: ["#182238", "#B57158", "#FFE7B0"],
};

export const paletteNames = {
  vga:"VGA", amiga:"Amiga", neon:"Neon", ink:"Tusz", handheld:"Konsola",
  dusk:"Zmierzch", retro:"Retro", mono:"Szarości", cga4:"CGA · 4 kolory", tri3:"Trzy tusze",
};
