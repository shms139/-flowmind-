'use strict';
/**
 * Function Point Analysis (FPA) Calculator
 * Based on IFPUG CPM 4.3.1 standard
 */

// ── Complexity weight tables ───────────────────────────────────────────────────

const WEIGHTS = {
  EI : { Low: 3, Average: 4, High: 6 },   // External Input
  EO : { Low: 4, Average: 5, High: 7 },   // External Output
  EQ : { Low: 3, Average: 4, High: 6 },   // External Inquiry
  ILF: { Low: 7, Average: 10, High: 15 }, // Internal Logical File
  EIF: { Low: 5, Average: 7, High: 10 },  // External Interface File
};

// Complexity matrices (rows = FTR/RET, cols = DET ranges)
const EI_MATRIX = {
  // FTR 0-1: Low if DET 1-4, Low if 5-15, Avg if 16+
  // FTR 2:   Low 1-4, Avg 5-15, High 16+
  // FTR 3+:  Avg 1-4, High 5-15, High 16+
  rows: [
    { maxFTR: 1, thresholds: [{ maxDET: 4, complexity: 'Low' }, { maxDET: 15, complexity: 'Low' },  { maxDET: Infinity, complexity: 'Average' }] },
    { maxFTR: 2, thresholds: [{ maxDET: 4, complexity: 'Low' }, { maxDET: 15, complexity: 'Average' },{ maxDET: Infinity, complexity: 'High' }] },
    { maxFTR: Infinity, thresholds: [{ maxDET: 4, complexity: 'Average' },{ maxDET: 15, complexity: 'High' },  { maxDET: Infinity, complexity: 'High' }] },
  ],
};

const EO_EQ_MATRIX = {
  rows: [
    { maxFTR: 0, thresholds: [{ maxDET: 5, complexity: 'Low' },{ maxDET: 19, complexity: 'Low' }, { maxDET: Infinity, complexity: 'Average' }] },
    { maxFTR: 1, thresholds: [{ maxDET: 5, complexity: 'Low' },{ maxDET: 19, complexity: 'Average' },{ maxDET: Infinity, complexity: 'High' }] },
    { maxFTR: Infinity, thresholds: [{ maxDET: 5, complexity: 'Average' },{ maxDET: 19, complexity: 'High' }, { maxDET: Infinity, complexity: 'High' }] },
  ],
};

const ILF_EIF_MATRIX = {
  // rows keyed by RET count
  rows: [
    { maxRET: 1, thresholds: [{ maxDET: 19, complexity: 'Low' },{ maxDET: 50, complexity: 'Low' }, { maxDET: Infinity, complexity: 'Average' }] },
    { maxRET: 5, thresholds: [{ maxDET: 19, complexity: 'Low' },{ maxDET: 50, complexity: 'Average' },{ maxDET: Infinity, complexity: 'High' }] },
    { maxRET: Infinity, thresholds: [{ maxDET: 19, complexity: 'Average' },{ maxDET: 50, complexity: 'High' }, { maxDET: Infinity, complexity: 'High' }] },
  ],
};

// 14 General System Characteristics (GSC) — scale 0–5 each
const GSC_NAMES = [
  'Data Communications',
  'Distributed Data Processing',
  'Performance',
  'Heavily Used Configuration',
  'Transaction Rate',
  'Online Data Entry',
  'End-User Efficiency',
  'Online Update',
  'Complex Processing',
  'Reusability',
  'Installation Ease',
  'Operational Ease',
  'Multiple Sites',
  'Facilitate Change',
];

// ── Complexity resolver ───────────────────────────────────────────────────────

function resolveComplexity(matrix, ftrOrRet, det) {
  for (const row of matrix.rows) {
    if (ftrOrRet <= row.maxFTR) {
      for (const thresh of row.thresholds) {
        if (det <= thresh.maxDET) return thresh.complexity;
      }
    }
  }
  return 'High';
}

// ── Calculate UFP for one function type group ─────────────────────────────────

function calcGroup(type, items) {
  const matrix = ['EI'].includes(type) ? EI_MATRIX
               : ['EO','EQ'].includes(type) ? EO_EQ_MATRIX
               : ILF_EIF_MATRIX;

  const primaryKey = ['ILF','EIF'].includes(type) ? 'ret' : 'ftr';
  const w = WEIGHTS[type];

  let totalFP  = 0;
  const detail = [];

  for (const item of items) {
    const ftrRet = Number(item[primaryKey] ?? item.ftr ?? item.ret ?? 1);
    const det    = Number(item.det ?? 1);
    const complexity = item.complexity || resolveComplexity(matrix, ftrRet, det);
    const weight     = w[complexity] || w.Average;
    const fp         = weight * (item.count || 1);
    totalFP += fp;
    detail.push({ ...item, complexity, weight, fp });
  }

  return { totalFP, detail };
}

// ── Main calculate function ───────────────────────────────────────────────────

function calculate(input) {
  const { ei = [], eo = [], eq = [], ilf = [], eif = [], gsc = [] } = input;

  const EI_result  = calcGroup('EI',  ei);
  const EO_result  = calcGroup('EO',  eo);
  const EQ_result  = calcGroup('EQ',  eq);
  const ILF_result = calcGroup('ILF', ilf);
  const EIF_result = calcGroup('EIF', eif);

  const UFP = EI_result.totalFP + EO_result.totalFP + EQ_result.totalFP
            + ILF_result.totalFP + EIF_result.totalFP;

  // Value Adjustment Factor
  const TDI = gsc.reduce((sum, val) => sum + Number(val || 0), 0); // Total Degree of Influence
  const VAF = 0.65 + 0.01 * TDI;

  const AFP = +(UFP * VAF).toFixed(2);

  // Effort estimation (industry average: 8 person-hours per FP)
  const effortHours  = +(AFP * 8).toFixed(1);
  const effortMonths = +(effortHours / 152).toFixed(2); // 152h/month

  return {
    summary: {
      UFP : +UFP.toFixed(2),
      TDI,
      VAF : +VAF.toFixed(4),
      AFP,
      effortHours,
      effortMonths,
    },
    breakdown: {
      EI : { count: ei.length,  totalFP: EI_result.totalFP,  items: EI_result.detail  },
      EO : { count: eo.length,  totalFP: EO_result.totalFP,  items: EO_result.detail  },
      EQ : { count: eq.length,  totalFP: EQ_result.totalFP,  items: EQ_result.detail  },
      ILF: { count: ilf.length, totalFP: ILF_result.totalFP, items: ILF_result.detail },
      EIF: { count: eif.length, totalFP: EIF_result.totalFP, items: EIF_result.detail },
    },
    gscDetail: gsc.map((val, i) => ({ name: GSC_NAMES[i] || `GSC-${i+1}`, value: val })),
    weights  : WEIGHTS,
    gscNames : GSC_NAMES,
  };
}

module.exports = { calculate, WEIGHTS, GSC_NAMES, resolveComplexity };
