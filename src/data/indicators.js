export const IND_META = [
  { key: 'S1', cat: 'S', dir: '-', name: 'Enerģijas patēriņš uz iedzīvotāju', unit: 'MWh/iedz.' },
  { key: 'S2', cat: 'S', dir: '-', name: 'Īpatnējais siltuma patēriņš', unit: 'MWh/m²' },
  { key: 'S3', cat: 'S', dir: '-', name: '1 MWh tarifs pret mājsaimniecības mēneša ienākumiem', unit: '%' },
  { key: 'E1', cat: 'E', dir: '+', name: 'CSA ieņēmumu/zaudējumu attiecība pret MWh', unit: 'EUR/MWh' },
  { key: 'E2', cat: 'E', dir: '-', name: 'Kurināmā izmaksas uz 1 MWh', unit: 'EUR/MWh' },
  { key: 'E3', cat: 'E', dir: '-', name: 'Pastāvīgās izmaksas uz MWh', unit: 'EUR/MWh' },
  { key: 'E4', cat: 'E', dir: '-', name: 'Dabas resursu nodoklis uz MWh', unit: 'EUR/MWh' },
  { key: 'T1', cat: 'T', dir: '-', name: 'Siltuma zudumi', unit: '%' },
  { key: 'T2', cat: 'T', dir: '+', name: 'Enerģijas ražošanas efektivitāte', unit: '%' },
  { key: 'T3', cat: 'T', dir: '+', name: 'Uzstādītās jaudas izmantošanas stundas', unit: 'h/gadā' },
  { key: 'T4', cat: 'T', dir: '+', name: 'Jaudas faktors', unit: '%' },
  { key: 'T5', cat: 'T', dir: '+', name: 'Kurināmā diversifikācijas indekss', unit: 'indekss' },
  { key: 'Env1', cat: 'V', dir: '-', name: 'CO2 emisijas uz MWh', unit: 'kgCO2/MWh' },
  { key: 'Env2', cat: 'V', dir: '-', name: 'Cieto daļiņu (PM) emisijas uz MWh', unit: 'kgPM/MWh' },
  { key: 'Env3', cat: 'V', dir: '+', name: 'AER īpatsvars siltumenerģijas ražošanā', unit: '%' },
];
export const CAT_NAMES = { S: 'Sociālā', E: 'Ekonomiskā', T: 'Tehniskā', V: 'Vides', D: 'Drošības' };
export const CAT_CLASS = { S: 'cat-S', E: 'cat-E', T: 'cat-T', V: 'cat-V', D: 'cat-D' };
export const catsOrder = ['S', 'E', 'T', 'V', 'D'];

export const SHARED_FIELDS = [
  { key: 'iedzivotaji', label: 'Iedzīvotāju skaits CSA apkalpotajā teritorijā', unit: 'iedz.' },
  { key: 'piegadats', label: 'Patērētājiem piegādātais siltums (neieskaitot zudumus tīklā)', unit: 'MWh' },
  { key: 'platiba', label: 'Apkurināmā platība', unit: 'm²' },
  { key: 'tarifs', label: 'Vidējais siltumenerģijas tarifs', unit: 'EUR/MWh' },
  { key: 'majienak', label: 'Mājsaimniecības vidējie ienākumi mēnesī', unit: 'EUR/mājsaimn. mēnesī' },
];
export const TECH_FIELDS = [
  { key: 'uznemIenak', label: 'Uzņēmuma peļņa / zaudējumi (neto rezultāts, nevis apgrozījums)', unit: 'EUR gadā' },
  { key: 'kurinIzmaksas', label: 'Kurināmā izmaksas', unit: 'EUR gadā' },
  { key: 'sarazots', label: 'Saražotais siltumenerģijas daudzums (ieskaitot zudumus tīklā)', unit: 'MWh' },
  { key: 'pastavIzmaksas', label: 'Kopējās pastāvīgās izmaksas (bez kurināmā izmaksām)', unit: 'EUR/gadā' },
  { key: 'resursuNodoklis', label: 'Dabas resursu nodoklis', unit: 'EUR' },
  { key: 'elektro', label: 'Saražotais elektroenerģijas daudzums (koģenerācija)', unit: 'MWh' },
  { key: 'jaudaUzst', label: 'Uzstādītā siltumenerģijas jauda', unit: 'MW' },
  { key: 'jaudaVajadz', label: 'Kopējā nepieciešamā jauda', unit: 'MW' },
  { key: 'skelda', label: 'Šķeldas patēriņš (enerģijas vienībās)', unit: 'MWh' },
  { key: 'malka', label: 'Malkas patēriņš (enerģijas vienībās)', unit: 'MWh' },
  { key: 'granulas', label: 'Koksnes granulu patēriņš (enerģijas vienībās)', unit: 'MWh' },
  { key: 'dizelis', label: 'Dīzeļdegvielas patēriņš (enerģijas vienībās)', unit: 'MWh' },
  { key: 'dabasgaze', label: 'Dabasgāzes patēriņš (enerģijas vienībās)', unit: 'MWh', optional: true },
  { key: 'solarSilt', label: 'Ar saules kolektoriem saražotais siltums', unit: 'MWh' },
  { key: 'elSilt', label: 'Ar elektrību saražotais siltums (elektrokatli / siltumsūkņi)', unit: 'MWh' },
  { key: 'elCOP', label: 'Elektrībā saražotā siltuma vidējais COP / SCOP (elektrokatliem – 1)', unit: '-' },
];

export const RISK_FIELDS = [
  {
    key: 'rGeo',
    ind: 'D1',
    name: 'Ģeopolitiskais risks',
    lab: 'Ģeopolitiskais risks (atrašanās vieta attiecībā pret Austrumu robežu)',
    o: [
      'zems – CSA atrodas tālu no Austrumu robežas',
      'vidējs – CSA atrodas vidēji tālu no Austrumu robežas',
      'augsts – CSA atrodas tuvu Austrumu robežai',
    ],
  },
  {
    key: 'rFlood',
    ind: 'D2',
    name: 'Plūdu risks',
    lab: 'Plūdu risks',
    o: [
      'zems – CSA objekti neatrodas applūstošā teritorijā',
      'vidējs – daļa objektu atrodas applūstošā teritorijā',
      'augsts – galvenie objekti atrodas applūstošā teritorijā',
    ],
  },
  {
    key: 'rEl',
    ind: 'D3',
    name: 'Elektroapgādes rezerves trūkums',
    lab: 'Elektroapgādes rezerve (ģenerators vai cits barošanas risinājums)',
    o: [
      'zems – rezerve nodrošina pilnu CSA darbību',
      'vidējs – rezerve ir daļai kritisko iekārtu vai ierobežotu laiku',
      'augsts – rezerves barošanas nav',
    ],
  },
  {
    key: 'rFuel',
    ind: 'D4',
    name: 'Kurināmā krājumu un piegāžu risks',
    lab: 'Kurināmā krājumi un piegādes',
    o: [
      'zems – krājumi ilgāk par 14 dienām un vairāki piegādātāji',
      'vidējs – krājumi 3–14 dienām vai ierobežots piegādātāju skaits',
      'augsts – krājumi mazāk par 3 dienām vai viens piegādātājs',
    ],
  },
  {
    key: 'rCyber',
    ind: 'D5',
    name: 'Kiberdrošības risks',
    lab: 'Kiberdrošība (tālvadības un vadības sistēmas)',
    o: [
      'zems – regulāras drošības pārbaudes, aizsargāti tīkli, rezerves kopijas',
      'vidējs – pamata aizsardzības pasākumi',
      'augsts – nav sistemātisku aizsardzības pasākumu',
    ],
  },
  {
    key: 'rPipe',
    ind: 'D6',
    name: 'Cauruļvadu bojājumu risks',
    lab: 'Cauruļvadu bojājumu risks (cauruļvadu vecums un izvietojums līdz patērētājiem)',
    o: [
      'zems – pārsvarā jauni vai atjaunoti cauruļvadi (līdz 25 gadiem), tīklā ir rezerves savienojumi (gredzenveida vai pārslēdzami posmi)',
      'vidējs – ievērojama daļa vecāku cauruļvadu (25–40 gadi) vai rezerves savienojumi ir tikai daļai tīkla posmu',
      'augsts – liela daļa cauruļvadu vecāki par 40 gadiem un/vai zarots tīkls bez rezerves savienojumiem (bojājums atslēdz daudzus patērētājus)',
    ],
  },
];
export const RISK_META = RISK_FIELDS.map((r) => ({ key: r.ind, cat: 'D', dir: '-', name: r.name, unit: 'skala 1–3' }));

const HY_EXTRA = [{ key: 'akumTilp', label: 'Siltuma akumulācijas sistēmas ietilpība', unit: 'MWh siltuma' }];
export const HY_FIELDS = [...SHARED_FIELDS, ...TECH_FIELDS, ...HY_EXTRA];

const SCN_T6 = { key: 'T6', cat: 'T', dir: '+', name: 'Akumulācijas patstāvīgums pīķa slodzei', unit: 'h' };
export const SCN_IND = IND_META.concat([SCN_T6], RISK_META);
