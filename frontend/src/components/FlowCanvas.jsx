import React, { useCallback, useRef } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  addEdge,
  useNodesState,
  useEdgesState,
} from 'reactflow';
import useFlowStore from '../store/useFlowStore';
import LogNode from '../nodes/LogNode';
import ColorNode from '../nodes/ColorNode';
import { HttpNode, DelayNode, ConditionNode, ScheduleNode, AIAgentNode } from '../nodes/GenericNodes';

const nodeTypes = {
  logNode      : LogNode,
  colorNode    : ColorNode,
  httpNode     : HttpNode,
  delayNode    : DelayNode,
  conditionNode: ConditionNode,
  scheduleNode : ScheduleNode,
  aiAgentNode  : AIAgentNode,
};

const NODE_DEFAULTS = {
  logNode      : { label:'Log Node',         text:'Hello World!' },
  colorNode    : { label:'Color Node',        color:'#6c63ff', colorName:'Violet' },
  httpNode     : { label:'HTTP Node',         url:'https://api.example.com', method:'GET' },
  delayNode    : { label:'Delay Node',        delayMs:2000 },
  conditionNode: { label:'Condition Node',    operator:'truthy', compareValue:'' },
  scheduleNode : { label:'Schedule Trigger',  cron:'0 * * * *', label2:'Every hour' },
  aiAgentNode  : { label:'AI Agent Node',     prompt:'Process this input' },
};

let dropCounter = 200;

const FlowCanvas = () => {
  const wrapperRef = useRef(null);
  const [rfInstance, setRfInstance] = React.useState(null);

  const {
    nodes, edges,
    setNodes, setEdges,
    addNode, addEdge: storeAddEdge,
    removeNode, removeEdge,
    runResult,
  } = useFlowStore();

  // Keep ReactFlow internal state in sync with Zustand
  const onNodesChange = useCallback((changes) => {
    changes.forEach(c => {
      if (c.type === 'position' && c.position) {
        useFlowStore.setState(s => ({
          nodes: s.nodes.map(n => n.id === c.id ? { ...n, position: c.position } : n),
        }));
      }
      if (c.type === 'remove') removeNode(c.id);
    });
  }, [removeNode]);

  const onEdgesChange = useCallback((changes) => {
    changes.forEach(c => {
      if (c.type === 'remove') removeEdge(c.id);
    });
  }, [removeEdge]);

  const onConnect = useCallback((params) => {
    const edge = {
      ...params,
      id      : `edge_${Date.now()}`,
      type    : 'smoothstep',
      animated: true,
      style   : { stroke:'rgba(108,99,255,.6)', strokeWidth:2 },
    };
    storeAddEdge(edge);
  }, [storeAddEdge]);

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('application/reactflow');
    if (!type || !rfInstance) return;

    const bounds = wrapperRef.current.getBoundingClientRect();
    const position = rfInstance.project({
      x: e.clientX - bounds.left,
      y: e.clientY - bounds.top,
    });

    const id = `node_${Date.now()}_${dropCounter++}`;
    addNode({
      id,
      type,
      position,
      data: { ...(NODE_DEFAULTS[type] || { label: type }) },
    });
  }, [rfInstance, addNode]);

  // Patch node outputs from run results
  React.useEffect(() => {
    if (!runResult?.outputs) return;
    useFlowStore.setState(s => ({
      nodes: s.nodes.map(n =>
        runResult.outputs[n.id]
          ? { ...n, data: { ...n.data, output: runResult.outputs[n.id] } }
          : n
      ),
    }));
  }, [runResult]);

  return (
    <div ref={wrapperRef} style={{ width:'100%', height:'100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={setRfInstance}
        onDrop={onDrop}
        onDragOver={onDragOver}
        nodeTypes={nodeTypes}
        fitView
        deleteKeyCode="Delete"
        defaultEdgeOptions={{
          type    : 'smoothstep',
          animated: true,
          style   : { stroke:'rgba(108,99,255,.6)', strokeWidth:2 },
        }}
      >
        <Background variant={BackgroundVariant.Dots} gap={28} size={1} color="rgba(255,255,255,0.05)" />
        <Controls />
        <MiniMap
          maskColor="rgba(13,15,20,0.75)"
          nodeColor={n => ({
            logNode:'#10b981', colorNode:'#8b5cf6', httpNode:'#06b6d4',
            delayNode:'#f59e0b', conditionNode:'#ec4899',
            scheduleNode:'#f59e0b', aiAgentNode:'#06b6d4',
          }[n.type] || '#6c63ff')}
        />
      </ReactFlow>
      <div style={{
        position:'absolute', bottom:12, left:12,
        fontSize:10, color:'rgba(255,255,255,.2)', pointerEvents:'none',
      }}>
        Drag nodes from sidebar · Connect ports · Delete key removes selected
      </div>
    </div>
  );
};

export default FlowCanvas;
