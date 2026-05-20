/**
 * Client-side FPA helper — mirrors backend calculator.
 * Used by EstimationWizard to show live previews before hitting /api/estimation/fpa
 */

export const WEIGHTS = {
  EI : { Low:3, Average:4, High:6 },
  EO : { Low:4, Average:5, High:7 },
  EQ : { Low:3, Average:4, High:6 },
  ILF: { Low:7, Average:10, High:15 },
  EIF: { Low:5, Average:7,  High:10 },
};

export const GSC_NAMES = [
  'Data Communications','Distributed Data Processing','Performance',
  'Heavily Used Configuration','Transaction Rate','Online Data Entry',
  'End-User Efficiency','Online Update','Complex Processing','Reusability',
  'Installation Ease','Operational Ease','Multiple Sites','Facilitate Change',
];

export function calcUFP(items, type) {
  const w = WEIGHTS[type];
  return items.reduce((sum, item) => {
    const weight = w[item.complexity] || w.Average;
    return sum + weight * (item.count || 1);
  }, 0);
}

export function calcVAF(gscValues) {
  const TDI = gscValues.reduce((s, v) => s + Number(v || 0), 0);
  return { TDI, VAF: +(0.65 + 0.01 * TDI).toFixed(4) };
}

export function calcAFP(UFP, VAF) {
  return +(UFP * VAF).toFixed(2);
}

export function calcEffort(AFP) {
  const hours  = +(AFP * 8).toFixed(1);
  const months = +(hours / 152).toFixed(2);
  const days   = +(hours / 8).toFixed(1);
  return { hours, months, days };
}

export const COMPLEXITY_GUIDE = {
  EI : { Simple:'1-2 FTR, 1-4 DET', Average:'1-2 FTR, 5-15 DET', Complex:'3+ FTR or 16+ DET' },
  EO : { Simple:'0-1 FTR, 1-5 DET',  Average:'1 FTR, 6-19 DET',   Complex:'2+ FTR or 20+ DET' },
  EQ : { Simple:'0-1 FTR, 1-5 DET',  Average:'1 FTR, 6-19 DET',   Complex:'2+ FTR or 20+ DET' },
  ILF: { Simple:'1 RET, 1-19 DET',   Average:'2-5 RET, 1-50 DET', Complex:'6+ RET or 51+ DET' },
  EIF: { Simple:'1 RET, 1-19 DET',   Average:'2-5 RET, 1-50 DET', Complex:'6+ RET or 51+ DET' },
};
