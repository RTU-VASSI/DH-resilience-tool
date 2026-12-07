# Siltumapgādes uzņēmuma noturības novērtēšanas rīks

Rīks centralizētās siltumapgādes (CSA) uzņēmuma noturības novērtēšanai. Tas darbojas pārlūkā, dati nekur netiek sūtīti.

Trīs moduļi:

1. **Vēsturiskā noturības attīstība** – noturības indekss vairāku gadu griezumā.
2. **Tehnoloģiju scenāriji** – esošās situācijas salīdzinājums ar siltumsūkņa, akumulācijas, dabasgāzes vai šķeldas katla scenārijiem.
3. **Noturība pie siltuma avota bojājuma** – funkcionalitātes zudumi, ekonomiskie zaudējumi un relatīvā noturība, ja bojāts kāds no katliem.

## Lietošana bez uzstādīšanas

Katram laidienam GitHub sadaļā „Releases” ir pievienots viens HTML fails. Lejupielādējiet to un atveriet ar dubultklikšķi; internets nav vajadzīgs.

## Izstrāde

Vajadzīgs [Node.js](https://nodejs.org) 22 vai jaunāks.

```sh
npm install        # vienreiz
npm run dev        # atver rīku pārlūkā, izmaiņas redzamas uzreiz
npm test           # aprēķinu un tekstu pārbaudes
npm run lint       # koda pārbaude
npm run format     # vienots koda noformējums
npm run build:offline   # viens HTML fails mapē dist-offline/
```

## Kur ko mainīt

| Ko mainīt                                                        | Fails                                              |
| ---------------------------------------------------------------- | -------------------------------------------------- |
| Emisiju faktori, noturības līmeņu robežas, 3. moduļa noklusējumi | `src/data/config.js`                               |
| Piemēra dati (izmainīti), 2014.–2024.                            | `src/data/history.js`                              |
| Rādītāju nosaukumi, ievades lauki, risku apraksti                | `src/data/indicators.js`                           |
| Skaidrojumi pie laukiem                                          | `src/data/tips.js`                                 |
| Avoti un pieņēmumi                                               | `src/data/sources.js`                              |
| CSP iedzīvotāju un ienākumu dati                                 | `src/data/population.json`, `src/data/income.json` |
| Aprēķinu formulas                                                | `src/calc/`                                        |
| Dabas resursu nodokļa likmes                                     | `src/calc/tax.js`                                  |
| Lapas teksti un izkārtojums                                      | `index.html`, `src/ui/views/`                      |
| Krāsas un izskats                                                | `src/styles/theme.css`                             |

Normalizācijas robežas 1. modulim nav jāievada: tās aprēķina no gadiem, ko lietotājs pats ievadījis un salīdzina. Ja ievadīts tikai viens gads, izmanto fiksētu atsauces skalu (`src/data/referenceScale.js`).

Aprēķini (`src/calc/`) nav saistīti ar lapu, tāpēc tos var pārbaudīt atsevišķi. Mainot formulu vai datus, kontrolvērtības mapē `tests/` mainīsies; atjaunojiet tās apzināti un pārliecinieties, ka mainījies tikai gaidītais.

## Ievaddatu faili

Katrā modulī ievadi var saglabāt CSV failā un vēlāk ielādēt. Fails atveras Excel (atdalītājs `;`, decimālkomats). Pirmo rindu un ailes „sadaļa” un „lauks” nemainiet; aile „apraksts” ir tikai lasītājam.

## Teksta noformējums

Domuzīme ir `–`, pēdiņas „…”, emocijzīmes nelieto. To pārbauda `tests/text.test.js`.

## Pārbaudes un laidieni

Katram „push” un „pull request” GitHub automātiski palaiž koda pārbaudi, testus un būvējumu (`.github/workflows/ci.yml`).

Katrs „push” uz `main` no avota koda ar Vite uzbūvē rīku un publicē to GitHub Pages (`.github/workflows/pages.yml`). Būvējums repozitorijā netiek glabāts.

Jauns laidiens:

```sh
npm version minor      # vai patch; nomaina versiju un izveido birku
git push --follow-tags
```

Pēc birkas saņemšanas GitHub izveido laidienu un pievieno tam HTML failu (`.github/workflows/release.yml`).
