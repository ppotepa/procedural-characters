# C · Regresje, odtwarzacz i Dialog

Czytaj [kontrakt](contract.md). Jako wzorzec pomiaru wystarczy [krótki licznik](../idle-measure.js).

## C1 · Pomiary niezależne od silnika

Po K0. Własny nowy plik `idle-browser.mjs`. Skorzystaj z `inBrowser` w `browser-test.mjs`. Przygotuj tryb `--baseline` dla kopii bieżącego HTML w katalogu tymczasowym. Otwórz ją w Chrome. Nie odczytuj kodu wygenerowanej aplikacji do kontekstu.

Mierz faktyczny wynik Portretu. Seed `2s6ur5`, NPC 02, 11 i 14, indeksy 1, 10 i 13, Spokój, 2D i 3D, kolor, włosy i dodatki, yaw −2°, pitch i body 0°, światło domyślne, LCD 96 px, 8 FPS, stabilizacja 92, rysy 95. Pobierz 64 próbki co 125 ms od zera. Poczekaj na gotową parę po przewinięciu. Oddziel zmiany kolorów widocznych pikseli od zmian krycia w wierszach 79–95. Sprawdzaj też ruch oczu i liczbę całkowicie identycznych przejść.

Zapisz punkt odniesienia do pliku tymczasowego. Zgłoś K wyniki skrótowo. Zacznij C2, gdy A1 jest gotowe. Jeżeli A1 trwa, przygotuj niezależne asercje porównania podglądu z PNG.

## C2 · Odtwarzacz, Dialog i eksport

Po C1 i A1. Własne pliki `portrait-player.js`, `conversation.js`, `portrait-player.md` oraz test z C1.

- Przekaż krok do `sampleFrame` dla odtwarzania i `bake`. Przy generowaniu zablokuj profil sceny. Obsłuż stałe FPS i ręczną liczbę klatek. Użyj `meta.interval`, również gdy wynika z liczby klatek.
- W Dialogu obie relacje dostają wspólny profil. Przekaż go też do kodu osadzenia. Zmiana ruchu zachowuje czas, pauzę, tekst i relacje, a unieważnia stary arkusz.
- Dopisz testy produkcyjnych profili, porównanie podglądu i arkusza w identycznych ustawieniach na klatkach spoczynku, mrugnięcia i obrotu, powtarzalność przewinięcia oraz eksport Dialogu. Przy braku WebGL sprawdź zachowanie SVG. Porównuj klatki tego samego renderera.

Uruchom `rtk node studio/idle-browser.mjs --baseline` w C1 i sprawdź składnię modułów przez `rtk node --check` w C2. K uruchomi pełny tryb po kompilacji. Nie zmieniaj progów stabilizacji rastra ani testów dotychczasowego Smart ditheringu.
