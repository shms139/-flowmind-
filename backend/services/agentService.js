'use strict';
const axios = require('axios');
const { buildToolDocs, executeTool } = require('../tools/agentTools');

const API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL   = () => process.env.OPENROUTER_MODEL || 'mistralai/mistral-7b-instruct:free';
const KEY     = () => process.env.OPENROUTER_API_KEY || '';

// ── System prompt ─────────────────────────────────────────────────────────────

function buildSystemPrompt(context = {}) {
  const { currentFlow, allFlows = [] } = context;
  return `You are FlowMind AI — an intelligent automation agent inside a visual workflow builder (like n8n/Zapier).
You answer questions naturally AND can perform actions on the canvas using tools.

CURRENT CONTEXT:
- Flow: ${currentFlow ? `"${currentFlow.name}" (id: ${currentFlow.id}, nodes: ${currentFlow.nodes?.length || 0})` : 'None selected'}
- Saved flows: ${allFlows.length}

AVAILABLE TOOLS:
${buildToolDocs()}

RESPONSE FORMAT — always output ONLY valid JSON, no markdown fences, no extra text:
{
  "message": "natural language reply to user",
  "actions": [
    { "tool": "toolName", "args": { ... } }
  ]
}

POSITIONING RULES:
- Chain nodes left→right: x increases by 260 each step, y stays ~160
- First node: x:80, y:160

BEHAVIOR RULES:
1. For greetings/questions → message with explanation, actions: []
2. For "create automation X" → emit ALL addNode + connectNodes in one response
3. For scheduling → use scheduleFlow with correct cron
4. For "suggest" → call suggestAutomation
5. For "run flow" / "execute" → call runFlow
6. ALWAYS respond in JSON. No exceptions.

CRON CHEATSHEET:
- every minute   : "* * * * *"
- every hour     : "0 * * * *"
- every day 8AM  : "0 8 * * *"
- every Monday   : "0 9 * * 1"
- every 30 min   : "*/30 * * * *"

EXAMPLES:

User: "hi"
{"message":"Hi! I'm FlowMind AI. I can build automations, add nodes, run flows, and schedule tasks. What would you like to create?","actions":[]}

User: "create automation that logs hello world every hour"
{"message":"Building a scheduled Hello World automation with a Schedule Trigger → Log Node pipeline!","actions":[{"tool":"addNode","args":{"type":"scheduleNode","label":"Every Hour","data":{"cron":"0 * * * *","label":"Every hour"},"x":80,"y":160}},{"tool":"addNode","args":{"type":"logNode","label":"Hello Logger","data":{"text":"Hello World!"},"x":340,"y":160}},{"tool":"connectNodes","args":{"sourceId":"scheduleNode","targetId":"logNode"}}]}

User: "add an http node connected to a log node"
{"message":"Adding an HTTP node and a Log node, then connecting them!","actions":[{"tool":"addNode","args":{"type":"httpNode","label":"HTTP Request","data":{"url":"https://api.example.com","method":"GET"},"x":80,"y":160}},{"tool":"addNode","args":{"type":"logNode","label":"Response Logger","data":{"text":"Logging HTTP response"},"x":340,"y":160}},{"tool":"connectNodes","args":{"sourceId":"httpNode","targetId":"logNode"}}]}`;
}

// ── OpenRouter call ───────────────────────────────────────────────────────────

async function callLLM(messages) {
  const res = await axios.post(
    API_URL,
    { model: MODEL(), max_tokens: 1200, temperature: 0.2, messages },
    {
      headers: {
        'Content-Type' : 'application/json',
        'Authorization': `Bearer ${KEY()}`,
        'HTTP-Referer' : 'http://localhost:3000',
        'X-Title'      : 'FlowMind AI',
      },
      timeout: 30000,
    }
  );
  return res.data.choices?.[0]?.message?.content || '';
}

// ── Response parser ───────────────────────────────────────────────────────────

function parseResponse(raw) {
  try {
    const cleaned = raw.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    const match   = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('No JSON');
    const { message = '', actions = [] } = JSON.parse(match[0]);
    return { message: message || 'Done!', actions: Array.isArray(actions) ? actions : [] };
  } catch {
    return { message: raw || 'Done!', actions: [] };
  }
}

// ── Intent fallback (no key) ──────────────────────────────────────────────────

function localFallback(message) {
  const l = message.toLowerCase();
  const actions = [];
  let reply = '';

  if (l.includes('log') || l.includes('hello') || l.includes('print')) {
    const m = message.match(/(?:log|print|text|message)\s+["']?([^"'\n]+)/i);
    const text = m ? m[1].trim() : 'Hello World!';
    actions.push({ tool: 'addNode', args: { type: 'logNode', label: 'Log Node', data: { text }, x: 200, y: 160 } });
    reply = `Adding a Log Node: "${text}"`;
  }
  if (l.includes('http') || l.includes('api') || l.includes('request')) {
    actions.push({ tool: 'addNode', args: { type: 'httpNode', label: 'HTTP Node', data: { url: 'https://api.example.com', method: 'GET' }, x: 80, y: 160 } });
    reply = reply || 'Adding HTTP Node';
  }
  if (l.includes('color')) {
    actions.push({ tool: 'addNode', args: { type: 'colorNode', label: 'Color Node', data: { color: '#6c63ff', colorName: 'Violet' }, x: 200, y: 160 } });
    reply = reply || 'Adding Color Node';
  }
  if (l.includes('delay') || l.includes('wait')) {
    actions.push({ tool: 'addNode', args: { type: 'delayNode', label: 'Delay', data: { delayMs: 2000 }, x: 200, y: 160 } });
    reply = reply || 'Adding Delay Node (2s)';
  }
  if (l.includes('condition') || l.includes('if ')) {
    actions.push({ tool: 'addNode', args: { type: 'conditionNode', label: 'Condition', data: { operator: 'truthy' }, x: 200, y: 160 } });
    reply = reply || 'Adding Condition Node';
  }
  if (l.includes('schedule') || l.includes('every hour') || l.includes('cron')) {
    const cron  = l.includes('minute') ? '* * * * *' : l.includes('day') ? '0 8 * * *' : '0 * * * *';
    const label = l.includes('minute') ? 'Every minute' : l.includes('day') ? 'Every day 8AM' : 'Every hour';
    if (l.includes('add') || l.includes('trigger') || l.includes('node')) {
      actions.push({ tool: 'addNode', args: { type: 'scheduleNode', label, data: { cron, label }, x: 80, y: 160 } });
      reply = reply || `Adding Schedule Trigger: ${label}`;
    } else {
      actions.push({ tool: 'scheduleFlow', args: { cronExpression: cron, label } });
      reply = reply || `Scheduling flow: ${label}`;
    }
  }
  if (l.includes('run') || l.includes('execute')) {
    actions.push({ tool: 'runFlow', args: {} });
    reply = reply || 'Running the flow!';
  }
  if (l.includes('save')) {
    actions.push({ tool: 'saveFlow', args: {} });
    reply = reply || 'Saving the flow!';
  }
  if (l.includes('duplicate') || l.includes('copy')) {
    actions.push({ tool: 'duplicateFlow', args: { name: 'Copy of Flow' } });
    reply = reply || 'Duplicating the flow!';
  }
  if (l.includes('suggest') || l.includes('idea')) {
    actions.push({ tool: 'suggestAutomation', args: { topic: message } });
    reply = 'Here are some automation ideas!';
  }
  if (l.includes('show') || l.includes('list') || l.includes('flows')) {
    actions.push({ tool: 'getFlows', args: {} });
    reply = 'Fetching all flows!';
  }
  if (!reply) {
    reply = 'I\'m in offline mode (no API key). Try: "add log node", "run flow", "suggest ideas", "schedule every hour".';
  }
  return { message: reply, actions };
}

// ── Main processMessage ───────────────────────────────────────────────────────

async function processMessage(message, context = {}, history = []) {
  if (!KEY()) {
    console.warn('[Agent] No OPENROUTER_API_KEY — using local fallback');
    const parsed = localFallback(message);
    return await resolveActions(parsed);
  }

  const systemMsg = { role: 'system', content: buildSystemPrompt(context) };
  const historyMsgs = history.slice(-8).map(h => ({ role: h.role, content: h.content }));
  const userMsg  = { role: 'user', content: message };

  try {
    const raw    = await callLLM([systemMsg, ...historyMsgs, userMsg]);
    console.log(`[Agent] Raw: ${raw.slice(0, 180)}`);
    const parsed = parseResponse(raw);
    return await resolveActions(parsed);
  } catch (err) {
    const status = err.response?.status;
    const detail = err.response?.data?.error?.message || err.message;
    console.error(`[Agent] OpenRouter error (${status}):`, detail);
    return { message: `AI unavailable (${status}: ${detail}). Using offline mode.`, actions: [], toolResults: [] };
  }
}

// Execute each action's tool and attach results
async function resolveActions(parsed) {
  const toolResults = [];
  for (const action of parsed.actions) {
    if (!action?.tool) continue;
    try {
      const result = await executeTool(action.tool, action.args || {});
      toolResults.push({ tool: action.tool, args: action.args, result });
    } catch (err) {
      toolResults.push({ tool: action.tool, args: action.args, error: err.message });
    }
  }
  return { message: parsed.message, actions: parsed.actions, toolResults };
}

module.exports = { processMessage };
