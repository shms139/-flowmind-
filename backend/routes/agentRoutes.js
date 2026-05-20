const r = require('express').Router();
const c = require('../controllers/agentController');
r.post('/chat', c.chat);
r.get('/tools', c.getTools);
module.exports = r;
