import React, { useState } from 'react';
import { estimationAPI } from '../services/api';
import { GSC_NAMES, WEIGHTS, COMPLEXITY_GUIDE } from './FPACalculator';
import { TCF_FACTORS, ECF_FACTORS, ACTOR_WEIGHTS, UC_WEIGHTS, classifyUC } from './UCPCalculator';

/* ── Shared style helpers ─────────────────────────────────────────────────── */
const card  = { background:'#1a1e28', border:'1px solid rgba(255,255,255,.07)', borderRadius:12, padding:'16px 18px', marginBottom:12 };
const label = { fontSize:11, color:'#94a3b8', marginBottom:5, display:'block', fontWeight:500 };
const inp   = { width:'100%', background:'#0d0f14', border:'1px solid rgba(255,255,255,.13)', borderRadius:8, padding:'7px 10px', color:'#e2e8f0', fontSize:12, fontFamily:"'Inter',sans-serif", outline:'none', marginBottom:8 };
const sel   = { ...inp, cursor:'pointer' };
const stat  = (color) => ({ background:`${color}15`, border:`1px solid ${color}30`, borderRadius:10, padding:'10px 14px', textAlign:'center', flex:1 });
const secH  = { fontSize:13, fontWeight:600, marginBottom:12, color:'#e2e8f0' };
const row   = { display:'flex', gap:8, alignItems:'flex-end', marginBottom:8 };
const addBtn= { padding:'7px 12px', borderRadius:7, border:'1px solid #6c63ff', background:'rgba(108,99,255,.1)', color:'#6c63ff', fontSize:11, cursor:'pointer', whiteSpace:'nowrap' };
const delBtn= { padding:'5px 9px', borderRadius:6, border:'1px solid rgba(239,68,68,.3)', background:'rgba(239,68,68,.08)', color:'#ef4444', fontSize:11, cursor:'pointer' };

const StatBox = ({ label: l, value, color='#6c63ff', sub }) => (
  <div style={stat(color)}>
    <div style={{ fontSize:22, fontWeight:700, color }}>{value}</div>
    <div style={{ fontSize:10, color:'#94a3b8', marginTop:2 }}>{l}</div>
    {sub && <div style={{ fontSize:9, color:'#475569', marginTop:1 }}>{sub}</div>}
  </div>
);

/* ── STEP COMPONENTS ─────────────────────────────────────────────────────── */

/* Step 0 — Project Info */
const StepProject = ({ data, onChange }) => (
  <div>
    <div style={secH}>📋 Project Information</div>
    <div style={card}>
      <label style={label}>Project Name *</label>
      <input style={inp} value={data.projectName} onChange={e=>onChange('projectName',e.target.value)} placeholder="e.g. Hospital Management System" />
      <label style={label}>Author / Estimator</label>
      <input style={inp} value={data.author} onChange={e=>onChange('author',e.target.value)} placeholder="Your name" />
      <label style={label}>Estimation Method</label>
      <select style={sel} value={data.method} onChange={e=>onChange('method',e.target.value)}>
        <option value="both">Both FPA + UCP</option>
        <option value="fpa">FPA Only</option>
        <option value="ucp">UCP Only</option>
      </select>
      <label style={label}>Description</label>
      <textarea style={{...inp, resize:'vertical', height:70}} value={data.description} onChange={e=>onChange('description',e.target.value)} placeholder="Brief project description…" />
    </div>
  </div>
);

/* Step 1 — FPA Data Entry */
const StepFPA = ({ data, onChange }) => {
  const addItem = (type) => {
    const newItem = { name:'', complexity:'Average', count:1, det:5, ftr:1, ret:1 };
    onChange(type, [...(data[type]||[]), newItem]);
  };
  const updateItem = (type, idx, field, val) => {
    const arr = [...(data[type]||[])];
    arr[idx] = { ...arr[idx], [field]: val };
    onChange(type, arr);
  };
  const removeItem = (type, idx) => {
    onChange(type, (data[type]||[]).filter((_,i)=>i!==idx));
  };

  const types = [
    { key:'ei',  label:'External Inputs (EI)',          hint:'Screens, forms, batch inputs that update ILFs' },
    { key:'eo',  label:'External Outputs (EO)',          hint:'Reports, screens, batch outputs derived from data' },
    { key:'eq',  label:'External Inquiries (EQ)',        hint:'Online queries that retrieve data without updating' },
    { key:'ilf', label:'Internal Logical Files (ILF)',   hint:'Logical groups of data maintained by the system' },
    { key:'eif', label:'External Interface Files (EIF)', hint:'Files maintained by other applications' },
  ];
  const isFile = (k) => k==='ilf'||k==='eif';

  return (
    <div>
      <div style={secH}>📊 Function Point Analysis — Data Entry</div>
      <div style={{ fontSize:11, color:'#94a3b8', marginBottom:14 }}>
        Add each functional element. Complexity is auto-suggested based on DET/FTR/RET values.
      </div>

      {types.map(({ key, label: lbl, hint }) => (
        <div key={key} style={card}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <div>
              <span style={{ fontSize:12, fontWeight:600, color:'#e2e8f0' }}>{lbl}</span>
              <div style={{ fontSize:10, color:'#475569', marginTop:2 }}>{hint}</div>
            </div>
            <button style={addBtn} onClick={()=>addItem(key)}>+ Add</button>
          </div>

          {!(data[key]?.length) && <div style={{ fontSize:11, color:'#475569', textAlign:'center', padding:'8px 0' }}>No items yet — click Add</div>}

          {(data[key]||[]).map((item, idx) => (
            <div key={idx} style={{ background:'#13161e', borderRadius:8, padding:'10px 12px', marginBottom:8 }}>
              <div style={row}>
                <div style={{ flex:2 }}>
                  <div style={{ fontSize:10, color:'#94a3b8', marginBottom:4 }}>Name</div>
                  <input style={{ ...inp, marginBottom:0 }} value={item.name} onChange={e=>updateItem(key,idx,'name',e.target.value)} placeholder={`${lbl} name`} />
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:10, color:'#94a3b8', marginBottom:4 }}>Count</div>
                  <input style={{ ...inp, marginBottom:0 }} type="number" min="1" value={item.count} onChange={e=>updateItem(key,idx,'count',e.target.value)} />
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:10, color:'#94a3b8', marginBottom:4 }}>DET</div>
                  <input style={{ ...inp, marginBottom:0 }} type="number" min="1" value={item.det} onChange={e=>updateItem(key,idx,'det',e.target.value)} />
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:10, color:'#94a3b8', marginBottom:4 }}>{isFile(key)?'RET':'FTR'}</div>
                  <input style={{ ...inp, marginBottom:0 }} type="number" min="1" value={isFile(key)?item.ret:item.ftr} onChange={e=>updateItem(key,idx,isFile(key)?'ret':'ftr',e.target.value)} />
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:10, color:'#94a3b8', marginBottom:4 }}>Complexity</div>
                  <select style={{ ...sel, marginBottom:0 }} value={item.complexity} onChange={e=>updateItem(key,idx,'complexity',e.target.value)}>
                    <option>Low</option><option>Average</option><option>High</option>
                  </select>
                </div>
                <div style={{ flex:0 }}>
                  <div style={{ fontSize:10, color:'transparent', marginBottom:4 }}>Del</div>
                  <button style={delBtn} onClick={()=>removeItem(key,idx)}>✕</button>
                </div>
              </div>
              <div style={{ fontSize:9, color:'#475569' }}>
                Guide: {COMPLEXITY_GUIDE[key.toUpperCase()]?.[item.complexity]||''}
                &nbsp;·&nbsp; Weight: {WEIGHTS[key.toUpperCase()]?.[item.complexity]||'?'} × {item.count} = <strong style={{color:'#6c63ff'}}>{(WEIGHTS[key.toUpperCase()]?.[item.complexity]||0)*item.count} FP</strong>
              </div>
            </div>
          ))}
        </div>
      ))}

      {/* GSC */}
      <div style={card}>
        <div style={{ fontSize:12, fontWeight:600, color:'#e2e8f0', marginBottom:10 }}>
          General System Characteristics (GSC) — 0 (no influence) to 5 (strong influence)
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px 16px' }}>
          {GSC_NAMES.map((name, i) => (
            <div key={i} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'5px 8px', background:'#13161e', borderRadius:6 }}>
              <span style={{ fontSize:10, color:'#94a3b8', flex:1 }}>{name}</span>
              <select style={{ ...sel, width:60, marginBottom:0, fontSize:11 }} value={(data.gsc||[])[i]||0} onChange={e=>{
                const g=[...(data.gsc||Array(14).fill(0))]; g[i]=Number(e.target.value); onChange('gsc',g);
              }}>
                {[0,1,2,3,4,5].map(v=><option key={v} value={v}>{v}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* Step 2 — UCP Data Entry */
const StepUCP = ({ data, onChange }) => {
  const addActor = () => onChange('actors', [...(data.actors||[]), { name:'', complexity:'Average' }]);
  const addUC    = () => onChange('useCases', [...(data.useCases||[]), { name:'', transactions:4, complexity:'' }]);
  const upA = (i,f,v) => { const a=[...(data.actors||[])]; a[i]={...a[i],[f]:v}; onChange('actors',a); };
  const upU = (i,f,v) => { const u=[...(data.useCases||[])]; u[i]={...u[i],[f]:v}; onChange('useCases',u); };
  const delA = (i) => onChange('actors',(data.actors||[]).filter((_,j)=>j!==i));
  const delU = (i) => onChange('useCases',(data.useCases||[]).filter((_,j)=>j!==i));

  return (
    <div>
      <div style={secH}>🎯 Use Case Points — Data Entry</div>

      {/* Actors */}
      <div style={card}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
          <div>
            <span style={{ fontSize:12, fontWeight:600, color:'#e2e8f0' }}>Actors</span>
            <div style={{ fontSize:10, color:'#475569' }}>Simple=API, Average=Protocol, Complex=Human GUI</div>
          </div>
          <button style={addBtn} onClick={addActor}>+ Add Actor</button>
        </div>
        {!(data.actors?.length) && <div style={{ fontSize:11, color:'#475569', textAlign:'center', padding:8 }}>No actors yet</div>}
        {(data.actors||[]).map((a,i)=>(
          <div key={i} style={row}>
            <input style={{ ...inp, flex:3, marginBottom:0 }} value={a.name} onChange={e=>upA(i,'name',e.target.value)} placeholder="Actor name (e.g. Admin User)" />
            <select style={{ ...sel, flex:1, marginBottom:0 }} value={a.complexity} onChange={e=>upA(i,'complexity',e.target.value)}>
              {Object.keys(ACTOR_WEIGHTS).map(c=><option key={c}>{c}</option>)}
            </select>
            <span style={{ fontSize:10, color:'#6c63ff', width:30, textAlign:'center' }}>W:{ACTOR_WEIGHTS[a.complexity]||2}</span>
            <button style={delBtn} onClick={()=>delA(i)}>✕</button>
          </div>
        ))}
      </div>

      {/* Use Cases */}
      <div style={card}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
          <div>
            <span style={{ fontSize:12, fontWeight:600, color:'#e2e8f0' }}>Use Cases</span>
            <div style={{ fontSize:10, color:'#475569' }}>Simple≤3 transactions, Average 4-7, Complex 7+</div>
          </div>
          <button style={addBtn} onClick={addUC}>+ Add Use Case</button>
        </div>
        {!(data.useCases?.length) && <div style={{ fontSize:11, color:'#475569', textAlign:'center', padding:8 }}>No use cases yet</div>}
        {(data.useCases||[]).map((uc,i)=>{
          const auto = classifyUC(uc.transactions);
          const c    = uc.complexity || auto;
          return (
            <div key={i} style={row}>
              <input style={{ ...inp, flex:3, marginBottom:0 }} value={uc.name} onChange={e=>upU(i,'name',e.target.value)} placeholder="Use case name" />
              <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
                <span style={{ fontSize:9, color:'#94a3b8', marginBottom:3 }}>Transactions</span>
                <input style={{ ...inp, width:80, marginBottom:0 }} type="number" min="1" value={uc.transactions} onChange={e=>upU(i,'transactions',e.target.value)} />
              </div>
              <select style={{ ...sel, flex:1, marginBottom:0 }} value={c} onChange={e=>upU(i,'complexity',e.target.value)}>
                {Object.keys(UC_WEIGHTS).map(k=><option key={k}>{k}</option>)}
              </select>
              <span style={{ fontSize:10, color:'#6c63ff', width:32, textAlign:'center' }}>W:{UC_WEIGHTS[c]||10}</span>
              <button style={delBtn} onClick={()=>delU(i)}>✕</button>
            </div>
          );
        })}
      </div>

      {/* TCF */}
      <div style={card}>
        <div style={{ fontSize:12, fontWeight:600, color:'#e2e8f0', marginBottom:10 }}>Technical Complexity Factors (0–5)</div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'5px 14px' }}>
          {TCF_FACTORS.map((f,i)=>(
            <div key={f.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'4px 8px', background:'#13161e', borderRadius:6 }}>
              <span style={{ fontSize:10, color:'#94a3b8', flex:1 }}>{f.id}: {f.name}</span>
              <span style={{ fontSize:9, color:'#475569', marginRight:6 }}>×{f.weight}</span>
              <select style={{ ...sel, width:55, marginBottom:0, fontSize:11 }} value={(data.tcf||[])[i]||0} onChange={e=>{
                const t=[...(data.tcf||Array(13).fill(0))]; t[i]=Number(e.target.value); onChange('tcf',t);
              }}>
                {[0,1,2,3,4,5].map(v=><option key={v}>{v}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* ECF */}
      <div style={card}>
        <div style={{ fontSize:12, fontWeight:600, color:'#e2e8f0', marginBottom:10 }}>Environmental Complexity Factors (0–5)</div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'5px 14px' }}>
          {ECF_FACTORS.map((f,i)=>(
            <div key={f.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'4px 8px', background:'#13161e', borderRadius:6 }}>
              <span style={{ fontSize:10, color:'#94a3b8', flex:1 }}>{f.id}: {f.name}</span>
              <span style={{ fontSize:9, color:'#475569', marginRight:6 }}>×{f.weight}</span>
              <select style={{ ...sel, width:55, marginBottom:0, fontSize:11 }} value={(data.ecf||[])[i]||0} onChange={e=>{
                const ec=[...(data.ecf||Array(8).fill(0))]; ec[i]=Number(e.target.value); onChange('ecf',ec);
              }}>
                {[0,1,2,3,4,5].map(v=><option key={v}>{v}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* Step 3 — Results */
const StepResults = ({ fpaResult, ucpResult }) => {
  if (!fpaResult && !ucpResult) return <div style={{ color:'#475569', textAlign:'center', padding:40 }}>Calculate first to see results here.</div>;

  return (
    <div>
      <div style={secH}>📈 Estimation Results</div>

      {fpaResult && (
        <div style={card}>
          <div style={{ fontSize:12, fontWeight:600, color:'#e2e8f0', marginBottom:12 }}>Function Point Analysis</div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:14 }}>
            <StatBox label="UFP" value={fpaResult.summary.UFP} color="#6c63ff" />
            <StatBox label="VAF" value={fpaResult.summary.VAF} color="#94a3b8" />
            <StatBox label="AFP" value={fpaResult.summary.AFP} color="#10b981" sub="Adjusted FP" />
            <StatBox label="Effort (hrs)" value={fpaResult.summary.effortHours} color="#f59e0b" />
            <StatBox label="Effort (months)" value={fpaResult.summary.effortMonths} color="#06b6d4" />
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:6 }}>
            {['EI','EO','EQ','ILF','EIF'].map(t=>(
              <div key={t} style={{ background:'#13161e', borderRadius:8, padding:'8px 10px', textAlign:'center' }}>
                <div style={{ fontSize:16, fontWeight:700, color:'#6c63ff' }}>{fpaResult.breakdown[t]?.totalFP||0}</div>
                <div style={{ fontSize:9, color:'#94a3b8', marginTop:2 }}>{t} ({fpaResult.breakdown[t]?.count||0} items)</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {ucpResult && (
        <div style={card}>
          <div style={{ fontSize:12, fontWeight:600, color:'#e2e8f0', marginBottom:12 }}>Use Case Points</div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:14 }}>
            <StatBox label="UAW"  value={ucpResult.summary.UAW}          color="#8b5cf6" />
            <StatBox label="UUCW" value={ucpResult.summary.UUCW}         color="#8b5cf6" />
            <StatBox label="TCF"  value={ucpResult.summary.TCF}          color="#94a3b8" />
            <StatBox label="ECF"  value={ucpResult.summary.ECF}          color="#94a3b8" />
            <StatBox label="UCP"  value={ucpResult.summary.UCP}          color="#10b981" sub="Final UCP" />
            <StatBox label="Effort (hrs)" value={ucpResult.summary.effortHours} color="#f59e0b" />
            <StatBox label="Days" value={ucpResult.summary.effortDays}   color="#06b6d4" />
            <StatBox label="Months" value={ucpResult.summary.effortMonths} color="#ec4899" />
          </div>
          <div style={{ fontSize:10, color:'#94a3b8' }}>
            Productivity: <strong style={{color:'#e2e8f0'}}>{ucpResult.summary.productivity}</strong>
            &nbsp;· Rate: <strong style={{color:'#e2e8f0'}}>{ucpResult.summary.rateHrsPerUCP} hrs/UCP</strong>
            &nbsp;· UUCP: <strong style={{color:'#e2e8f0'}}>{ucpResult.summary.UUCP}</strong>
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Main wizard ─────────────────────────────────────────────────────────── */
const STEPS = ['Project Info','FPA Data','UCP Data','Results'];

const EstimationWizard = () => {
  const [step, setStep]     = useState(0);
  const [busy, setBusy]     = useState(false);
  const [error, setError]   = useState('');
  const [fpaResult, setFPA] = useState(null);
  const [ucpResult, setUCP] = useState(null);

  const [project, setProject] = useState({ projectName:'', author:'', method:'both', description:'' });
  const [fpaData, setFpaData] = useState({ ei:[], eo:[], eq:[], ilf:[], eif:[], gsc:Array(14).fill(0) });
  const [ucpData, setUcpData] = useState({ actors:[], useCases:[], tcf:Array(13).fill(0), ecf:Array(8).fill(0) });

  const updateProject = (k,v) => setProject(p=>({...p,[k]:v}));
  const updateFPA     = (k,v) => setFpaData(p=>({...p,[k]:v}));
  const updateUCP     = (k,v) => setUcpData(p=>({...p,[k]:v}));

  const canNext = () => {
    if (step===0) return project.projectName.trim().length > 0;
    return true;
  };

  const calculate = async () => {
    setBusy(true); setError('');
    try {
      const m = project.method;
      const [fRes, uRes] = await Promise.all([
        (m==='fpa'||m==='both') ? estimationAPI.calcFPA({ ...fpaData }) : Promise.resolve(null),
        (m==='ucp'||m==='both') ? estimationAPI.calcUCP({ ...ucpData, projectName:project.projectName }) : Promise.resolve(null),
      ]);
      if (fRes) setFPA(fRes);
      if (uRes) setUCP(uRes);
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setBusy(false);
    }
  };

  const downloadPDF = async () => {
    setBusy(true); setError('');
    try {
      const blob = await estimationAPI.generateReport({
        projectName: project.projectName,
        fpaData    : project.method!=='ucp' ? fpaData : undefined,
        ucpData    : project.method!=='fpa' ? ucpData : undefined,
        meta       : { author: project.author, description: project.description },
      });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `${project.projectName||'Project'}_Estimation_Report.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('PDF generation failed: ' + err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ height:'100%', display:'flex', flexDirection:'column', background:'#0d0f14' }}>
      {/* Step indicator */}
      <div style={{ padding:'12px 20px', background:'#13161e', borderBottom:'1px solid rgba(255,255,255,.07)', display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>
        {STEPS.map((s,i)=>(
          <React.Fragment key={s}>
            <div style={{
              padding:'4px 12px', borderRadius:16, fontSize:11, fontWeight:500, cursor:'pointer',
              background: i===step?'#6c63ff':i<step?'rgba(16,185,129,.15)':'#1a1e28',
              color: i===step?'#fff':i<step?'#10b981':'#475569',
              border:`1px solid ${i===step?'#6c63ff':i<step?'#10b981':'rgba(255,255,255,.07)'}`,
            }} onClick={()=>i<step&&setStep(i)}>
              {i<step?'✓ ':''}{s}
            </div>
            {i<STEPS.length-1 && <div style={{ width:20, height:1, background:'rgba(255,255,255,.1)' }} />}
          </React.Fragment>
        ))}
        <div style={{flex:1}} />
        {step===3 && (
          <button onClick={downloadPDF} disabled={busy} style={{
            padding:'6px 14px', borderRadius:7, background:'#10b981', border:'none',
            color:'#fff', fontSize:12, fontWeight:500, cursor:'pointer',
          }}>
            {busy?'Generating…':'⬇ Download PDF Report'}
          </button>
        )}
      </div>

      {/* Content */}
      <div style={{ flex:1, overflowY:'auto', padding:'16px 20px' }}>
        {error && <div style={{ background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.3)', borderRadius:8, padding:'10px 14px', marginBottom:12, fontSize:12, color:'#ef4444' }}>⚠ {error}</div>}
        {step===0 && <StepProject data={project} onChange={updateProject} />}
        {step===1 && <StepFPA data={fpaData} onChange={updateFPA} />}
        {step===2 && <StepUCP data={ucpData} onChange={updateUCP} />}
        {step===3 && <StepResults fpaResult={fpaResult} ucpResult={ucpResult} />}
      </div>

      {/* Navigation */}
      <div style={{ padding:'12px 20px', borderTop:'1px solid rgba(255,255,255,.07)', display:'flex', justifyContent:'space-between', flexShrink:0, background:'#13161e' }}>
        <button className="btn" onClick={()=>setStep(s=>Math.max(0,s-1))} disabled={step===0}>← Back</button>
        <div style={{ display:'flex', gap:8 }}>
          {step < 2 && <button className="btn primary" onClick={()=>setStep(s=>s+1)} disabled={!canNext()}>Next →</button>}
          {step === 2 && <button className="btn primary" onClick={calculate} disabled={busy}>{busy?'Calculating…':'Calculate & Generate Results'}</button>}
          {step === 3 && <button className="btn" onClick={()=>setStep(0)}>↺ Start Over</button>}
        </div>
      </div>
    </div>
  );
};

export default EstimationWizard;
