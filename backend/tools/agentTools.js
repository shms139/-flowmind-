'use strict';
/**
 * FlowMind AI Tool System
 * Each tool returns { action, payload, message }
 * The frontend interprets action to mutate canvas state.
 */

const { v4: uuidv4 } = require('uuid');

const VALID_NODE_TYPES = [
  'logNode','colorNode','httpNode','delayNode',
  'conditionNode','scheduleNode','aiAgentNode','transformNode',
];

const NODE_DEFAULTS = {
  logNode      : { text: 'Hello World!' },
  colorNode    : { color: '#6c63ff', colorName: 'Violet' },
  httpNode     : { url: 'https://api.example.com', method: 'GET' },
  delayNode    : { delayMs: 2000 },
  conditionNode: { operator: 'truthy', compareValue: '' },
  scheduleNode : { cron: '0 * * * *', label: 'Every hour' },
  aiAgentNode  : { prompt: 'Process this input' },
  transformNode: { operation: 'uppercase', input: '' },
};

// ── Tool implementations ──────────────────────────────────────────────────────

const tools = {

  createFlow: {
    description: 'Create a new empty automation flow',
    parameters : { name: 'string' },
    execute    : async ({ name = 'New Flow' }) => ({
      action : 'CREATE_FLOW',
      payload: { id: uuidv4(), name, nodes: [], edges: [], createdAt: new Date().toISOString() },
      message: `Created flow: "${name}"`,
    }),
  },

  deleteFlow: {
    description: 'Delete a flow by ID',
    parameters : { flowId: 'string' },
    execute    : async ({ flowId }) => ({
      action : 'DELETE_FLOW',
      payload: { flowId },
      message: `Deleted flow: ${flowId}`,
    }),
  },

  duplicateFlow: {
    description: 'Duplicate the current flow with a new name',
    parameters : { name: 'string' },
    execute    : async ({ name = 'Copy of Flow' }) => ({
      action : 'DUPLICATE_FLOW',
      payload: { name, newId: uuidv4() },
      message: `Duplicated flow as: "${name}"`,
    }),
  },

  addNode: {
    description: 'Add a node to the canvas',
    parameters : { type: 'string', label: 'string', data: 'object', x: 'number', y: 'number' },
    execute    : async ({ type = 'logNode', label, data = {}, x, y }) => {
      if (!VALID_NODE_TYPES.includes(type)) {
        throw new Error(`Unknown node type "${type}". Valid: ${VALID_NODE_TYPES.join(', ')}`);
      }
      const id = `node_${Date.now()}_${Math.random().toString(36).substr(2,5)}`;
      return {
        action : 'ADD_NODE',
        payload: {
          id,
          type,
          position: { x: x ?? Math.floor(Math.random() * 500 + 80), y: y ?? Math.floor(Math.random() * 300 + 80) },
          data    : { label: label || type, ...NODE_DEFAULTS[type], ...data },
        },
        message: `Added ${type}: "${label || type}" (id: ${id})`,
      };
    },
  },

  removeNode: {
    description: 'Remove a node from the canvas by id',
    parameters : { nodeId: 'string' },
    execute    : async ({ nodeId }) => ({
      action : 'REMOVE_NODE',
      payload: { nodeId },
      message: `Removed node: ${nodeId}`,
    }),
  },

  connectNodes: {
    description: 'Connect source node to target node with an edge',
    parameters : { sourceId: 'string', targetId: 'string' },
    execute    : async ({ sourceId, targetId }) => ({
      action : 'CONNECT_NODES',
      payload: { id: `edge_${Date.now()}`, source: sourceId, target: targetId, type: 'smoothstep' },
      message: `Connected ${sourceId} → ${targetId}`,
    }),
  },

  disconnectNodes: {
    description: 'Remove edge between two nodes',
    parameters : { sourceId: 'string', targetId: 'string' },
    execute    : async ({ sourceId, targetId }) => ({
      action : 'DISCONNECT_NODES',
      payload: { sourceId, targetId },
      message: `Disconnected ${sourceId} ↛ ${targetId}`,
    }),
  },

  runFlow: {
    description: 'Execute the current flow',
    parameters : { flowId: 'string' },
    execute    : async ({ flowId } = {}) => ({
      action : 'RUN_FLOW',
      payload: { flowId },
      message: 'Flow execution triggered',
    }),
  },

  saveFlow: {
    description: 'Save the current canvas state',
    parameters : { name: 'string' },
    execute    : async ({ name } = {}) => ({
      action : 'SAVE_FLOW',
      payload: { name },
      message: `Flow saved${name ? ': "' + name + '"' : ''}`,
    }),
  },

  getFlows: {
    description: 'Retrieve all saved flows',
    parameters : {},
    execute    : async () => ({
      action : 'GET_FLOWS',
      payload: {},
      message: 'Fetching all flows',
    }),
  },

  scheduleFlow: {
    description: 'Schedule the current flow with a cron expression',
    parameters : { cronExpression: 'string', label: 'string', flowId: 'string' },
    execute    : async ({ cronExpression = '0 * * * *', label = 'Scheduled Job', flowId } = {}) => ({
      action : 'SCHEDULE_FLOW',
      payload: { cronExpression, label, flowId },
      message: `Scheduled flow: "${label}" (${cronExpression})`,
    }),
  },

  suggestAutomation: {
    description: 'Return creative automation ideas',
    parameters : { topic: 'string' },
    execute    : async ({ topic = '' } = {}) => ({
      action : 'SUGGEST',
      payload: {
        suggestions: [
          'Schedule a log node to print "Hello" every morning at 8AM',
          'HTTP node → Transform (uppercase) → Log node pipeline',
          'Condition node: if API response ok → log success, else log error',
          'Delay node → HTTP node to implement retry logic',
          'AI Agent node to summarize fetched data and log result',
          'Chain multiple log nodes for sequential audit trail',
          'Schedule trigger → HTTP health-check → Condition → Alert log',
        ],
        topic,
      },
      message: 'Here are some automation ideas!',
    }),
  },
};

// ── Public API ────────────────────────────────────────────────────────────────

function getToolList() {
  return Object.entries(tools).map(([name, t]) => ({
    name,
    description: t.description,
    parameters : t.parameters,
  }));
}

async function executeTool(name, args = {}) {
  const tool = tools[name];
  if (!tool) throw new Error(`Unknown tool: "${name}". Available: ${Object.keys(tools).join(', ')}`);
  return tool.execute(args);
}

// Build system-prompt tool block
function buildToolDocs() {
  return Object.entries(tools)
    .map(([name, t]) => {
      const params = Object.entries(t.parameters)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
      return `- ${name}(${params}) — ${t.description}`;
    })
    .join('\n');
}

module.exports = { tools, getToolList, executeTool, buildToolDocs };
