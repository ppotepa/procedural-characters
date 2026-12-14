# C · Panel Retro

**Start** po K0. [Umowa](contract.md) i [szkic panelu](../retro-plan.md#panel-bez-sześciu-nowych-zakładek). Przekaż selektory do E1.

**Własność** · Nowy `retro-controls.js`, sekcja Portret → PostFX w `studio.template`, jej reguły w `sculpt.css` i w razie potrzeby `studio-controls.js`. K usuwa z `studio-fx.js` dotychczasowe tworzenie kontrolek i podpina nowe. Ustal z K, że miniatury wypełnia istniejący kod na podstawie `data-profile`.

1. Zostaw jeden wybór zestawu i jeden włącznik FX. Udostępnij sześć starych miniatur w zwijanej galerii. Trzy nowe kompozycje i sześć starych pozycji są dostępne z listy. Po zmianie oznacz edytowane sekcje. Dodaj przywracanie pełnego zestawu oraz poszczególnych sekcji, z nazwami dostępnymi dla czytnika ekranu.
2. Trzymaj na wierzchu rozmiar, kolor docelowy, wzór i siłę. W rozwijanych grupach umieść dalsze ustawienia. W sekcji Ekran pokaż Czysty, Krótki, Retro i Terminal oraz cztery kontrolki z umowy. Dla stałego FPS licz udział pozostałego śladu z rzeczywistego interwału. Dla „Płynnie” pokaż czas zaniku bez fikcyjnego FPS. Dodaj informację „CRT tylko w podglądzie”.
3. Wykorzystaj `#fxPalette` jako wybór docelowy. Zachowaj przejście z PSX do dowolnej palety. W PSX zablokuj poziomy i metodę, pokaż macierz PSX. Po wyjściu odtwórz poprzednią metodę. E aktualizuje asercję blokady. Zachowaj obecne ID, w tym `#fxSize`, `#fxDither`, `#fxSmartOn`, `#fx-stability` i `#fx-features`. PSX nie może przez wspólną listę trafić do Sylwetek.
4. Odświeżanie panelu nie wywołuje zdarzeń użytkownika. Jedna akcja wysyła jeden komunikat. Nie przejmuj sterowania czasem, FPS, eksportem ani obsadą. Żaden reset sekcji nie zmienia ustawień pozostałych sekcji.

**Odbiór** · Sprawdź składnię przez `rtk node --check studio/retro-controls.js`. Przekaż K i E nowe ID oraz sposób przywracania zestawu. Po K1 test E sprawdza klawiaturę, fokus, etykiety, zawijanie i szerokości 320, 375 i 1366 px.
