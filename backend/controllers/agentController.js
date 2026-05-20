'use strict';
const agentService = require('../services/agentService');
const { getToolList } = require('../tools/agentTools');

const chat = async (req, res) => {
  const { message, context = {}, history = [] } = req.body;
  if (!message?.trim()) return res.status(400).json({ error: 'message required' });
  try {
    const response = await agentService.processMessage(message.trim(), context, history);
    res.json(response);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getTools = (_req, res) => {
  res.json({
    count   : getToolList().length,
    model   : process.env.OPENROUTER_MODEL || 'mistralai/mistral-7b-instruct:free',
    provider: 'OpenRouter',
    tools   : getToolList(),
  });
};

module.exports = { chat, getTools };
