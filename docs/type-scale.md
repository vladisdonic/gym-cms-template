# Typografická škála

Platí od 2026-11-15 (dotiahnutie vizuálu, kap. 12 plánu). Nahrádza prepočet prototypu ×0,64, ktorý
dával 18 rôznych veľkostí Kanitu; škála má **9 stupňov** a žije v `src/styles/type.css`.
Vzorky sú na `/_styleguide`, computed hodnoty stráži `tests/e2e/type-scale.spec.ts`
(očakávania v `src/app/(frontend)/_styleguide/samples.ts`).

## Nadpisy (Kanit 800, verzálky)

| Stupeň   | Hodnota                      | Pri 1440 px | Riadkovanie | Preklad  | Použitie                                                                      |
| -------- | ---------------------------- | ----------- | ----------- | -------- | ----------------------------------------------------------------------------- |
| `--fs-1` | `clamp(44px, 7.2vw, 112px)`  | 103,7 px    | 0,94        | −0,02em  | hero, H1 Tréningy a Blog                                                      |
| `--fs-2` | `clamp(40px, 5.4vw, 84px)`   | 77,8 px     | 0,94        | −0,02em  | názvy kapitol, „Ulica 1, Mesto“                                          |
| `--fs-3` | `clamp(36px, 4.5vw, 68px)`   | 64,8 px     | 0,94        | −0,02em  | H2 sekcií, H1 Prvý tréning a Článok, plagát                                   |
| `--fs-4` | `clamp(30px, 3.6vw, 54px)`   | 51,8 px     | 0,94        | −0,02em  | Klubový poriadok, kvíz, FAQ, hlavný článok blogu, CTA článku                  |
| `--fs-5` | `40px` (mobil `32px`)        | 40 px       | 1           | −0,01em  | fakty, štatistiky, roky časovej osi, ceny, číslo kapitoly, výsledok kvízu     |
| `--fs-6` | `28px`                       | 28 px       | 1,05        | 0        | telefón, skupiny, mená zápasníkov, medzititulky článku, čísla pravidiel       |
| `--fs-7` | `22px`                       | 22 px       | 1,05        | 0        | karty blogu, kroky, názvy vstupeniek, údaje plagátu                           |
| `--fs-8` | `18px`                       | 18 px       | 1,1         | +0,02em  | titulky časovej osi, dni rozvrhu, výber tréningu                              |
| `--fs-9` | `15px`                       | 15 px       | 1,1         | +0,02em  | čas vo výbere termínu                                                         |

Veľké stupne sú stiahnuté (verzálky bez spodných ťahov nepotrebujú riadkovanie 1), malé sú
rozpálené, aby sa tučný Kanit nezlieval. Viacriadkové nadpisy majú `text-wrap: balance`.

Triedy v komponentoch sa nemenili (`.fs-h2`, `.fs-d44`, `.chap-title`…). Každý stupeň má
v `type.css` jedno pravidlo, ktorého selektory sú tieto triedy; názvy `.fs-d{px}` sú historické
a o veľkosti rozhoduje mapovanie v `type.css`, nie číslo v názve.

### Výnimky

| Token          | Hodnota                         | Prečo                                                              |
| -------------- | ------------------------------- | ------------------------------------------------------------------ |
| `--fs-hero`    | mobil `min(56px, 12.8vw)`       | hero ostáva na 3 riadkoch aj na 360 px                             |
| `--fs-poster`  | mobil `min(50px, 10.3vw)`       | „TOURNAMENT“ sa zmestí do rámu plagátu; riadkovanie plagátu 0,82   |
| `--fs-fact`    | mobil `28px`                    | „1× MESAČNE“ sa zmestí do stĺpca bez zalomenia                     |
| `--fs-ig`      | `clamp(28px, 2.8vw, 40px)`      | dlhý IG handle                                                     |
| `--fs-bgword`  | `clamp(70px, 11vw, 190px)`      | slovo v pozadí hero (dekor)                                        |
| `--fs-thai`    | `46px` (mobil `34px`)           | thajské slová                                                      |
| `--fs-thai-n`  | `40px` (mobil `32px`)           | thajská číslica pri čísle kapitoly                                 |
| `--fs-initial` | `104px` (mobil `76px`)          | iniciála článku                                                    |

## Text a popisky

| Token      | Hodnota | Použitie                                              |
| ---------- | ------- | ----------------------------------------------------- |
| `--tx-s`   | `17px`  | popisy kariet, poznámky, bunky rozvrhu                |
| `--tx`     | `19px`  | bežný text sekcií, zoznamy                            |
| `--tx-m`   | `21px`  | perexy, text kapitol, otázky FAQ                      |
| `--tx-l`   | `24px`  | pravidlá klubu, veľké citáty                          |
| mono `.m`  | `12px`  | popisky; drobné popisky fotiek a políčok filmu `11px` |

Fluidné veľkosti (`clamp()` pri perexoch hlavičiek a citáte v Príbehu) ostávajú samostatné.
