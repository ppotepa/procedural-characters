# Retro v1 · umowa robocza

[Graf](../retro-plan.md) · [A](A.md) · [B](B.md) · [C](C.md) · [D](D.md) · [E](E.md)

Dotyczy Portretu i jego podglądów 2D/3D w jednym offline HTML. Ścieżki źródłowe w kartach są względem `studio/`, polecenia względem repozytorium. Przeczytaj kartę swojej litery. Edytuj tylko wymienione pliki. Koordynator integruje `sculpt.js` i `studio-fx.js`, uruchamia pełny build i odpowiada za pliki wygenerowane. Zgłaszaj konflikty interfejsu bezpośrednio do K.

## Przykład pełnego stanu

```json
{
  "v": 1,
  "base": "portrait96",
  "enabled": true,
  "grid": {"size": 96, "alpha": 128},
  "color": {"target": "vga", "levels": 0},
  "tone": {"contrast": 9, "saturation": 12},
  "dither": {"method": "bayer", "amount": 70},
  "smart": {"enabled": true, "edges": 75, "depth": true, "stability": 80, "features": 62},
  "screen": {"mode": "crt", "strength": 28, "halfLifeMs": 55, "tint": "native", "protect": true}
}
```

Stan przechowuje wybory użytkownika, w tym wartości uśpionych kontrolek. Dopiero przy renderowaniu powstają parametry skuteczne. Zegar, aktor, poza, kierunek światła, bufory, czas trwania arkusza i tekst kwestii pozostają poza tym obiektem.

### Granice modułów

| Autor i plik | Interfejs uzgodniony przed pracą równoległą |
| --- | --- |
| A · `retro-presets.js` | `presets` jako mapa identyfikatorów na nazwę i stan, `createRetro(base)`, `patchRetro(state, changes)`, `resetSection(state, section)`, `spriteSettings(state, fps)` |
| B · `retro-screen.js` | `createScreen()` zwraca obiekt z metodami `submit(tile, nowMs, screen, regions?)`, `draw(nowMs)`, `reset()`. Wynik obu pierwszych metod to `{canvas, pending}`. Czas jest monotoniczny i pomija pauzy. Osobna instancja na renderer |
| C · `retro-controls.js` | `setupRetroControls(get, dispatch)` zwraca `refresh(state, view, fps)` i `dispose()`. Zdarzenia mają postać `{type:"preset", id}`, `{type:"patch", changes}`, `{type:"reset", section}`, `{type:"pixel"}` lub `{type:"clear"}` |
| D · `retro-codec.js` | `readRetro(params)` zwraca stan A, `writeRetro(params, state)` zmienia tylko pola FX w URLSearchParams, `retroMetadata(state)` zwraca odłączoną kopię pełnego stanu v1 |
| E · `retro-browser.mjs` | Test gotowego pliku z użyciem `browser-test.mjs` i wzorca z K0. E ustala z K sposób wskazania pliku referencyjnego przed E1 |

### Reguły obowiązujące wszystkich

- `base` wskazuje gotowy zestaw. `off` to wyłączone FX z dotychczasowymi wartościami początkowymi. Wybór całego zestawu zastępuje wszystkie sekcje. Patch składa wyłącznie jawne pola w sekcji. Reset sekcji pobiera ją z bazy. Zmiana np. wielkości sprite’a nie kasuje CRT. Zmiana sekcji podczas wyłączonego podglądu może go włączyć zgodnie z obecnym zachowaniem. Samo odtworzenie danych nie może tego zrobić.
- `spriteSettings` zwraca obecne `{size, fps, fx}`. Wyłączone FX dają `fx: {}`. Smart wyłączony zeruje skuteczne `stability` i `features`. Kontur i głębia mają niezależne przełączanie. Zachowaj dotychczasowe progi, zakresy, sześć stylów i publiczne `fxProfiles`. Bez danych ekranu w `fx` ani w kluczu pozy odniesienia.
- Kolor to identyfikator palety, `none` dla RGB lub `psx`. Przy palecie obowiązuje `levels=0`. RGB z ditheringiem i zerem poziomów zachowuje obecny domyślny wybór 6. PSX daje `palette:"none", levels:32, dither:"psx"`. Zachowaj wybraną wcześniej zwykłą metodę w stanie. Po wyjściu z PSX wraca automatycznie.
- Ekran ma tryb `off` albo `crt`, siłę 0–100%, czas połowicznego zaniku 1–250 ms, barwę `native|green|amber` i ochronę detali. Gotowe ustawienia CRT to Krótki 14/6/native, Retro 28/55/native, Terminal 42/140/green. Ochrona domyślnie włączona. Wyłączony ekran lub siła 0 przepuszcza wejście bez zmian i kończy odświeżanie.
- K rozdziela czysty kafelek i prezentację. Ekran otrzymuje tylko zaakceptowaną klatkę. Dedykowane wywołanie `draw` wygasza ślad także podczas identycznej pozy, bez próbkowania aktora. Pauza zamraża czas. Przewijanie, zmiana aktora, źródła, FPS, rozmiaru, parametrów obrazu lub przełączenie widoku czyści historię. Zwykłe mruganie i obrót głowy zachowują ciągłość. K odrzuca spóźnione dekodowanie 2D. Ukryty widok i gotowy, wygaszony ekran nie wykonują dodatkowej pracy.
- PNG, trzy ujęcia i arkusz pobierają czysty sprite. K trzyma `retro` obok `postFX` w JSON klatki oraz obok `fx` w metadanych arkusza. Zapis odzwierciedla ustawienia z chwili rozpoczęcia eksportu. Powidok jest opcją podglądu. Kolejne uruchomienie zaczyna od pustej historii.

**Raport** · Węzeł i wynik, ścieżki, test i wynik liczbowy, odchylenie od umowy, co można odblokować. Nie przekazuj zawartości bundle ani logu całej sesji.
