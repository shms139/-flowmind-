const r = require('express').Router();
const c = require('../controllers/scheduleController');
r.get('/',              c.getSchedules);
r.post('/',             c.createSchedule);
r.delete('/:id',        c.deleteSchedule);
r.patch('/:id/toggle',  c.toggleSchedule);
module.exports = r;
