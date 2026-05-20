'use strict';
const { v4: uuidv4 } = require('uuid');
const flowEngine = require('../engines/flowEngine');

// In-memory store (swap with DB in production)
const flows = {};

const getAllFlows = (_req, res) => res.json(Object.values(flows));

const getFlow = (req, res) => {
  const flow = flows[req.params.id];
  if (!flow) return res.status(404).json({ error: 'Flow not found' });
  res.json(flow);
};

const createFlow = (req, res) => {
  const { name = 'Untitled Flow', nodes = [], edges = [] } = req.body;
  const flow = { id: uuidv4(), name, nodes, edges, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  flows[flow.id] = flow;
  res.status(201).json(flow);
};

const updateFlow = (req, res) => {
  const flow = flows[req.params.id];
  if (!flow) return res.status(404).json({ error: 'Flow not found' });
  const { name, nodes, edges } = req.body;
  if (name  !== undefined) flow.name  = name;
  if (nodes !== undefined) flow.nodes = nodes;
  if (edges !== undefined) flow.edges = edges;
  flow.updatedAt = new Date().toISOString();
  res.json(flow);
};

const deleteFlow = (req, res) => {
  if (!flows[req.params.id]) return res.status(404).json({ error: 'Flow not found' });
  delete flows[req.params.id];
  res.json({ message: 'Deleted' });
};

const runFlow = async (req, res) => {
  const flow = flows[req.params.id];
  if (!flow) return res.status(404).json({ error: 'Flow not found' });
  try {
    const result = await flowEngine.execute(flow);
    res.json({ success: true, result, executedAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// Expose in-memory store so agentService can query it
const getFlowsMap = () => flows;

module.exports = { getAllFlows, getFlow, createFlow, updateFlow, deleteFlow, runFlow, getFlowsMap };
