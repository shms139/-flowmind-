import React from 'react';
import { Handle, Position } from 'reactflow';
import { nodeWrap, header, badge, label, body, outBox, port } from './LogNode';

// ── HTTP Node ─────────────────────────────────────────────────────────────────
export const HttpNode = ({ data, selected }) => (
  <div style={nodeWrap(selected, '#06b6d4')}>
    <Handle type="target" position={Position.Left} style={port} />
    <div style={header}>
      <span>🌐</span>
      <span style={badge('#06b6d4','rgba(6,182,212,.15)')}>HTTP</span>
      <span style={label}>{data.label || 'HTTP Node'}</span>
    </div>
    <div style={body}>
      <span style={{color:'#06b6d4',fontFamily:"'JetBrains Mono',monospace"}}>{data.method||'GET'}</span>
      <span style={{color:'#94a3b8',marginLeft:6}}>{(data.url||'').slice(0,30)}</span>
    </div>
    {data.output && <div style={outBox}>{JSON.stringify(data.output).slice(0,60)}</div>}
    <Handle type="source" position={Position.Right} style={port} />
  </div>
);

// ── Delay Node ────────────────────────────────────────────────────────────────
export const DelayNode = ({ data, selected }) => (
  <div style={nodeWrap(selected, '#f59e0b')}>
    <Handle type="target" position={Position.Left} style={port} />
    <div style={header}>
      <span>⏳</span>
      <span style={badge('#f59e0b','rgba(245,158,11,.15)')}>DELAY</span>
      <span style={label}>{data.label || 'Delay Node'}</span>
    </div>
    <div style={body}>
      <span style={{color:'#f59e0b',fontFamily:"'JetBrains Mono',monospace"}}>{data.delayMs||2000} ms</span>
    </div>
    {data.output && <div style={outBox}>{JSON.stringify(data.output).slice(0,60)}</div>}
    <Handle type="source" position={Position.Right} style={port} />
  </div>
);

// ── Condition Node ────────────────────────────────────────────────────────────
export const ConditionNode = ({ data, selected }) => (
  <div style={nodeWrap(selected, '#ec4899')}>
    <Handle type="target" position={Position.Left} style={port} />
    <div style={header}>
      <span>🔀</span>
      <span style={badge('#ec4899','rgba(236,72,153,.15)')}>IF</span>
      <span style={label}>{data.label || 'Condition'}</span>
    </div>
    <div style={body}>
      <span style={{color:'#ec4899',fontFamily:"'JetBrains Mono',monospace"}}>
        {data.operator||'truthy'} {data.compareValue?`"${data.compareValue}"` :''}
      </span>
    </div>
    {data.output && <div style={outBox}>{JSON.stringify(data.output).slice(0,60)}</div>}
    <Handle type="source" position={Position.Right} id="true"  style={{ ...port, top:'35%' }} />
    <Handle type="source" position={Position.Right} id="false" style={{ ...port, top:'65%' }} />
  </div>
);

// ── Schedule Trigger Node ─────────────────────────────────────────────────────
export const ScheduleNode = ({ data, selected }) => (
  <div style={nodeWrap(selected, '#f59e0b')}>
    <Handle type="target" position={Position.Left} style={port} />
    <div style={header}>
      <span>⏰</span>
      <span style={badge('#f59e0b','rgba(245,158,11,.15)')}>CRON</span>
      <span style={label}>{data.label || 'Schedule Trigger'}</span>
    </div>
    <div style={body}>
      <span style={{color:'#f59e0b',fontFamily:"'JetBrains Mono',monospace"}}>{data.cron||'0 * * * *'}</span>
      {data.label2 && <span style={{color:'#94a3b8',marginLeft:8,fontSize:10}}>{data.label2}</span>}
    </div>
    {data.output && <div style={outBox}>{JSON.stringify(data.output).slice(0,60)}</div>}
    <Handle type="source" position={Position.Right} style={port} />
  </div>
);

// ── AI Agent Node ─────────────────────────────────────────────────────────────
export const AIAgentNode = ({ data, selected }) => (
  <div style={nodeWrap(selected, '#06b6d4')}>
    <Handle type="target" position={Position.Left} style={port} />
    <div style={header}>
      <span>🤖</span>
      <span style={badge('#06b6d4','rgba(6,182,212,.15)')}>AI</span>
      <span style={label}>{data.label || 'AI Agent'}</span>
    </div>
    <div style={body}>
      <span style={{color:'#94a3b8',fontStyle:'italic'}}>{(data.prompt||'').slice(0,40)}...</span>
    </div>
    {data.output && <div style={outBox}>{JSON.stringify(data.output).slice(0,60)}</div>}
    <Handle type="source" position={Position.Right} style={port} />
  </div>
);
