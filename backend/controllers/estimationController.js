'use strict';
const fpaCalc   = require('../calculators/fpaCalculator');
const ucpCalc   = require('../calculators/ucpCalculator');
const pdfGen    = require('../pdf/reportGenerator');

const calcFPA = (req, res) => {
  try {
    const result = fpaCalc.calculate(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

const calcUCP = (req, res) => {
  try {
    const result = ucpCalc.calculate(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

const generateReport = async (req, res) => {
  const { projectName = 'Project', fpaData, ucpData, meta = {} } = req.body;
  try {
    const fpa = fpaData ? fpaCalc.calculate(fpaData) : null;
    const ucp = ucpData ? ucpCalc.calculate(ucpData) : null;

    if (!fpa && !ucp) return res.status(400).json({ error: 'Provide fpaData or ucpData (or both)' });

    const buffer = await pdfGen.generate({ projectName, fpa, ucp, meta });

    const filename = `${projectName.replace(/\s+/g, '_')}_Estimation_Report.pdf`;
    res.set({
      'Content-Type'       : 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length'     : buffer.length,
    });
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getMetadata = (_req, res) => {
  res.json({
    fpa: { gscNames: fpaCalc.GSC_NAMES, weights: fpaCalc.WEIGHTS },
    ucp: { tcfFactors: ucpCalc.TCF_FACTORS, ecfFactors: ucpCalc.ECF_FACTORS, actorWeights: ucpCalc.ACTOR_WEIGHTS, ucWeights: ucpCalc.UC_WEIGHTS },
  });
};

module.exports = { calcFPA, calcUCP, generateReport, getMetadata };
