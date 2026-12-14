# Portrety w stylu lat 90.

[Plan wdrożenia Retro](research/retro-plan.md) opisuje architekturę i podział prac.

W **Portret → PostFX** zestaw łączy siatkę, kolor docelowy, tonację, dithering, czytelność i ekran. Zacznij od [Portretu 96 z NPC 14](index.html#tab=portrait&seed=2s6ur5&actor=13&view=both&color=1&extras=1&hair=1&yaw=0&pitch=0&body=0&fx=portrait96). Zmień kolor na **CGA · 4** lub **3 kolory** bez zmiany rozmiaru, wzoru i reszty zestawu. Przyciski **Przywróć** cofają zmiany w wybranej sekcji lub całym zestawie. Gotowe style zachowują tempo animacji.

Rozwiń **Ekran** i porównaj **PC ’94**, **Retro**, **Arcade RGB** i **Terminal** na zatrzymanym portrecie. Linie skanowania zostawiają większą przerwę w ciemnych miejscach niż w światłach. Pionowa maska RGB jest najsłabsza w małym podglądzie, a poświata rozchodzi się od jasnych miejsc. Każdy z tych parametrów ustawia się osobno. **Terminal** daje zielony obraz bez maski RGB.

Profil **Retro** ma powidok 28% z czasem połowicznego zaniku 55 ms. Ustaw 8 FPS i uruchom animację lub obrót, żeby obejrzeć zanik między próbkami ruchu. Ochrona detali tłumi ślad na oczach i oprawkach. PNG, trzy ujęcia i spritesheet zachowują kolory docelowe oraz przezroczystość sprite’a.

[Otwórz NPC 11 w stylu VGA ’92](index.html#seed=2s6ur5&actor=10&view=both&color=1&extras=1&hair=1&yaw=0&pitch=0&body=0&fx=vga) w lokalnej kopii studia. Wybierz zakładkę **PostFX** i klikaj miniatury. Zatrzymaj animację, żeby porównać ten sam układ ust i oczu. Przełącznik **Podgląd FX** pozwala wrócić do oryginału bez utraty ustawień.

![Sześć profili dla NPC 11. W każdej parze po lewej jest SVG, a po prawej WebGL.](postfx-preview.png)

## Smart dithering

[Otwórz NPC 14 z okularami](index.html#seed=2s6ur5&actor=13&view=both&color=1&extras=1&hair=1&yaw=-2&pitch=0&body=0&fx=lcd). Wybierz 8 FPS, ustaw 96 px i uruchom animację. Przełączaj **Włącz** w sekcji **Smart dithering**. Pozostałe efekty i położenie suwaków zostaną zachowane.

![Porównanie 32 klatek LCD w rozdzielczości 96 px. W każdej parze lewy portret ma wyłączoną korektę.](postfx-motion.gif)

- **Stabilizacja** określa, jak dużą zmianę można pominąć. Przy LCD zacznij od 92. Jeśli chcesz mocniej widzieć ruch materiału podczas oddechu, zmniejsz do 40–60.
- **Rysy twarzy** określają siłę korekty cienkich linii. Przy 64–96 px wypróbuj 95. Jeśli brwi lub oprawki są za mocne, zejdź do 60. Obie opcje da się wyzerować osobno.

### Jak działa stabilizacja

Przy 64 px oddech przesuwa materiał o ułamek piksela. Nawet tak drobny ruch może zmienić odcień po redukcji do czterech kolorów. Studio renderuje dodatkowy portret w spoczynku i zachowuje go do zmiany aktora, ujęcia lub ustawień. Dla każdej klatki porównuje kolory sprzed redukcji i rodzaj widocznej powierzchni. W spokojnych miejscach zachowuje kolor z gotowej klatki odniesienia. Dopuszcza większą różnicę na ubraniu, zwłaszcza na poziomych przeszyciach, a mniejszą na skórze. Przy zmianie widocznej powierzchni lub wyraźnej zmianie koloru korzysta z bieżącej klatki. Oczy, oprawki i wargi odświeża bez tej blokady.

Wynik jest niezależny od tego, którą klatkę wyświetlono poprzednio. Ruch sylwetki nadal może zmieniać jej obrys. Wzór pozostaje związany z siatką obrazu, więc podczas dużego obrotu może przesuwać się względem głowy. Przy ciągłej zmianie kamery dodatkowy render odniesienia zwiększa koszt podglądu.

### Jak zachować okulary

Przy 64 px oprawka NPC 14 ma około pół piksela szerokości. Studio wylicza jej pokrycie z kilku próbek wewnątrz piksela, wybiera środek cienkiej linii, a następnie wzmacnia kontrast między ramką i sąsiednimi fragmentami twarzy. Podobnie traktuje źrenice, białka oczu, brwi, nozdrza, linię ust i granice włosów. Wszystkie poprawki trafiają do tej samej palety. W 2D źródłem są aktualne ścieżki SVG wraz z maskami powiek, w 3D materiały widoczne po teście głębokości. Przy 32 px nadal mogą się zlewać linie, które zajmują ten sam piksel.

![Porównanie NPC 14 w 64 i 96 px, 2D i 3D](postfx-smart.png)

### Pomiar migotania

Test przeglądarkowy [smart-fx-browser.mjs](smart-fx-browser.mjs) porównuje 16 klatek NPC 14 od 0 do 1875 ms, co 125 ms. Zlicza zmiany koloru między kolejnymi parami klatek, w dolnej części portretu od 82% wysokości, tylko dla pikseli kryjących w obu klatkach. W obu próbach suwak rysów ma wartość 95. Zmienia się wyłącznie stabilizacja. Wyniki dotyczą tej postaci i ustawień LCD w testowym Chrome.

| Widok | Stabilizacja 0 | Stabilizacja 92 |
| --- | ---: | ---: |
| 2D · 64 px | 39 | 0 |
| 3D · 64 px | 74 | 1 |
| 2D · 96 px | 95 | 0 |
| 3D · 96 px | 205 | 0 |

Test osobno sprawdza widoczny ruch twarzy, mrugnięcie, otwarcie ust, zmianę dodatków i zgodność obrazu po przewinięciu. GIF powyżej pokazuje inny fragment tej samej animacji, od 16 s, z przełączeniem obu korekt razem.

## Od czego zacząć

| Styl | Rozmiar | Kolor i wzór | Zastosowanie |
| --- | --- | --- | --- |
| VGA ’92 | 128 px | 32 kolory, Bayer 4 × 4 | Rozmowa. Drobne przejścia między brązem, różem i kremem zachowują kształt policzka. |
| Amiga ’91 | 96 px | 16 kolorów z 12-bitowego RGB, Bayer 2 × 2 | Mocniejsza kratka, bursztynowe światło i fioletowe cienie. |
| PSX ’95 | 192 px | RGB555, macierz PSX 4 × 4 | Obrót głowy. Widać drobne zmiany światła na nosie, włosach i tkaninie. |
| Neon ’97 | 128 px | 12 kolorów, blue noise 32 × 32 | Nocna scena. Drobne ziarno rozbija gradienty bez regularnej szachownicy. |
| LCD · 4 tony | 64 px | 4 odcienie zieleni, Bayer 4 × 4 | Ikona w oknie rozmowy lub ekwipunek. Sprawdź czytelność przy skali 1×. |
| Tusz · 1 bit | 128 px | 2 kolory, Atkinson | Nieruchoma ilustracja lub dossier. W ruchu kropki mogą się przegrupowywać. |

Nazwy i daty wskazują inspiracje. Rozmiary dotyczą pojedynczego portretu. Palety zostały dobrane do tych postaci. Współtwórca SCUMM opisuje przejście od 16 do 256 kolorów w [historii silnika](https://www.gamedeveloper.com/design/the-scumm-diary-stories-behind-one-of-the-greatest-game-engines-ever-made). Oryginalna Amiga miała rejestry koloru z czterema bitami na kanał, co opisuje [Amiga Hardware Reference Manual](https://www.ikod.se/wp-content/uploads/2020/08/Amiga_Hardware_Reference_Manual_3rd_Edition.pdf#page=17). W profilu PSX zastosowano [sprzętową macierz przesunięć i obcięcie do pięciu bitów](https://static.grumpycoder.net/pixel/psx-spx.pdf#page=38) na całym portrecie. Oryginalna konsola stosowała ten efekt wybiórczo do części prymitywów.

## Dlaczego twarz robiła się zielona

W palecie Retro jest niewiele odcieni pośrednich między brązem a kremem. Poprzedni filtr dodawał do trzech kanałów tę samą poprawkę z macierzy Bayera i wyszukiwał najbliższy kolor ze szczególnie dużą wagą zielonego kanału. W półcieniu oliwkowa próbka mogła wygrać z brązem. Zmiana rozmiaru kratki jedynie przesuwała te piksele.

Nowy filtr porównuje kolorowe próbki w [Oklab](https://bottosson.github.io/posts/oklab/) ze zwiększoną wagą barwności. Dla ciepłych pikseli ogranicza wybór do zgodnych odcieni i neutralnych cieni. Działa to również na włosach i ubraniu. Filtr nie rozpoznaje twarzy. Przy ditheringu uporządkowanym szuka drugiej próbki, która dobrze uzupełnia pierwszą, i ogranicza pary o zbyt dużym kontraście. Wzór wybiera jeden z dwóch kolorów. To uproszczenie koncepcji [dobierania mieszanek Joela Yliluomy](https://bisqwit.iki.fi/story/howto/dither/jy/) pozwala przeliczać portrety podczas animacji.

## Co daje głębia

**Kontur** działa po zmniejszeniu obrazu do docelowego rozmiaru. Rozpoznaje lokalny kontrast oraz granicę przezroczystości, wzmacnia drobne rysy i zmniejsza siłę ditheringu na krawędziach. Widać to na powiekach i wargach, które mogą mieć prawie taką samą głębię jak skóra.

**Uwzględnij głębię 3D** uruchamia dodatkowe renderowanie z tej samej kamery, w rozmiarze sprite’a. Test głębokości wybiera widoczną powierzchnię, a filtr odczytuje jej liniową współrzędną Z. Porównanie ze skrajnymi próbkami po obu stronach piksela pozwala pominąć jednostajne nachylenie policzka i przyciemnić bliższą stronę uskoku, np. rondo kapelusza nad czołem. [Przykłady wykrywania krawędzi w buforze głębi](https://roystan.net/articles/outline-shader/) pokazują też ryzyko fałszywych obrysów na pochyłych powierzchniach.

Żeby ocenić różnicę, ustaw **Trzy czwarte**, zatrzymaj ruch i przełącz głębię przy **Konturze** około 75. Jeśli cienkie włosy zlewają się w plamę, zejdź do 35–50. Przy zerze głębia przestaje wpływać na kontur. Smart dithering może nadal pobierać z tego samego przebiegu informacje o materiałach. Małe miniatury stylów pokazują wzmocnienie rysów bez stabilizacji i konturu z głębi. Główny podgląd 3D, trzy ujęcia i eksport korzystają z tych samych ustawień.

## Ruch i eksport

- **Bayer** i **blue noise** zachowują stały wzór względem klatki. Blue noise powstaje raz metodą [void-and-cluster](https://momentsingraphics.de/BlueNoise.html). Dzięki temu pojedyncze mrugnięcie nie zmienia układu kropek na nieruchomym ubraniu. Podczas obrotu głowa przesuwa się względem wzoru.
- **Floyd–Steinberg** przenosi błąd kwantyzacji na sąsiadów. [Atkinson](https://www.tinrocket.com/apps/hyperdither/index.html) przekazuje tylko sześć ósmych błędu i tworzy większe jednolite plamy. W obu metodach zmiana jednego piksela może zmienić wynik dalej w wierszu i poniżej. Każda klatka zaczyna z pustym buforem błędów.
- Do rozmowy zacznij od **8–12 FPS**. Sześć profili zachowuje wybrane tempo. Osobny przycisk **Pixel · 8 FPS** ustawia również tempo. Przy **Płynnie** arkusz powstaje w 12 FPS.
- Adres zapisuje zestaw jako `fx` i zmiany w `fxv1`. JSON klatki i arkusza zawiera również pełne ustawienia w polu `retro`. [API odtwarzacza](portrait-player.md#postfx) udostępnia sześć klasycznych profili do generowania arkuszy.

## Sprite i ekran CRT

Ustawienia siatki, palety, ditheringu i ochrony rysów tworzą piksele sprite’a. Te piksele trafiają do PNG, zestawu ujęć i arkusza. Podgląd CRT nakłada na gotowy kafelek poświatę z historii ekranu, linie skanowania, maskę RGB i blask. Te warstwy są prezentowane w studiu. Zapis `retro.screen` pozwala odtworzyć konfigurację podglądu przy ponownym otwarciu linku lub odczycie metadanych.

| Pole ekranu | Zakres i działanie |
|---|---|
| `mode` | `off` lub `crt`. |
| `strength` | 0–100. Siła poświaty po zmianie jasności lub pokrycia. |
| `halfLifeMs` | 1–250 ms. Czas, po którym energia poświaty maleje o połowę. |
| `tint` | `native`, `green` lub `amber`. Kolor poświaty. |
| `protect` | Ogranicza poświatę na drobnych rysach i silnych kontrastach. |
| `lines`, `mask`, `glow` | 0–100. Siły linii skanowania, maski RGB i blasku. |

Ekran może wygaszać poświatę pomiędzy próbkami pozy. Pauza zatrzymuje jego czas, a przewinięcie czyści historię.
