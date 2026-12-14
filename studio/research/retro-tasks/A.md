# A · Zestawy i kolor docelowy

**Start** po K0. [Umowa](contract.md). Po zaliczeniu odblokuj D.

**Własność** · Nowe `retro-presets.js` i `retro-presets.test.mjs`, istniejące `post-palettes.js` oraz w razie potrzeby `post-pixels.js` i `post-pixels.test.mjs`. Czytaj `post-profiles.js` jako źródło sześciu starych stylów. Zachowaj eksport publiczny.

1. Zaimplementuj funkcje z umowy. Zmiany zwracają nowe obiekty bez mutacji danych bazowych. Waliduj znane klucze i typy, rozmiary z listy panelu, metody i przedziały suwaków. Nie dubluj wartości starych profili ani sterowania FPS. Zostaw skrót Pixel jako oddzielną akcję koordynatora.
2. Dodaj do `palettes` i `paletteNames` dwa stałe zestawy. Proponowane próbki do próby artystycznej to `cga4` z #000000, #55FFFF, #FF55FF, #FFFFFF oraz `tri3` z #182238, #B57158, #FFE7B0. Dla trzech tuszów wybieraj po jasności. Sprawdź, czy filtr ciepłych tonów nie wycina środkowych barw CGA. Ogranicz ewentualną zmianę algorytmu do nowych celów.
3. Wyprowadź nowe zestawy z istniejących. `portrait96` to VGA przy 96 px z CRT Retro. `cgaNight` to Amiga przy 96 px z cga4, Bayer 2×2 na 60%, sekcją Smart LCD i CRT Krótki. `threeInks` to LCD przy 96 px z tri3, Bayer 4×4 na 45% i wyłączonym ekranem. Wszystkie stare style mają ekran wyłączony. Oddziel wpisy ekranu od publicznych sześciu `fxProfiles`.

**Odbiór** · Sprawdź stary styl → stan → skuteczne parametry i wynik RGBA. Przejdź przez VGA → PSX → 3 kolory i reset jednej sekcji. Dodaj test niezależności instancji, identyczności po przewinięciu i test gradientu z alfą. Każdy kryjący piksel musi należeć do palety, a próbki muszą być osiągalne. Nie wymagaj spożytkowania całej palety na każdym portrecie.

```sh
rtk node --test studio/retro-presets.test.mjs studio/post-pixels.test.mjs studio/post-smart.test.mjs
```

Przekaż D jeden poprawny stan po zmianie koloru i wersję bazową.
