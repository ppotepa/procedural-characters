# A · Silnik i Portret

Czytaj [kontrakt](contract.md) i wskazane funkcje. Zgłaszaj A1 od razu, żeby odblokować C2. Po A1 kontynuuj A2.

## A1 · Próbkowanie ruchu

Po K0. Własne pliki `portrait-identity.js`, `human-attention.js`, `human-performance.js`, `sculpt-motion.js`, nowy `idle-motion.test.mjs`.

- Zacznij od `idleAt`, `perform`, `attentionAt`, `samplePerformance` i `sampleFrame`. Rozdziel źródła ruchu od ich wpływu na pozę. Dodawaj ważone przesunięcia. Zachowaj emocje, asymetrię, artykulację, ręczny cel, pisanie i gesty mowy.
- Wyłącz mruganie bez wygaszania innych kanałów i odwrotnie. Odłącz kiwnięcie towarzyszące mruganiu. Kierunek oczu jest ostatecznie wyznaczany po `perform`. Odstęp wydłuża pauzy, zachowuje czas zwrotu i opóźnienie głowy. Zero historii zależnej od kolejności klatek.
- Uwzględnij niezależne `breath` i `echo`. Oblicz bezwładność z przefiltrowanych próbek, także z poprzednich 540 ms. Odtwarzacz i Portret korzystają z tej samej funkcji. Zachowaj impuls ręcznego obrotu. Dla mrugnięć korzystaj z harmonogramu, unikaj skanowania co 5 ms w każdej klatce jak w prototypie.

Test lokalny z katalogu repozytorium

```sh
rtk node --test studio/idle-motion.test.mjs studio/human-performance.test.mjs studio/portrait-identity.test.mjs studio/sculpt-gaze.test.mjs studio/sculpt-motion.test.mjs
```

Odbiór obejmuje dotychczasowy pełny ruch, niezależność kanałów, zgodność próbek A→B→A, M/B/P, ręczny wzrok i brak podwójnego mrugnięcia. Sprawdź każdy z 20 identyfikatorów dla 4/8/12 FPS i 60 s. Porównaj zdarzenia osobno dla każdego aktora, nie tylko sumę.

## A2 · Portret i jego arkusz

Po A1. Własne pliki `sculpt.js` oraz `studio-fx.js`.

Podepnij profil i krok w `sceneOptions`, `studioFrame`, `paint`, `update` i funkcji przekazywanej do `setupEffects`. Przy eksporcie przechwyć profil i krok arkusza raz. Zachowaj ręczne mrugnięcie, obrót, pauzę, czas oraz istniejący eksport klatki. Zmiana pozycji suwaka podczas generowania nie może podmienić próbek eksportu.

Sprawdź składnię obu plików poleceniem `rtk node --check` dla każdego z nich. Końcowe porównanie pikseli wykona K na wspólnej kompilacji.
