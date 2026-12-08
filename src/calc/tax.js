/* Likmes: Dabas resursu nodokļa likuma 4. pielikums (redakcija 15.07.2026.), no 2023. g.: CO₂ 15; PM 135; SO₂+NOx 160; CO 7,83 EUR/t.
   Emisijas faktori NOx/CO/SOx (g/GJ): EMEP/EEA 2023 – izvēlas automātiski pēc kurināmā veida un katla jaudas (MW).
   CO₂ faktori (tCO₂/MWh): dīzelis 0,267, dabasgāze 0,202, akmeņogles 0,341, brūnogles 0,364, mazuts 0,279 (IPCC). PM: bāzes aprēķina faktori (biomasa 406, dīzelis 14 mg/MJ). */
export const DRN = {
  rate: 15,
  pm: 135,
  nox: 160,
  co: 7.83,
  dizCO2: 0.267,
  pmBio: 406,
  pmDiz: 14,
  // joslas: {max: MW augšējā robeža, n: NOx, c: CO, s: SOx}, g/GJ
  bio: [
    { max: 0.05, n: 80, c: 4000, s: 11 },
    { max: 1, n: 91, c: 435, s: 11 },
    { max: 50, n: 210, c: 300, s: 11 },
    { max: 1e9, n: 81, c: 90, s: 10.8 },
  ],
  diz: [
    { max: 0.05, n: 69, c: 3.7, s: 79 },
    { max: 50, n: 100, c: 40, s: 140 },
    { max: 1e9, n: 65, c: 16.2, s: 46.5 },
  ],
  oth: {
    gas: {
      name: 'Dabasgāze',
      co2: 0.202,
      b: [
        { max: 0.05, n: 42, c: 22, s: 0.3 },
        { max: 1, n: 73, c: 24, s: 1.4 },
        { max: 50, n: 40, c: 30, s: 0.3 },
        { max: 1e9, n: 89, c: 39, s: 0.244 },
      ],
    },
    coal: {
      name: 'Akmeņogles',
      co2: 0.341,
      b: [
        { max: 1, n: 160, c: 2000, s: 900 },
        { max: 50, n: 180, c: 200, s: 900 },
        { max: 1e9, n: 209, c: 8.7, s: 820 },
      ],
    },
    lig: { name: 'Brūnogles', co2: 0.364, b: [{ max: 1e9, n: 247, c: 8.7, s: 1680 }] },
    oil: {
      name: 'Mazuts',
      co2: 0.279,
      b: [
        { max: 50, n: 100, c: 40, s: 140 },
        { max: 1e9, n: 142, c: 15.1, s: 495 },
      ],
    },
  },
};
export function drnBand(bands, mw) {
  return bands.find((b) => mw <= b.max) || bands[bands.length - 1];
}

// Dabas resursu nodoklis gadā, EUR. Patēriņi MWh, katlu jaudas MW; gas – dabasgāze (MWh); otherKind – DRN.oth atslēga vai ''.
// ets: iekārta ir ES emisijas kvotu tirdzniecības sistēmā, CO₂ nodoklis nav jāmaksā.
export function resourceTax({
  biomass,
  diesel,
  gas = 0,
  other = 0,
  otherKind = '',
  mwBio,
  mwDiesel,
  mwGas,
  mwOther,
  ets = false,
}) {
  const tonnes = (gPerGJ, mwh) => (mwh * 3.6 * gPerGJ) / 1e6; // g/GJ × GJ → t
  const bB = drnBand(DRN.bio, mwBio),
    bD = drnBand(DRN.diz, mwDiesel);
  const o = otherKind ? DRN.oth[otherKind] : null,
    bO = o ? drnBand(o.b, mwOther) : null;
  const g = DRN.oth.gas,
    bG = drnBand(g.b, mwGas);
  const co2 = ets ? 0 : diesel * DRN.dizCO2 + gas * g.co2 + (o ? other * o.co2 : 0);
  const nox =
    tonnes(bB.n + bB.s, biomass) +
    tonnes(bD.n + bD.s, diesel) +
    tonnes(bG.n + bG.s, gas) +
    (bO ? tonnes(bO.n + bO.s, other) : 0);
  const co = tonnes(bB.c, biomass) + tonnes(bD.c, diesel) + tonnes(bG.c, gas) + (bO ? tonnes(bO.c, other) : 0);
  const pm = ((biomass * DRN.pmBio + diesel * DRN.pmDiz) * 3600) / 1e9;
  return Math.round(co2 * DRN.rate + pm * DRN.pm + nox * DRN.nox + co * DRN.co);
}
