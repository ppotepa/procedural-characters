# Refaktor Procedural Characters

Punkt odniesienia to commit `2c3cafa` na `main`. Plan obejmuje 154 śledzonych ścieżek, w tym testy, artefakty i dwa submoduły. Obecny przegląd wskazuje działania i ryzyka. Wniosek o poprawie wydajności wymaga pomiaru na tym samym wejściu przed oraz po zmianie.

## Docelowe granice

- **Core** posiada dane postaci, deterministyczne losowanie, scenę, czas i próbkę pozy. Publiczne typy mają wersjonowany format zapisu. Brak importów z DOM, Canvas, WebGL, storage i routera.
- **Pixel** przyjmuje bufor RGBA i parametry, opcjonalnie jawnie opisane Z oraz maski. Odpowiada za palety, dithering i czytelność. Plan atlasu jest czysty, a zapis obrazów wykonuje adapter.
- **Renderery** konsumują próbkę i produkują kafelek lub obraz wektorowy. SVG, WebGL i pixel-rig mają oddzielne adaptery. Jeden typ materiału lub ID maski ma jedno źródło prawdy.
- **Ekran** operuje na gotowych klatkach. Optika i historia czasu mają własny cykl życia oraz niezależną konfigurację. Tryb eksportu sprite’a korzysta z bufora przed ekranem.
- **Aplikacja** składa widoki, zarządza sesją, pobiera pliki i zachowuje jeden dokument offline. Publiczna fasada JS utrzymuje istniejące importy i linki. Adapter WASM jest dodatkowym klientem tego samego rdzenia.

SOLID jest tu oceniany na granicach zależności. SRP oznacza jeden powód zmiany danego modułu. Interfejsy mają rozdzielać realnie różnych klientów, jak renderer i eksport. Zwykła funkcja i typ danych wystarczają, gdy istnieje jeden przebieg. Abstrakcja dla SVG i WebGL ma sens wtedy, gdy oba adaptery dają zgodny kontrakt i przechodzą wspólny test.

## Graf i bramki

```mermaid
flowchart TD
  B["0 · Charakterystyka i benchmark bazowy"] --> C["1 · Kontrakty core i fasady"]
  C --> P["2 · Piksele i atlas"]
  C --> M["3 · Model i animacja"]
  P --> R["4 · Renderery i prowadnice"]
  M --> R
  R --> S["5 · Studio, ekran i eksport"]
  P --> W["6 · Port Rust i WASM dla jednego przebiegu"]
  S --> A["7 · Przegląd przekrojowy"]
  W --> A
  A --> N["8 · Następna iteracja według dowodów"]
```

1. **Baza**. Zapisz RGBA przed i po PostFX z dwóch rendererów, klatki póz, plany arkuszy oraz reprezentatywny ruch. Zachowaj stary kontrakt API, format JSON i adresy. Obejmij NPC 11 i 14 oraz sceny idle, dialog i chód. Rozmiary 64, 96, 128, 256 i 512. Próbki przy 4, 8 i 24 FPS.
2. **Kontrakty i wydzielanie**. Po każdej zmianie granicy sprawdź reguły importów i zależności cykliczne. Porównaj wynik przed oraz po. Na tym etapie zachowaj zachowanie renderera, starych linków, klawiatury, eksportów i pliku offline.
3. **Optymalizacja**. Mierz czas JS, rasteryzację, odczyt GPU, przebieg CPU pikseli, renderowania na sekundę, zużycie pamięci i łączny czas eksportu. Raportuj medianę i p95 po rozgrzaniu w tej samej przeglądarce. Oddziel koszt startu. Najpierw zbadaj odczyty buforów PostFX i CRT, ponowną budowę geometrii oraz dublowanie prowadnic. Dla każdej optymalizacji zachowaj przypadek testowy i liczbę przed oraz po.
4. **Rust**. Pierwszy pionowy przebieg to LCD + Bayer na RGBA 96 px z NPC 14. Porównaj wszystkie bajty w JS, natywnym Rust i WASM. Sprawdź koszt kopiowania, start i zgodność pojedynczego HTML offline. Dopiero po odbiorze rozszerzaj algorytmy i portuj sampler. Backend 3D dobierz do uzgodnionego klienta natywnego.
5. **Powtarzany code review**. Po każdej gałęzi przejrzyj cały przepływ od wejścia przez próbkę, renderer i piksele do ekranu oraz eksportu. Sprawdź SRP, zależności w stronę core, odpowiedzialność za bufory i unieważnianie, zgodność klientów, zakres testów oraz koszt nowej abstrakcji. Zapisz problem z lokalizacją, konsekwencją, dowodem i testem odbioru. Popraw najpierw regresje i naruszenia granic, po czym powtórz przegląd na aktualnym kodzie.

## Rejestr iteracji

| Iteracja | Stan | Wynik |
|---|---|---|
| 0 · Inwentaryzacja | Gotowa | Lista per plik i decyzje architektoniczne zapisane poniżej. Bazowy kod jest na GitHubie. |
| 1 · Pomiar i charakterystyka | Wykonano | 59 próbek z bazy, 384 klatki chodu i 72 skróty kafelków retro. Automat odtwarza bazę z Gita. |
| 2 · Granice | Wykonano | Core, render, display i editor. Test grafu importów i porównanie wyniku. |
| 3 · Przegląd zależności | Wykonano | Usunięta zależność postaci od animacji i zdublowane identyfikatory materiałów. |
| 4 · Port pilotażowy | Wykonano | Rust i WASM dla LCD + Bayer. Dalsze porty i zakres zgodności opisuje raport. |
| 5 · Przegląd aplikacji | Wykonano | Osobne moduły trasy, eksportu, dialogu i walidacji sceny. Szczegóły w [raporcie](refactor-review.md). |
| 6 · Dalsze pomiary | Wykonano w zmierzonym zakresie | Eksport atlasu, przebudowa geometrii, odczyt buforów, czas przebiegów GPU i pamięć procesu. Raport opisuje rozrzut i granice pomiarów. |
| 7 · Odbiór przekrojowy | Wykonano | Zestaw odbioru przeszedł na aktualnym drzewie. Audyt potwierdza 154 pozycje, 220 testów JS, 21 testów Rust, zgodność z bazą oraz powtarzalny build HTML, bundle’a i WASM. |

Przy wznowieniu pracy odczytaj ten rejestr oraz aktualny `git status`. Uzupełniaj rejestr wraz z kodem, żeby ustalenia przetrwały między sesjami.

## Działania per plik

Druga kolumna dokumentuje zmianę w drzewie roboczym. Trzecia zachowuje pierwotny zakres i kryteria odbioru. Przeniesienie pliku nie oznacza wykonania wszystkich punktów z tej kolumny.

| Ścieżka w bazie | Obecna lokalizacja lub zmiana | Praca i warunek odbioru |
|---|---|---|
| `.gitattributes` | Edycja | Zweryfikuj traktowanie artefaktów binarnych i stabilne końce linii na Windows. |
| `.gitignore` | Edycja | Dodaj tylko faktyczne katalogi Cargo/WASM i pomiarów, gdy zaczną powstawać. |
| `.gitmodules` | Bez zmian | Zachowaj referencje obu submodułów. Zmiana wersji dostawcy wymaga osobnego porównania regresji. |
| `README.md` | Edycja | Dokumentuj sposób uruchomienia studia, granice modułów i użycie biblioteki. |
| `build.mjs` | Edycja | Oddziel generowanie danych vendor, budowanie JS oraz składanie HTML. Dodaj deterministyczną ścieżkę WASM po pierwszym porcie. |
| `package-lock.json` | Bez zmian | Regeneruj tylko przy uzasadnionej zmianie narzędzi lub zależności. |
| `package.json` | Edycja | Zachowaj istniejące eksporty i skrypty. Dodaj jawne wejście przenośne, gdy powstanie pierwszy kontrakt. |
| `studio/activity.js` | `studio/core/animation/activity.js` | Oddziel tokenizację PL/EN od osi visemów i aplikacji ruchu. Zachowaj czasy głosek i domknięcia M/B/P. |
| `studio/activity.test.mjs` | Edycja | Zachowaj asercje `activity` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/browser-test.mjs` | Edycja | Wspólny runner testów, z izolacją i jednoznacznym sprzątaniem Chrome. |
| `studio/conversation.js` | Edycja | Rozdziel scenariusz dialogu, transport, renderowanie i eksport konfiguracji. |
| `studio/expression-lab.js` | Edycja | Wydziel stan ekspresji i kontroler odtwarzania. Korzystaj z jednego samplera frazy. |
| `studio/facesjs.LICENSE` | Bez zmian | Zachowaj i sprawdź włączenie licencji do artefaktu offline. |
| `studio/human-anatomy.js` | `studio/core/character/human-anatomy.js` | Przenieś reguły proporcji do modelu postaci z jawnymi jednostkami i stabilnym wejściem. |
| `studio/human-anatomy.test.mjs` | Edycja | Zachowaj asercje `human-anatomy` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/human-appearance.js` | `studio/core/character/human-appearance.js` | Zamknij rozwiązywanie opisu postaci w konstruktorze modelu. Zweryfikuj, że przygotowana postać jest niemutowalna. |
| `studio/human-appearance.test.mjs` | Edycja | Zachowaj asercje `human-appearance` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/human-attention.js` | `studio/core/animation/human-attention.js` | Wydziel czyste próbkowanie spojrzenia na podstawie tożsamości i czasu. |
| `studio/human-expression.js` | `studio/core/animation/human-expression.js` | Ustal kontrakt pozy powiek i policzków wspólny dla obu rendererów. Zachowaj progi mrugnięcia. |
| `studio/human-performance.js` | `studio/core/animation/human-performance.js` | Oddziel normalizację sceny, składanie pozy i snapshot publiczny. Pozostaw jeden sampler dla podglądu i eksportu. |
| `studio/human-performance.test.mjs` | Edycja | Zachowaj asercje `human-performance` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/idle-browser.mjs` | Bez zmian | Zapisz w fixtures przepływ idle i zgodność próbkowania z eksportem. |
| `studio/idle-controls.js` | `studio/editor/idle-controls.js` | Oddziel formularz kanałów od aktualizacji sesji, walidacji i tymczasowego porównania profili. |
| `studio/idle-motion.test.mjs` | Edycja | Zachowaj asercje `idle-motion` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/idle-profiles.js` | `studio/core/animation/idle-profiles.js` | Ustal znormalizowane typy kanałów i presetów niezależne od panelu. |
| `studio/idle-profiles.test.mjs` | Edycja | Zachowaj asercje `idle-profiles` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/index.html` | Przebudowano | Artefakt. Odbuduj z szablonu i sprawdź wersję uruchamianą bez sieci. |
| `studio/npc-appearance.js` | Edycja | Zachowaj sterowanie zakładką. Budowanie ramek i atlasów zleć modułom chodu i eksportu. |
| `studio/npc-faces.json` | `studio/core/character/npc-faces.json` | Traktuj jako dane referencyjne. Waliduj liczbę, kolejność i powiązanie z ID przed przeniesieniem loadera. |
| `studio/npc-renderer.js` | Edycja | Oddziel ramki chodu i plan atlasu od integracji pixel-rig i zapisu canvas. |
| `studio/pixel-rig.LICENSE` | Bez zmian | Zachowaj i sprawdź dystrybucję przy rozdziale aplikacji od biblioteki. |
| `studio/portrait-accessories.js` | `studio/render/svg/portrait-accessories.js` | Oddziel dopasowanie okularów i zarostu od ich węzłów SVG. |
| `studio/portrait-anatomy.js` | `studio/render/svg/portrait-anatomy.js` | Ogranicz do rysowania nosa i uszu na wspólnych kotwicach. |
| `studio/portrait-audit.js` | Edycja | Utrzymaj niezależny pomiar modelu. Oddziel dobór obsady od metryk i formatu raportu. |
| `studio/portrait-base.js` | `studio/render/svg/portrait-base.js` | Zamknij inicjalizację bazowej twarzy w adapterze SVG/FacesJS. |
| `studio/portrait-bust.js` | `studio/render/svg/portrait-bust.js` | Oddziel lokalną geometrię ubrania od stylu wypełnień. Zachowaj zakrywanie szyi. |
| `studio/portrait-cast.js` | `studio/core/character/portrait-cast.js` | Ujednolić identyfikację i generowanie obsady. Zachowaj seed, kolejność i ID. Katalog kapeluszy udostępnij jako dane. |
| `studio/portrait-cast.test.mjs` | Edycja | Zachowaj asercje `portrait-cast` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/portrait-depth.test.mjs` | Edycja | Zachowaj asercje `portrait-depth` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/portrait-details.js` | `studio/render/svg/portrait-details.js` | Rozdziel landmarki ust od tworzenia elementów SVG. Zachowaj kolejność warstw. |
| `studio/portrait-eye.js` | `studio/render/svg/portrait-eye.js` | Ogranicz do szczegółów oczu SVG. Korzystaj ze wspólnej pozy spojrzenia i powiek. |
| `studio/portrait-geometry.js` | `studio/render/svg/portrait-geometry.js` | Zachowaj kontrakt punktów i obrysów. Przeliczaj je dopiero przy zmianie danych geometrycznych. |
| `studio/portrait-hair.js` | `studio/render/svg/portrait-hair.js` | Trzymaj obrysy fryzur SVG w adapterze. Wprowadź jawne wejście dla kotwic głowy. |
| `studio/portrait-hats.js` | `studio/render/svg/portrait-hats.js` | Trzymaj ścieżki kapeluszy w SVG, używaj wspólnego katalogu identyfikatorów. |
| `studio/portrait-height.js` | `studio/render/svg/portrait-height.js` | Ustal układ i jednostki mapy wysokości. Przyjmuj bufor roboczy od wywołującego. |
| `studio/portrait-height.test.mjs` | Edycja | Zachowaj asercje `portrait-height` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/portrait-identity.js` | `studio/core/animation/portrait-identity.js` | Wydziel algorytm seeda i generator RNG od harmonogramu idle. Zamroź wektory referencyjne i kolejność losowań. |
| `studio/portrait-identity.test.mjs` | Edycja | Zachowaj asercje `portrait-identity` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/portrait-input.js` | `studio/core/character/portrait-input.js` | Utrzymuj jeden adapter opisu postaci do rendererów. Oddziel mapowanie wejścia SVG od wspólnego dopasowania okularów. |
| `studio/portrait-light.js` | `studio/render/portrait-light.js` | Oddziel matematykę światła i konwersję barw od list opisów i projekcji specyficznej dla renderera. |
| `studio/portrait-light.test.mjs` | Edycja | Zachowaj asercje `portrait-light` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/portrait-materials.js` | `studio/render/svg/portrait-materials.js` | Wydziel wspólne parametry materiału i adapter wzorów SVG. Nie przebudowuj definicji przy samym mrugnięciu. |
| `studio/portrait-people.js` | `studio/core/character/portrait-people.js` | Załaduj domyślną obsadę na granicy danych. Nie inicjalizuj jej dla klienta używającego tylko pikseli. |
| `studio/portrait-performance.js` | `studio/core/animation/portrait-performance.js` | Oddziel dane emocji i relacji od interpolacji. Zachowaj publiczne nazwy i wartości. |
| `studio/portrait-performance.test.mjs` | Edycja | Zachowaj asercje `portrait-performance` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/portrait-player.bundle.js` | Przebudowano | Artefakt. Odbuduj z fasady i sprawdź zgodność osadzenia w istniejącym kliencie. |
| `studio/portrait-player.js` | Edycja | Zachowaj fasadę JS oraz sygnatury. Wstrzyknij renderer, zegar i składanie arkuszy na granicy platformy. |
| `studio/portrait-player.md` | Edycja | Opisz stabilne API, format danych i przykład odtwarzania po wydzieleniu adapterów. |
| `studio/portrait-projection.test.mjs` | Edycja | Zachowaj asercje `portrait-projection` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/portrait-radiance.js` | `studio/render/svg/portrait-radiance.js` | Wydziel czyste cieniowanie bufora. Przy zmianie oświetlenia porównuj koszt i wynik przed optymalizacją. |
| `studio/portrait-radiance.test.mjs` | Edycja | Zachowaj asercje `portrait-radiance` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/portrait-relief.js` | `studio/render/svg/portrait-relief.js` | Pozostaw łączenie reliefu z SVG w adapterze. Oddziel generację mapy i rasteryzację od snapshotu. |
| `studio/portrait-rig.js` | `studio/render/svg/portrait-rig.js` | Oddziel budowę drzewa SVG od aktualizacji pozy i od serializacji. |
| `studio/portrait-shading.js` | `studio/render/svg/portrait-shading.js` | Oddziel obliczenia światła od aktualizacji gradientów i masek. |
| `studio/portrait-strands.js` | `studio/render/svg/portrait-strands.js` | Zachowaj generowanie pasm SVG. Mierz koszt ponownego tworzenia ścieżek przed dodaniem cache. |
| `studio/portrait-styles.js` | `studio/render/portrait-styles.js` | Rozdziel dane presetów, walidację i etykiety UI. Zachowaj migrację starych stylów. |
| `studio/portrait-styles.test.mjs` | Edycja | Zachowaj asercje `portrait-styles` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/post-guides.js` | `studio/render/post-guides.js` | Oddziel odczyt SVG od agregacji masek. Ustal ID, wymiary, układ i opcjonalność prowadnic. |
| `studio/post-palettes.js` | `studio/core/pixel/post-palettes.js` | Oddziel zapis próbek i etykiet od przygotowanych tablic i wyszukiwania koloru. Porównaj LUT dopiero po uzyskaniu zgodności. |
| `studio/post-patterns.js` | `studio/core/pixel/post-patterns.js` | Jedno źródło progów Bayer i PSX. Zachowaj deterministyczne tablice blue noise i zasady indeksowania. |
| `studio/post-pixels.js` | `studio/core/pixel/post-pixels.js` | Pierwszy port Rust. Rozdziel normalizację wejścia, korekcję i kwantyzację. W pierwszej próbie zachowaj kolejność operacji i RGBA identyczne bajtowo. |
| `studio/post-pixels.test.mjs` | Edycja | Zachowaj asercje `post-pixels` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/post-portrait.js` | `studio/render/post-portrait.js` | Rozdziel pobranie RGBA/Z, stabilizację, cache pozy odniesienia i miniatury. Rozpisz klucz cache i moment zwalniania. |
| `studio/post-profiles.js` | `studio/core/pixel/post-profiles.js` | Zachowaj sześć klasycznych presetów jako stabilne dane zgodności, używane również w Retro. |
| `studio/post-smart.test.mjs` | Edycja | Zachowaj asercje `post-smart` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/postfx-motion.gif` | Bez zmian | Zachowaj jako dokumentację wersji odniesienia; aktualizuj tylko po potwierdzonej i opisanej zmianie wyglądu. |
| `studio/postfx-preview.png` | Bez zmian | Zachowaj jako dokumentację wersji odniesienia; aktualizuj tylko po potwierdzonej i opisanej zmianie wyglądu. |
| `studio/postfx-smart.png` | Bez zmian | Zachowaj jako dokumentację wersji odniesienia; aktualizuj tylko po potwierdzonej i opisanej zmianie wyglądu. |
| `studio/postfx.js` | Edycja | Rozdziel frameTime i sheetPlan od Canvas, PNG i anulowania eksportu. Zachowaj reeksporty zgodności. |
| `studio/postfx.md` | Edycja | Opisz granicę pomiędzy spritem i ekranem oraz pola konfiguracyjne. |
| `studio/postfx.test.mjs` | Bez zmian | Zachowaj asercje `postfx` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/research/idle-comparison.gif` | Bez zmian | Zachowaj jako historyczne porównanie. Nowe pomiary zapisuj osobno. |
| `studio/research/idle-measure.js` | Bez zmian | Traktuj jako narzędzie badawcze. Odtwórz jego pomiar na bazie i po zmianie; wspólne metryki mogą trafić do narzędzi benchmarku, reszta pozostaje w badaniu. |
| `studio/research/idle-motion.js` | Edycja | Traktuj jako narzędzie badawcze. Odtwórz jego pomiar na bazie i po zmianie; wspólne metryki mogą trafić do narzędzi benchmarku, reszta pozostaje w badaniu. |
| `studio/research/idle-plan.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/idle-preview.js` | Edycja | Traktuj jako narzędzie badawcze. Odtwórz jego pomiar na bazie i po zmianie; wspólne metryki mogą trafić do narzędzi benchmarku, reszta pozostaje w badaniu. |
| `studio/research/idle-preview.png` | Bez zmian | Zachowaj jako historyczne porównanie. Nowe pomiary zapisuj osobno. |
| `studio/research/idle-render.js` | Edycja | Traktuj jako narzędzie badawcze. Odtwórz jego pomiar na bazie i po zmianie; wspólne metryki mogą trafić do narzędzi benchmarku, reszta pozostaje w badaniu. |
| `studio/research/idle-study.mjs` | Edycja | Traktuj jako narzędzie badawcze. Odtwórz jego pomiar na bazie i po zmianie; wspólne metryki mogą trafić do narzędzi benchmarku, reszta pozostaje w badaniu. |
| `studio/research/idle-tasks/A.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/idle-tasks/B.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/idle-tasks/C.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/idle-tasks/contract.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/idle.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/retro-plan.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/retro-tasks/A.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/retro-tasks/B.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/retro-tasks/C.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/retro-tasks/D.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/retro-tasks/E.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/research/retro-tasks/contract.md` | Bez zmian | Zachowaj historię decyzji i warunki pomiarów. Aktualny zakres refaktoru prowadź w tym planie. |
| `studio/retro-browser.mjs` | Edycja | Zachowaj zgodność RGBA i sprawdź także kontrakt trwałych fixture oraz wygaszanie bez próbkowania pozy. |
| `studio/retro-codec.js` | Bez zmian | Adapter URL i snapshotu JSON. Wersjonuj format i utrzymaj odczyt fx oraz fxv1. |
| `studio/retro-codec.test.mjs` | Bez zmian | Zachowaj asercje `retro-codec` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/retro-controls.js` | `studio/editor/retro-controls.js` | Wyświetlaj i wysyłaj akcje. Reguły normalizacji i wartości domyślne pozostaw poza DOM. |
| `studio/retro-optics.js` | `studio/display/retro-optics.js` | Zachowaj warstwę ekranową poza sprite'em. Profiluj odczyt pikseli, alokacje, rozmiar maski i odświeżanie na pauzie. |
| `studio/retro-presets.js` | Edycja | Oddziel normalizację SpriteFx od DisplayFx. Utrzymaj jedno źródło ustawień i czytanie zapisanych ustawień. |
| `studio/retro-presets.test.mjs` | Edycja | Zachowaj asercje `retro-presets` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/retro-screen.js` | `studio/display/retro-screen.js` | Wydziel czyste równanie zaniku od ImageData i czasu przeglądarki. Utrzymaj własną historię na podgląd. |
| `studio/retro-screen.test.mjs` | Edycja | Zachowaj asercje `retro-screen` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/review.md` | Edycja | Zachowaj jako historyczną recenzję, dodaj odsyłacz do nowego przeglądu. |
| `studio/run-portrait-audit.mjs` | Edycja | Warstwa CLI nad audytem. Oddziel kod wyjścia i raport od funkcji pomiarowych. |
| `studio/sculpt-browser.mjs` | Edycja | Zachowaj przekrojową weryfikację renderera, zrzutów i eksportu Portretu. |
| `studio/sculpt-bust.js` | `studio/render/webgl/sculpt-bust.js` | Zależ od wspólnego modelu ubrania i pozy torsu. Zachowaj osobną siatkę względem głowy. |
| `studio/sculpt-camera.test.mjs` | Edycja | Zachowaj asercje `sculpt-camera` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-contact.test.mjs` | Edycja | Zachowaj asercje `sculpt-contact` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-expression.test.mjs` | Edycja | Zachowaj asercje `sculpt-expression` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-eyes.js` | `studio/render/webgl/sculpt-eyes.js` | Wydziel obliczenia kontaktu, orbit i transformacji od geometrii gałek i renderowania. |
| `studio/sculpt-features.js` | `studio/render/webgl/sculpt-features.js` | Oddziel kontury ust od siatki ust i pozostałych rysów. Porównuj klatki domknięcia. |
| `studio/sculpt-gaze.test.mjs` | Edycja | Zachowaj asercje `sculpt-gaze` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-glasses.js` | `studio/render/webgl/sculpt-glasses.js` | Użyj wspólnego dopasowania. Oddziel parametry montażu od triangulacji 3D. |
| `studio/sculpt-hair.js` | `studio/render/webgl/sculpt-hair.js` | Oddziel geometrię fryzury od deformacji animowanej. Zweryfikuj culling pod kapeluszem. |
| `studio/sculpt-hats.js` | `studio/render/webgl/sculpt-hats.js` | Oddziel identyfikator i dopasowanie od generowania siatki. |
| `studio/sculpt-head.js` | `studio/render/webgl/sculpt-head.js` | Oddziel parametry głowy od generowania siatki i deformacji. |
| `studio/sculpt-jaw.test.mjs` | Edycja | Zachowaj asercje `sculpt-jaw` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-locks.test.mjs` | Edycja | Zachowaj asercje `sculpt-locks` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-measure.test.mjs` | Edycja | Zachowaj asercje `sculpt-measure` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-mesh.js` | `studio/render/webgl/sculpt-mesh.js` | Ustal format indeksów, pozycji i ID materiałów. Ponownie używaj pojemności buforów, jeśli benchmark to uzasadni. |
| `studio/sculpt-motion.js` | `studio/editor/sculpt-motion.js` | Rozdziel próbkowanie włosów od historii ręcznych gestów i przenieś czystą część do animacji. |
| `studio/sculpt-motion.test.mjs` | Edycja | Zachowaj asercje `sculpt-motion` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-orbit.test.mjs` | Edycja | Zachowaj asercje `sculpt-orbit` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-performance.test.mjs` | Edycja | Zachowaj asercje `sculpt-performance` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-render.js` | `studio/render/webgl/sculpt-render.js` | Rozdziel matematykę projekcji, programy WebGL i cykl życia buforów. Zmierz transfer i draw calls. |
| `studio/sculpt-scene.js` | `studio/render/webgl/sculpt-scene.js` | Rozdziel składanie modelu 3D, rysowanie klatki i odczyt Z. Osobno unieważniaj geometrię, pozę i prowadnice. |
| `studio/sculpt-speech.test.mjs` | Edycja | Zachowaj asercje `sculpt-speech` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt-volume.test.mjs` | Edycja | Zachowaj asercje `sculpt-volume` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/sculpt.css` | Bez zmian | Ogranicz zakres do Portretu i podglądu CRT, unikając przecieków do innych zakładek. |
| `studio/sculpt.js` | Edycja | Zastąp monolityczny kontroler kompozycją transportu, pozy, kamery i eksportu. Zachowaj istniejące skróty i zegar powidoku. |
| `studio/sculpt.test.mjs` | Edycja | Zachowaj asercje `sculpt` jako regresję tej granicy. Po przeniesieniu importuj publiczny kontrakt właściwej warstwy i porównaj te same dane przed oraz po zmianie. |
| `studio/smart-fx-browser.mjs` | Bez zmian | Zachowaj pomiar migotania ramion i ruchu twarzy na tej samej obsadzie. |
| `studio/speech-controls.js` | `studio/editor/speech-controls.js` | Zostaw słowniki i obsługę formularza w UI, pobieraj bieżącą głoskę z osi animacji. |
| `studio/studio-browser.mjs` | Bez zmian | Zachowaj regresje routingu, klawiatury, responsywności i uruchomienia offline. |
| `studio/studio-clock.js` | `studio/editor/studio-clock.js` | Oddziel czysty zegar od selecta i localStorage. Zachowaj fazę i zasady pauzy. |
| `studio/studio-controls.js` | `studio/editor/studio-controls.js` | Rozdziel słowniki danych i wiązania DOM, zachowaj odczyt dotychczasowych URL. |
| `studio/studio-fx.js` | `studio/editor/studio-fx.js` | Rozdziel kontroler stanu, generowanie miniatur, podgląd CRT i zadanie eksportu. Usuń zduplikowane przebiegi dopiero po pomiarze. |
| `studio/studio.css` | Edycja | Wydziel wspólne tokeny wizualne i komponenty. Sprawdź układ przy 320, 375 i 1366 px. |
| `studio/studio.js` | Edycja | Zachowaj składanie aplikacji. Wydziel routing, stan sesji i aktywację widoku tam, gdzie testują się niezależnie. |
| `studio/studio.template` | Bez zmian | Zachowaj jeden punkt wejścia HTML, ID używane przez testy i semantykę klawiatury. |
| `studio/style-lab.js` | Edycja | Oddziel parametry stylu A/B od galerii, renderowania i pobierania obrazu. Zmierz liczbę renderów przy zmianie jednego pola. |
| `studio/style-smoke.mjs` | Edycja | Zachowaj testy A/B, Mimiki i Dialogu. Rozdziel wspólne przygotowanie od scenariuszy, jeśli pomiary uzasadnią. |
| `studio/svg-target.js` | `studio/render/svg/svg-target.js` | Adapter cyklu życia i snapshotu SVG. Udostępnij format kafelka oraz prowadnic zgodny z WebGL. |
| `studio/walker-fx.js` | `studio/editor/walker-fx.js` | Oddziel plan kafelków i wspólny raster od pobierania PNG i aktualizacji podglądu chodu. |
| `vendor/facesjs` | Bez zmian | Traktuj jako zależność SVG. Zamknij import i generowanie w adapterze. |
| `vendor/pixel-rig` | Bez zmian | Traktuj jako zależność ramek chodu. Utrzymaj testy atlasu na obecnej rewizji. |
