export const TIPS = {
  /* kopīgie un bāzes dati (1. un 2. modulis) */
  pop_hy_terr:
    'CSP dati par iedzīvotāju skaitu un mājsaimniecību ienākumiem. Avoti un piezīmes par salīdzināmību – sadaļā „Avoti un pieņēmumi”.',
  pop_a_terr:
    'CSP dati par iedzīvotāju skaitu un mājsaimniecību ienākumiem. Avoti un piezīmes par salīdzināmību – sadaļā „Avoti un pieņēmumi”.',
  pop_a_year: 'Gads, par kuru ņemt CSP datus. Avoti un piezīmes par salīdzināmību – sadaļā „Avoti un pieņēmumi”.',
  iedzivotaji:
    'Iedzīvotāju skaits teritorijā, ko apkalpo CSA (var izvēlēties no CSP statistikas augstāk – novads, valstspilsēta vai pilsēta; parasti pašvaldībā; ja CSA apkalpo tikai daļu teritorijas – šīs daļas iedzīvotāji). Nav CSA patērētāju skaits. Izmanto patēriņam uz iedzīvotāju (S1).',
  piegadats: 'Patērētājiem faktiski piegādātais (pārdotais) siltums gadā, MWh – neieskaitot siltuma zudumus tīklā.',
  platiba: 'Kopējā CSA apkurināmā platība, m². Izmanto siltuma patēriņa uz platību (S2) aprēķinam.',
  tarifs: 'Vidējais gala tarifs patērētājiem, EUR/MWh (bez PVN vai ar PVN – vienādi visos gados).',
  majienak:
    'Pašvaldības mājsaimniecību vidējie ienākumi mēnesī, EUR, no oficiālās statistikas (CSP) – nav jāveic aptauja un nav jāzina tikai CSA pieslēgto mājsaimniecību ienākumi. Izmanto siltuma izmaksu īpatsvaram ienākumos (S3).',
  uznemIenak:
    'Siltumapgādes uzņēmuma peļņa (vai zaudējumi ar mīnusa zīmi) gadā, EUR – neto rezultāts, nevis apgrozījums. Izmanto rādītājam E1 (peļņa/zaudējumi uz saražoto MWh).',
  kurinIzmaksas:
    'Kopējās izmaksas par iegādāto kurināmo gadā (šķelda, malka, granulas, dīzeļdegviela, dabasgāze), EUR. Pastāvīgajās izmaksās kurināmā izmaksas neietver.',
  sarazots:
    'Kopējais iekārtās saražotais siltums gadā, MWh – ieskaitot siltuma zudumus tīklā (tātad lielāks vai vienāds ar patērētājiem piegādāto siltumu).',
  pastavIzmaksas:
    'Kopējās pastāvīgās izmaksas gadā, EUR, bez kurināmā izmaksām (kurināmā izmaksas ievada atsevišķi): darbaspēks, remonts, uzturēšana, amortizācija u.c.',
  resursuNodoklis:
    'Dabas resursu nodoklis, ko uzņēmums maksā par kurināmā sadedzināšanu gadā, EUR. To var aprēķināt zemāk, balstoties uz Dabas resursu nodokļa likumā norādītajām likmēm.',
  elektro: 'Koģenerācijā saražotais elektroenerģijas daudzums gadā, MWh. Ja koģenerācijas nav – 0.',
  jaudaUzst: 'Visu siltuma ražošanas iekārtu kopējā uzstādītā siltuma jauda, MW.',
  jaudaVajadz:
    'Maksimālā nepieciešamā (aprēķina) siltumslodze, MW. Salīdzina ar uzstādīto jaudu, lai novērtētu rezervi.',
  skelda: 'Šķeldas patēriņš gadā, MWh vai berkubikmetros (1 ber.m³ = 0,906 MWh). Ja nelieto – 0.',
  malka: 'Malkas patēriņš gadā, MWh vai cieškubikmetros (1 cieš.m³ = 2,14 MWh). Ja nelieto – 0.',
  granulas: 'Koksnes granulu patēriņš gadā, MWh vai tonnās (1 t = 4,87 MWh). Ja nelieto – 0.',
  dizelis: 'Dīzeļdegvielas patēriņš gadā, MWh vai kubikmetros (1 m³ = 10,0 MWh). Ja nelieto – 0.',
  dabasgaze:
    'Dabasgāzes patēriņš esošajos katlos gadā, MWh vai tūkstošos normālkubikmetru (1 tūkst. nm³ ≈ 9,31 MWh; precīzāk – pēc gāzes rēķinos norādītā sadegšanas siltuma). Emisijām izmantots CO₂ faktors 0,202 tCO₂/MWh. Ja nelieto – 0.',
  akumTilp:
    'Siltumakumulatora ietilpība, MWh siltuma. Ja zināms tikai tilpums: MWh ≈ tilpums (m³) × ΔT (K) / 860 × 0,9. Izmanto rādītājam T6, ko aprēķina tikai tad, ja vismaz vienā salīdzināmajā gadā ir akumulācija.',
  rGeo: 'Ģeopolitiskais risks: 3 – augsts (CSA atrodas tuvu Austrumu robežai), 2 – vidējs, 1 – zems. Izvēloties teritoriju no CSP saraksta, vērtība tiek ieteikta automātiski; to var mainīt.',
  rFlood:
    'Plūdu risks: 3 – augsts (galvenie CSA objekti applūstošā teritorijā), 2 – vidējs (daļa objektu), 1 – zems (neatrodas applūstošā teritorijā). Var izmantot plūdu riska teritoriju kartes (LVĢMC, pašvaldības plūdu risku pārvaldības plāns).',
  rEl: 'Elektroapgādes rezerve: 3 – augsts risks (nav rezerves ģeneratora vai cita barošanas risinājuma), 2 – vidējs (rezerve ir daļai kritisko iekārtu vai ierobežotu laiku), 1 – zems (rezerve nodrošina pilnu CSA darbību).',
  rFuel:
    'Kurināmā krājumi un piegādes: 3 – augsts risks (krājumi mazāk par 3 dienām vai viens piegādātājs), 2 – vidējs (krājumi 3–14 dienām vai ierobežots piegādātāju skaits), 1 – zems (krājumi ilgāk par 14 dienām un vairāki piegādātāji). ',
  rCyber:
    'Kiberdrošība: 3 – augsts risks (nav sistemātisku aizsardzības pasākumu), 2 – vidējs (pamata pasākumi), 1 – zems (regulāras drošības pārbaudes, aizsargāti tīkli, rezerves kopijas).',
  rPipe:
    'Cauruļvadu bojājumu risks pēc vecuma un tīkla uzbūves: 3 – augsts (liela daļa cauruļvadu vecāki par 40 gadiem vai zarots tīkls bez rezerves savienojumiem), 2 – vidējs (ievērojama daļa cauruļvadu 25–40 gadus veci vai rezerves savienojumi tikai daļai tīkla), 1 – zems (pārsvarā cauruļvadi līdz 25 gadiem un tīklā ir rezerves savienojumi).',
  solarSilt:
    'Ar saules kolektoriem gadā saražotais siltums, MWh (iekļauts saražotajā siltumā). Nerada emisijas un tiek uzskatīts par atjaunojamo; neietilpst kurināmā patēriņā.',
  elSilt:
    'Ar elektrību gadā saražotais siltums, MWh (iekļauts saražotajā siltumā): elektrokatli, elektriskie sildītāji vai siltumsūkņi. Elektroenerģijas patēriņu rīks aprēķina kā siltums / COP (zemāk). Emisijām izmantots elektroenerģijas CO₂ faktors 0,082 tCO₂/MWh un AER daļa 55 %.',
  elCOP:
    'Elektrībā saražotā siltuma vidējais efektivitātes koeficients. Elektrokatliem un elektriskajiem sildītājiem – 1, siltumsūkņiem parasti 2,5–3 (gada vidējais SCOP). Elektroenerģijas patēriņš = saražotais siltums / COP.',
  hy_label:
    'Brīvi izvēlēts gada nosaukums vai numurs (piemēram, 2025). Pievienotais gads būs pieejams salīdzināšanai šajā un 2. modulī.',
  base_src:
    'Izvēlieties gadu no 1. moduļa (vēsturiskie vai jūsu pievienotie gadi), lai ar tā datiem aizpildītu bāzes laukus. Datus pēc tam var labot.',
  /* scenāriji – kopīgie */
  '*.inMode':
    'Izvēlieties, kuru lielumu zināt: saražoto siltuma daļu, saražoto enerģiju vai uzstādīto jaudu. Rīks aprēķina pārējos.',
  '*.mode':
    '„Aizstāj” – jaunā iekārta aizvieto daļu esošās jaudas (uzstādītā jauda samazinās). „Papildina” – esošā jauda paliek, jauda tikai pieaug.',
  '*.replaced':
    'Cik MW esošo katlu jaudas jaunā iekārta aizstāj. Ja tukšs, rīks pieņem, ka tā ir vienāda ar jaunās iekārtas jaudu (1:1).',
  '*.hours':
    'Pilnas slodzes stundas gadā: saražotais siltums (MWh) / jauda (MW). Nosaka sakaru starp jaudu un saražoto siltumu. Mazāk stundu – lielāka jauda tai pašai enerģijai.',
  '*.capex':
    'Specifiskās investīcijas (iekārta + uzstādīšana) uz uzstādītā kW. Pārrēķina gada izmaksās ar anuitāti un O&M.',
  '*.om': 'Ikgadējās uzturēšanas un apkopes izmaksas kā procents no investīcijām (CAPEX).',
  '*.life': 'Iekārtas ekonomiskais kalpošanas laiks, gadi; izmanto investīciju anuitātes aprēķinam.',
  '*.disc': 'Diskonta likme investīciju anuitātes aprēķinam, %. Atspoguļo kapitāla izmaksas.',
  '*.eff':
    'Katla lietderība (pēc zemākā sadegšanas siltuma): saražotais siltums / kurināmā enerģija. Zemāka lietderība – lielāks kurināmā patēriņš.',
  '*.pm': 'Cieto daļiņu (PM) emisiju faktors, mg uz kurināmā enerģijas MJ. Izmanto vides rādītājam Env2.',
  '*.taxPerMWh': 'Dabas resursu nodoklis par šī kurināmā sadedzināšanu, EUR/MWh kurināmā. Ja nodokļa nav – 0.',
  'ss.inVal':
    'Siltumsūkņa saražotā siltuma daļa (%), siltumenerģija (MWh/gadā) vai siltuma jauda (MW) – atkarībā no izvēlētā ievades veida.',
  'gas.inVal':
    'Dabasgāzes katla saražotā siltuma daļa (%), siltumenerģija (MWh/gadā) vai jauda (MW) – atkarībā no izvēlētā ievades veida.',
  'bio.inVal':
    'Šķeldas katla saražotā siltuma daļa (%), siltumenerģija (MWh/gadā) vai jauda (MW) – atkarībā no izvēlētā ievades veida.',
  'acc.inVal':
    'Akumulācijas tvertnes tilpums (m³), ietilpība (MWh) vai aizstājamā jauda (MW) – atkarībā no izvēlētā ievades veida.',
  /* siltumsūknis */
  'ss.type':
    'Siltumsūkņa siltuma avots. No izvēles atkarīgi noklusējuma SCOP, darbināšanas stundas, CAPEX un O&M; pēc vajadzības vērtības var mainīt.',
  'ss.pipe':
    'Vai siltumsūkņa pieslēgšanai jāizbūvē jauna siltumtrase. Ja „Jā”, jānorāda trases garums; tiek aprēķināti trases zudumi un izmaksas.',
  'ss.pipeLen':
    'Jaunās siltumtrases aptuvenais garums (trases metri; turpgaita un atgaita kopā tiek ņemtas vērā vienā metrā).',
  'ss.scop':
    'Sezonālais veiktspējas koeficients: saražotais siltums / patērētā elektroenerģija. SCOP 3 nozīmē 3 MWh siltuma no 1 MWh elektrības.',
  'ss.elPrice': 'Elektroenerģijas cena siltumsūknim (kopā ar tīkla maksu), EUR/MWh.',
  'ss.elCO2': 'Elektroenerģijas CO₂ emisiju faktors, tCO₂/MWh. Izmanto rādītājam Env1.',
  'ss.resEl': 'Atjaunojamo energoresursu daļa elektroenerģijā, %. Izmanto AER daļas rādītājam Env3.',
  'ss.pipeLoss':
    'Jaunas DN100 siltumtrases (turpgaita + atgaita) vidējie siltuma zudumi uz trases metru, W/m. Gada zudumi = garums × W/m × 8760 h.',
  'ss.pipeCapex':
    'Jaunas siltumtrases izbūves izmaksas uz trases metru, EUR/m, ieskaitot zemes darbus. Noklusējums ir pieņēmums – precizējiet pēc vietējām cenām.',
  'ss.pipeLife': 'Siltumtrases kalpošanas laiks, gadi.',
  'ss.pipeOm': 'Siltumtrases uzturēšanas izmaksas gadā, % no izbūves izmaksām.',
  /* dabasgāze */
  'gas.gasPrice': 'Dabasgāzes cena, EUR/MWh (bez PVN, ieskaitot sadales un akcīzes nodokļus, ja piemērojams).',
  'gas.co2': 'Dabasgāzes CO₂ emisiju faktors, tCO₂/MWh kurināmā. Izmanto rādītājam Env1.',
  /* šķelda */
  'bio.chipPrice':
    'Šķeldas cena, EUR/MWh. Noklusējums – bāzes datu vidējā kurināmā cena (kurināmā izmaksas / kurināmā enerģija).',
  /* akumulācija */
  'acc.dT':
    'Temperatūru starpība tvertnē starp padeves un atgaitas ūdeni, K. No tās atkarīga uzkrātā siltuma daudzums.',
  'acc.cycles': 'Ekvivalentie pilnie uzlādes/izlādes cikli gadā. No tiem atkarīgi akumulācijas zudumi.',
  'acc.loss': 'Siltuma zudumi uz vienu ciklu kā % no tvertnes ietilpības.',
  'acc.dieselRed':
    'Cik procentus dīzeļdegvielas patēriņa (kas tiek lietots maksimumu segšanai) akumulācija ļauj ietaupīt.',
  'acc.capexPerM3': 'Akumulācijas tvertnes investīcijas uz tilpuma vienību, EUR/m³.',
  'acc.support': 'Investīciju atbalsta (dotācijas) daļa no CAPEX, %. Atbalsta daļu uzņēmums nefinansē.',
  'acc.dischHours':
    'Akumulācijas izlādes ilgums (pieņēmums): jauda = ietilpība / stundas. Precizējams pēc sistēmas slodzes datiem.',
  'acc.peakRed':
    'Cik MW maksimālās slodzes (uzstādītās jaudas) samazinājumu dod akumulācija, ja tā aizstāj katlu jaudu. Ja tukšs – ietilpība / izlādes ilgums.',
  /* 3. modulis: sistēma */
  dmg_year: 'Gads, par kuru ievadīti sistēmas dati. Kopīgs visiem scenārijiem.',
  dmg_conn:
    'Jā – visas scenārija katlu mājas strādā vienā siltumtīklā: katla bojājumu sedz visi tīkla katli, slodzi ievada vienu reizi visam tīklam. Nē – katrai katlu mājai ir savs tīkls: katla bojājumu sedz tikai tās pašas katlu mājas katli, slodzi un patērētājus ievada pie katras katlu mājas.',
  dmg_qpeak:
    'Esošā maksimālā siltumslodze tīklā, MW (savienotā tīklā – visam tīklam, citādi – katlu mājas tīklam). Salīdzina ar pieejamo jaudu pēc katla bojājuma.',
  dmg_totcap:
    'Tīkla katlu kopējā uzstādītā jauda, MW (arī to katlu, kuru bojājumu neanalizē). Ja tukšs – ievadīto katlu jaudu summa.',
  dmg_n: 'Tīklam pieslēgto patērētāju (objektu) skaits. Izmanto skarto patērētāju aprēķinam.',
  dmg_funds:
    'Uzņēmuma rīcībā esošie līdzekļi avārijas seku novēršanai, EUR. Izmanto salīdzinājumā ar ekonomiskajiem zaudējumiem.',
  dmg_pc: 'Siltuma ražošanas tarifs, EUR/MWh; izmanto ekonomisko zaudējumu aprēķinā.',
  dmg_t:
    'Cik ilgi aprēķinā tiek pieņemts, ka siltumapgāde ir bojāta. Pēc tā aprēķina ekonomiskos zaudējumus: nepiegādātā enerģija × siltuma ražošanas tarifs.',
  dmg_tcrit:
    'Pārtraukuma ilgums, kas jau uzskatāms par nepieņemamu. Jo tuvāk tam pieņemtais ilgums t, jo zemāka relatīvā noturība; pie t = t_krit tā ir 0.',
  dmg_critDetect:
    'Ilgums (min), kas bojājuma pamanīšanai jau ir par garu. Katla faktiskais laiks tiek salīdzināts ar to: jo īsāks, jo labāk. Lieto katliem, kuriem savs laiks nav norādīts.',
  dmg_critRestore:
    'Ilgums (h), kas katla remontam jau ir par garu. Katla faktiskais laiks tiek salīdzināts ar to: jo īsāks, jo labāk. Lieto katliem, kuriem savs laiks nav norādīts.',
  dmg_m:
    'Siltuma patēriņš attiecīgajā mēnesī tīklā, MWh. No mēnešu datiem aprēķina vidējo slodzi sezonām vai visam gadam.',
  /* 3. modulis: katli */
  year: 'Katla uzstādīšanas (nodošanas ekspluatācijā) gads.',
  ageLimit: 'Katla vecums gados, pēc kura tas uzskatāms par novecojušu (kritiskā robežvērtība).',
  planned: 'Cik reižu gadā plānotas preventīvās apkopes.',
  done: 'Cik no plānotajām preventīvajām apkopēm faktiski izpildītas laikā.',
  auto: 'Vai katlam ir automatizācijas sistēma vai attālināti nolasāma uzskaite.',
  remote: 'Vai bojājumus nosaka automātiski un tiek sūtīta attālināta trauksme.',
  detect:
    'Vidējais laiks (min) no bojājuma rašanās līdz tā konstatēšanai – ar automātisku uzraudzību un trauksmi vai bez tās.',
  inform: 'Vai patērētāji tiks informēti par katla bojājumu (Jā = 1, Nē = 0).',
  affected:
    'Patērētāju skaits, kuru siltumapgāde tiktu pārtraukta šī katla bojājuma gadījumā. Ja tukšs, rīks to aprēķina: pieslēgtie patērētāji × (maksimālā slodze − pieejamā jauda pēc bojājuma) / maksimālā slodze; ja pieejamā jauda sedz slodzi – 0. Ievadiet vērtību tikai tad, ja zināt precīzāku skaitu.',
  restore: 'Laiks (h) līdz pilnīgai darbības atjaunošanai pēc bojājuma.',
  critDetect:
    'Ilgums (min), kas šī katla bojājuma pamanīšanai jau ir par garu. Ja tukšs, lieto noklusējumu no metodisko parametru sadaļas.',
  critRestore:
    'Ilgums (h), kas šī katla remontam jau ir par garu. Ja tukšs, lieto noklusējumu no metodisko parametru sadaļas.',
  svc: 'Iekārtu apkalpošanas izmaksas uz katla jaudas MW gadā, EUR.',
  replace: 'Katla aizstāšanas vai pārbūves izmaksas, EUR. Ja tukšs – jauda × 110 000 EUR/MW.',
  credit: 'Uzņēmumam pieejamā kredītlīnija avārijas seku novēršanai, EUR. Ja tukšs – 0.',
};
