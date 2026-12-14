# B · Powidok CRT

**Start** po K0. [Umowa](contract.md). Do K przekaż wyłącznie interfejs ekranu i wyniki pomiarów.

**Własność** · Nowe `retro-screen.js` i `retro-screen.test.mjs`. Czystą matematykę testuj na małych tablicach. Harmonogram, canvas podglądu w DOM i obsługa pauzy w aplikacji należą do K.

1. Odbierz gotowy kafelek po redukcji barw i stabilizacji. Pamiętaj ostatnie źródło i energię śladu osobno dla każdego widoku. Wzrost jasności wyświetlaj od razu. Przy spadku zachowaj gasnącą część światła. Poprzedni wynik podglądu nigdy nie staje się kolejnym wejściem. Użyj liniowej jasności oraz jawnej obsługi alfa, żeby ukryte RGB nie zostawiało smug.
2. Dla pojedynczego skoku z bieli do czerni bez ochrony w trybie naturalnym ślad wynosi `strength / 100 × 2 ** (-ageMs / halfLifeMs)`. Na kolejnych klatkach kontynuuj wygaszanie bez ponownego rozświetlania nieruchomych partii. Zmiana barwy dotyczy tylko śladu. Po zaniku poniżej widocznej różnicy zakończ dodatkowe odświeżanie i zwróć oryginał. Unikaj alokacji nowych buforów na każdym odświeżeniu.
3. Chroń detale na podstawie lokalnego kontrastu punktów i kresek szerokości 1–3 px. Jeśli K udostępni istniejące `featureMap().regions`, wykorzystaj też region 1 z bieżącej i poprzedniej klatki. Ślad na oczach i oprawkach ma osłabnąć. Nie zmieniaj źródła ani jego konturów. Nie wymuszaj dodatkowego renderowania głębi.
4. Metoda `draw(nowMs)` nie czyta modelu ani DOM. `reset()` usuwa historię i pozwala zmienić wymiary. Brak aktywnego śladu oznacza `pending: false`.

**Odbiór** · Przy 28% i 55 ms oczekuj w liniowej jasności 0,28 zaraz po zmianie, 0,14 po 55 ms i około 0,058 po 125 ms. Tolerancja ±0,001 przed konwersją sRGB. Taki sam wynik po 125 ms przy jednym i przy wielu wywołaniach. Sprawdź dwie niezależne instancje, zerową siłę, stały obraz, reset, wygaszenie tła i osłabienie pojedynczego bliku względem szerokiej plamy.

```sh
rtk node --test studio/retro-screen.test.mjs
```
