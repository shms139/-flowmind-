'use strict';
const svc = require('../services/schedulerService');

const getSchedules    = (_req, res) => res.json(svc.getAllSchedules());
const createSchedule  = (req, res) => {
  const { flowId, flowName, cronExpression, label } = req.body;
  if (!flowId || !cronExpression) return res.status(400).json({ error: 'flowId and cronExpression required' });
  try { res.status(201).json(svc.createSchedule({ flowId, flowName, cronExpression, label })); }
  catch (err) { res.status(400).json({ error: err.message }); }
};
const deleteSchedule  = (req, res) => {
  const ok = svc.deleteSchedule(req.params.id);
  ok ? res.json({ message: 'Deleted' }) : res.status(404).json({ error: 'Not found' });
};
const toggleSchedule  = (req, res) => {
  const rec = svc.toggleSchedule(req.params.id);
  rec ? res.json(rec) : res.status(404).json({ error: 'Not found' });
};

module.exports = { getSchedules, createSchedule, deleteSchedule, toggleSchedule };
