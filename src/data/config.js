export const CFG = {
  // Emisiju faktori rādītājiem Env1 un Env2 (vēstures un tehnoloģiju skati); avots: metodikas papilddati
  emission: {
    dieselCO2_tCO2perMWh: 0.267, // dīzeļdegviela, t CO2/MWh (biomasai CO2 = 0)
    pmBiomass_mgPerMJ: 406, // cieto daļiņu (PM) faktors šķeldai/malkai/granulām, mg/MJ
    pmDiesel_mgPerMJ: 14, // PM faktors dīzeļdegvielai, mg/MJ
    gasCO2_tCO2perMWh: 0.202, // dabasgāze, t CO2/MWh (SEG emisiju aprēķina metodika)
    pmGas_mgPerMJ: 0, // PM faktors dabasgāzei nav normēts, mg/MJ
    MJ_per_MWh: 3600,
  },
  // Relatīvās noturības R joslas (katla bojājuma skats). Secība: no augstākās uz zemāko; pēdējā – min: -Infinity
  bands: [
    { min: 0.8, key: 'high', label: 'Augsta noturība' },
    { min: 0.6, key: 'mid', label: 'Vidēja/laba noturība' },
    { min: 0.4, key: 'low', label: 'Pazemināta noturība' },
    { min: -Infinity, key: 'bad', label: 'Zema noturība' },
  ],
  // Katla bojājuma skats
  damage: {
    replaceCostPerMW: 110000, // katla aizstāšanas izmaksas EUR/MW, ja lauks atstāts tukšs
    defaults: { t: 6, tCrit: 24, critDetect: 60, critRestore: 24 }, // t, t_krit [h]; konstatēšanas/informēšanas kritiskais laiks [min]; atjaunošanas kritiskais laiks [h]
  },
};
