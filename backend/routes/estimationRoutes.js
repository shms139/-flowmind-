const r = require('express').Router();
const c = require('../controllers/estimationController');
r.post('/fpa',    c.calcFPA);
r.post('/ucp',    c.calcUCP);
r.post('/report', c.generateReport);
r.get('/meta',    c.getMetadata);
module.exports = r;
