import { create } from 'zustand';

let nodeCounter = 1;
export const genNodeId = () => `node_${Date.now()}_${nodeCounter++}`;

const useFlowStore = create((set, get) => ({
  // ── Canvas ────────────────────────────────────────────────────────────────
  nodes         : [],
  edges         : [],
  currentFlowId : null,
  currentFlowName: 'demo-flow',
  savedFlows    : [],
  schedules     : [],

  // ── UI state ──────────────────────────────────────────────────────────────
  activeTab     : 'canvas',   // canvas | estimation
  outputTab     : 'logs',
  logs          : [],
  runResult     : null,
  isRunning     : false,
  showScheduleModal: false,

  // ── Setters ───────────────────────────────────────────────────────────────
  setNodes         : (nodes)  => set({ nodes }),
  setEdges         : (edges)  => set({ edges }),
  setCurrentFlowId : (id)     => set({ currentFlowId: id }),
  setCurrentFlowName:(name)   => set({ currentFlowName: name }),
  setSavedFlows    : (flows)  => set({ savedFlows: flows }),
  setSchedules     : (s)      => set({ schedules: s }),
  setActiveTab     : (tab)    => set({ activeTab: tab }),
  setOutputTab     : (tab)    => set({ outputTab: tab }),
  setRunResult     : (r)      => set({ runResult: r }),
  setIsRunning     : (v)      => set({ isRunning: v }),
  setShowScheduleModal: (v)   => set({ showScheduleModal: v }),

  // ── Canvas mutations ──────────────────────────────────────────────────────
  addNode: (node) => set(s => ({ nodes: [...s.nodes, node] })),

  addEdge: (edge) => set(s => {
    const exists = s.edges.find(e => e.source === edge.source && e.target === edge.target);
    if (exists) return s;
    return { edges: [...s.edges, edge] };
  }),

  removeNode: (id) => set(s => ({
    nodes: s.nodes.filter(n => n.id !== id),
    edges: s.edges.filter(e => e.source !== id && e.target !== id),
  })),

  removeEdge: (id) => set(s => ({ edges: s.edges.filter(e => e.id !== id) })),

  updateNodeData: (id, data) => set(s => ({
    nodes: s.nodes.map(n => n.id === id ? { ...n, data: { ...n.data, ...data } } : n),
  })),

  clearCanvas: () => set({ nodes: [], edges: [], currentFlowId: null }),

  newFlow: () => {
    const name = `flow-${Date.now()}`;
    set({ nodes: [], edges: [], currentFlowId: null, currentFlowName: name, runResult: null });
  },

  // ── Logs ──────────────────────────────────────────────────────────────────
  addLog: (level, msg) => set(s => ({
    logs: [...s.logs, { id: Date.now() + Math.random(), ts: new Date().toLocaleTimeString('en',{hour12:false}), level, msg }],
  })),

  clearLogs: () => set({ logs: [] }),
}));

export default useFlowStore;
