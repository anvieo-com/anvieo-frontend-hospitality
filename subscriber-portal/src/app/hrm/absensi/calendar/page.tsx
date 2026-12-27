'use client';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { RefreshCw, Search, ChevronLeft, ChevronRight, Calendar, User, Loader2, AlertCircle, CheckCircle, Clock, XCircle, MinusCircle, MapPin } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { cookieHelper } from '@/lib/cookieHelper';

const STATUS_CFG: Record<string, { color: string; bg: string; icon: any; label: string }> = {
  present: { color: '#166534', bg: '#dcfce7', icon: CheckCircle, label: 'Hadir' },
  late:    { color: '#854d0e', bg: '#fef9c3', icon: Clock, label: 'Terlambat' },
  absent:  { color: '#991b1b', bg: '#fee2e2', icon: XCircle, label: 'Tidak Hadir' },
  leave:   { color: '#581c87', bg: '#faf5ff', icon: MinusCircle, label: 'Cuti' },
  half_day:{ color: '#9a3412', bg: '#fff7ed', icon: Clock, label: 'Setengah Hari' },
  holiday: { color: '#64748b', bg: '#f1f5f9', icon: Calendar, label: 'Libur' },
};
const DAYS = ['Sen','Sel','Rab','Kam','Jum','Sab','Min'];
const MONTHS_ID = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

function daysInMonth(y: number, m: number) { return new Date(y, m + 1, 0).getDate(); }
function firstDayOffset(y: number, m: number) { const d = new Date(y, m, 1).getDay(); return d === 0 ? 6 : d - 1; }
function fmtKey(d: Date) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function sameDay(a: Date, b: Date) { return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate(); }

function recStatus(r: any) {
  const s = (r.status||'').toLowerCase();
  if (s==='late') return 'late'; if (s==='absent') return 'absent'; if (s==='leave') return 'leave';
  if (s==='half_day') return 'half_day'; if (s==='holiday') return 'holiday';
  if (!r.clock_in) return 'absent'; return 'present';
}

function SelectMini({ value, onChange, options, placeholder, icon: Ico }: { value: string; onChange: (v:string)=>void; options: {value:string;label:string}[]; placeholder: string; icon?: any }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const deduped = useMemo(() => Array.from(new Map(options.map(o=>[o.value,o])).values()), [options]);
  const sel = deduped.find(o => o.value === value);
  const filtered = q ? deduped.filter(o => o.label.toLowerCase().includes(q.toLowerCase())) : deduped;

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div ref={wrapRef} style={{ position:'relative' }}>
      <div onClick={() => { setOpen(!open); setQ(''); }} style={{ display:'flex',alignItems:'center',gap:6,background:'#f8fafc',border:'1px solid #e2e8f0',borderRadius:8,padding:'6px 12px',fontSize:11,fontWeight:600,color:value?'#0f172a':'#64748b',cursor:'pointer',minWidth:160,justifyContent:'space-between' }}>
        <div style={{ display:'flex',alignItems:'center',gap:5,overflow:'hidden' }}>
          {Ico && <Ico size={12} />}
          <span style={{ overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:120 }}>{sel?sel.label:placeholder}</span>
        </div>
        <span style={{ fontSize:8,color:'#94a3b8' }}>▼</span>
      </div>
      {open && (
        <div style={{ position:'absolute',top:'100%',left:0,marginTop:4,width:240,background:'white',border:'1px solid #e2e8f0',borderRadius:8,boxShadow:'0 10px 15px -3px rgba(0,0,0,0.1)',zIndex:9999,display:'flex',flexDirection:'column',maxHeight:280,overflow:'hidden' }}>
          <div style={{ padding:6,borderBottom:'1px solid #f1f5f9' }}>
            <div style={{ position:'relative' }}>
              <Search size={11} style={{ position:'absolute',left:7,top:'50%',transform:'translateY(-50%)',color:'#94a3b8' }} />
              <input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Cari..." style={{ width:'100%',padding:'5px 8px 5px 22px',border:'1px solid #cbd5e1',borderRadius:4,fontSize:11,outline:'none',color:'#0f172a',boxSizing:'border-box' }} />
            </div>
          </div>
          <div style={{ overflowY:'auto',flex:1 }}>
            {filtered.map(o => (
              <div key={o.value} onClick={()=>{onChange(o.value);setOpen(false);setQ('');}} style={{ padding:'6px 10px',fontSize:11,cursor:'pointer',color:o.value===value?'#2563eb':'#334155',background:o.value===value?'#eff6ff':'transparent',fontWeight:o.value===value?600:400 }}
                onMouseEnter={e=>{if(o.value!==value)e.currentTarget.style.background='#f8fafc';}}
                onMouseLeave={e=>{e.currentTarget.style.background=o.value===value?'#eff6ff':'transparent';}}>
                {o.label}
              </div>
            ))}
            {filtered.length===0 && <div style={{ padding:10,textAlign:'center',fontSize:11,color:'#94a3b8' }}>Tidak ditemukan</div>}
          </div>
        </div>
      )}
    </div>
  );
}

function SelectGrouped({ value, onChange, groups, placeholder, icon: Ico }: { value: string; onChange: (v:string)=>void; groups: {label:string;options:{value:string;label:string}[]}[]; placeholder: string; icon?: any }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const allOpts = useMemo(() => groups.flatMap(g=>g.options), [groups]);
  const sel = allOpts.find(o => o.value === value);

  const filteredGroups = useMemo(() => {
    if (!q) return groups;
    const lq = q.toLowerCase();
    return groups.map(g => ({ ...g, options: g.options.filter(o => o.label.toLowerCase().includes(lq)) })).filter(g => g.options.length > 0);
  }, [groups, q]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div ref={wrapRef} style={{ position:'relative' }}>
      <div onClick={() => { setOpen(!open); setQ(''); }} style={{ display:'flex',alignItems:'center',gap:6,background:'#f8fafc',border:'1px solid #e2e8f0',borderRadius:8,padding:'6px 12px',fontSize:11,fontWeight:600,color:value?'#0f172a':'#64748b',cursor:'pointer',minWidth:160,justifyContent:'space-between' }}>
        <div style={{ display:'flex',alignItems:'center',gap:5,overflow:'hidden' }}>
          {Ico && <Ico size={12} />}
          <span style={{ overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:120 }}>{sel?sel.label:placeholder}</span>
        </div>
        <span style={{ fontSize:8,color:'#94a3b8' }}>▼</span>
      </div>
      {open && (
        <div style={{ position:'absolute',top:'100%',left:0,marginTop:4,width:280,background:'white',border:'1px solid #e2e8f0',borderRadius:8,boxShadow:'0 10px 15px -3px rgba(0,0,0,0.1)',zIndex:9999,display:'flex',flexDirection:'column',maxHeight:320,overflow:'hidden' }}>
          <div style={{ padding:6,borderBottom:'1px solid #f1f5f9' }}>
            <div style={{ position:'relative' }}>
              <Search size={11} style={{ position:'absolute',left:7,top:'50%',transform:'translateY(-50%)',color:'#94a3b8' }} />
              <input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Cari wilayah..." style={{ width:'100%',padding:'5px 8px 5px 22px',border:'1px solid #cbd5e1',borderRadius:4,fontSize:11,outline:'none',color:'#0f172a',boxSizing:'border-box' }} />
            </div>
          </div>
          <div style={{ overflowY:'auto',flex:1 }}>
            <div onClick={()=>{onChange('');setOpen(false);setQ('');}} style={{ padding:'6px 10px',fontSize:11,cursor:'pointer',color:value===''?'#2563eb':'#334155',background:value===''?'#eff6ff':'transparent',fontWeight:value===''?600:400,borderBottom:'1px solid #f1f5f9' }}
              onMouseEnter={e=>{if(value!=='')e.currentTarget.style.background='#f8fafc';}}
              onMouseLeave={e=>{e.currentTarget.style.background=value===''?'#eff6ff':'transparent';}}>
              {placeholder}
            </div>
            {filteredGroups.map(g => (
              <div key={g.label}>
                <div style={{ padding:'6px 10px 3px',fontSize:9,fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:0.5,background:'#f8fafc',borderTop:'1px solid #f1f5f9' }}>{g.label}</div>
                {g.options.map(o => (
                  <div key={o.value} onClick={()=>{onChange(o.value);setOpen(false);setQ('');}} style={{ padding:'5px 10px 5px 18px',fontSize:11,cursor:'pointer',color:o.value===value?'#2563eb':'#334155',background:o.value===value?'#eff6ff':'transparent',fontWeight:o.value===value?600:400 }}
                    onMouseEnter={e=>{if(o.value!==value)e.currentTarget.style.background='#f8fafc';}}
                    onMouseLeave={e=>{e.currentTarget.style.background=o.value===value?'#eff6ff':'transparent';}}>
                    {o.label}
                  </div>
                ))}
              </div>
            ))}
            {filteredGroups.length===0 && <div style={{ padding:10,textAlign:'center',fontSize:11,color:'#94a3b8' }}>Tidak ditemukan</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AttendanceCalendarPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selDate, setSelDate] = useState<Date|null>(null);
  const [selEmp, setSelEmp] = useState('');
  const [selWilayah, setSelWilayah] = useState('');
  const [selJB, setSelJB] = useState('');
  const [records, setRecords] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [wilayahList, setWilayahList] = useState<any[]>([]);
  const [jbList, setJbList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string|null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest('/hrm/karyawan/org-hierarchy').catch(() => ({})),
      apiRequest('/hrm/masters/wilayah').catch(() => []),
    ]).then(([hier, wil]) => {
      if (Array.isArray(hier?.jenis_bisnis)) setJbList(hier.jenis_bisnis);
      if (Array.isArray(wil)) setWilayahList(wil);
    });
  }, []);

  const filteredWilayah = useMemo(() => {
    if (!selJB) return wilayahList;
    return wilayahList.filter((w: any) => w.jenis_bisnis === selJB);
  }, [wilayahList, selJB]);

  const selectedWilayahObj = useMemo(() => {
    if (!selWilayah) return null;
    return wilayahList.find((w: any) => String(w.id) === selWilayah) || null;
  }, [selWilayah, wilayahList]);

  const fetchEmps = useCallback(async () => {
    if (!selWilayah) { setEmployees([]); return; }
    try {
      const params = new URLSearchParams({ page:'1', limit:'9999', active:'true' });
      params.set('id_wilayah', selWilayah);
      const d = await apiRequest(`/hrm/attendance/employee-options?${params}`);
      setEmployees(Array.isArray(d?.items) ? d.items : Array.isArray(d) ? d : []);
    } catch { setEmployees([]); }
  }, [selWilayah]);

  const fetchData = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const p = new URLSearchParams({ year:String(year), month:String(month+1) });
      if (selectedWilayahObj?.id_prov) p.set('id_prov', selectedWilayahObj.id_prov);
      if (selEmp) p.set('employee_id', selEmp);
      const d = await apiRequest(`/hrm/attendance/calendar?${p}`);
      setRecords(Array.isArray(d) ? d : []);
    } catch(e:any) { setError(e.message||'Gagal memuat'); }
    finally { setLoading(false); }
  }, [year, month, selEmp, selectedWilayahObj]);

  useEffect(() => { fetchEmps(); }, [fetchEmps]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const byDate = useMemo(() => {
    const m: Record<string,any[]> = {};
    for (const r of records) { const k = r.date?.substring(0,10); if(k){if(!m[k])m[k]=[]; m[k].push(r);} }
    return m;
  }, [records]);

  const summary = useMemo(() => {
    const s = { present:0,late:0,absent:0,leave:0 };
    const rel = selEmp ? records.filter(r=>r.employee_id===selEmp) : records;
    for (const r of rel) { const k = recStatus(r); if(k in s) s[k as keyof typeof s]++; }
    return s;
  }, [records, selEmp]);

  const calDays = useMemo(() => Array.from({length:daysInMonth(year,month)},(_,i)=>new Date(year,month,i+1)), [year,month]);
  const offset = useMemo(() => firstDayOffset(year,month), [year,month]);
  const todayKey = fmtKey(new Date());

  const wilayahGroups = useMemo(() => {
    const map = new Map<string, {value:string;label:string}[]>();
    for (const w of filteredWilayah) {
      const jb = (w as any).jenis_bisnis || 'Lainnya';
      if (!map.has(jb)) map.set(jb, []);
      map.get(jb)!.push({ value: String(w.id), label: w.name });
    }
    return Array.from(map.entries()).map(([label, options]) => ({ label, options }));
  }, [filteredWilayah]);

  const dateRecs = useMemo(() => {
    if(!selDate) return [];
    let r = byDate[fmtKey(selDate)] || [];
    if(selEmp) r = r.filter(x=>x.employee_id===selEmp);
    return r;
  }, [selDate, byDate, selEmp]);

  const dateCounts = useMemo(() => {
    const c: Record<string,number> = {};
    for(const r of dateRecs){const s=recStatus(r);c[s]=(c[s]||0)+1;}
    return c;
  }, [dateRecs]);

  const nav = (d: number) => { setSelDate(null); let m2=month+d,y2=year; if(m2<0){m2=11;y2--;} if(m2>11){m2=0;y2++;} setMonth(m2); setYear(y2); };
  const goToday = () => { const t=new Date(); setYear(t.getFullYear()); setMonth(t.getMonth()); setSelDate(t); };

  const getDots = (d: Date) => {
    const recs = byDate[fmtKey(d)] || [];
    const rel = selEmp ? recs.filter(r=>r.employee_id===selEmp) : recs;
    if(!rel.length) return null;
    const uniq = [...new Set(rel.map(recStatus))].slice(0,4);
    return uniq.map((s,i) => { const c=STATUS_CFG[s]; return c ? <span key={i} style={{display:'inline-block',width:6,height:6,borderRadius:'50%',background:c.color}} /> : null; });
  };

  const getBadge = (d: Date) => {
    const recs = byDate[fmtKey(d)] || [];
    const r = recs.find(x=>x.employee_id===selEmp);
    if(!r) return null;
    const c = STATUS_CFG[recStatus(r)]; if(!c) return null;
    const I = c.icon;
    return <span style={{display:'inline-flex',alignItems:'center',gap:2,fontSize:8,fontWeight:700,color:c.color,background:c.bg,padding:'1px 4px',borderRadius:3,lineHeight:'12px'}}><I size={8}/>{c.label}</span>;
  };

  const wkend = (d: Date) => { const x=d.getDay(); return x===0||x===6; };

  const empInfo = selEmp ? employees.find(e=>e.id===selEmp) : null;

  return (
    <div style={{ display:'flex',flexDirection:'column',height:'calc(100vh - 48px)',overflow:'hidden',background:'white' }}>

      {/* HEADER */}
      <div style={{ background:'white',padding:'10px 28px',borderBottom:'1px solid #e2e8f0',display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0,gap:12 }}>
        <div>
          <h1 style={{ fontSize:18,fontWeight:800,color:'#0f172a',margin:0 }}>Kalender Kehadiran</h1>
          <p style={{ color:'#64748b',margin:'2px 0 0',fontSize:11 }}>Lihat kehadiran karyawan dalam tampilan kalender</p>
        </div>
        <div style={{ display:'flex',gap:10,alignItems:'center' }}>
          <SelectMini value={selJB} onChange={v=>{setSelJB(v);setSelWilayah('');setSelEmp('');}} options={[{value:'',label:'Semua Jenis Bisnis'},...Array.from(new Map(jbList.map((j:any)=>[j.name||String(j.id),{value:j.name||String(j.id),label:j.name||String(j.id)}])).values())]} placeholder="Semua Jenis Bisnis" icon={MapPin} />
          <SelectGrouped value={selWilayah} onChange={v=>{setSelWilayah(v);setSelEmp('');}} groups={wilayahGroups} placeholder="Semua Wilayah" icon={MapPin} />
          <SelectMini value={selEmp} onChange={v=>setSelEmp(v)} options={[{value:'',label: selWilayah ? 'Semua Karyawan' : 'Pilih wilayah dahulu'},...Array.from(new Map(employees.map((e:any)=>[String(e.id),{value:String(e.id),label:`${e.emp_number?e.emp_number+' - ':''}${e.name}`}])).values())]} placeholder={selWilayah ? 'Semua Karyawan' : 'Pilih wilayah dahulu'} icon={User} />
          <button onClick={()=>{fetchEmps();fetchData();}} style={{ background:'#f1f5f9',border:'1px solid #e2e8f0',borderRadius:8,padding:'6px 12px',fontSize:11,fontWeight:700,color:'#475569',cursor:'pointer',display:'flex',alignItems:'center',gap:5 }}><RefreshCw size={12}/>Refresh</button>
        </div>
      </div>

      {/* BODY */}
      <div style={{ display:'flex',flex:1,overflow:'hidden' }}>

        {/* LEFT: Calendar */}
        <div style={{ flex:1,overflow:'hidden',padding:'16px 24px',background:'#f8fafc',display:'flex',flexDirection:'column' }}>
          {/* Summary */}
          {empInfo && (
            <div style={{ background:'white',border:'1px solid #e2e8f0',borderRadius:10,padding:'10px 14px',marginBottom:12,display:'flex',alignItems:'center',gap:12,flexShrink:0 }}>
              <div style={{ width:36,height:36,borderRadius:'50%',background:'#2563eb',display:'flex',alignItems:'center',justifyContent:'center',color:'white',fontWeight:800,fontSize:13,flexShrink:0 }}>
                {empInfo.name?.split(' ').map((w:string)=>w[0]).join('').substring(0,2).toUpperCase()||'?'}
              </div>
              <div style={{ flex:1,minWidth:0 }}>
                <div style={{ fontSize:13,fontWeight:700,color:'#0f172a' }}>{empInfo.name}</div>
                <div style={{ fontSize:11,color:'#64748b',marginTop:1 }}>{empInfo.emp_number&&`${empInfo.emp_number} · `}{empInfo.position||'—'}</div>
              </div>
            </div>
          )}

          {/* Stats */}
          <div style={{ display:'flex',gap:10,marginBottom:12,flexShrink:0 }}>
            {[{k:'present',l:'Hadir',c:'#166534',bg:'#dcfce7'},{k:'late',l:'Terlambat',c:'#854d0e',bg:'#fef9c3'},{k:'absent',l:'Tidak Hadir',c:'#991b1b',bg:'#fee2e2'},{k:'leave',l:'Cuti',c:'#581c87',bg:'#faf5ff'}].map(s=>(
              <div key={s.k} style={{ background:s.bg,border:`1px solid ${s.c}20`,borderRadius:8,padding:'6px 12px',minWidth:80 }}>
                <div style={{ fontSize:16,fontWeight:800,color:s.c }}>{summary[s.k as keyof typeof summary]}</div>
                <div style={{ fontSize:9,fontWeight:600,color:s.c,opacity:0.8 }}>{s.l}</div>
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div style={{ background:'white',border:'1px solid #e2e8f0',borderRadius:10,overflow:'hidden',flex:1,display:'flex',flexDirection:'column' }}>
            {/* Month nav */}
            <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 16px',borderBottom:'1px solid #e2e8f0',flexShrink:0 }}>
              <button onClick={()=>nav(-1)} style={{ background:'#f1f5f9',border:'1px solid #e2e8f0',borderRadius:6,padding:'4px 8px',cursor:'pointer',display:'flex',alignItems:'center',color:'#475569' }}><ChevronLeft size={14}/></button>
              <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                <Calendar size={14} color="#2563eb"/>
                <span style={{ fontSize:14,fontWeight:700,color:'#0f172a' }}>{MONTHS_ID[month]} {year}</span>
                <button onClick={goToday} style={{ background:'#eff6ff',border:'1px solid #bfdbfe',borderRadius:4,padding:'2px 8px',fontSize:10,fontWeight:600,color:'#2563eb',cursor:'pointer' }}>Hari Ini</button>
              </div>
              <button onClick={()=>nav(1)} style={{ background:'#f1f5f9',border:'1px solid #e2e8f0',borderRadius:6,padding:'4px 8px',cursor:'pointer',display:'flex',alignItems:'center',color:'#475569' }}><ChevronRight size={14}/></button>
            </div>

            {loading ? (
              <div style={{ flex:1,display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:8,color:'#94a3b8' }}><Loader2 size={24} className="erp-spin"/><span style={{ fontSize:12 }}>Memuat data...</span></div>
            ) : error ? (
              <div style={{ flex:1,display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:8,color:'#ef4444' }}><AlertCircle size={24}/><span style={{ fontSize:12 }}>{error}</span></div>
            ) : (
              <div style={{ flex:1,display:'flex',flexDirection:'column',overflow:'hidden' }}>
                {/* Day headers */}
                <div style={{ display:'grid',gridTemplateColumns:'repeat(7,1fr)',borderBottom:'1px solid #e2e8f0',flexShrink:0 }}>
                  {DAYS.map((d,i)=>(
                    <div key={d} style={{ padding:'6px 4px',textAlign:'center',fontSize:10,fontWeight:700,color:i>=5?'#94a3b8':'#64748b',background:i>=5?'#f8fafc':'white',borderRight:i<6?'1px solid #f1f5f9':'none' }}>{d}</div>
                  ))}
                </div>
                {/* Calendar cells */}
                <div style={{ display:'grid',gridTemplateColumns:'repeat(7,1fr)',flex:1 }}>
                  {Array.from({length:offset}).map((_,i)=>(
                    <div key={`e-${i}`} style={{ background:'#fafafa',borderRight:(offset+i)%7<6?'1px solid #f1f5f9':'none',borderBottom:'1px solid #f1f5f9' }} />
                  ))}
                  {calDays.map((d,idx)=>{
                    const k=fmtKey(d); const today=k===todayKey; const wk=wkend(d); const sel=selDate&&sameDay(d,selDate);
                    const recs=byDate[k]||[]; const rel=selEmp?recs.filter(r=>r.employee_id===selEmp):recs; const has=rel.length>0;
                    const ci=(offset+idx)%7;
                    return (
                      <div key={k} onClick={()=>setSelDate(d)} style={{ padding:'3px 5px',background:sel?'#eff6ff':wk?'#f8fafc':'white',borderRight:ci<6?'1px solid #f1f5f9':'none',borderBottom:'1px solid #f1f5f9',cursor:'pointer',transition:'background 0.15s',overflow:'hidden' }}
                        onMouseEnter={e=>{if(!sel)e.currentTarget.style.background=wk?'#f1f5f9':'#fafcff';}}
                        onMouseLeave={e=>{if(!sel)e.currentTarget.style.background=wk?'#f8fafc':'white';}}>
                        <div style={{ display:'inline-flex',alignItems:'center',justifyContent:'center',width:20,height:20,borderRadius:'50%',fontSize:10,fontWeight:today?800:600,color:today?'white':wk?'#94a3b8':'#334155',background:today?'#2563eb':'transparent',border:today?'2px solid #2563eb':'none',boxShadow:today?'0 0 0 2px rgba(37,99,235,0.2)':'none' }}>{d.getDate()}</div>
                        {has&&<div style={{ marginTop:2,display:'flex',flexWrap:'wrap',gap:1,alignItems:'center' }}>{selEmp?getBadge(d):getDots(d)}</div>}
                      </div>
                    );
                  })}
                </div>
                {/* Legend */}
                <div style={{ display:'flex',gap:14,padding:'8px 12px',borderTop:'1px solid #e2e8f0',flexShrink:0,flexWrap:'wrap' }}>
                  {Object.entries(STATUS_CFG).map(([k,c])=>(
                    <div key={k} style={{ display:'flex',alignItems:'center',gap:4 }}><span style={{ display:'inline-block',width:7,height:7,borderRadius:'50%',background:c.color }}/><span style={{ fontSize:9,fontWeight:600,color:'#64748b' }}>{c.label}</span></div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Detail sidebar */}
        <div style={{ width:280,borderLeft:'1px solid #e2e8f0',background:'white',overflowY:'auto',padding:'16px',flexShrink:0 }}>
          {selDate ? (
            <>
              <div style={{ marginBottom:14 }}>
                <div style={{ fontSize:13,fontWeight:700,color:'#0f172a',marginBottom:2 }}>{selDate.toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'})}</div>
                <div style={{ fontSize:10,color:'#94a3b8' }}>{selDate.toLocaleDateString('id-ID',{weekday:'long'})}</div>
              </div>
              <div style={{ display:'flex',flexDirection:'column',gap:5,marginBottom:14 }}>
                {Object.entries(dateCounts).map(([s,n])=>{const c=STATUS_CFG[s];if(!c)return null;const I=c.icon;return(
                  <div key={s} style={{ display:'flex',justifyContent:'space-between',alignItems:'center',background:c.bg,borderRadius:6,padding:'5px 10px' }}>
                    <div style={{ display:'flex',alignItems:'center',gap:4 }}><I size={10}/><span style={{ fontSize:10,fontWeight:600,color:c.color }}>{c.label}</span></div>
                    <span style={{ fontSize:13,fontWeight:800,color:c.color }}>{n}</span>
                  </div>
                );})}
                {dateRecs.length===0&&<div style={{ textAlign:'center',padding:12,color:'#94a3b8',fontSize:11 }}>Tidak ada data</div>}
              </div>
              {dateRecs.length>0&&<>
                <div style={{ fontSize:10,fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:0.5,marginBottom:8 }}>Detail Karyawan</div>
                <div style={{ display:'flex',flexDirection:'column',gap:5 }}>
                  {dateRecs.map((r,i)=>{const s=recStatus(r);const c=STATUS_CFG[s];const I=c?.icon;return(
                    <div key={`${r.employee_id}-${i}`} style={{ display:'flex',alignItems:'center',gap:8,padding:'7px 10px',background:'#f8fafc',borderRadius:6,border:'1px solid #f1f5f9' }}>
                      <div style={{ width:26,height:26,borderRadius:'50%',background:c?.color||'#94a3b8',display:'flex',alignItems:'center',justifyContent:'center',color:'white',fontSize:8,fontWeight:800,flexShrink:0 }}>
                        {r.employee_name?.split(' ').map((w:string)=>w[0]).join('').substring(0,2).toUpperCase()||'?'}
                      </div>
                      <div style={{ flex:1,minWidth:0 }}>
                        <div style={{ fontSize:11,fontWeight:600,color:'#0f172a',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{r.employee_name}</div>
                        <div style={{ fontSize:9,color:'#94a3b8' }}>{r.employee_number||'—'}</div>
                      </div>
                      {c&&I&&<span style={{ display:'inline-flex',alignItems:'center',gap:2,fontSize:8,fontWeight:700,color:c.color,background:c.bg,padding:'2px 5px',borderRadius:3,flexShrink:0 }}><I size={8}/>{c.label}</span>}
                    </div>
                  );})}
                </div>
              </>}
            </>
          ) : (
            <div style={{ textAlign:'center',padding:'40px 16px',color:'#94a3b8' }}>
              <Calendar size={32} style={{ marginBottom:10,opacity:0.4 }}/>
              <p style={{ fontSize:12,fontWeight:600,margin:'0 0 4px' }}>Pilih Tanggal</p>
              <p style={{ fontSize:10,margin:0 }}>Klik pada tanggal untuk melihat detail</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
