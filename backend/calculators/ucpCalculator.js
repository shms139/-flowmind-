'use strict';
/**
 * Use Case Points (UCP) Calculator
 * Based on Karner (1993) + Schneider & Winters enhancements
 */

// ── Actor weights ─────────────────────────────────────────────────────────────
const ACTOR_WEIGHTS = { Simple: 1, Average: 2, Complex: 3 };
// Simple  = Another system with defined API
// Average = Another system with standard protocol (TCP/IP, FTP)
// Complex = Human actor using GUI

// ── Use Case weights ──────────────────────────────────────────────────────────
const UC_WEIGHTS = { Simple: 5, Average: 10, Complex: 15 };
// Simple  = ≤ 3 transactions
// Average = 4–7 transactions
// Complex = > 7 transactions

// ── Technical Complexity Factors (TCF) — 13 factors ─────────────────────────
const TCF_FACTORS = [
  { id: 'T1',  name: 'Distributed System',        weight: 2  },
  { id: 'T2',  name: 'Response Time / Performance',weight: 1  },
  { id: 'T3',  name: 'End-User Efficiency',        weight: 1  },
  { id: 'T4',  name: 'Complex Internal Processing',weight: 1  },
  { id: 'T5',  name: 'Reusable Code',              weight: 1  },
  { id: 'T6',  name: 'Easy to Install',            weight: 0.5},
  { id: 'T7',  name: 'Easy to Use',                weight: 0.5},
  { id: 'T8',  name: 'Portable',                   weight: 2  },
  { id: 'T9',  name: 'Easy to Change',             weight: 1  },
  { id: 'T10', name: 'Concurrent Users',           weight: 1  },
  { id: 'T11', name: 'Special Security Features',  weight: 1  },
  { id: 'T12', name: 'Direct Access for 3rd Parties', weight: 1 },
  { id: 'T13', name: 'Special User Training',      weight: 1  },
];

// ── Environmental Complexity Factors (ECF) — 8 factors ───────────────────────
const ECF_FACTORS = [
  { id: 'E1', name: 'Familiarity with Project',      weight: 1.5 },
  { id: 'E2', name: 'Application Experience',        weight: 0.5 },
  { id: 'E3', name: 'OO Experience',                 weight: 1   },
  { id: 'E4', name: 'Lead Analyst Capability',       weight: 0.5 },
  { id: 'E5', name: 'Motivation',                    weight: 1   },
  { id: 'E6', name: 'Stable Requirements',           weight: 2   },
  { id: 'E7', name: 'Part-time Workers',             weight: -1  },
  { id: 'E8', name: 'Difficult Programming Language',weight: -1  },
];

// Productivity rates (person-hours per UCP)
const PRODUCTIVITY = {
  high  : 20,  // ECF sum < 3 irrelevant + TCF 0-3
  medium: 28,
  low   : 36,
};

// ── Main calculate ────────────────────────────────────────────────────────────

function calculate(input) {
  const {
    actors   = [],  // [{ name, complexity }]
    useCases = [],  // [{ name, complexity, transactions }]
    tcf      = [],  // 13 values 0–5
    ecf      = [],  // 8  values 0–5
    projectName = 'Project',
  } = input;

  // ── UAW (Unadjusted Actor Weight) ────────────────────────────────────────
  const actorDetail = actors.map(a => {
    const complexity = a.complexity || classifyActor(a);
    const weight     = ACTOR_WEIGHTS[complexity] || 2;
    return { ...a, complexity, weight };
  });
  const UAW = actorDetail.reduce((s, a) => s + a.weight, 0);

  // ── UUCW (Unadjusted Use Case Weight) ───────────────────────────────────
  const ucDetail = useCases.map(uc => {
    const transactions = Number(uc.transactions || 0);
    const complexity   = uc.complexity || classifyUC(transactions);
    const weight       = UC_WEIGHTS[complexity] || 10;
    return { ...uc, transactions, complexity, weight };
  });
  const UUCW = ucDetail.reduce((s, uc) => s + uc.weight, 0);

  const UUCP = UAW + UUCW;

  // ── TCF ──────────────────────────────────────────────────────────────────
  const tcfDetail = TCF_FACTORS.map((f, i) => {
    const value        = Number(tcf[i] ?? 0);
    const contribution = +(f.weight * value).toFixed(3);
    return { ...f, value, contribution };
  });
  const TFactor = tcfDetail.reduce((s, f) => s + f.contribution, 0);
  const TCF     = +(0.6 + 0.01 * TFactor).toFixed(4);

  // ── ECF ──────────────────────────────────────────────────────────────────
  const ecfDetail = ECF_FACTORS.map((f, i) => {
    const value        = Number(ecf[i] ?? 0);
    const contribution = +(f.weight * value).toFixed(3);
    return { ...f, value, contribution };
  });
  const EFactor = ecfDetail.reduce((s, f) => s + f.contribution, 0);
  const ECF_val = +(1.4 + -0.03 * EFactor).toFixed(4);

  // ── UCP ──────────────────────────────────────────────────────────────────
  const UCP = +(UUCP * TCF * ECF_val).toFixed(2);

  // ── Productivity classification ───────────────────────────────────────────
  const irrelevantE  = ecfDetail.filter(e => ['E1','E2','E3','E4'].includes(e.id) && e.value <= 1).length;
  const irrelevantT  = tcfDetail.filter(t => ['T1','T2','T3','T4','T5'].includes(t.id) && t.value >= 4).length;
  let productivity   = 'medium';
  if (irrelevantE < 2 && irrelevantT < 3) productivity = 'high';
  if (irrelevantE >= 4 || irrelevantT >= 5) productivity = 'low';
  const rateHrsPerUCP = PRODUCTIVITY[productivity];

  const effortHours  = +(UCP * rateHrsPerUCP).toFixed(1);
  const effortMonths = +(effortHours / 152).toFixed(2);
  const effortDays   = +(effortHours / 8).toFixed(1);

  return {
    summary: { UAW, UUCW, UUCP, TFactor: +TFactor.toFixed(3), TCF, EFactor: +EFactor.toFixed(3), ECF: ECF_val, UCP, productivity, rateHrsPerUCP, effortHours, effortMonths, effortDays },
    actors  : actorDetail,
    useCases: ucDetail,
    tcf     : tcfDetail,
    ecf     : ecfDetail,
    constants: { ACTOR_WEIGHTS, UC_WEIGHTS, TCF_FACTORS, ECF_FACTORS },
  };
}

function classifyActor(a) {
  const t = (a.type || a.name || '').toLowerCase();
  if (t.includes('api') || t.includes('system')) return 'Simple';
  if (t.includes('protocol') || t.includes('service')) return 'Average';
  return 'Complex';
}

function classifyUC(transactions) {
  if (transactions <= 3) return 'Simple';
  if (transactions <= 7) return 'Average';
  return 'Complex';
}

module.exports = { calculate, TCF_FACTORS, ECF_FACTORS, ACTOR_WEIGHTS, UC_WEIGHTS };
