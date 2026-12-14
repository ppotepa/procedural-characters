# D · Adres i metadane

**Start** po A. [Umowa](contract.md). Odczytaj przykład od A i wyłącznie funkcje `link()`, `setupEffects()`, `settings()`, `plan()` oraz obecny zapis klatki i arkusza, jeśli potrzebujesz kontekstu.

**Własność** · Nowe `retro-codec.js` i `retro-codec.test.mjs`. K podłącza moduł do studia. Nie zmieniaj routera, edytorów ani mechanizmu eksportu.

1. Zachowaj starsze linki z samym `fx=vga`, `fx=lcd` itd. Bez FX i bez zmian pomiń oba pola. Dla zmian zapisz `fx=<base>` oraz `fxv1` z obiektem JSON różnic od bazy, kodowanym raz przez URLSearchParams. Obejmuje także wyłączenie efektu przy zachowanych edycjach. Wartości skuteczne powstają w A. Nie przechowuj danych aktora, FPS, tekstu ani buforów w tych polach.
2. Przy odczycie akceptuj wyłącznie znane, ograniczone pola sekcji. Pomijaj błędne klucze i wartości. Przy uszkodzonej treści różnic wróć do poprawnej bazy. Dla nieznanej bazy wróć do wyłączonych FX. Stare adresy zachowują domyślnie czysty ekran.
3. Zwróć pełny stan wersji 1 do pola `retro` w JSON klatki i arkusza. Zmiany po rozpoczęciu eksportu nie mogą modyfikować kopii. Starszy odbiorca nadal korzysta z istniejących pól `postFX` i `fx`.

**Odbiór** · Sprawdź odczyt po zapisie dla sześciu starych i trzech nowych zestawów, jednego zmienionego pola, wyłączonego Smart i wyłączonego podglądu. Przywrócenie bazy usuwa różnice. Zachowaj obce parametry adresu. Sprawdź powtórny zapis bez narastania długości, wadliwy JSON, niewłaściwy typ oraz nieznane klucze.

```sh
rtk node --test studio/retro-codec.test.mjs
```

Przekaż K przykład krótkiego linku i kopii metadanych po zmianie tylko jednego pola.
