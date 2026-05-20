import React from 'react';
import { Handle, Position } from 'reactflow';
import { nodeWrap, header, badge, label, body, outBox, port } from './LogNode';

const ColorNode = ({ data, selected }) => {
  const color = data.color || '#6c63ff';
  return (
    <div style={nodeWrap(selected, '#8b5cf6')}>
      <Handle type="target" position={Position.Left} style={port} />
      <div style={header}>
        <span>🎨</span>
        <span style={badge('#8b5cf6','rgba(139,92,246,.15)')}>COLOR</span>
        <span style={label}>{data.label || 'Color Node'}</span>
      </div>
      <div style={{ ...body, display:'flex', alignItems:'center', gap:10 }}>
        <div style={{ width:28, height:28, borderRadius:7, background:color, border:'2px solid rgba(255,255,255,.15)', boxShadow:`0 0 10px ${color}60`, flexShrink:0 }} />
        <div>
          <div style={{ fontWeight:500, color:'#e2e8f0' }}>{data.colorName || 'Violet'}</div>
          <div style={{ color:'#94a3b8', fontSize:10 }}>{color}</div>
        </div>
      </div>
      {data.output && <div style={outBox}>{JSON.stringify(data.output).slice(0,60)}</div>}
      <Handle type="source" position={Position.Right} style={port} />
    </div>
  );
};
export default ColorNode;
