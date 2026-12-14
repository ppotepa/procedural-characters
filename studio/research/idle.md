# Ile ruchu potrzebuje portret 96 × 96?

[Otwórz studio](../index.html#tab=portrait&seed=2s6ur5&actor=13&view=both&color=1&extras=1&hair=1&yaw=-2&pitch=0&body=0&fx=lcd) · [Porównaj ruch na animacji](idle-comparison.gif) · [Graf wdrożenia i odbiór](idle-plan.md)

## Jak sprawdzić wynik

1. W **Portrecie** wybierz **8 FPS**. W **PostFX** wybierz **LCD · 4 tony**, potem ustaw **96 px**. Przy zmianie rozdzielczości zniknie podświetlenie gotowego stylu. Paleta i ustawienia pozostaną aktywne.
2. Przy osi czasu wybierz **Ruch → Retro · dialog** i włącz **Animuj**. Dla NPC 14 obserwuj oczy za okularami. Dla NPC 02 porównaj przede wszystkim paski na ramionach.
3. Otwórz **Dostosuj**. Użyj **Do mrugnięcia** albo **Do obrotu**. Obie funkcje zatrzymują klatkę. Po ustawieniu fokusu na osi czasu strzałki przesuwają ją o jedną klatkę przy stałej liczbie FPS. **Porównaj z pełnym** i **Wróć do ustawień** pokazują ten sam moment przy obu konfiguracjach. Odtwarzanie można wznowić przyciskiem **Animuj**.
4. Włącz **Oddech torsu** i ustaw np. 15%. W **Pozostałych ruchach** pozostaw wyłączoną opcję **Głowa przy oddechu**. Po odznaczeniu kanału suwak pamięta siłę. **Przywróć profil** cofa ręczne zmiany.

Pełny ruch pozostaje domyślny. W pozostałych zakładkach ten sam selektor **Ruch** znajdziesz na górnym pasku przy polu **Tempo**. Ustawienia są wspólne dla pięciu zakładek w bieżącej sesji. Zmiana profilu zastępuje ręczne ustawienia. W **Mimice** lokalny wyłącznik i siła ruchu nadal działają. W **Sylwetkach** ustawienia dotyczą twarzy nad figurką. Rytm chodu pozostaje niezależny.

Arkusz zawiera konfigurację w `meta.idleProfile` i nominalny odstęp próbek w `meta.interval` w milisekundach. Wygenerowana klatka JSON zawiera odpowiednio `idleProfile` i `stepMs`. **Płynnie** zachowuje ciągły przebieg w podglądzie. W takiej sytuacji arkusz Portretu dostaje 12 FPS. Jeśli zależy Ci na identycznych próbkach, przed porównaniem ustaw stałe FPS.

## Sprawdzenie aplikacji po integracji

Zestaw `2s6ur5` obejmował 20 osób. Każdy pomiar zawiera 64 klatki po 125 ms dla każdego z dwóch rendererów, od 0 do 7,875 s. Kadr, światło i ustawienia LCD odpowiadają badaniu poniżej. Tabela sumuje 1260 przejść na wiersz. Zmiana koloru lub krycia dotyczy jednego piksela w jednym przejściu w wierszach 79–95. Ostatnia kolumna liczy przejścia, w których cały portret pozostał identyczny.

| Profil | Widok | Zmiany koloru na dole | Zmiany krycia na dole | Identyczne przejścia |
| --- | --- | ---: | ---: | ---: |
| Pełny | 2D | 54 | 547 | 5 |
| Retro · dialog | 2D | 0 | 0 | 1060 |
| Tylko mruganie | 2D | 0 | 0 | 1187 |
| Pełny | 3D | 2825 | 253 | 1 |
| Retro · dialog | 3D | 0 | 0 | 1023 |
| Tylko mruganie | 3D | 0 | 0 | 1187 |

Przy ustawieniu Retro oczy poruszały się u wszystkich 20 osób. W osobnym pomiarze minutowym każde z 295 mrugnięć miało jedną klatkę pełnego domknięcia w tempie 4, 6, 8, 10 i 12 FPS, z włączonym wyrównaniem i siłą 100%. Na wolniejszym urządzeniu odtwarzanie na żywo może pominąć klatkę. Arkusz zawiera każdą zaplanowaną próbkę.

Wyniki można odtworzyć po kompilacji poleceniem `npm run test:idle -- --all-actors --all-fps`. Próba eksportu porównuje 548 pól z krótkich arkuszy PNG z podglądem w dziewięciu stałych prędkościach, w tym dla własnych ustawień. Dodatkowy test sprawdza pauzę, ponowne przewinięcie, zmianę profilu podczas eksportu, obie relacje w Dialogu oraz zachowanie po wyłączeniu WebGL.

## Pierwotne badanie

**Rekomendacja dla studia** — zachować pełny model ruchu i dodać wybieralny profil wykonania. Przy osi czasu wystarczą pole **Ruch** i przycisk **Dostosuj**. W profilu retro pomiędzy gestami portret może pozostawać całkowicie nieruchomy. Oddech, praca brwi i bezwładność włosów wracają pojedynczo, gdy są potrzebne.

Poniższe pomiary pochodzą z prototypu dla neutralnego portretu. Zrzut pokazuje wcześniejszą makietę. Funkcje opisane powyżej dostępne są w głównej aplikacji i odtwarzaczu.

![Prototyp z portretem NPC 14 w 2D i 3D, profilem Retro i regulacją czterech podstawowych ruchów](idle-preview.png)

## Interfejs

1. **W trakcie pracy** umieścić wybór profilu przy osi czasu. Dzięki temu jest dostępny również podczas regulowania PostFX. W małej szerokości może zajmować własny wiersz pod osią. Tempo FPS, odtwarzanie, zatrzymanie i ręczne mrugnięcie zachowują obecne role.
2. **Po kliknięciu Dostosuj** tymczasowo zastąpić zawartość prawej kolumny ustawieniami ruchu. Powrót przywraca ostatnią kartę, np. PostFX, z jej ustawieniami i pozycją przewijania. Na telefonie panel rozwija się pod podglądem. W próbce można go otworzyć i zamknąć. Nie ma w niej całej nawigacji studia.
3. **Na pierwszym poziomie** dać cztery wiersze z przełącznikiem, siłą i wartością. Mruganie, spojrzenia, obrót głowy i oddech torsu wystarczą do większości prób. Wyłączenie ruchu pamięta jego siłę. Po edycji pojawia się „Własny”, a „Przywróć” cofa zmiany profilu.
4. **Pozostałe ruchy** rozwijają przechył, kiwnięcia, brwi, wpływ oddechu na głowę i bezwładność włosów. Licznik aktywnych ustawień w nagłówku zapobiega sytuacji, w której ukryty parametr stale rusza portretem.
5. **Do mrugnięcia** i **Do obrotu** zatrzymują przykład na danym geście. **Porównaj z pełnym** przełącza wariant na tej samej klatce. Właśnie w tym miejscu można stwierdzić, czy problemem są ruch, paleta, cień czy kształt oprawek.

To zastosowanie stopniowego ujawniania rzadziej potrzebnych ustawień opisanego przez [Nielsen Norman Group](https://www.nngroup.com/articles/progressive-disclosure/). Dla przycisku rozwijającego szczegóły istotne są dostępność z klawiatury i komunikowanie stanu, zgodnie ze [wzorcem W3C Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).

### Profile do wypróbowania

| Profil | Co robi | Zastosowanie |
| --- | --- | --- |
| Pełny | Dotychczasowy ruch proceduralny | Punkt odniesienia i większe portrety |
| Bez oddechu | Usuwa przesunięcie torsu i przeniesienie oddechu na głowę | Szybka diagnostyka barków, kołnierzyka i wzorów |
| Retro · dialog | Mrugnięcia na jednej klatce, spojrzenia 55%, obrót głowy 100% bieżącego zakresu, wydarzenie kierunkowe średnio co ok. 8 s | Domyślna propozycja do oceny przy 8 FPS i 96 px |
| Mruganie + obrót 3D | Same powieki i rzadki zwrot głowy. W 2D pozostają powieki | Dokładnie dwa aktywne kanały |
| Tylko mruganie | Jedna klatka akcentu, cała reszta w spoczynku | Mała ikona lub portret w oknie dialogowym |
| Bez ruchu | Statyczna poza bazowa | Sprawdzenie, czy identyczne wejście daje identyczne piksele |

Procent obrotu oznacza część już istniejącego zakresu. Przy 100% obecny automatyczny zwrot dochodzi do ok. 3° w poziomie. Przy 96 px ruch może być czytelniejszy przez zmianę kierunku oczu. Dlatego proponuję „Retro · dialog” dla porównania 2D/3D. Użytkownik może zawsze wybrać dokładnie dwa kanały. Wybór palety nie powinien sam zmieniać rytmu ruchu.

## Co dzisiaj rusza się mimo pozornego spoczynku

| Miejsce w kodzie | Konsekwencja dla projektu |
| --- | --- |
| [Generowanie ruchu i składanie pozy](../portrait-identity.js) | `motion=0` pomija także mruganie. Dla dowolnego dodatniego `motion` mruganie ma własną amplitudę. Oddech porusza torsem i wchodzi do ruchu głowy z wagą 0,42. Mrugnięcie i zmiana skupienia współtworzą kiwnięcie. |
| [Uwaga](../human-attention.js) i [wykonanie](../human-performance.js) | Ostateczny kierunek oczu jest obliczany po `perform()`. Sama zmiana w `idleAt()` nie wystarczy do wygaszenia spojrzeń. Oczy i głowa mają odrębne krzywe, z opóźnieniem głowy o 110–165 ms w obecnym algorytmie. |
| [Rig SVG](../portrait-rig.js) i [renderer WebGL](../sculpt-render.js) | W SVG oddech przesuwa ubranie i część szyi. W WebGL przesuwa bryłę popiersia. SVG pokazuje kierunek spojrzenia, przechył i kiwnięcie. Rzeczywisty zwrot w lewo i prawo wykonuje [głowa 3D](../sculpt-eyes.js). |
| [Podgląd](../sculpt.js) i [włosy](../sculpt-motion.js) | Włosy reagują na historię ruchu głowy z ostatnich 540 ms. Po odcięciu ruchu w bieżącej klatce mogą wciąż reagować na próbki przeszłości. To samo ustawienie musi obowiązywać w każdej próbce. |
| [Stabilizacja](../post-portrait.js) i [redukcja palety](../post-pixels.js) | Stabilizacja porównuje wynik z niezależną pozą referencyjną. Zmiany krycia i granice części mogą pozostać. Dyfuzja błędu może dodatkowo przenieść wpływ ruchu twarzy na później przetwarzane piksele. |

## Jak zachować pełny model

Rozdzieliłbym **zdarzenie**, **jego wpływ na ciało** i **sposób próbkowania**. Oddech może nadal mieć tę samą fazę u danej postaci, nawet jeśli w aktualnym ujęciu jego wkład wynosi zero. Po przywróceniu wagi animacja wraca we właściwym miejscu.

| Źródło | Niezależne odpowiedzi | Parametry dostępne po rozwinięciu |
| --- | --- | --- |
| Mrugnięcie | Domknięcie powiek, ewentualne kiwnięcie | Odstęp, zmienność, czas zamykania i otwierania, jedna klatka w retro |
| Spojrzenie na cel | Oczy, obrót w poziomie, pochylenie w pionie, niewielki przechył, brwi | Częstość, kierunek, czas zatrzymania, opóźnienie i udział głowy |
| Oddech | Tors, szyja i głowa z odrębnymi wagami | Amplituda, okres, przesunięcie fazy |
| Zmiana postawy | Skręt torsu, przesunięcie barków i przeniesienie ruchu na szyję | Osobny przyszły kanał. Obecny prototyp kontroluje oddech torsu. Suwak „Barki” w studiu nadal ustawia bazową pozę |
| Wtórny ruch włosów | Odpowiedź na ostateczny ruch głowy | Siła i wygaszanie. Zerowa bezwładność pozostawia włosy przy głowie |

W tym podziale korzystam z [warstw i masek animacji Unity](https://docs.unity3d.com/2022.3/Documentation/Manual/AnimationLayers.html), z [oddzielnych wag i okresów oddechu Live2D](https://docs.live2d.com/en/cubism-sdk-manual/breath/) oraz z [niezależnej regulacji częstotliwości, czasu i zmienności mrugania w Adobe Character Animator](https://helpx.adobe.com/adobe-character-animator/desktop/behaviors/learn-more-about-behaviors/body--auto-animating-.html). Opóźnienie oczu względem głowy i stopień podążania za celem są osobnymi parametrami w [modelu Andrista i współautorów](https://graphics.cs.wisc.edu/Papers/2012/APMG12a/APMG12a.pdf). Procenty i profile w tabeli są propozycją dla tego projektu.

### Reguły dla docelowego silnika

- Zachować obsługę `idle: true` i `idle: false`. Obok nich przyjmować konfigurację z profilem, nadpisaniami wag, rytmem zdarzeń i sposobem próbkowania. Profil to zestaw wartości początkowych.
- Zachować niezależne, deterministyczne źródła losowości dla aktora i rodzaju zdarzenia. Wyłączenie oddechu nie może przesunąć następnego mrugnięcia. Okazjonalny obrót powinien mieć fazę zwrotu, utrzymania i powrotu. Wydłużamy pauzy pomiędzy gestami.
- Ważyć wyłącznie przesunięcia pochodzące ze spoczynku. Nastrój, stała asymetria twarzy, ruch ust, zamknięcie na M/B/P, gesty mowy, ręczne mrugnięcie i obrót kamery zachowują swoje znaczenie. Ręczne spojrzenie lub zadanie pisania może przejąć odpowiednie kanały. Użytkownik powinien widzieć przyczynę czasowej blokady.
- Obliczać bezwładność z przefiltrowanej pozy. Podgląd, przewijanie, odtwarzacz i eksport arkusza muszą próbkować ten sam profil w tym samym czasie. Przy zmianie profilu podczas odtwarzania warto krótko wygasić stary wkład. W zatrzymanej klatce zmiana ma być natychmiastowa.
- Dla wielokrotnego odtwarzania arkusza zaprojektować osobny harmonogram pętli. W ciągu dwóch sekund może nie wystąpić ani jedno mrugnięcie. Wymuszenie jednego zdarzenia w każdej takiej pętli oznaczałoby 30 mrugnięć na minutę. Lepsze są klatka spoczynkowa i klipy zdarzeń uruchamiane przez grę, ewentualnie dłuższa pętla z kontrolą przejścia przez jej granicę.
- Wspólny profil można udostępnić w Portrecie, Mimice i Dialogu. Każdy zachowuje własną scenę. W Mimice warto zastąpić dzisiejszy suwak ogólny odsyłaczem do tych samych ustawień. W Sylwetkach profil może sterować portretem nad figurką. Rytm chodu pozostaje niezależny.

## Pomiary na rzeczywistych portretach

W badaniach nad [animacją pixel artu Kuo, Yang i Chu](https://researchportal.bath.ac.uk/en/publications/feature-aware-pixel-art-animation/) istotne są jednocześnie cechy kształtu i ich ciągłość między klatkami. Tutaj użyłem prostszej diagnostyki zmian pikseli. Nie jest to ich algorytm ani test percepcji.

**Warunki.** Seed `2s6ur5`, neutralna twarz, kamera 3D −2°, te same światła i stroje, 96 × 96, 8 FPS. Od 0 do 7,875 s z krokiem 125 ms otrzymujemy 64 klatki i 63 przejścia. Rysowanie wykonują rzeczywiste moduły SVG i WebGL 2 w Chrome. Domyślna stabilizacja LCD wynosi 92, a siła rysów 95. Porównuję pełne wartości RGBA przy tej samej współrzędnej. Jeden piksel może zmienić się wielokrotnie. Każda zmiana dolicza się raz.

**Dolny pas** to wiersze 79–95, od 0,82 wysokości obrazu. Liczę osobno różnice między dwoma widocznymi pikselami i zmiany przezroczystości na konturze. Ten wycinek obejmuje przede wszystkim ubranie. Nie jest maską całego torsu. „Identyczne przejścia” oznaczają zgodność wszystkich pikseli portretu.

### NPC 14 z okularami, LCD

| Profil | Zmiany w całym 2D | Zmiany w całym 3D | Identyczne przejścia 2D / 3D | Zmiany w dolnym pasie 2D / 3D |
| --- | ---: | ---: | ---: | ---: |
| Pełny | 1 575 | 3 370 | 0 / 0 | 28 / 11 |
| Bez oddechu | 916 | 2 332 | 4 / 1 | 0 / 0 |
| Retro · dialog | 115 | 841 | 55 / 51 | 0 / 0 |
| Mruganie + obrót 3D | 92 | 809 | 61 / 54 | 0 / 0 |
| Tylko mruganie | 92 | 74 | 61 / 61 | 0 / 0 |
| Bez ruchu | 0 | 0 | 63 / 63 | 0 / 0 |

Różnica między dwoma ostatnimi animowanymi wariantami w 3D pokazuje koszt ruchu całej głowy. W 2D sam obrót wokół pionowej osi nie dodaje widocznego ruchu. Przy profilu „Retro · dialog” oczy nadają czytelny kierunek również w płaskim ujęciu.

**Kontrola PostFX.** Zostawiłem pełny ruch i obniżyłem wyłącznie stabilizację LCD do zera. W dolnym pasie obrazu 3D liczba zmian we wnętrzu wzrosła z 2 do 952. Kontur zmienił się 9 razy w obu wariantach. Włączenie profilu „Bez oddechu” wyzerowało oba wyniki również bez stabilizacji. Ten sam test w VGA przy fabrycznej stabilizacji 80 dał 7 zmian wewnątrz i 9 zmian konturu w pełnym ruchu oraz zera po wyłączeniu oddechu. To dwa oddzielne miejsca regulacji, przed i po rasteryzacji.

### Wpływ stroju i amplitudy

| Postać, LCD 3D | Pełny ruch, wnętrze + kontur | Bez oddechu | Retro · dialog |
| --- | ---: | ---: | ---: |
| NPC 02, koszulka w paski | 868 + 16 | 0 + 0 | 0 + 0 |
| NPC 11, polo | 31 + 10 | 0 + 0 | 0 + 0 |
| NPC 14, denim | 2 + 9 | 0 + 0 | 0 + 0 |

W następnej próbie bazą był profil „Retro · dialog”. Zmieniałem jedynie amplitudę oddechu torsu. Wpływ oddechu na głowę cały czas wynosił zero.

| Siła oddechu | NPC 02, wnętrze + kontur | NPC 14, wnętrze + kontur |
| --- | ---: | ---: |
| 0% | 0 + 0 | 0 + 0 |
| 15% | 0 + 4 | 0 + 0 |
| 30% | 54 + 4 | 0 + 2 |
| 50% | 208 + 6 | 2 + 5 |
| 100% | 868 + 16 | 2 + 9 |

**Wniosek praktyczny** — zacząłbym od 0% przy małym portrecie dialogowym. Jeśli gracz ma widzieć oddech, warto wypróbować 15% przy wyłączonym przenoszeniu na głowę. Liczba zmian może skoczyć po przekroczeniu progu pokrycia piksela. Próba nie ustala uniwersalnej granicy dla innych materiałów, kadrów i rozdzielczości.

### Dlaczego mrugnięcie potrafi zniknąć

Obecny harmonogram trwa zwykle od 115 do 175 ms na mrugnięcie. Przy 4 FPS odstęp między próbkami to 250 ms, a przy 8 FPS to 125 ms. Najsilniejsze domknięcie trwa tylko część zdarzenia. W pomiarze 20 postaci przez 60 s każda, z próbkowaniem odniesienia co 1 ms, sygnał 295 razy wszedł w zakres co najmniej 0,8. Próg całkowitego zamknięcia w [modelu powiek](../human-expression.js) wynosi 0,987. Nawet przy próbkowaniu co 1 ms osiągnęły go 282 zdarzenia.

| FPS | Zdarzenia osiągające ≥ 0,8 | Całkowite zamknięcia ≥ 0,987 | Zamknięcia po wyrównaniu do klatki |
| --- | ---: | ---: | ---: |
| 4 | 63 | 41 | 295 |
| 8 | 130 | 80 | 295 |
| 12 | 212 | 119 | 295 |
| 24 | 280 | 203 | poza zakresem próby |

Eksperyment przypisuje początek silnej fazy mrugnięcia do najbliższej klatki i nadaje jej docelową amplitudę. Przy 100% jest to pełne zamknięcie. W próbce szukam przekroczenia progu co najwyżej co 5 ms w przedziale klatki. Docelowo można wyznaczyć chwilę akcentu bezpośrednio z harmonogramu, bez wielokrotnego próbkowania. Pomiar dotyczy sygnału powiek w prawidłowo próbkowanej sekwencji. Na wolnym sprzęcie pominięta klatka może nadal ukryć gest. Przy 4 FPS pojedyncza klatka oznacza aż ćwierć sekundy, więc efekt warto pozostawić opcjonalny.

## Odtworzenie badania

Po zbudowaniu projektu można uruchomić poniższe polecenia z katalogu głównego. Pierwsze zapisuje samodzielny prototyp w systemowym katalogu tymczasowym i wypisuje jego ścieżkę. Pozostałe uruchamiają Chrome i wypisują pomiary. Żadne nie zastępuje głównego `studio/index.html`.

```sh
node studio/research/idle-study.mjs --preview
node studio/research/idle-study.mjs
node studio/research/idle-study.mjs --more
node studio/research/idle-study.mjs --breath
```

[Profile i próbkowanie](idle-motion.js) · [Renderowanie](idle-render.js) · [Pomiar](idle-measure.js) · [Interfejs próby](idle-preview.js)

Ograniczenia prototypu obejmują neutralną minę, 20-sekundowy podgląd od początku i stały kadr. Przejście z końca do początku podglądu nie jest testem bezszwowej pętli. Mowę, dialogi i eksport sprawdzają teraz osobne testy aplikacji. Brak zmian w dolnym pasie nie oznacza braku artefaktów w każdym miejscu. Cienie rzucane na ubranie, ruch włosów przed ramieniem, dyfuzja błędu i zmiana kąta głowy nadal mogą modyfikować obraz.
