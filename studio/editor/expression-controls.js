export const groups = {
  Kontekst: [
    ["baseline","Wyraz spoczynkowy",100], ["express","Ekspresyjność",70], ["energy","Energia",65], ["stress","Stres",10],
    ["trust","Zaufanie",55], ["close","Bliskość",50], ["mask","Ukrywanie emocji",10],
    ["intensity","Siła reakcji",85],
  ],
  Oczy: [
    ["brow","Wysokość brwi",0,-100], ["worry","Kąt brwi",0,-100], ["asym","Asymetria",0,-100],
    ["lids","Powieki",0,-100], ["gaze","Wzrok ↔",0,-100], ["vertical","Wzrok ↕",0,-100],
  ],
  Usta: [
    ["smile","Kąciki ust",0,-100], ["open","Otwarcie ust",0], ["round","Zaokrąglenie",0],
    ["cornerL","Lewy kącik",0,-100], ["cornerR","Prawy kącik",0,-100],
    ["tension","Napięcie warg",12], ["teeth","Widoczność zębów",75],
    ["cheek","Rumieniec",0], ["tilt","Przechylenie głowy",0,-100],
  ],
  Ruch: [
    ["idleGain","Ruch spoczynkowy",80], ["blink","Częstość mrugania",45], ["speed","Tempo frazy",48], ["articulation","Artykulacja",85],
    ["jawRange","Ruch żuchwy",100], ["gestures","Gesty i ruch głowy",65],
    ["onset","Narastanie (ms)",220,50,900], ["holdMs","Trwanie (ms)",700,100,3000],
    ["release","Powrót (ms)",650,100,2500],
  ],
};
