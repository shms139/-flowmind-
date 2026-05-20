import React, { useEffect, useCallback } from 'react';
import Topbar         from './components/Topbar';
import Sidebar        from './components/Sidebar';
import FlowCanvas     from './components/FlowCanvas';
import OutputPanel    from './components/OutputPanel';
import ChatBot        from './chatbot/ChatBot';
import ScheduleModal  from './components/ScheduleModal';
import EstimationWizard from './estimation/EstimationWizard';
import useFlowStore   from './store/useFlowStore';
import { flowAPI, scheduleAPI } from './services/api';

/* ── Demo flow loaded on first mount ──────────────────────────────────────── */
const DEMO_NODES = [
  { id:'demo1', type:'scheduleNode', position:{x:60,y:160},  data:{ label:'Every Hour', cron:'0 * * * *', label2:'Hourly trigger' } },
  { id:'demo2', type:'logNode',      position:{x:320,y:160}, data:{ label:'Hello Logger', text:'Hello World!' } },
  { id:'demo3', type:'httpNode',     position:{x:580,y:160}, data:{ label:'API Request', url:'https://api.example.com', method:'GET' } },
  { id:'demo4', type:'logNode',      position:{x:840,y:160}, data:{ label:'Response Log', text:'Logging response…' } },
];
const DEMO_EDGES = [
  { id:'de1', source:'demo1', target:'demo2', type:'smoothstep', animated:true, style:{stroke:'rgba(108,99,255,.6)',strokeWidth:2} },
  { id:'de2', source:'demo2', target:'demo3', type:'smoothstep', animated:true, style:{stroke:'rgba(108,99,255,.6)',strokeWidth:2} },
  { id:'de3', source:'demo3', target:'demo4', type:'smoothstep', animated:true, style:{stroke:'rgba(108,99,255,.6)',strokeWidth:2} },
];

export default function App() {
  const {
    nodes, edges,
    currentFlowId, currentFlowName, setCurrentFlowId, setCurrentFlowName,
    setNodes, setEdges, setSavedFlows, setSchedules,
    activeTab,
    addLog, setRunResult, setIsRunning, isRunning,
    showScheduleModal, setShowScheduleModal,
    newFlow,
  } = useFlowStore();

  /* ── Bootstrap ──────────────────────────────────────────────────────────── */
  useEffect(() => {
    // Load demo flow
    setNodes(DEMO_NODES);
    setEdges(DEMO_EDGES);
    addLog('success', '⚡ FlowMind AI ready');
    addLog('info',    'Demo flow loaded — 4 nodes');
    addLog('info',    'Drag nodes from sidebar or ask the AI agent');

    // Load remote data (best-effort)
    flowAPI.getAll().then(setSavedFlows).catch(()=>{});
    scheduleAPI.getAll().then(setSchedules).catch(()=>{});

    // Listen for agent-dispatched events
    const onRun  = () => handleRun();
    const onSave = (e) => handleSave(e.detail?.name);
    window.addEventListener('agent:runFlow',  onRun);
    window.addEventListener('agent:saveFlow', onSave);
    return () => {
      window.removeEventListener('agent:runFlow',  onRun);
      window.removeEventListener('agent:saveFlow', onSave);
    };
  }, []);

  /* ── Run flow ────────────────────────────────────────────────────────────── */
  const handleRun = useCallback(async () => {
    if (isRunning) return;
    if (!nodes.length) { addLog('warn', 'No nodes to run'); return; }
    setIsRunning(true);
    addLog('info', '▶ Starting execution…');

    try {
      if (currentFlowId) {
        // Server-side execution with full engine
        const res = await flowAPI.run(currentFlowId);
        setRunResult(res.result);
        (res.result?.logs || []).forEach(l =>
          addLog(l.status === 'error' ? 'error' : 'success', `✓ [${l.nodeType}] ${l.label}: ${JSON.stringify(l.output).slice(0,70)}`)
        );
      } else {
        // Client-side simulation
        for (const n of nodes) {
          await new Promise(r => setTimeout(r, 280));
          addLog('success', `✓ [${n.type}] ${n.data?.label || n.type}`);
        }
        setRunResult({ outputs: Object.fromEntries(nodes.map(n=>[n.id,{simulated:true}])), logs:[] });
      }
      addLog('success', '✅ Execution complete');
      useFlowStore.getState().setOutputTab('results');
    } catch (err) {
      addLog('error', 'Execution failed: ' + err.message);
    } finally {
      setIsRunning(false);
    }
  }, [nodes, currentFlowId, isRunning]);

  /* ── Save flow ───────────────────────────────────────────────────────────── */
  const handleSave = useCallback(async (name) => {
    const saveName = name || currentFlowName;
    const payload  = {
      name : saveName,
      nodes: nodes.map(n=>({ id:n.id, type:n.type, position:n.position, data:n.data })),
      edges: edges.map(e=>({ id:e.id, source:e.source, target:e.target })),
    };
    try {
      if (currentFlowId) {
        await flowAPI.update(currentFlowId, payload);
      } else {
        const saved = await flowAPI.create(payload);
        setCurrentFlowId(saved.id);
        setCurrentFlowName(saved.name);
      }
      const all = await flowAPI.getAll();
      setSavedFlows(all);
      addLog('success', `💾 Saved: "${saveName}"`);
    } catch (err) {
      addLog('error', 'Save failed — is backend running on :5000?');
    }
  }, [nodes, edges, currentFlowId, currentFlowName]);

  /* ── Load flow ───────────────────────────────────────────────────────────── */
  const handleLoad = useCallback(async (id) => {
    try {
      const flow = await flowAPI.getById(id);
      setCurrentFlowId(flow.id);
      setCurrentFlowName(flow.name);
      setNodes(flow.nodes || []);
      setEdges((flow.edges || []).map(e=>({
        ...e, type:'smoothstep', animated:true,
        style:{ stroke:'rgba(108,99,255,.6)', strokeWidth:2 },
      })));
      addLog('info', `Loaded: "${flow.name}"`);
    } catch (err) {
      addLog('error', 'Load failed: ' + err.message);
    }
  }, []);

  /* ── Duplicate ───────────────────────────────────────────────────────────── */
  const handleDuplicate = useCallback(async () => {
    const name = `Copy of ${currentFlowName}`;
    try {
      const saved = await flowAPI.create({
        name,
        nodes: nodes.map(n=>({ id:n.id, type:n.type, position:n.position, data:n.data })),
        edges: edges.map(e=>({ id:e.id, source:e.source, target:e.target })),
      });
      const all = await flowAPI.getAll();
      setSavedFlows(all);
      addLog('success', `Duplicated as: "${name}"`);
    } catch {
      addLog('warn', `Duplicate (local): "${name}"`);
    }
  }, [nodes, edges, currentFlowName]);

  /* ── Clear ───────────────────────────────────────────────────────────────── */
  const handleClear = useCallback(() => {
    newFlow();
    addLog('warn', 'Canvas cleared');
  }, [newFlow]);

  /* ── Render ──────────────────────────────────────────────────────────────── */
  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh', overflow:'hidden' }}>
      <Topbar
        onRun={handleRun}
        onSave={()=>handleSave()}
        onNew={handleClear}
        onClear={handleClear}
        onDuplicate={handleDuplicate}
      />

      <div style={{ flex:1, display:'flex', overflow:'hidden' }}>
        {/* Left sidebar — only shown in canvas view */}
        {activeTab === 'canvas' && (
          <Sidebar onLoadFlow={handleLoad} />
        )}

        {/* Center — canvas OR estimation wizard */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', position:'relative' }}>
          {activeTab === 'canvas' ? (
            <>
              <div style={{ flex:1, overflow:'hidden' }}>
                <FlowCanvas />
              </div>
              <OutputPanel />
            </>
          ) : (
            <EstimationWizard />
          )}
        </div>

        {/* Right — AI chat (always visible) */}
        <div style={{ width:340, flexShrink:0 }}>
          <ChatBot />
        </div>
      </div>

      {showScheduleModal && <ScheduleModal onClose={()=>setShowScheduleModal(false)} />}
    </div>
  );
}
