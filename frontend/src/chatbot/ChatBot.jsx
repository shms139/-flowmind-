import React, { useState, useRef, useEffect, useCallback } from 'react';
import { agentAPI } from '../services/api';
import useFlowStore, { genNodeId } from '../store/useFlowStore';
import { flowAPI, scheduleAPI } from '../services/api';

const SUGGESTIONS = [
  'Create automation that logs Hello World every hour',
  'Add HTTP node connected to log node',
  'Add a delay node then a log node',
  'Run the current flow',
  'Schedule this flow every day at 8AM',
  'Suggest useful automations',
  'Duplicate the current flow',
  'Show my saved flows',
];

const LEVEL = { info:'#06b6d4', success:'#10b981', warn:'#f59e0b', error:'#ef4444' };

/* ── Tool executor — maps agent actions → store mutations ─────────────────── */
function useToolExecutor() {
  const store = useFlowStore();

  return useCallback(async (tool, args = {}) => {
    switch (tool) {

      case 'addNode': {
        const id = genNodeId();
        store.addNode({
          id,
          type    : args.type || 'logNode',
          position: { x: args.x ?? Math.floor(Math.random()*500+80), y: args.y ?? Math.floor(Math.random()*280+80) },
          data    : { label: args.label || args.type, ...(args.data || {}) },
        });
        store.addLog('info', `Added ${args.type} node: "${args.label||args.type}"`);
        return { nodeId: id };
      }

      case 'removeNode': {
        store.removeNode(args.nodeId);
        store.addLog('warn', `Removed node: ${args.nodeId}`);
        return { removed: true };
      }

      case 'connectNodes': {
        const edgeId = `edge_${Date.now()}`;
        // find nodes by type name if exact id not found
        const nodes = useFlowStore.getState().nodes;
        const src = nodes.find(n=>n.id===args.sourceId) || nodes.find(n=>n.type===args.sourceId) || nodes[nodes.length-2];
        const tgt = nodes.find(n=>n.id===args.targetId) || nodes.find(n=>n.type===args.targetId) || nodes[nodes.length-1];
        if (src && tgt && src.id !== tgt.id) {
          store.addEdge({ id:edgeId, source:src.id, target:tgt.id, type:'smoothstep', animated:true,
            style:{ stroke:'rgba(108,99,255,.6)', strokeWidth:2 } });
          store.addLog('info', `Connected ${src.data?.label||src.type} → ${tgt.data?.label||tgt.type}`);
        }
        return { edgeId };
      }

      case 'disconnectNodes': {
        const { edges } = useFlowStore.getState();
        const edge = edges.find(e=>e.source===args.sourceId && e.target===args.targetId);
        if (edge) { store.removeEdge(edge.id); store.addLog('warn','Edge removed'); }
        return { removed: !!edge };
      }

      case 'createFlow': {
        store.newFlow();
        if (args.name) store.setCurrentFlowName(args.name);
        store.addLog('info', `New flow: "${args.name||'New Flow'}"`);
        return { created: true };
      }

      case 'deleteFlow': {
        if (args.flowId) {
          try { await flowAPI.remove(args.flowId); } catch {}
          const all = await flowAPI.getAll().catch(()=>[]);
          store.setSavedFlows(all);
          store.addLog('warn', `Deleted flow: ${args.flowId}`);
        }
        return { deleted: true };
      }

      case 'duplicateFlow': {
        const { nodes, edges, currentFlowName } = useFlowStore.getState();
        const name = args.name || `Copy of ${currentFlowName}`;
        try {
          const saved = await flowAPI.create({ name, nodes, edges });
          const all = await flowAPI.getAll();
          store.setSavedFlows(all);
          store.addLog('success', `Duplicated as: "${name}"`);
          return { newId: saved.id };
        } catch {
          store.addLog('warn', `Duplicate (local): "${name}"`);
          return { duplicated: true };
        }
      }

      case 'runFlow': {
        store.addLog('info', '▶ Flow execution triggered by agent');
        // dispatch run via custom event so App.jsx handles it
        window.dispatchEvent(new CustomEvent('agent:runFlow'));
        return { triggered: true };
      }

      case 'saveFlow': {
        window.dispatchEvent(new CustomEvent('agent:saveFlow', { detail: { name: args.name } }));
        return { saved: true };
      }

      case 'getFlows': {
        const flows = await flowAPI.getAll().catch(()=>[]);
        store.setSavedFlows(flows);
        return { flows };
      }

      case 'scheduleFlow': {
        const { currentFlowId, currentFlowName } = useFlowStore.getState();
        if (!currentFlowId) {
          store.addLog('warn', 'Save the flow first before scheduling');
          return { error: 'No saved flow' };
        }
        try {
          const sched = await scheduleAPI.create({
            flowId: currentFlowId, flowName: currentFlowName,
            cronExpression: args.cronExpression || '0 * * * *',
            label: args.label || 'Scheduled Job',
          });
          const all = await scheduleAPI.getAll();
          store.setSchedules(all);
          store.addLog('success', `Scheduled: "${args.label}" (${args.cronExpression})`);
          return sched;
        } catch (err) {
          store.addLog('error', `Schedule failed: ${err.message}`);
          return { error: err.message };
        }
      }

      case 'suggestAutomation': {
        store.addLog('info', '💡 Log a greeting every morning at 9AM');
        store.addLog('info', '💡 HTTP → Transform → Log pipeline');
        store.addLog('info', '💡 Condition node: branch on API response');
        store.addLog('info', '💡 Delay → retry logic with HTTP node');
        store.addLog('info', '💡 AI Agent summarises fetched data');
        return { suggested: true };
      }

      default:
        store.addLog('warn', `Unknown tool: ${tool}`);
        return null;
    }
  }, [store]);
}

/* ── Message component ───────────────────────────────────────────────────── */
const Msg = ({ m }) => {
  const isUser = m.role === 'user';
  return (
    <div style={{ display:'flex', justifyContent:isUser?'flex-end':'flex-start', marginBottom:8 }}>
      <div style={{
        maxWidth:'88%', padding:'9px 12px', fontSize:12, lineHeight:1.6,
        borderRadius: isUser ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
        background: isUser ? '#6c63ff' : '#1a1e28',
        color: isUser ? '#fff' : '#e2e8f0',
        border: isUser ? 'none' : '1px solid rgba(255,255,255,.07)',
      }}>
        {m.tools?.length > 0 && (
          <div style={{ marginBottom:6 }}>
            {m.tools.map((t,i) => (
              <div key={i} style={{
                fontSize:9, fontFamily:"'JetBrains Mono',monospace", color:'#06b6d4',
                background:'rgba(6,182,212,.1)', border:'1px solid rgba(6,182,212,.2)',
                borderRadius:4, padding:'2px 6px', marginBottom:3,
              }}>🔧 {t.tool}({Object.keys(t.args||{}).join(', ')||''})</div>
            ))}
          </div>
        )}
        <span dangerouslySetInnerHTML={{ __html: m.content.replace(/\n/g,'<br/>') }} />
      </div>
    </div>
  );
};

const Typing = () => (
  <div style={{ display:'flex', gap:4, padding:'8px 10px', background:'#1a1e28', borderRadius:'12px 12px 12px 3px', width:56, marginBottom:8 }}>
    {[0,1,2].map(i=>(
      <div key={i} style={{
        width:6, height:6, borderRadius:'50%', background:'#475569',
        animation:'typing 1.2s infinite', animationDelay:`${i*.2}s`,
      }}/>
    ))}
    <style>{`@keyframes typing{0%,80%,100%{transform:translateY(0);opacity:.4}40%{transform:translateY(-5px);opacity:1}}`}</style>
  </div>
);

/* ── Main ChatBot ─────────────────────────────────────────────────────────── */
const ChatBot = () => {
  const [messages, setMessages] = useState([{
    id:1, role:'ai', content:'👋 Hi! I\'m FlowMind AI.\n\nI can <strong>build automations</strong>, <strong>add & connect nodes</strong>, <strong>run flows</strong>, and <strong>schedule tasks</strong>.\n\nTry: "Create automation that logs Hello every hour"',
    tools:[],
  }]);
  const [input,   setInput]   = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const endRef   = useRef(null);
  const executeTool = useToolExecutor();
  const { currentFlowId, currentFlowName, nodes, edges, savedFlows } = useFlowStore();

  useEffect(() => { endRef.current?.scrollIntoView({ behavior:'smooth' }); }, [messages, loading]);

  const send = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');

    const userMsg = { id: Date.now(), role:'user', content: msg, tools:[] };
    setMessages(p => [...p, userMsg]);
    const newHistory = [...history, { role:'user', content: msg }];
    setLoading(true);

    try {
      const context = {
        currentFlow : { id: currentFlowId, name: currentFlowName, nodes, edges },
        allFlows    : savedFlows,
      };
      const res = await agentAPI.chat(msg, context, history.slice(-6));

      // Execute tools
      const executed = [];
      for (const action of (res.actions||[])) {
        const result = await executeTool(action.tool, action.args||{});
        executed.push({ tool: action.tool, args: action.args, result });
      }

      const aiMsg = { id: Date.now()+1, role:'ai', content: res.message||'Done!', tools: executed };
      setMessages(p => [...p, aiMsg]);
      setHistory([...newHistory, { role:'assistant', content: res.message||'' }]);
    } catch (err) {
      setMessages(p => [...p, { id:Date.now()+1, role:'ai', content:`Error: ${err.message}. Is the backend running?`, tools:[] }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', background:'#13161e', borderLeft:'1px solid rgba(255,255,255,.07)' }}>
      {/* Header */}
      <div style={{ padding:'11px 14px', borderBottom:'1px solid rgba(255,255,255,.07)', display:'flex', alignItems:'center', gap:9, flexShrink:0 }}>
        <div style={{ width:8, height:8, borderRadius:'50%', background:'#6c63ff', boxShadow:'0 0 8px #6c63ff' }} className="pulse" />
        <div>
          <div style={{ fontSize:13, fontWeight:600 }}>AI Automation Agent</div>
          <div style={{ fontSize:9, color:'#475569' }}>OpenRouter · Tool-enabled · DeepSeek</div>
        </div>
        <button onClick={()=>setMessages([{id:1,role:'ai',content:'Canvas cleared! Start fresh.',tools:[]}])}
          style={{ marginLeft:'auto', padding:'3px 8px', borderRadius:5, border:'1px solid rgba(255,255,255,.07)', background:'transparent', color:'#475569', fontSize:10, cursor:'pointer' }}>
          Clear
        </button>
      </div>

      {/* Messages */}
      <div style={{ flex:1, overflowY:'auto', padding:'12px' }}>
        {messages.map(m => <Msg key={m.id} m={m} />)}
        {loading && <Typing />}
        <div ref={endRef} />
      </div>

      {/* Suggestions */}
      <div style={{ padding:'0 10px 8px', flexShrink:0 }}>
        <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
          {SUGGESTIONS.slice(0,4).map(s => (
            <button key={s} onClick={()=>send(s)} disabled={loading} style={{
              fontSize:10, padding:'3px 8px', borderRadius:10,
              border:'1px solid rgba(255,255,255,.1)', background:'#1a1e28',
              color:'#94a3b8', cursor:'pointer', transition:'all .15s',
            }}
            onMouseEnter={e=>{e.target.style.borderColor='#6c63ff';e.target.style.color='#6c63ff';}}
            onMouseLeave={e=>{e.target.style.borderColor='rgba(255,255,255,.1)';e.target.style.color='#94a3b8';}}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <div style={{ padding:'8px 10px', borderTop:'1px solid rgba(255,255,255,.07)', flexShrink:0 }}>
        <div style={{ display:'flex', gap:6 }}>
          <textarea
            value={input}
            onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>{ if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();} }}
            placeholder="Ask me to build, run, or schedule automations…"
            rows={2} disabled={loading}
            style={{
              flex:1, background:'#1a1e28', border:'1px solid rgba(255,255,255,.13)',
              borderRadius:8, padding:'8px 10px', color:'#e2e8f0', fontSize:12,
              fontFamily:"'Inter',sans-serif", outline:'none', resize:'none', lineHeight:1.5,
            }}
          />
          <button onClick={()=>send()} disabled={loading||!input.trim()} style={{
            padding:'8px 14px', background: (!input.trim()||loading)?'#222736':'#6c63ff',
            border:'none', borderRadius:8, color:'#fff', fontSize:12, fontWeight:500,
            cursor:(!input.trim()||loading)?'not-allowed':'pointer', transition:'background .15s',
            alignSelf:'flex-end',
          }}>
            {loading?'…':'Send'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatBot;
