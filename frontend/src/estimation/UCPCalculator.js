/**
 * Client-side UCP helper — mirrors backend calculator.
 */

export const ACTOR_WEIGHTS = { Simple:1, Average:2, Complex:3 };
export const UC_WEIGHTS    = { Simple:5, Average:10, Complex:15 };

export const TCF_FACTORS = [
  { id:'T1',  name:'Distributed System',           weight:2   },
  { id:'T2',  name:'Response Time / Performance',  weight:1   },
  { id:'T3',  name:'End-User Efficiency',          weight:1   },
  { id:'T4',  name:'Complex Internal Processing',  weight:1   },
  { id:'T5',  name:'Reusable Code',               weight:1   },
  { id:'T6',  name:'Easy to Install',             weight:0.5 },
  { id:'T7',  name:'Easy to Use',                 weight:0.5 },
  { id:'T8',  name:'Portable',                    weight:2   },
  { id:'T9',  name:'Easy to Change',              weight:1   },
  { id:'T10', name:'Concurrent Users',            weight:1   },
  { id:'T11', name:'Special Security Features',   weight:1   },
  { id:'T12', name:'Direct Access for 3rd Parties',weight:1  },
  { id:'T13', name:'Special User Training',       weight:1   },
];

export const ECF_FACTORS = [
  { id:'E1', name:'Familiarity with Project',      weight:1.5 },
  { id:'E2', name:'Application Experience',        weight:0.5 },
  { id:'E3', name:'OO Experience',                 weight:1   },
  { id:'E4', name:'Lead Analyst Capability',       weight:0.5 },
  { id:'E5', name:'Motivation',                    weight:1   },
  { id:'E6', name:'Stable Requirements',           weight:2   },
  { id:'E7', name:'Part-time Workers',             weight:-1  },
  { id:'E8', name:'Difficult Programming Language',weight:-1  },
];

export function classifyUC(transactions) {
  const t = Number(transactions);
  if (t <= 3) return 'Simple';
  if (t <= 7) return 'Average';
  return 'Complex';
}

export function calcUAW(actors) {
  return actors.reduce((s, a) => s + (ACTOR_WEIGHTS[a.complexity] || 2), 0);
}

export function calcUUCW(useCases) {
  return useCases.reduce((s, uc) => {
    const c = uc.complexity || classifyUC(uc.transactions);
    return s + (UC_WEIGHTS[c] || 10);
  }, 0);
}

export function calcTCF(values) {
  const TFactor = TCF_FACTORS.reduce((s, f, i) => s + f.weight * Number(values[i] || 0), 0);
  return { TFactor: +TFactor.toFixed(3), TCF: +(0.6 + 0.01 * TFactor).toFixed(4) };
}

export function calcECF(values) {
  const EFactor = ECF_FACTORS.reduce((s, f, i) => s + f.weight * Number(values[i] || 0), 0);
  return { EFactor: +EFactor.toFixed(3), ECF: +(1.4 + -0.03 * EFactor).toFixed(4) };
}

export function calcUCP(UAW, UUCW, TCF, ECF) {
  return +((UAW + UUCW) * TCF * ECF).toFixed(2);
}

export function calcEffort(UCP, productivity = 'medium') {
  const rates = { high:20, medium:28, low:36 };
  const rate   = rates[productivity] || 28;
  const hours  = +(UCP * rate).toFixed(1);
  return { hours, days: +(hours/8).toFixed(1), months: +(hours/152).toFixed(2), rate };
}
