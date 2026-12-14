# Retro w PostFX · plan wdrożenia

**Stan** · Zintegrowano w [studiu offline](../index.html). Pięciu agentów Luna High zrealizowało gałęzie planu. [Przewodnik PostFX](../postfx.md) · [Umowa v1 dla agentów](retro-tasks/contract.md) · [Plan ruchu idle](idle-plan.md)

## Zgodność z wersją odniesienia

W Chrome porównano 72 kafelki RGBA dla NPC 11 i 14, sześciu klasycznych stylów, trzech chwil oraz dwóch rendererów. Wszystkie są identyczne. Smart Dithering dla NPC 14 przy 8 FPS również dał te same wyniki. Przy włączonej stabilizacji na ramionach zmienił się jeden piksel w 3D przy 64 px. W pozostałych trzech kombinacjach renderera i rozmiaru 64/96 px wynik wyniósł zero.

Test nowego panelu sprawdza wracanie do ustawień sekcji, ponowne otwarcie adresu `fxv1` i zachowanie ustawień po zmianie zakładki. PNG z porównaniem 2D i 3D, trzy ujęcia i arkusz mają te same piksele z włączonym i wyłączonym CRT. JSON wyeksportowanych plików zawiera pełne ustawienia Retro. Zaliczone zostały też `npm run check` i `npm run test:idle`.

Przy 4, 8 i 24 FPS próbki z przeglądarki wykazały zmianę pikseli powidoku przy tym samym czasie pozy i na tym samym płótnie. Panel mieści się bez przewijania poziomego przy 320, 375 i 1366 px.

**Próba dla użytkownika** · Na NPC 14 wybieram „Portret 96”, zmieniam VGA na 3 kolory i wyłączam powidok. Zachowuję położenie głowy, kadr, 96 px, wzór ditheringu i stabilizację. Mogę przywrócić sam ekran lub cały zestaw. Wysłany link odtwarza mój wygląd. Sprite do gry nadal ma najwyżej trzy kolory.

## Co zawiera jeden zestaw

Sześć ustawień tworzy jeden zestaw Retro. To podział odpowiedzialności w edytorze. Część operacji na pikselach renderer już wykonuje razem w jednym przebiegu.

| Składnik | Decyzja artysty | Dostępne opcje w pierwszej wersji |
| --- | --- | --- |
| 1. Siatka | Ile pikseli mam do dyspozycji? | Bok portretu od 32 do 512 px z obecnej listy. Próg przezroczystości pod „Więcej” |
| 2. Kolor docelowy | Jakich kolorów mogę użyć? | VGA · 32, CGA · 4, 3 kolory, LCD · 4, Amiga · 16, Tusz · 2, PSX · RGB555, pozostałe palety i własna liczba poziomów RGB |
| 3. Tonacja | Ile informacji zostaje w cieniu i świetle? | Kontrast i nasycenie przed redukcją barw |
| 4. Dithering | Jak połączyć sąsiednie odcienie? | Brak, Bayer 2×2 lub 4×4, blue noise, Floyd–Steinberg, Atkinson i siła efektu. PSX ma własną macierz |
| 5. Czytelność | Co ma pozostać ostre i stabilne? | Kontur, głębia w 3D, Smart, stabilizacja ubrania i włosów, wzmocnienie drobnych rysów |
| 6. Ekran | Jak świeci gotowy obraz? | Czysty lub CRT. Siła powidoku, czas połowicznego zaniku, barwa śladu i ochrona detali |

**Kolor docelowy** łączy ograniczenie i właściwe próbki w jednym wyborze. Próbki pod listą pokazują dostępne kolory. „3 kolory” oznacza trzy konkretne barwy kryjące oraz osobny kanał alfa. Trzy poziomy na kanał RGB dają do 27 kombinacji. VGA jest obecną paletą portretową z 32 próbkami. Nazwy nawiązują do sprzętu, a wielkość sprite’a ustala się osobno.

**Poza zestawem** pozostają aktor, oświetlenie sceny, kamera, pozycja czasu, ruch idle, FPS i parametry eksportu. Światło „Monitor CRT” oświetla model. Ekran CRT działa na gotowym obrazie. Wybór wyglądu zachowuje globalne tempo. Osobny skrót „Pixel · 8 FPS” nadal jawnie zmienia tempo.

## Panel bez sześciu nowych zakładek

```text
PostFX                                      [✓ Podgląd FX]
Zestaw     [Portret 96 ▾]                   [Przywróć]
            96 px · VGA 32 · Bayer 4×4 · CRT

Siatka     [96 px ▾]       Kolor docelowy   [VGA · 32 ▾]
Dithering  [Bayer 4×4 ▾]   Siła             ━━━━━●━━ 70%

▸ Tonacja i przezroczystość                  +9 / +12
▸ Czytelność                     Smart ✓    80 / 62
▾ Ekran                         [CRT · Retro ▾]    [↺]
   Siła śladu                                 28%
   Czas połowicznego zaniku                   55 ms
   Barwa                         [Oryginalna ▾]
   [✓] Chroń drobne detale
   Przy 8 FPS do kolejnej klatki zostaje 21% śladu.

▸ Arkusz animacji                          Bez CRT
```

Wybór zestawu ustawia wszystkie sześć składowych. Po edycji widać np. „Portret 96 · zmieniono kolor”. Strzałka przy sekcji cofa tylko jej zmiany. Wyłączenie podglądu, Smart lub CRT zachowuje ręczne wartości. Na wąskim ekranie pola układają się w jednej kolumnie. Stare miniatury zostają w rozwijanej galerii.

### Propozycje startowe do oceny na tych samych klatkach

| Zestaw | Siatka | Kolor | Tonacja | Dithering | Czytelność | Ekran |
| --- | --- | --- | --- | --- | --- | --- |
| Portret 96 | 96 px | VGA · 32 | jak VGA | Bayer 4×4, 70% | jak VGA | Retro · 28%, 55 ms |
| CGA · Noc | 96 px | CGA · 4 | jak Amiga | Bayer 2×2, 60% | jak LCD | Krótki · 14%, 6 ms |
| Trzy tusze | 96 px | 3 kolory | jak LCD | Bayer 4×4, 45% | jak LCD | Czysty |

To trzy kompozycje do wyboru obok sześciu dotychczasowych stylów. Ekran „Terminal” z zielonym śladem 42% i zanikiem 140 ms można dołączyć do dowolnej z nich. Dla porównania zmieniaj tylko jedno ustawienie naraz. [NPC 14 z okularami](../index.html#tab=portrait&seed=2s6ur5&actor=13&view=both&color=1&extras=1&hair=1&yaw=-2&pitch=0&body=0&fx=lcd) i [NPC 11 w VGA](../index.html#tab=portrait&seed=2s6ur5&actor=10&view=both&color=1&extras=1&hair=1&yaw=0&pitch=0&body=0&fx=vga) otwierają obecne punkty odniesienia.

## Przepływ obrazu

```mermaid
flowchart LR
  M["Poza 2D lub 3D · FPS sesji"] --> G["Siatka i alfa"]
  G --> P["Tonacja, rysy, kontur, dithering i kolor docelowy"]
  H["Maski materiałów i opcjonalne Z"] --> P
  P --> S["Stabilizacja względem pozy spoczynkowej"]
  S --> T["Gotowy sprite"]
  T --> X["PNG, trzy ujęcia i arkusz"]
  T --> V["Ekran · czysty lub CRT"]
  R["Czas wyświetlacza"] --> V
  V --> Y["Podgląd 2D lub 3D"]
```

Przy 8 FPS poza może trwać 125 ms. W tym czasie wygasa światło na ekranie. Ten sam portret nie wymaga ponownego renderowania. Dla 55 ms po 125 ms zostaje około 21% początkowego śladu, czyli około 5,8% pierwotnego spadku jasności przy sile 28%. W eksporcie obowiązuje limit kolorów sprite’a. W podglądzie CRT mogą powstać pośrednie odcienie.

## Graf prac pięciu agentów Luna High

```mermaid
flowchart TD
  K0["K0 · Umowa i pomiar starej wersji"]
  A["A · Model zestawu i kolory"]
  B["B · Powidok i zegar ekranu"]
  C["C · Panel i sterowanie"]
  D["D · Linki i JSON"]
  E1["E1 · Scenariusze przeglądarkowe"]
  K1["K1 · Integracja i kompilacja"]
  E2["E2 · Pomiary gotowego studia"]
  K2["K2 · Odbiór i dokumentacja"]
  K0 --> A
  K0 --> B
  K0 --> C
  A --> D
  C --> E1
  A --> K1
  B --> K1
  C --> K1
  D --> K1
  K1 --> E2
  E1 --> E2
  E2 --> K2
  classDef lead fill:#253744,color:#ffdc94,stroke:#e4b471
  classDef core fill:#123b40,color:#e7fffb,stroke:#63c7b1
  classDef ui fill:#323256,color:#f1eeff,stroke:#aaa4ed
  classDef test fill:#513327,color:#fff1e0,stroke:#e8a279
  class K0,K1,K2 lead
  class A,B core
  class C,D ui
  class E1,E2 test
```

Strzałka oznacza wymagany wynik. Koordynator K prowadzi kolejkę. Najpierw działają A, B i C. Po A jego miejsce przejmuje D, a po C startuje E1. Agent E wraca do E2 po kompilacji. Jednocześnie pracuje najwyżej trzech agentów obok koordynatora.

| Właściciel | Dostarcza | Warunek przekazania |
| --- | --- | --- |
| [A · Model i kolory](retro-tasks/A.md) | Jedno źródło ustawień, adapter sześciu stylów, trzy kompozycje, dwa nowe cele koloru | D dostaje sprawdzone funkcje i przykład stanu |
| [B · Ekran](retro-tasks/B.md) | Osobny powidok dla 2D i 3D, bez wpływu na sprite | K dostaje pomiary zaniku i API bufora |
| [C · Panel](retro-tasks/C.md) | Kompaktowe sterowanie, reset sekcji, opis ograniczeń | E dostaje identyfikatory kontrolek i scenariusze |
| [D · Zapis](retro-tasks/D.md) | Wersjonowane różnice w linku i pełne ustawienia w JSON | K dostaje funkcje zapisu, odczytu i obsługi starych linków |
| [E · Regresje](retro-tasks/E.md) | E1 pisze test, E2 sprawdza aktualny plik offline względem K0 | K dostaje tabelę wyników i przykład każdej usterki |

### Zadania koordynatora

1. **K0** · Odczytaj status repozytorium i zachowaj zastane zmiany. Ustal [umowę](retro-tasks/contract.md). Przed pracą równoległą zachowaj w katalogu tymczasowym działający HTML i wyniki referencyjne na tej samej przeglądarce. Jeżeli HTML jest nieaktualny, najpierw zbuduj punkt odniesienia z bieżących źródeł. Próbka to NPC 11 i 14, dwie techniki, sześć starych stylów i czasy 0, 375, 1250 ms przy 8 FPS. To 72 kafelki RGBA. Zanotuj też pomiar Smart dla LCD 64/96 px. Przekaż E lokalizację wzorca i sposób odtworzenia ujęć.
2. **K1** · Tylko K zmienia `studio/studio-fx.js`, `studio/sculpt.js` i w razie potrzeby `studio/studio.js`. Zastąp odczyty stanu z DOM adapterem A i kontrolkami C. Dołącz D do tworzenia adresu, wczytywania oraz obu eksportów JSON. Rozdziel pobranie surowego kafelka do PNG od publikacji w podglądzie. Podłącz B po odrzuceniu spóźnionych wyników SVG. Wykorzystaj istniejący harmonogram widoku, obsłuż wczesne powroty w `paint()`, pauzę i odłączenie zakładki. Tylko K buduje pliki wynikowe. Przekaż E identyfikator kompilacji.
3. **K2** · Zbierz dowody z E2. Przy usterce przekaż jej właścicielowi jeden odtwarzalny przypadek. Po naprawie ponów kompilację i odpowiednie kontrole na tym samym wzorcu. Zaktualizuj opis PostFX i API dopiero po przejściu odbioru.

```sh
rtk npm run check
rtk npm run test:idle
rtk node studio/retro-browser.mjs
rtk git diff --check
```

Ostatni test przeglądarkowy powstaje w E1. Polecenia powyżej dotyczą przyszłego wdrożenia. Źródła aplikacji pozostają w `studio/`, a edytor offline w jednym `studio/index.html`.

### Jak ograniczyć koszt

Każdy agent dostaje wyłącznie [umowę](retro-tasks/contract.md), własną kartę i identyfikator ukończonego poprzednika. Uruchamiaj `gpt-6-luna` z `reasoning_effort="high"` oraz `fork_turns="none"`. Daj E2 temu samemu agentowi co E1. Raport po przekazaniu wyniku zajmuje do pięciu wierszy. Pełne logi zostają u właściciela.

> Jesteś agentem X. Przeczytaj studio/research/retro-tasks/contract.md oraz studio/research/retro-tasks/X.md. Wykonaj odblokowany węzeł. Zachowaj zastane zmiany i zakres plików z karty. Obowiązują instrukcje repozytorium oraz prefiks rtk. Zwróć wynik według umowy.

**Dalsze iteracje** · Po ocenie powidoku przetestuj osobno linie skanowania, maskę luminoforu i poświatę. Każda może wejść do sekcji Ekran. Animowany eksport ekranu wymaga własnego próbkowania. Wersja pierwsza zachowuje przezroczyste sprite’y, dotychczasowe tempo animacji i obecną obsługę Sylwetek.
