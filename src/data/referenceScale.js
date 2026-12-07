// Atsauces skala viena gada noturības indeksam (1. modulis): [mazākā, lielākā vērtība].
// Provizoriski pieņēmumi Latvijas CSA; nav ņemti no viena uzņēmuma datiem. Mainiet vērtības šeit.
export const REFERENCE_SCALE = {
  S1: [0, 5], // MWh/iedz.
  S2: [0.05, 0.25], // MWh/m²
  S3: [2.4, 9.6], // 1 MWh tarifs pret mājsaimniecības mēneša ienākumiem, %; tarifi 56–145 EUR/MWh (2026. gada marts)
  E1: [-30, 30], // EUR/MWh
  E2: [10, 150], // EUR/MWh
  E3: [10, 60], // EUR/MWh
  E4: [0, 1], // EUR/MWh
  T1: [5, 30], // %; Latvijā vidēji 11,7 %
  T2: [70, 100], // %
  T3: [1000, 4000], // h/gadā
  T4: [40, 100], // %
  T5: [0, 1.1], // ln(3) – trīs vienādi siltuma avoti
  Env1: [0, 220], // kgCO2/MWh; augšējā robeža – dabasgāzes katls
  Env2: [0, 2], // kgPM/MWh
  Env3: [0, 100], // %
};
