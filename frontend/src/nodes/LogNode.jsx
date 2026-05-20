import React from 'react';
import { Handle, Position } from 'reactflow';

const LogNode = ({ data, selected }) => (
  <div style={nodeWrap(selected, '#10b981')}>
    <Handle type="target" position={Position.Left} style={port} />
    <div style={header}>
      <span>📝</span>
      <span style={badge('#10b981', 'rgba(16,185,129,.15)')}>LOG</span>
      <span style={label}>{data.label || 'Log Node'}</span>
    </div>
    <div style={body}>
      <span style={{ color:'#10b981' }}>"{data.text || 'Hello World!'}"</span>
    </div>
    {data.output && <div style={outBox}>{JSON.stringify(data.output).slice(0,60)}</div>}
    <Handle type="source" position={Position.Right} style={port} />
  </div>
);

export default LogNode;

/* ── shared mini-styles ─────────────────────────────────────────────────── */
export const nodeWrap = (selected, accent) => ({
  background: selected ? '#1e2535' : '#1a1e28',
  border    : `1px solid ${selected ? accent : 'rgba(255,255,255,0.1)'}`,
  borderRadius: 12,
  minWidth  : 185,
  boxShadow : selected ? `0 0 0 2px ${accent}40` : '0 4px 20px rgba(0,0,0,.4)',
  transition: 'all .15s',
  fontSize  : 12,
});
export const header = { padding:'8px 12px', borderBottom:'1px solid rgba(255,255,255,.07)', display:'flex', alignItems:'center', gap:7 };
export const badge  = (color, bg) => ({ fontSize:9, fontWeight:600, textTransform:'uppercase', letterSpacing:'.8px', padding:'2px 6px', borderRadius:4, background:bg, color });
export const label  = { fontSize:12, fontWeight:500, flex:1, color:'#e2e8f0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' };
export const body   = { padding:'8px 12px', fontFamily:"'JetBrains Mono',monospace", fontSize:11, color:'#94a3b8' };
export const outBox = { margin:'0 10px 8px', padding:'4px 7px', background:'rgba(16,185,129,.08)', borderRadius:5, fontSize:9, fontFamily:"'JetBrains Mono',monospace", color:'#10b981' };
export const port   = { width:11, height:11, background:'#1a1e28', border:'2px solid rgba(255,255,255,.15)' };
