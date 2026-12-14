# E · Odbiór w przeglądarce

[Umowa](contract.md). **E1** po C. **E2** po E1 i po otrzymaniu kompilacji od K1. Ten sam agent wykonuje oba węzły.

**Własność** · Nowy `retro-browser.mjs` i niezbędna zmiana asercji PSX w `sculpt-browser.mjs`. Wykorzystaj `inBrowser` z `browser-test.mjs`. Nie zmieniaj testów pikseli ani danych odniesienia, nie uruchamiaj samodzielnie builda.

### E1 · Przygotowanie

Uzgodnij z K położenie tymczasowego wzorca oraz identyczne kadry i wersję przeglądarki. Użyj seeda `2s6ur5`, indeksów 10 i 13, włączonych kolorów, włosów i dodatków. Test ma działać również bez archiwum jako samodzielny zestaw bieżących kontroli. Wyraźnie oznacz brak porównania historycznego. K2 wymaga rzeczywistego porównania.

Zachowaj asercję sześciu klasycznych miniatur, ich rozmiarów i FPS. W profilu PSX wybór celu pozostaje dostępny, a wymuszone są macierz i 32 poziomy. Sprawdź wyjście z tego trybu. W `smart-fx-browser.mjs` funkcja `smartCheck` jest wykorzystywana w istniejącym teście. Nie traktuj jej jako samodzielnego programu.

### E2 · Macierz odbioru

| Próba | Warunek zaliczenia |
| --- | --- |
| Zgodność | 72/72 czystych kafelków K0 identycznych w RGBA. Porównuj 2D i 3D osobno, w tym samym środowisku |
| Kompozycja | Portret 96 → 3 kolory → CRT wył. → reset ekranu. Pozostałe wartości, aktor, idle, czas i FPS bez zmian. Wyłączenie FX i powrót zachowują edycje |
| Adres | Po ponownym otwarciu linku wszystkie sekcje identyczne, w tym ustawienia uśpione. Przejście przez inną zakładkę zachowuje stan, stary link nadal działa |
| Oczy i ramiona | NPC 14, LCD, 64/96 px i 8 FPS. Zachowaj wcześniejsze kryteria Smart dla ramion i mimiki. Obejrzyj mrugnięcie i obrót. Na nieruchomej pozie brak nowych migoczących pikseli. Ochrona tłumi drugi blik oka |
| Czas CRT | 4, 8 i 24 FPS. Między dwiema pozami maleje ślad, liczba renderów modelu nie rośnie od wygaszania. Pauza zamraża, przewinięcie i zmiana aktora usuwają ślad. Przy szybkiej zmianie widoku opóźnione SVG nie wraca na ekran |
| Eksport | Dla tego samego kadru CRT włączony i wyłączony dają zgodne RGBA w PNG, trzech ujęciach i arkuszu. Sprawdź 2D i 3D tam, gdzie są obsługiwane. Kolory kryjące należą do celu, alfa jest zachowana, oba JSON zawierają zamrożony stan. Eksport nie dokłada śladu do podglądu |
| Panel | Klawiatura i fokus, brak poziomego przewijania przy 320, 375, 1366 px. Portret offline bez żądań sieciowych. Sylwetki zachowują swój rozmiar, tempo i eksport |

```sh
rtk node studio/retro-browser.mjs
```

Do K2 przekaż liczby zgodnych próbek, pominięte próby i najkrótszy przypadek reprodukcji każdej usterki. Zrzuty diagnostyczne przechowuj lokalnie poza repozytorium.
