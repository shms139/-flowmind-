import React, { useState } from 'react';
import useFlowStore from '../store/useFlowStore';
import { scheduleAPI } from '../services/api';

const PRESETS = [
  { label:'Every minute',   cron:'* * * * *' },
  { label:'Every 30 min',   cron:'*/30 * * * *' },
  { label:'Every hour',     cron:'0 * * * *' },
  { label:'Every day 8AM',  cron:'0 8 * * *' },
  { label:'Every Monday',   cron:'0 9 * * 1' },
  { label:'Custom…',        cron:'' },
];

const ScheduleModal = ({ onClose }) => {
  const { currentFlowId, currentFlowName, addLog, setSchedules } = useFlowStore();
  const [preset, setPreset] = useState(0);
  const [cron,   setCron]   = useState(PRESETS[0].cron);
  const [label,  setLabel]  = useState('');
  const [busy,   setBusy]   = useState(false);

  const handlePreset = (i) => {
    setPreset(i);
    if (PRESETS[i].cron) setCron(PRESETS[i].cron);
  };

  const handleSubmit = async () => {
    if (!cron.trim()) return;
    setBusy(true);
    try {
      await scheduleAPI.create({ flowId: currentFlowId||'local', flowName: currentFlowName, cronExpression: cron, label: label||PRESETS[preset]?.label||cron });
      const all = await scheduleAPI.getAll();
      setSchedules(all);
      addLog('success', `Scheduled "${currentFlowName}": ${cron}`);
      onClose();
    } catch (err) {
      addLog('error', `Schedule failed: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <h2>⏰ Schedule Flow</h2>
        <p style={{fontSize:11,color:'#94a3b8',marginBottom:14}}>
          Flow: <strong style={{color:'#e2e8f0'}}>{currentFlowName}</strong>
        </p>

        <label>Preset</label>
        <div style={{display:'flex',flexWrap:'wrap',gap:5,marginBottom:10}}>
          {PRESETS.map((p,i) => (
            <button key={i} onClick={()=>handlePreset(i)} style={{
              padding:'4px 10px', borderRadius:6, border:`1px solid ${i===preset?'#6c63ff':'rgba(255,255,255,.13)'}`,
              background: i===preset?'rgba(108,99,255,.15)':'#1a1e28',
              color: i===preset?'#6c63ff':'#94a3b8', fontSize:11, cursor:'pointer',
            }}>{p.label}</button>
          ))}
        </div>

        <label>Cron Expression</label>
        <input value={cron} onChange={e=>setCron(e.target.value)} placeholder="* * * * *" style={{marginBottom:0}} />
        <div style={{fontSize:9,color:'#475569',marginTop:4,marginBottom:10}}>
          Format: minute hour day month weekday
        </div>

        <label>Label (optional)</label>
        <input value={label} onChange={e=>setLabel(e.target.value)} placeholder="e.g. Daily health check" />

        <div className="modal-btns" style={{marginTop:16}}>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={handleSubmit} disabled={busy||!cron.trim()}>
            {busy?'Scheduling…':'Schedule'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScheduleModal;
