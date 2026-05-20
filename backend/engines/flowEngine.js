'use strict';
/**
 * FlowMind Execution Engine
 * Kahn's Algorithm topological sort → sequential node execution
 * Passes outputs downstream through edges.
 */

// ── Node executors ────────────────────────────────────────────────────────────

const executors = {

  logNode: async (node, input) => {
    const text = node.data.text || input.output || 'Hello World!';
    const msg  = `[LOG] ${text}`;
    console.log(msg);
    return { output: text, logged: true, message: msg, ts: new Date().toISOString() };
  },

  colorNode: async (node) => {
    const color = node.data.color     || '#6c63ff';
    const name  = node.data.colorName || 'Violet';
    const rgb   = hexToRgb(color);
    return { output: color, color, name, rgb, ts: new Date().toISOString() };
  },

  httpNode: async (node, input) => {
    const url    = node.data.url    || 'https://httpbin.org/get';
    const method = (node.data.method || 'GET').toUpperCase();
    const body   = node.data.body   || input.output || undefined;
    // Real HTTP disabled in demo env — returns simulated response
    const simulated = {
      url, method,
      status: 200,
      data  : { ok: true, received: body, ts: new Date().toISOString() },
    };
    return { output: simulated.data, ...simulated };
  },

  delayNode: async (node) => {
    const ms = (node.data.delayMs || node.data.delaySeconds * 1000 || 1000);
    await new Promise(r => setTimeout(r, Math.min(ms, 5000))); // cap 5 s in engine
    return { output: `Delayed ${ms}ms`, ms, ts: new Date().toISOString() };
  },

  conditionNode: async (node, input) => {
    const value   = input.output ?? node.data.value ?? '';
    const op      = node.data.operator || 'truthy';
    const compare = node.data.compareValue ?? '';
    let passed = false;
    switch (op) {
      case 'truthy'      : passed = Boolean(value); break;
      case 'equals'      : passed = String(value) === String(compare); break;
      case 'notEquals'   : passed = String(value) !== String(compare); break;
      case 'contains'    : passed = String(value).includes(String(compare)); break;
      case 'greaterThan' : passed = Number(value)  > Number(compare); break;
      case 'lessThan'    : passed = Number(value)  < Number(compare); break;
      default            : passed = Boolean(value);
    }
    return { output: passed, passed, branch: passed ? 'true' : 'false', op, value, compare };
  },

  scheduleNode: async (node) => {
    return {
      output   : node.data.cron || '0 * * * *',
      cron     : node.data.cron || '0 * * * *',
      label    : node.data.label || 'Scheduled',
      triggered: true,
      ts       : new Date().toISOString(),
    };
  },

  aiAgentNode: async (node, input) => {
    const prompt = node.data.prompt || String(input.output || 'Process this');
    // Returns simulated output (real call would hit agentService)
    return {
      output  : `AI processed: "${prompt}"`,
      prompt,
      response: `AI processed: "${prompt}"`,
      ts      : new Date().toISOString(),
    };
  },

  transformNode: async (node, input) => {
    const raw = String(input.output ?? node.data.input ?? '');
    const op  = node.data.operation || 'uppercase';
    let result = raw;
    switch (op) {
      case 'uppercase': result = raw.toUpperCase(); break;
      case 'lowercase': result = raw.toLowerCase(); break;
      case 'reverse'  : result = raw.split('').reverse().join(''); break;
      case 'length'   : result = raw.length; break;
      case 'trim'     : result = raw.trim(); break;
      case 'json'     : try { result = JSON.parse(raw); } catch { result = raw; } break;
    }
    return { output: result, operation: op, input: raw };
  },
};

// ── Graph builder ─────────────────────────────────────────────────────────────

function buildGraph(nodes, edges) {
  const nodeMap  = {};
  const inDegree = {};
  const adj      = {};

  nodes.forEach(n => {
    nodeMap[n.id]  = n;
    inDegree[n.id] = 0;
    adj[n.id]      = [];
  });

  edges.forEach(e => {
    if (nodeMap[e.source] && nodeMap[e.target]) {
      adj[e.source].push(e.target);
      inDegree[e.target]++;
    }
  });

  return { nodeMap, inDegree, adj };
}

// ── Kahn's topological sort ───────────────────────────────────────────────────

function topoSort(nodeMap, inDegree, adj) {
  const queue   = Object.keys(nodeMap).filter(id => inDegree[id] === 0);
  const order   = [];
  const visited = new Set();

  while (queue.length) {
    const id = queue.shift();
    if (visited.has(id)) continue;
    visited.add(id);
    order.push(id);
    (adj[id] || []).forEach(nb => {
      if (--inDegree[nb] === 0) queue.push(nb);
    });
  }

  if (order.length !== Object.keys(nodeMap).length) {
    throw new Error('Cycle detected in flow graph — cannot execute.');
  }

  return order;
}

// ── Main execute ──────────────────────────────────────────────────────────────

async function execute(flow) {
  const { nodes = [], edges = [] } = flow;
  if (!nodes.length) return { outputs: {}, logs: [], executionOrder: [], message: 'No nodes' };

  const { nodeMap, inDegree, adj } = buildGraph(nodes, edges);
  const order   = topoSort(nodeMap, inDegree, adj);
  const outputs = {};
  const logs    = [];

  for (const id of order) {
    const node    = nodeMap[id];
    const nodeType = node.type;
    const executor = executors[nodeType] || executors.logNode;

    // Gather upstream outputs
    const upstream = edges
      .filter(e => e.target === id && outputs[e.source])
      .map(e => outputs[e.source]);
    const mergedInput = upstream.reduce((acc, o) => ({ ...acc, ...o }), {});

    const t0 = Date.now();
    try {
      const out = await executor(node, mergedInput);
      outputs[id] = out;
      logs.push({
        nodeId  : id,
        nodeType,
        label   : node.data?.label || nodeType,
        status  : 'success',
        output  : out,
        duration: Date.now() - t0,
      });
    } catch (err) {
      const errOut = { error: err.message, output: null };
      outputs[id] = errOut;
      logs.push({
        nodeId  : id,
        nodeType,
        label   : node.data?.label || nodeType,
        status  : 'error',
        error   : err.message,
        duration: Date.now() - t0,
      });
    }
  }

  return { outputs, logs, executionOrder: order };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r
    ? { r: parseInt(r[1], 16), g: parseInt(r[2], 16), b: parseInt(r[3], 16) }
    : null;
}

module.exports = { execute, buildGraph, topoSort };
