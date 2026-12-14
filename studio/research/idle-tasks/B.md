# B · Interfejs i stan sesji

Czytaj [kontrakt](contract.md). Do układu wystarczy [zrzut prototypu](../idle-preview.png). Po B1 kontynuuj B2.

## B1 · Jeden panel

Po K0. Własne pliki `studio.template`, `studio.css`, `sculpt.css`, `studio.js` oraz nowy `idle-controls.js`.

- W Portrecie dodaj przy osi czasu jeden wiersz „Ruch · profil · Dostosuj”. Po otwarciu wykorzystaj miejsce prawego panelu. Powrót przywraca kartę, przewinięcie i fokus, również po Escape. Na telefonie rozwijaj pod podglądem. Obsłuż klawiaturę, `aria-expanded` i ograniczanie ruchu.
- Pokaż mruganie, spojrzenie, obrót i oddech torsu. Pięć kolejnych kanałów schowaj z licznikiem. Dodaj siłę, odstęp, wyrównanie do klatki i przywracanie profilu. Wyłączenie zachowuje suwak, zmiana ręczna oznacza „Własny”. Zablokowane przez ręczny cel lub brak obrotu w SVG opcje wyjaśnij.
- Jedna instancja ustawień w sesji. Podłącz `snapshot`, `refresh`, `mount`, przełączanie zakładek i powrót z nieaktywnego widoku. Użyj istniejącego zegara. Nie twórz nowej pętli animacji.

Odbiór B1. Stare karty nadal działają. Edycja ruchu nie zmienia aktora, czasu, FPS ani FX. Przyciski skoku do gestu i porównania na tej samej klatce zostaw do drugiego etapu.

## B2 · Pozostałe widoki i próby UI

Po B1. Własne pliki `expression-lab.js`, `style-lab.js`, `npc-appearance.js` oraz `studio-browser.mjs`. Możesz dalej edytować B1.

Przekazuj wspólny profil i krok do `samplePerformance`. W Mimice zachowaj lokalny wyłącznik i dotychczasowe wartości domyślne. Unikaj dwukrotnego mnożenia amplitud. Styl A i B współdzielą pozę. W Sylwetkach ustawienia dotyczą portretu nad figurką, bez zmiany tempa chodu. Oba widoki Dialogu podłącza C.

Dopisz próby zmiany profilu, pamięci suwaków, zamknięcia panelu, powrotu do PostFX, przełączania zakładek bez utraty czasu i szerokości 320/375/1366 px. Sprawdź składnię zmienionych modułów przez `rtk node --check` dla każdego pliku. Zestaw przeglądarkowy uruchomi K.
