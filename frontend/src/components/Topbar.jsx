import React from 'react';
import useFlowStore from '../store/useFlowStore';

const Topbar = ({ onRun, onSave, onNew, onClear, onDuplicate }) => {
  const { currentFlowName, isRunning, nodes, edges, activeTab, setActiveTab } = useFlowStore();

  return (
    <div style={{
      height:52, background:'#13161e', borderBottom:'1px solid rgba(255,255,255,.07)',
      display:'flex', alignItems:'center', padding:'0 16px', gap:10, flexShrink:0, zIndex:20,
    }}>
      {/* Logo */}
      <span style={{
        fontWeight:700, fontSize:15, letterSpacing:'-.5px',
        background:'linear-gradient(135deg,#6c63ff,#06b6d4)',
        WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', marginRight:6,
      }}>⚡ FlowMind AI</span>

      <div style={{width:1, height:20, background:'rgba(255,255,255,.1)'}} />

      {/* View tabs */}
      <div className="tab-bar" style={{marginRight:8}}>
        <button className={`tab ${activeTab==='canvas'?'active':''}`} onClick={()=>setActiveTab('canvas')}>🔧 Flow Builder</button>
        <button className={`tab ${activeTab==='estimation'?'active':''}`} onClick={()=>setActiveTab('estimation')}>📊 Estimation</button>
      </div>

      {activeTab === 'canvas' && <>
        <button className="btn" onClick={onNew}>+ New</button>
        <button className="btn" onClick={onSave}>💾 Save</button>
        <button className="btn" onClick={onDuplicate}>⧉ Duplicate</button>
        <button className="btn" onClick={onClear}>🗑 Clear</button>
        <button className="btn success" onClick={onRun} disabled={isRunning}>
          {isRunning ? '⏳ Running...' : '▶ Run Flow'}
        </button>
      </>}

      <div style={{flex:1}} />

      {/* Status */}
      <div style={{width:7,height:7,borderRadius:'50%',background:'#10b981',boxShadow:'0 0 6px #10b981'}} className="pulse" />
      <span style={{fontSize:11,color:'#94a3b8'}}>AI Ready</span>
      {activeTab === 'canvas' && (
        <span style={{fontSize:11,color:'#475569',fontFamily:"'JetBrains Mono',monospace"}}>
          {currentFlowName} · {nodes.length}N · {edges.length}E
        </span>
      )}
    </div>
  );
};

export default Topbar;
