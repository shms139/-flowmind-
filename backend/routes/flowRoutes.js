const r = require('express').Router();
const c = require('../controllers/flowController');
r.get('/',       c.getAllFlows);
r.get('/:id',    c.getFlow);
r.post('/',      c.createFlow);
r.put('/:id',    c.updateFlow);
r.delete('/:id', c.deleteFlow);
r.post('/:id/run', c.runFlow);
module.exports = r;
