# Konfigurowalny ruch spoczynkowy · plan wdrożenia

**Stan** — wdrożono w [studiu offline](../index.html). [Wyniki pomiarów](idle.md) · [Porównanie ruchu](idle-comparison.gif) · [Wspólne API v1](idle-tasks/contract.md)

**Cel** — animator może zostawić samo mruganie i rzadki obrót głowy, dołączyć dowolną siłę oddechu i wrócić do pełnej animacji. Jeden profil działa w sesji, grze i eksporcie. Obecny pełny ruch pozostaje domyślny.

## Odbiór wdrożenia

Pierwsza tura objęła A, B i C. Po integracji agent D sprawdził próbkowanie, a E przetestował układ i obsługę w Chrome. Koordynator poprawił wykryty problem z wyrównaniem mrugania przy zmianie tempa frazy w Mimice. Dodatkowe próby wykryły nadpisywanie pozycji przy przewijaniu Stylu 2D i wyścig przy szybkim otwieraniu kolejnych arkuszy. Obie ścieżki mają testy regresji.

| Kontrola | Wynik |
| --- | --- |
| Stare wywołania | 32 736 porównanych próbek pełnej pozy bez różnic. 144 obrazy referencyjne bez różnic przy sześciu stylach PostFX |
| Mruganie | 295 pełnych domknięć w 60 s łącznie dla 20 aktorów przy każdej z pięciu badanych prędkości od 4 do 12 FPS |
| Stabilność | W próbie LCD 96 px przy 8 FPS dolny pas obrazu w profilu Retro miał 0 zmian dla całej obsady w 2D i 3D. Wszyscy aktorzy zachowali ruch w okolicy oczu |
| Eksport | 548 pól PNG zgodnych z podglądem w dziewięciu stałych prędkościach. Zmiana sceny podczas wypalania arkusza odtwarzacza zachowuje pierwotny zestaw próbek |
| Koszt odtwarzania | Dla NPC 14 przy 8 FPS przez 8 s portret wymagał 64 przerysowań w pełnym ruchu, 14 w Retro, 3 przy samym mruganiu i 1 w bezruchu. Sprawdzono 640 obrazów przed optymalizacją i po niej, w tym profil z obrotem |
| UI | Wspólny wybór ruchu w pięciu zakładkach, obsługa klawiaturą i testy szerokości 320, 375 oraz 1366 px. Wybrany profil obowiązuje do końca sesji |

Żeby powtórzyć testy na bieżącym kodzie, uruchom `rtk npm run check`, a następnie `rtk node studio/idle-browser.mjs --all-actors --all-fps`. Porównania z wersją wyjściową i liczby przerysowań pochodzą z jednorazowych prób na kopiach lokalnych. Wyniki dotyczą wskazanej obsady i kadru. [Opis metody i ograniczeń](idle.md) zawiera dokładne warunki.

## Pierwotny graf zależności

```mermaid
flowchart TD
  K0["K0 · Wspólne API i stan początkowy"]
  A1["A1 · Model i rytm zdarzeń"]
  A2["A2 · Portret i arkusz"]
  B1["B1 · Panel i sesja"]
  B2["B2 · Widoki i testy UI"]
  C1["C1 · Pomiar starej wersji"]
  C2["C2 · Odtwarzacz i Dialog"]
  K1["K1 · Wspólna kompilacja i testy"]
  K2["K2 · Porównanie i odbiór"]
  K0 --> A1
  K0 --> B1
  K0 --> C1
  A1 --> A2
  B1 --> B2
  C1 --> C2
  A1 --> C2
  A2 --> K1
  B2 --> K1
  C2 --> K1
  K1 --> K2
  classDef lead fill:#253744,color:#ffdc94,stroke:#e4b471
  classDef model fill:#123b40,color:#e7fffb,stroke:#63c7b1
  classDef ui fill:#323256,color:#f1eeff,stroke:#aaa4ed
  classDef test fill:#513327,color:#fff1e0,stroke:#e8a279
  class K0,K1,K2 lead
  class A1,A2 model
  class B1,B2 ui
  class C1,C2 test
```

Strzałka oznacza wymagany wynik poprzednika. A2, B2 i C2 mogą zachodzić na siebie. Interfejsy między nimi ustala K0. C2 potrzebuje także gotowego próbkowania z A1, żeby sprawdzić odtwarzacz bez budowania drugiego modelu.

| Właściciel | Odpowiedzialność | Przekazanie |
| --- | --- | --- |
| K · koordynator | K0 → K1 → K2. Wspólne API, integracja, wygenerowane pliki i odbiór | Po K0 start trzech agentów. Po A1 sygnał do C |
| [A · animacja](idle-tasks/A.md) | A1 → A2. Model, sprzężenia, ręczne sterowanie i arkusz Portretu | A1 odblokowuje C2. A2 zamyka ścieżkę A |
| [B · interfejs](idle-tasks/B.md) | B1 → B2. Panel, sesja, Mimika, Styl 2D i portrety w Sylwetkach | B2 dostarcza też testy nawigacji i układu |
| [C · odtwarzacz](idle-tasks/C.md) | C1 → C2. Pomiar starego HTML, odtwarzacz, Dialog i pomiar nowego HTML | C1 zapisuje bazę w katalogu tymczasowym. C2 dostarcza test porównawczy |

## Pierwotna instrukcja dla koordynatora

### K0 · Przygotowanie

1. Sprawdź bieżący stan repozytorium i zachowaj istniejące zmiany. Sprawdź, czy dostępny jest działający `studio/index.html` do pomiaru C1 oraz wygenerowane moduły wymagane przez testy Node. Na świeżym checkoutcie uzupełnij brakujące artefakty przed rozdzieleniem pracy.
2. Zaimplementuj [umowę v1](idle-tasks/contract.md) w `studio/idle-profiles.js`. Wyłącznie K edytuje ten moduł i `studio/idle-profiles.test.mjs`. Przepisz wartości sześciu profili z początku `studio/research/idle-motion.js`. Kod produkcyjny nie importuje eksperymentu. Sprawdź profil domyślny, częściowe nadpisania, zakresy, błędne klucze i niemutowalność.
3. Po przejściu `rtk node --test studio/idle-profiles.test.mjs` uruchom A, B i C jednocześnie. Pracują we wspólnym katalogu, każdy jest właścicielem odrębnych plików. Ścieżki źródłowe w kartach są względem `studio/`, polecenia względem katalogu repozytorium.

### Jak ograniczyć kontekst

- Utwórz trzech agentów raz, z `fork_turns="none"`. Daj każdemu poniższe polecenie z właściwą literą. Zasady repozytorium i środowiska obowiązują wszystkich. Kolejne węzły powierz temu samemu agentowi.
- Przekazuj wyłącznie wyniki graniczne. Do C wystarczy „A1 gotowe, API v1 bez zmian”. Przy rozbieżności K rozstrzyga raz i wysyła różnicę zainteresowanym. Agent nie odczytuje historii rozmowy, całego badania, cudzych kart ani wygenerowanych pakietów.
- K zbiera zdarzenia zamiast cyklicznych raportów. Wystarczy jedna linia na węzeł. Przy awarii prześlij właścicielowi nazwę testu, oczekiwaną i uzyskaną wartość oraz pierwszą istotną lokalizację. Gotowe gałęzie pozostają zamknięte.
- Jeżeli koszt koordynacji przewyższy koszt drobnej poprawki, po zamknięciu gałęzi K poprawia ją sam. Unikaj dodatkowego agenta do podsumowania lub ponownego researchu.

**Polecenie startowe dla każdego agenta** — zastąp `X` literą A, B lub C.

> Jesteś agentem X. Przeczytaj wyłącznie studio/research/idle-tasks/contract.md i studio/research/idle-tasks/X.md jako opis zadania. K0 zakończone. Zacznij X1. Sięgaj po wymienione funkcje i potrzebne testy. Wszystkie polecenia poprzedzaj rtk. Nie zmieniaj cudzych plików ani zastanych zmian. Zgłoś ukończenie X1 i realizuj X2 zgodnie z zależnościami. Agent C czeka z C2 na potwierdzenie A1 od K. Zwróć krótki raport według umowy.

### K1 · Integracja

Po A2, B2 i C2 sprawdź różnice względem stanu K0. Tylko K odświeża `studio/index.html` i `studio/portrait-player.bundle.js`. Nie edytuj ich ręcznie. Polecenie `check` zawiera budowanie, testy jednostkowe i trzy dotychczasowe zestawy przeglądarkowe. Nowy test porównawczy C uruchom na tej samej kompilacji.

```sh
rtk npm run check
rtk node studio/idle-browser.mjs
rtk git diff --check
```

Jeśli test zawiedzie, poprawkę dostaje właściciel źródła usterki. Po lokalnej weryfikacji ponów K1 z aktualnym kodem. Zachowaj pierwotny pomiar C1.

### K2 · Warunki odbioru

| Obszar | Kryterium |
| --- | --- |
| Zgodność | Stare wywołania, pełny ruch, tryb ograniczonego ruchu i eksport klatek przechodzą wcześniejsze testy. Wyłączenie idle zachowuje mimikę i mowę |
| Mruganie | Przy sile 100% i wyrównaniu dla 4/8/12 FPS każde wejście sygnału w zakres ≥ 0,8 daje jedną klatkę pełnego domknięcia ≥ 0,987. Dla `2s6ur5` punktem odniesienia jest 295 zdarzeń łącznie dla 20 osób w 60 s |
| Tors | Profil retro usuwa zmiany w dolnym pasie LCD w kontrolowanych ujęciach NPC 02, 11 i 14. Tors 15% lub 100% można przywrócić niezależnie od przeniesienia ruchu na głowę. Sprawdź też wartości pozy, ponieważ raster może ukryć niewielki ruch |
| Czytelność | Oczy nadal mrugają. `turns` obraca głowę w 3D. `retro` zachowuje kierunek spojrzenia także w 2D. Przewijanie do tej samej chwili odtwarza tę samą pozę |
| Interfejs | Jedna instancja profilu, brak utraty czasu i ustawień FX, klawiatura i szerokości 320/375/1366 px, brak dodatkowego HTML w aplikacji |
| Eksport | Podgląd i arkusz przy tej samej konfiguracji, próbce i kroku dają zgodne piksele. Zmiana profilu w czasie generowania nie modyfikuje trwającego eksportu |

Dla porównania w [badaniu](idle.md) dolny pas LCD w 3D dawał 884, 41 i 11 zmian odpowiednio dla NPC 02, 11 i 14 w pełnym ruchu oraz zera w retro. Liczby odniesienia zależą od środowiska. Wynik C1 z tej samej maszyny jest podstawą porównania. Różnice sprzętowe sprawdź przed zmianą kryteriów.

W tej iteracji powstały też skoki do mrugnięcia i obrotu oraz podgląd pełnego ruchu na tej samej klatce. Bezszwowe pętle, dodatkowe osie torsu i pełny zapis projektu pozostają możliwymi rozszerzeniami.
