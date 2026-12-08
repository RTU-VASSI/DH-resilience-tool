// Datu avoti un pieņēmumi, uz kuriem atsaucas 1. un 2. moduļa ievades lauki.
const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

export const SOURCES_HTML = `<details class="small mt-3"><summary>Avoti un pieņēmumi</summary>
  <h4 class="mt-2">Iedzīvotāju skaits</h4>
  <p>Centrālās statistikas pārvaldes (CSP) ${link('https://data.stat.gov.lv/pxweb/lv/OSP_PUB/START/IRS030', 'tabula IRS031')}
    (${link('https://stat.gov.lv/lv/metadati/5911-iedzivotaju-skaits-un-galvenie-demografiskie-raditaji', 'metadati')}).
    Jēkabpils, Ogres un Valmieras valstspilsētas ir iekļautas arī attiecīgo novadu rādītājos. Kopš 2025. gada CSP lieto jaunu
    iedzīvotāju skaita novērtēšanas metodi (2023. un 2024. gada skaits pārrēķināts), tāpēc dati pirms 2023. gada var nebūt
    pilnībā salīdzināmi. Statistika neietver mazākus ciemus.</p>
  <h4>Mājsaimniecību ienākumi</h4>
  <p>CSP ${link('https://data.stat.gov.lv/pxweb/lv/OSP_PUB/START/MIV020', 'tabula MIV020')} (eksperimentālā statistika, 2022.–2024.;
    ${link('https://stat.gov.lv/lv/metadati/30506-majsaimniecibu-kopejie-registretie-ienakumi', 'metadati')}) un tabula MIS010.
    Mediāna uz vienu mājsaimniecības locekli pārrēķināta uz vienu mājsaimniecību, reizinot ar MIS010/MIV020 attiecību Latvijā
    attiecīgajā gadā (EUR mēnesī). Mazām pilsētām izmantots attiecīgā novada rādītājs; ārpus 2022.–2024. gada izmantots
    tuvākais pieejamais gads.</p>
  <h4>Kurināmā pārrēķins uz MWh</h4>
  <table class="table table-sm table-bordered w-auto">
    <thead><tr><th>Kurināmais</th><th>Pārrēķins</th><th>Zemākais sadegšanas siltums</th></tr></thead>
    <tbody>
      <tr><td>Šķelda</td><td>1 ber.m³ = 0,906 MWh</td><td>3260 MJ/ber.m³, mitrums 45 %</td></tr>
      <tr><td>Malka</td><td>1 cieš.m³ = 2,14 MWh</td><td>7700 MJ/cieš.m³, mitrums 51 %</td></tr>
      <tr><td>Koksnes granulas</td><td>1 t = 4,87 MWh</td><td>17 540 MJ/t</td></tr>
      <tr><td>Dīzeļdegviela</td><td>1 m³ = 10,0 MWh</td><td>10 kWh/l (pieņēmums)</td></tr>
      <tr><td>Dabasgāze</td><td>1 tūkst. nm³ = 9,31 MWh</td><td>33,5 MJ/nm³ (pieņēmums)</td></tr>
    </tbody>
  </table>
  <p>Avots: ${link('https://www.vvd.gov.lv/lv/media/7601/download', 'VVD vadlīnijas mazas jaudas sadedzināšanas iekārtu regulējuma ieviešanai')};
    1 MJ = 0,0002778 MWh. Dīzeļdegvielai un dabasgāzei sk. ${link('https://likumi.lv/ta/id/296651-siltumnicefekta-gazu-emisiju-aprekina-metodika', 'SEG emisiju aprēķina metodiku')}.
    Koksnes kurināmā vērtības ir atkarīgas no mitruma, tāpēc precizējiet tās pēc piegādātāja datiem. Citas granulas (saulespuķu u. c.)
    pielīdzinātas koksnes granulām.</p>
  <h4>Ģeopolitiskā riska ieteiktā vērtība</h4>
  <p class="mb-0">Izvēloties teritoriju no CSP saraksta, rīks iesaka vērtību pēc attāluma līdz Austrumu robežai: pierobežas novadi – 3,
    Latgales un Austrumvidzemes teritorijas – 2, pārējās – 1. Vērtību var mainīt.</p>
</details>`;
