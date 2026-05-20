import React from 'react';
import useFlowStore from '../store/useFlowStore';

const LEVEL_COLOR = { info:'#06b6d4', success:'#10b981', warn:'#f59e0b', error:'#ef4444' };

const OutputPanel = () => {
  const { logs, runResult, outputTab, setOutputTab, clearLogs } = useFlowStore();
  const endRef = React.useRef(null);

  React.useEffect(() => { endRef.current?.scrollIntoView({ behavior:'smooth' }); }, [logs]);

  return (
    <div style={{
      height:195, background:'#13161e', borderTop:'1px solid rgba(255,255,255,.07)',
      display:'flex', flexDirection:'column', flexShrink:0,
    }}>
      {/* Header */}
      <div style={{
        padding:'5px 14px', borderBottom:'1px solid rgba(255,255,255,.07)',
        display:'flex', alignItems:'center', gap:6, flexShrink:0,
      }}>
        <span style={{fontWeight:600,fontSize:12,marginRight:6}}>Output</span>
        {['logs','results'].map(tab => (
          <button key={tab} onClick={()=>setOutputTab(tab)} style={{
            padding:'3px 10px', borderRadius:5, border:'none',
            background: outputTab===tab?'#1a1e28':'transparent',
            color: outputTab===tab?'#e2e8f0':'#475569',
            fontSize:11, cursor:'pointer', textTransform:'capitalize',
          }}>{tab}</button>
        ))}
        <button onClick={clearLogs} style={{
          marginLeft:'auto', padding:'2px 8px', borderRadius:5,
          border:'1px solid rgba(255,255,255,.07)', background:'transparent',
          color:'#475569', fontSize:10, cursor:'pointer',
        }}>Clear</button>
      </div>

      {/* Body */}
      <div style={{flex:1, overflowY:'auto', padding:'6px 14px', fontFamily:"'JetBrains Mono',monospace", fontSize:11, lineHeight:1.9}}>
        {outputTab === 'logs' && (
          logs.length
            ? logs.map(l => (
                <div key={l.id}>
                  <span style={{color:'#475569',marginRight:10}}>{l.ts}</span>
                  <span style={{color: LEVEL_COLOR[l.level]||'#06b6d4'}}>{l.msg}</span>
                </div>
              ))
            : <div style={{color:'#475569'}}>No logs yet. Run a flow to see output.</div>
        )}
        {outputTab === 'results' && (
          runResult
            ? Object.entries(runResult.outputs||{}).map(([id,out]) => (
                <div key={id}>
                  <span style={{color:'#475569',marginRight:10}}>{id}</span>
                  <span style={{color:'#10b981'}}>{JSON.stringify(out)}</span>
                </div>
              ))
            : <div style={{color:'#475569'}}>Run the flow to see results here.</div>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
};

export default OutputPanel;
