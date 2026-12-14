# Idle v1 · wspólne ustalenia

Wszystkie ścieżki odnoszą się do `studio/`. Pracuj tylko nad wskazanym węzłem i w swoich plikach. Zachowaj zastane zmiany. Polecenia poprzedzaj `rtk`. Bez kompilowania aplikacji, commitów, kolejnych agentów i czytania wygenerowanych plików. Koordynator buduje całość.

- K dostarcza `idle-profiles.js` z eksportami `normalizeIdle(input)`, `profiles` i `channels`. Ostatnie dwa to słowniki identyfikator → polska nazwa. Normalizacja daje niemutowalny obiekt `{version:1, preset, weights, spacing, snap}`. Wejście częściowe, nadpisania scalane z presetem. Wagi 0–1, odstęp 1/2/3 okresy, snap logiczny. Wyłączony ruch ma wagę 0. Poprzednią wartość pamięta UI.
- Według [próby](../idle-motion.js) obowiązują profile `full, noBreath, retro, turns, eyes, still` i wagi `blink, eyes, turn, tilt, nod, brow, breath, echo, hair`. Domyślny `full` zachowuje dotychczasowe zachowanie. `breath` steruje torsem, `echo` wpływem oddechu na głowę. `still` wycisza wkład spoczynkowy.
- A obsługuje opcjonalne `idleProfile` w `createScene`, `samplePerformance` oraz `scene.idleProfile`. Dotychczasowe `idle:false` ma pierwszeństwo. A dodaje opcjonalne `stepMs` w `samplePerformance` i `sampleFrame(person,scene,t,{stepMs})`. C przekazuje je w `player.render(t,playing,{stepMs})`. Stare wywołania muszą działać.
- `t` oznacza czas próbki w ms. Krok dla stałego FPS wynosi `1000/fps`, dla płynnego podglądu 0, dla arkusza `meta.interval`. Przy włączonym `snap` i 4–12 FPS przypisz akcent do jednej najbliższej klatki. Każdy gest ma jednego właściciela na granicy przedziałów. Zachowaj czas i krok przy przewijaniu.
- B udostępnia `studio.idleProfile` i powiadomienie `update({idle:true})` po zmianie. A i C konsumują je bez cofania zegara. Profil jest wspólny w sesji. Zmiana PostFX nie zmienia ruchu. Arkusze A i C zapisują `meta.idleProfile` bez tekstu dialogu.
- Do testów B i C używają tych samych selektorów. Wybór profilu ma `#idlePreset`, przycisk „Dostosuj” ma `#idleEdit`, suwak siły ma `data-idle-weight` z nazwą kanału, a wyrównanie ma `#idleSnap`. C1 działa na starszym HTML bez tych elementów.

Raport do K w maksymalnie 5 wierszach. Podaj ID, stan, pliki, test z wynikiem i ewentualną blokadę. Jeśli potrzeba zmiany umowy, zgłoś ją K i kontynuuj niezależną część.
