# Recenzja i przebudowa studia postaci

Przebieg i wyniki późniejszego refaktoru są w [aktualnym przeglądzie](../docs/refactor-review.md).

**[Otwórz studio](index.html)** · [NPC 14 z okularami, LCD](index.html#tab=portrait&seed=2s6ur5&actor=13&view=both&color=1&extras=1&hair=1&yaw=-2&pitch=0&body=0&fx=lcd) · [NPC 11, VGA](index.html#tab=portrait&seed=2s6ur5&actor=10&view=both&color=1&extras=1&hair=1&yaw=0&pitch=0&body=0&fx=vga)

## Werdykt

Pięć zadań uzasadnia pięć zakładek. Wspólna jest osoba, nad którą pracujemy. Każde zadanie ma własny punkt odniesienia, od zatrzymanej klatki z okularami po parę reakcji na tę samą kwestię. Dlatego studio ma jeden wybór postaci, jeden pasek obsady i jedno ustawienie FPS. Każdy edytor zachowuje własną pozycję odtwarzania i narzędzia.

Do uruchomienia wystarczy **jeden plik** `studio/index.html`, około 617 KiB. Można go skopiować lub zmienić jego nazwę. Plik zawiera interfejs, rysunki, oba renderery portretów, generator sylwetek i licencje. Oddzielny [odtwarzacz](portrait-player.md) służy do osadzania postaci w grze.

## Co się powielało i jakie miało skutki

| Priorytet | Poprzednie zachowanie | Zmiana |
| --- | --- | --- |
| Wysoki | Każdy ekran odczytywał własny fragment adresu. Przejście np. z Portretu do Stylu przekazywało seed, ale gubiło indeks postaci. Sylwetki zawsze pokazywały cztery prototypy. | Wszystkie widoki korzystają z tej samej obsady i tego samego indeksu. W Stylu wybrana osoba jest pierwsza. Sylwetki otwierają odpowiednią czwórkę. |
| Wysoki | Zmiana narzędzia ładowała nowy dokument. Wracając do osoby w okularach, trzeba było odtworzyć ujęcie, własne FX i moment animacji. | Przy zmianie zakładki studio odkłada aktualny widok razem z jego kontrolkami. Po powrocie przywraca ten sam widok. Zegar pomija czas spędzony poza zakładką. |
| Wysoki | Każda strona miała własny selektor FPS. Obsługę wyboru postaci, linków i tempa definiowano w kilku plikach. | Jeden pasek sesji ustala obsadę, osobę, seed i tempo próbkowania. Zmiana FPS aktualizuje również plany arkuszy oraz metadane sylwetek. |
| Średni | Styl i Portret miały elementy o takich samych identyfikatorach, m.in. `gallery`, `swatches` i `faceTab`. Skrypty wyszukiwały je w całym dokumencie. | Każdy edytor dostaje własny korzeń DOM. Tylko aktywny widok jest podłączony do głównego obszaru. Szablony są nieaktywne do pierwszego użycia. |
| Średni | Strony miały lokalne definicje przycisków, układów, kolorów i nagłówków, a dodatkowy skrypt przebudowywał nawigację. | Jeden nagłówek, wspólne style pól i przycisków, nawigacja klawiaturą i historia przeglądarki. Ustawienia kamery i FX zachowują własny układ. |
| Średni | Te same palety, wzory ditheringu, języki, reakcje i światła opisywano w wielu miejscach. | Wspólne listy opcji z możliwością wyłączenia niedostępnego efektu. Na przykład tryb PSX jest przeznaczony dla portretów. |
| Średni | Domyślna strona otwierała sylwetki. Główne porównanie 2D i 3D było pod innym adresem. | Start w Portrecie. Wszystkie narzędzia mają bezpośredni adres w obrębie tego samego dokumentu. |

## Podział pracy

| Zakładka | Zadanie | Co pozostaje lokalne |
| --- | --- | --- |
| [Portret](index.html#tab=portrait) | Porównanie pojedynczej klatki 2D i 3D, kontrola drobnych rysów, postprodukcja, PNG, JSON i arkusz | Kadr, kamera, kierunek światła, obrót, ustawienia wyglądu i Smart dithering |
| [Styl 2D](index.html#tab=styles) | Porównanie A/B na jednym aktorze lub całej obsadzie. Eksport wyglądu do JSON i portretu do PNG | Styl B, przypięty wzorzec A, relief i parametry materiałów. Nazwa pod kartą otwiera dany wariant w Mimice |
| [Mimika](index.html#tab=expressions) | Szczegółowa praca nad artykulacją, stanem emocjonalnym i reakcją | Parametry osoby, dnia i relacji, ręczne pozycje ust oraz przebieg reakcji |
| [Dialog](index.html#tab=conversation) | Ta sama wypowiedź skierowana do bliskiej osoby i do obcego rozmówcy | Relacje, oświetlenie, ustawienia sceny, eksport i kod do osadzenia |
| [Sylwetki](index.html#tab=walkers) | Chód i postój w czterech kierunkach, przezroczysty atlas i metadane | Kierunek, ruch, rozmiar i postprodukcja sprite’ów |

W Portrecie boczna karta **Wyraz** odpowiada za szybkie ustawienie miny oglądanej w 2D i 3D. Pełna **Mimika** pozwala przejść po kolejnych pozycjach ust i zmieniać parametry relacji. Obie funkcje pozostają dostępne bez mnożenia edytorów kamery i eksportu.

## Próba na NPC 14

1. Otwórz [portret w LCD](index.html#tab=portrait&seed=2s6ur5&actor=13&view=both&color=1&extras=1&hair=1&yaw=-2&pitch=0&body=0&fx=lcd), wybierz 8 FPS i 96 px. Zatrzymaj animację na klatce, na której widać oprawki.
2. W **Stylu 2D** zaznacz **Tylko wybrana postać** i przypnij wariant A. Zmień oświetlenie B. Oba portrety pokazują tę samą osobę.
3. Kliknij imię pod A albo B. W **Mimice** wpisz własną kwestię i ustaw język. W **Dialogu** odtwórz ją w dwóch relacjach.
4. W **Sylwetkach** zobaczysz grupę NPC 13–16 z zaznaczoną postacią 14. Kliknięcie imienia wybiera osobę dla całego studia.
5. Wróć do **Portretu**. Przy zachowaniu osoby i sceny są dostępne poprzedni kadr, ustawienia FX i pozycja odtwarzania. [Opis efektów i pomiary migotania](postfx.md) wyjaśniają, co sprawdzać w ruchu.

## Pamięć sesji i stare skróty

- Zakładki obsługują kliknięcie, strzałki w lewo i prawo, Home i End. Wstecz i Dalej odtwarzają wybór zakładki i osoby. Przełączanie między obsadami pamięta osobno ostatni wybór w każdej z nich.
- Do pierwszej edycji narzędzia mogą mieć własne teksty przykładowe. Zmieniona kwestia i język przechodzą między widokami. Styl korzysta z tej kwestii do podglądu ruchu. Tekst pozostaje poza adresem URL. W Dialogu jest częścią przykładowego kodu do osadzenia.
- **Kopiuj link** zachowuje zakładkę i osobę. Portret zapisuje także m.in. kadr i wybrany profil FX, Styl i Mimika przekazują konfigurację stylu, a Dialog zapisuje rodzaj renderera. Link do pliku lokalnego zakłada tę samą lokalizację pliku na komputerze.
- Ponowne otwarcie lub wklejenie adresu rozpoczyna sesję z ustawieniami zapisanymi w adresie. Szczegółowe korekty FX, czas, kwestia i parametry relacji mogą wtedy zniknąć. FPS jest pamiętany w lokalnej pamięci przeglądarki, jeśli jest dostępna. Do utrwalenia efektu służą eksporty poszczególnych narzędzi.

Usunięte pliki nie wykonują przekierowania. W zapisanych adresach zmień początek według tabeli. Zachowaj parametry po dawnym znaku `#`, dołączając je po `&`. Numer `actor` jest liczony od zera, więc `actor=13` oznacza NPC 14.

| Dawny plik w katalogu studio | Obecny adres |
| --- | --- |
| `sculpt.html` | `index.html#tab=portrait` lub `index.html` z dotychczasowym fragmentem portretu |
| `styles.html` | `index.html#tab=styles` |
| `expressions.html` | `index.html#tab=expressions` |
| `conversation.html` | `index.html#tab=conversation` |
| `index.html` otwierający sylwetki | `index.html#tab=walkers` |

## Granice obecnej wersji

**Zapis projektu** jest najważniejszym kolejnym usprawnieniem. Przy dłuższych sesjach użyteczny byłby jeden wersjonowany plik z parametrami wszystkich zakładek oraz osobną decyzją o dołączeniu tekstu. Obecne eksporty mają konkretne zastosowania w grze. JSON pojedynczej klatki nie odtwarza całego edytora.

**Zgodność sylwetek z portretem** wymaga pracy w samym generatorze postaci. Pixelowy model korzysta z płci, podstawowej fryzury, kolorów, wzrostu i budowy. Część akcesoriów, szczegółowe fasony ubrań i niestandardowe fryzury mają odpowiedniki tylko w portrecie. Dithering nie przywróci okularów, których generator sylwetek nie narysował.

**Koszt pamięci** rośnie przy pierwszym otwarciu kolejnych edytorów. Ukryte zakładki zatrzymują podgląd, ale ich stan, siatki, płótna i część kontekstów WebGL pozostają w pamięci. Przy słabszym sprzęcie szczególnie warto mierzyć sesję obejmującą 40 portretów A/B, dwa konteksty w Dialogu oraz eksport dużego arkusza. Bez WebGL oba edytory portretów mogą pracować w 2D.

## Utrzymanie i weryfikacja

Źródła interfejsu to [szablon](studio.template), [logika sesji](studio.js), [wspólne opcje](studio-controls.js), [zegar](studio-clock.js) i [style](studio.css). [Skrypt budowania](../build.mjs) osadza kod i CSS w docelowym HTML. Ręczne zmiany w `index.html` zostaną zastąpione podczas następnego budowania.

Polecenie `npm run check` przebudowuje pliki, uruchamia testy jednostkowe oraz trzy zestawy testów przeglądarkowych. W czasie recenzji przeszło 157 testów jednostkowych i wszystkie trzy zestawy w Chrome.

- [Sesja i nawigacja](studio-browser.mjs) sprawdza przeniesienie samego HTML pod inną nazwą, pięć widoków, stan odtwarzania, przejścia A/B, obsady, historię, klawiaturę, odświeżenie i szerokości 320, 375 oraz 1366 px.
- [Portrety i PostFX](sculpt-browser.mjs) sprawdzają oba renderery, PNG, powtarzalność klatki, profile, stabilność rastra i zgodność klatek arkusza z podglądem.
- [Styl, Mimika i Dialog](style-smoke.mjs) sprawdzają m.in. obsadę 20 NPC, światło, materiały, pozycje ust, eksport i porównania relacji.

Testy przeglądarkowe są uruchamiane w Chromium. Zmiana wymiarów okna symuluje szerokości ekranu. Nie zastępuje testu dotyku i wydajności na fizycznym telefonie.
