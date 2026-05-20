import React from 'react';
import useFlowStore from '../store/useFlowStore';

const PALETTE = [
  { type:'logNode',      icon:'📝', label:'Log Node',        sub:'Print text output',    color:'#10b981' },
  { type:'colorNode',    icon:'🎨', label:'Color Node',      sub:'Output color value',   color:'#8b5cf6' },
  { type:'httpNode',     icon:'🌐', label:'HTTP Node',       sub:'Make API request',     color:'#06b6d4' },
  { type:'delayNode',    icon:'⏳', label:'Delay Node',      sub:'Wait N milliseconds',  color:'#f59e0b' },
  { type:'conditionNode',icon:'🔀', label:'Condition Node',  sub:'Branch on condition',  color:'#ec4899' },
  { type:'scheduleNode', icon:'⏰', label:'Schedule Trigger',sub:'Cron-based trigger',   color:'#f59e0b' },
  { type:'aiAgentNode',  icon:'🤖', label:'AI Agent Node',   sub:'AI-powered task',      color:'#06b6d4' },
];

const Sidebar = ({ onLoadFlow }) => {
  const { savedFlows, currentFlowId, schedules } = useFlowStore();

  const onDragStart = (e, type) => {
    e.dataTransfer.setData('application/reactflow', type);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div style={{
      width:215, background:'#13161e', borderRight:'1px solid rgba(255,255,255,.07)',
      overflowY:'auto', padding:'10px 10px', flexShrink:0,
    }}>
      <Sec title="Node Types" />
      {PALETTE.map(n => (
        <div key={n.type} draggable onDragStart={e=>onDragStart(e,n.type)}
          style={{
            display:'flex', alignItems:'center', gap:8, padding:'7px 9px',
            borderRadius:8, border:'1px solid rgba(255,255,255,.07)', background:'#1a1e28',
            marginBottom:5, cursor:'grab', transition:'all .15s', userSelect:'none',
          }}
          onMouseEnter={e=>{e.currentTarget.style.borderColor=n.color;e.currentTarget.style.transform='translateX(2px)';}}
          onMouseLeave={e=>{e.currentTarget.style.borderColor='rgba(255,255,255,.07)';e.currentTarget.style.transform='none';}}>
          <div style={{width:26,height:26,borderRadius:6,background:`${n.color}18`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,flexShrink:0}}>
            {n.icon}
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:500,color:'#e2e8f0'}}>{n.label}</div>
            <div style={{fontSize:9,color:'#475569'}}>{n.sub}</div>
          </div>
        </div>
      ))}

      <Sec title="Saved Flows" />
      {!savedFlows.length && <Empty>No flows saved</Empty>}
      {savedFlows.map(f => (
        <div key={f.id} onClick={()=>onLoadFlow(f.id)}
          style={{
            padding:'7px 9px', borderRadius:8, marginBottom:4, cursor:'pointer',
            border:`1px solid ${f.id===currentFlowId?'#6c63ff':'rgba(255,255,255,.07)'}`,
            background: f.id===currentFlowId?'rgba(108,99,255,.1)':'#1a1e28',
            transition:'all .15s',
          }}>
          <div style={{fontSize:11,fontWeight:500,color:'#e2e8f0'}}>{f.name}</div>
          <div style={{fontSize:9,color:'#475569',marginTop:2}}>
            {f.nodes?.length||0} nodes · {f.edges?.length||0} edges
          </div>
        </div>
      ))}

      <Sec title="Scheduled Jobs" />
      {!schedules.length && <Empty>No scheduled jobs</Empty>}
      {schedules.map(s => (
        <div key={s.id} style={{
          padding:'6px 9px', borderRadius:8, marginBottom:4,
          border:'1px solid rgba(245,158,11,.2)', background:'rgba(245,158,11,.05)',
        }}>
          <div style={{fontSize:10,fontWeight:500,color:'#e2e8f0'}}>{s.flowName}</div>
          <div style={{fontSize:9,fontFamily:"'JetBrains Mono',monospace",color:'#f59e0b',marginTop:2}}>{s.cronExpression}</div>
          <div style={{fontSize:9,marginTop:3}}>
            <span style={{
              background:s.active?'rgba(16,185,129,.15)':'rgba(71,85,105,.15)',
              color:s.active?'#10b981':'#475569',
              padding:'1px 5px', borderRadius:4, fontWeight:600, textTransform:'uppercase',
            }}>{s.active?'active':'paused'}</span>
            <span style={{color:'#475569',marginLeft:6}}>runs: {s.runCount||0}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

const Sec = ({title}) => (
  <div style={{fontSize:9,fontWeight:600,textTransform:'uppercase',letterSpacing:'1px',color:'#475569',marginBottom:7,marginTop:14}}>
    {title}
  </div>
);
const Empty = ({children}) => <div style={{fontSize:10,color:'#475569',paddingBottom:4}}>{children}</div>;

export default Sidebar;
