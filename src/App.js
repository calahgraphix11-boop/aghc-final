import { useState, useEffect } from "react";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, updateDoc, doc, onSnapshot, query, orderBy } from "firebase/firestore";

// ── FIREBASE ─────────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyBUoLIbOufAbKfRQBEF1XS4fF-rtLA6HD0",
  authDomain: "aghc-clinic-a7956.firebaseapp.com",
  projectId: "aghc-clinic-a7956",
  storageBucket: "aghc-clinic-a7956.firebasestorage.app",
  messagingSenderId: "404159127350",
  appId: "1:404159127350:web:fcca00ba9984babab51d97"
};
const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);

// ── CLINIC DATA ───────────────────────────────────────────────────────────────
const CLINIC_NAME    = "Amazing Grace Health Center";
const CLINIC_SHORT   = "AGHC";
const CLINIC_TAGLINE = "Holistic Services with Humility";
const CLINIC_LOC     = "Mile Four, Nkwen — Bamenda, Alahlie Quarter";
const CLINIC_PHONES  = ["+237 678 278 252", "+237 670 629 996", "+237 683 158 193"];
const ADMIN_CREDS    = { username:"admin", password:"clinic2024" };
const DEFAULT_TPL    = `Hello [Name], this is a reminder from Amazing Grace Health Center (AGHC). You have an appointment on [Date] at [Time]. Reply YES to confirm or NO to reschedule.`;

const SERVICES = [
  "General Consultation","Admissions","Family Planning","Laboratory Services",
  "Dental Services","Physiotherapy","Ultrasound","Marital Screening",
  "Counseling","Minor Surgery","Antenatal Care (ANC)","Deliveries","Others",
];
const STATUS_C = {
  Scheduled:   { bg:"#EFF6FF", text:"#2563EB", dot:"#3B82F6" },
  Confirmed:   { bg:"#F0FDF4", text:"#15803D", dot:"#22C55E" },
  Completed:   { bg:"#F8FAFC", text:"#475569", dot:"#94A3B8" },
  Missed:      { bg:"#FFF1F2", text:"#BE123C", dot:"#F43F5E" },
  Rescheduled: { bg:"#FFFBEB", text:"#B45309", dot:"#F59E0B" },
};

// ── HELPERS ───────────────────────────────────────────────────────────────────
const todayStr  = () => new Date().toISOString().split("T")[0];
const fmt       = d  => new Date(d).toLocaleDateString("en-GB",{ day:"2-digit", month:"short", year:"numeric" });
const pad       = n  => String(n).padStart(2,"0");
const weekRange = () => {
  const now=new Date(), s=new Date(now), e=new Date(now);
  s.setDate(now.getDate()-now.getDay()); e.setDate(s.getDate()+6);
  return { s:s.toISOString().split("T")[0], e:e.toISOString().split("T")[0] };
};

// ── DESIGN TOKENS ─────────────────────────────────────────────────────────────
const G = {
  bg:"#F7F9FC", surf:"#FFF", bdr:"#E8ECF4",
  pri:"#1A56DB", priL:"#EBF2FF", acc:"#0EA5E9",
  tx:"#0F172A", mu:"#64748B", fa:"#94A3B8",
  err:"#EF4444", wa:"#F59E0B",
  side:"#0F1C3F", sideAct:"#1A56DB",
};

// ── ICONS ─────────────────────────────────────────────────────────────────────
const I = {
  home:   <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  cal:    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>,
  users:  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  bell:   <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  chart:  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  logout: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  plus:   <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  eye:    <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  edit:   <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  x:      <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  pin:    <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  wa:     <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>,
  pulse:  <svg width="20" height="20" fill="none" stroke="#fff" strokeWidth="2" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  spin:   <svg width="20" height="20" fill="none" stroke={G.pri} strokeWidth="2.5" viewBox="0 0 24 24"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite"/></path></svg>,
};

// ── STYLE HELPERS ─────────────────────────────────────────────────────────────
const inp  = (e) => ({ width:"100%", padding:"11px 14px", border:`1.5px solid ${e?G.err:G.bdr}`, borderRadius:10, fontSize:14, color:G.tx, background:G.surf, outline:"none", boxSizing:"border-box" });
const sel  = ()  => ({ ...inp(), appearance:"none" });
const card = ()  => ({ background:G.surf, borderRadius:14, padding:"18px 20px", boxShadow:"0 2px 10px rgba(0,0,0,.05)", border:`1px solid ${G.bdr}` });
const btn  = ()  => ({ width:"100%", padding:"13px", background:`linear-gradient(135deg,${G.pri},${G.acc})`, color:"#fff", border:"none", borderRadius:10, fontSize:15, fontWeight:600, cursor:"pointer", boxShadow:"0 4px 14px rgba(26,86,219,.22)" });
const btnG = ()  => ({ ...btn(), background:"#F1F5F9", color:G.tx, boxShadow:"none" });
const sBtn = (bg,co) => ({ padding:"6px 12px", border:"none", borderRadius:7, cursor:"pointer", fontSize:12, fontWeight:600, background:bg, color:co });
const lbl  = ()  => ({ display:"block", fontSize:13, fontWeight:600, color:G.tx, marginBottom:6 });
const fld  = ()  => ({ marginBottom:16 });
const thS  = ()  => ({ padding:"11px 14px", fontSize:11, fontWeight:600, color:G.mu, textAlign:"left", textTransform:"uppercase", letterSpacing:"0.5px" });
const tdS  = (b=true) => ({ padding:"12px 14px", fontSize:13, color:G.tx, ...(b?{borderBottom:`1px solid ${G.bdr}`}:{}) });

function StatusBadge({ s }) {
  const c = STATUS_C[s] || STATUS_C.Scheduled;
  return <span style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"4px 10px", borderRadius:20, fontSize:12, fontWeight:600, background:c.bg, color:c.text }}><span style={{ width:6, height:6, borderRadius:"50%", background:c.dot, display:"inline-block" }}/>{s}</span>;
}

function Spinner() {
  return <div style={{ display:"flex", alignItems:"center", justifyContent:"center", padding:40 }}>{I.spin}</div>;
}

// ── PUBLIC BOOKING ────────────────────────────────────────────────────────────
function PublicBooking({ onAdmin }) {
  const [form,setForm]     = useState({ name:"", phone:"", service:"", date:"", time:"" });
  const [intake,setIntake] = useState({ symptoms:"", reason:"", notes:"" });
  const [step,setStep]     = useState(1);
  const [errs,setErrs]     = useState({});
  const [saving,setSaving] = useState(false);

  const validate = () => {
    const e={};
    if(!form.name.trim())  e.name="Required";
    if(!form.phone.trim()) e.phone="Required";
    if(!form.service)      e.service="Required";
    if(!form.date)         e.date="Required";
    if(!form.time)         e.time="Required";
    setErrs(e); return !Object.keys(e).length;
  };

  const submit = async () => {
    setSaving(true);
    try {
      await addDoc(collection(db,"appointments"), {
        ...form,
        intakeForm: (intake.symptoms||intake.reason) ? intake : null,
        status: "Scheduled",
        reminder: false,
        notes: "",
        createdAt: new Date().toISOString(),
      });
      setStep(3);
    } catch(e) {
      alert("Failed to save booking. Please try again.");
    }
    setSaving(false);
  };

  const Wrap = ({children}) => (
    <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#EBF2FF,#F0F9FF,#F7F9FC)",display:"flex",flexDirection:"column",alignItems:"center",padding:"28px 16px 48px"}}>
      <div style={{...card(),width:"100%",maxWidth:480,borderRadius:20,padding:"32px 28px",boxShadow:"0 8px 40px rgba(26,86,219,.10)"}}>{children}</div>
    </div>
  );
  const Logo = () => (
    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20}}>
      <div style={{width:40,height:40,borderRadius:11,background:`linear-gradient(135deg,${G.pri},${G.acc})`,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 12px rgba(26,86,219,.28)",flexShrink:0}}>{I.pulse}</div>
      <div><div style={{fontSize:16,fontWeight:700,color:G.tx}}>{CLINIC_NAME}</div><div style={{fontSize:12,color:G.mu}}>{CLINIC_TAGLINE}</div></div>
    </div>
  );

  if(step===3) return <Wrap>
    <div style={{textAlign:"center"}}>
      <div style={{width:58,height:58,borderRadius:"50%",background:"#F0FDF4",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px",fontSize:26}}>✅</div>
      <div style={{fontSize:19,fontWeight:700,marginBottom:8}}>Booking Confirmed!</div>
      <div style={{fontSize:13,color:G.mu,lineHeight:1.65,marginBottom:16}}>Thank you, <strong>{form.name}</strong>. Your <strong>{form.service}</strong> appointment is set for <strong>{fmt(form.date)}</strong> at <strong>{form.time}</strong>.<br/><br/>AGHC will send you a WhatsApp reminder 24 hours before your visit.</div>
      <div style={{background:"#F0FDF4",border:"1.5px solid #BBF7D0",borderRadius:10,padding:"12px 16px",marginBottom:16,fontSize:13,color:"#15803D"}}>Appointment saved. Confirmation sent to <strong>{form.phone}</strong></div>
      <button style={btn()} onClick={()=>{setForm({name:"",phone:"",service:"",date:"",time:""});setIntake({symptoms:"",reason:"",notes:""});setStep(1);}}>Book Another Appointment</button>
    </div>
  </Wrap>;

  if(step===2) return <Wrap>
    <Logo/>
    <div style={{fontSize:17,fontWeight:700,marginBottom:4}}>Pre-visit Intake Form</div>
    <div style={{fontSize:13,color:G.mu,marginBottom:18}}>Optional — helps the doctor prepare for your visit.</div>
    {[["symptoms","Current Symptoms","e.g. Headache, fever, cough"],["reason","Reason for Visit","Why are you coming in?"],["notes","Additional Notes","Anything else the doctor should know"]].map(([k,l,ph])=>(
      <div key={k} style={fld()}><label style={lbl()}>{l}</label><textarea style={{...inp(),resize:"vertical",minHeight:70}} placeholder={ph} value={intake[k]} onChange={e=>setIntake(p=>({...p,[k]:e.target.value}))}/></div>
    ))}
    <div style={{display:"flex",gap:10,marginTop:6}}>
      <button style={{...btnG(),flex:1}} onClick={()=>setStep(1)}>Back</button>
      <button style={{...btn(),flex:2,opacity:saving?.7:1}} onClick={submit} disabled={saving}>{saving?"Saving...":"Confirm Booking"}</button>
    </div>
    <div style={{textAlign:"center",marginTop:10}}><span style={{fontSize:12,color:G.mu,cursor:"pointer",textDecoration:"underline"}} onClick={submit}>Skip and submit</span></div>
  </Wrap>;

  return <Wrap>
    <Logo/>
    <div style={{fontSize:19,fontWeight:700,marginBottom:4}}>Schedule a Visit</div>
    <div style={{fontSize:13,color:G.mu,marginBottom:20}}>Fill in your details and we'll confirm your spot.</div>
    {[["name","Full Name","text","e.g. Akwa Bih Christine"],["phone","Phone (WhatsApp)","tel","e.g. 677 123 456"]].map(([k,l,t,ph])=>(
      <div key={k} style={fld()}><label style={lbl()}>{l}</label><input style={inp(errs[k])} type={t} placeholder={ph} value={form[k]} onChange={e=>setForm(p=>({...p,[k]:e.target.value}))}/>{errs[k]&&<div style={{fontSize:12,color:G.err,marginTop:4}}>{errs[k]}</div>}</div>
    ))}
    <div style={fld()}>
      <label style={lbl()}>Service Type</label>
      <div style={{position:"relative"}}>
        <select style={{...sel(),borderColor:errs.service?G.err:G.bdr}} value={form.service} onChange={e=>setForm(p=>({...p,service:e.target.value}))}>
          <option value="">Select a service</option>{SERVICES.map(s=><option key={s}>{s}</option>)}
        </select>
        <span style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",pointerEvents:"none",color:G.mu,fontSize:11}}>▾</span>
      </div>
      {errs.service&&<div style={{fontSize:12,color:G.err,marginTop:4}}>{errs.service}</div>}
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
      {[["date","Date","date"],["time","Time","time"]].map(([k,l,t])=>(
        <div key={k}><label style={lbl()}>{l}</label><input style={inp(errs[k])} type={t} value={form[k]} onChange={e=>setForm(p=>({...p,[k]:e.target.value}))}/>{errs[k]&&<div style={{fontSize:12,color:G.err,marginTop:4}}>{errs[k]}</div>}</div>
      ))}
    </div>
    <button style={{...btn(),marginTop:4}} onClick={()=>{if(validate())setStep(2);}}>Continue →</button>
    <div style={{textAlign:"center",marginTop:14}}><span style={{fontSize:13,color:G.mu}}>Staff? </span><span style={{fontSize:13,color:G.pri,cursor:"pointer",fontWeight:600}} onClick={onAdmin}>Admin Login →</span></div>
    <div style={{marginTop:20,borderTop:`1px solid ${G.bdr}`,paddingTop:16,textAlign:"center"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:5,fontSize:12,color:G.fa,marginBottom:8}}><span style={{color:G.fa}}>{I.pin}</span>{CLINIC_LOC}</div>
      <div style={{display:"flex",justifyContent:"center",flexWrap:"wrap",gap:"4px 14px"}}>
        {CLINIC_PHONES.map(p=><a key={p} href={`tel:${p.replace(/\s/g,"")}`} style={{fontSize:12,color:G.pri,textDecoration:"none"}}>{p}</a>)}
      </div>
    </div>
  </Wrap>;
}

// ── ADMIN LOGIN ───────────────────────────────────────────────────────────────
function AdminLogin({ onLogin, onBack }) {
  const [u,setU]=useState(""); const [p,setP]=useState(""); const [err,setErr]=useState("");
  const go = () => (u===ADMIN_CREDS.username&&p===ADMIN_CREDS.password)?onLogin():setErr("Invalid credentials");
  return (
    <div style={{minHeight:"100vh",background:`linear-gradient(160deg,${G.side},#1a2a5e)`,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{...card(),borderRadius:20,padding:"38px 30px",width:"100%",maxWidth:390,boxShadow:"0 24px 80px rgba(0,0,0,.3)"}}>
        <div style={{textAlign:"center",marginBottom:26}}>
          <div style={{width:50,height:50,borderRadius:14,background:`linear-gradient(135deg,${G.pri},${G.acc})`,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 14px",boxShadow:"0 4px 14px rgba(26,86,219,.3)"}}>
            <svg width="22" height="22" fill="none" stroke="#fff" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <div style={{fontSize:18,fontWeight:700}}>Admin Login</div>
          <div style={{fontSize:13,color:G.mu,marginTop:3}}>{CLINIC_NAME}</div>
        </div>
        {err&&<div style={{background:"#FFF1F2",border:"1px solid #FECDD3",borderRadius:8,padding:"10px 14px",color:G.err,fontSize:13,marginBottom:14}}>{err}</div>}
        {[["Username","text",u,setU],["Password","password",p,setP]].map(([l,t,v,sv])=>(
          <div key={l} style={fld()}><label style={lbl()}>{l}</label><input style={inp()} type={t} value={v} onChange={e=>sv(e.target.value)} onKeyDown={e=>e.key==="Enter"&&go()}/></div>
        ))}
        <button style={btn()} onClick={go}>Sign In</button>
        <div style={{textAlign:"center",marginTop:14}}><span style={{fontSize:13,color:G.pri,cursor:"pointer"}} onClick={onBack}>← Back to Booking</span></div>
      </div>
    </div>
  );
}

// ── APT TABLE ─────────────────────────────────────────────────────────────────
function AptTable({ rows, onView, onEdit, compact }) {
  if(!rows.length) return <div style={{...card(),textAlign:"center",color:G.mu,padding:24}}>No appointments found.</div>;
  return (
    <div style={{background:G.surf,borderRadius:14,border:`1px solid ${G.bdr}`,overflow:"hidden",boxShadow:"0 2px 10px rgba(0,0,0,.04)",overflowX:"auto"}}>
      <table style={{width:"100%",borderCollapse:"collapse",minWidth:compact?0:520}}>
        <thead style={{background:"#F8FAFC",borderBottom:`1px solid ${G.bdr}`}}>
          <tr>{["Patient","Service","Date","Time","Status",...(compact?[]:[""])].map(h=><th key={h} style={thS()}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((a,i)=>(
            <tr key={a.id} style={{background:i%2===0?G.surf:"#FAFBFC"}}>
              <td style={tdS()}><div style={{fontWeight:600}}>{a.name}</div><div style={{fontSize:12,color:G.mu}}>{a.phone}</div></td>
              <td style={tdS()}>{a.service}</td>
              <td style={tdS()}>{fmt(a.date)}</td>
              <td style={tdS()}>{a.time}</td>
              <td style={tdS()}><StatusBadge s={a.status}/></td>
              {!compact&&<td style={tdS(false)}><div style={{display:"flex",gap:6}}><button style={sBtn(G.priL,G.pri)} onClick={()=>onView(a)}>{I.eye} View</button><button style={sBtn("#F1F5F9",G.mu)} onClick={()=>onEdit(a)}>{I.edit} Edit</button></div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── MODALS ────────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.45)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:16}} onClick={onClose}>
      <div style={{background:G.surf,borderRadius:18,padding:"26px",width:"100%",maxWidth:500,boxShadow:"0 24px 80px rgba(0,0,0,.2)",maxHeight:"90vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <div style={{fontSize:16,fontWeight:700}}>{title}</div>
          <span style={{cursor:"pointer",color:G.mu}} onClick={onClose}>{I.x}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

function ViewModal({ apt, onClose }) {
  return (
    <Modal title="Appointment Details" onClose={onClose}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"12px 18px"}}>
        {[["Patient",apt.name],["Phone",apt.phone],["Service",apt.service],["Date",fmt(apt.date)],["Time",apt.time],["Reminder",apt.reminder?"Sent":"Pending"]].map(([l,v])=>(
          <div key={l}><div style={{fontSize:12,color:G.mu,marginBottom:3}}>{l}</div><div style={{fontSize:13,fontWeight:600}}>{v}</div></div>
        ))}
      </div>
      <div style={{marginTop:14}}><div style={{fontSize:12,color:G.mu,marginBottom:4}}>Status</div><StatusBadge s={apt.status}/></div>
      {apt.intakeForm&&<>
        <div style={{height:1,background:G.bdr,margin:"16px 0"}}/>
        <div style={{fontSize:14,fontWeight:700,marginBottom:10}}>Intake Form</div>
        {[["Symptoms",apt.intakeForm.symptoms],["Reason",apt.intakeForm.reason],["Notes",apt.intakeForm.notes]].filter(([,v])=>v).map(([l,v])=>(
          <div key={l} style={{marginBottom:10}}><div style={{fontSize:12,color:G.mu,marginBottom:3}}>{l}</div><div style={{fontSize:13}}>{v}</div></div>
        ))}
      </>}
      <div style={{height:1,background:G.bdr,margin:"16px 0"}}/>
      <div style={{background:"#F0FDF4",borderRadius:10,padding:"11px 14px",display:"flex",alignItems:"center",gap:8,color:"#15803D"}}>{I.wa}<span style={{fontSize:13}}>WhatsApp reminder {apt.reminder?"sent":"pending"}</span></div>
    </Modal>
  );
}

function EditModal({ apt, onClose }) {
  const [f,setF]=useState({...apt});
  const [saving,setSaving]=useState(false);
  const save = async () => {
    setSaving(true);
    try {
      await updateDoc(doc(db,"appointments",apt.id),{ name:f.name, phone:f.phone, service:f.service, date:f.date, time:f.time, status:f.status });
      onClose();
    } catch(e){ alert("Failed to save. Try again."); }
    setSaving(false);
  };
  return (
    <Modal title="Edit Appointment" onClose={onClose}>
      {[["name","Patient Name","text"],["phone","Phone","tel"],["date","Date","date"],["time","Time","time"]].map(([k,l,t])=>(
        <div key={k} style={fld()}><label style={lbl()}>{l}</label><input style={inp()} type={t} value={f[k]} onChange={e=>setF(p=>({...p,[k]:e.target.value}))}/></div>
      ))}
      <div style={fld()}><label style={lbl()}>Service</label><div style={{position:"relative"}}><select style={sel()} value={f.service} onChange={e=>setF(p=>({...p,service:e.target.value}))}>{SERVICES.map(s=><option key={s}>{s}</option>)}</select><span style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",pointerEvents:"none",color:G.mu,fontSize:11}}>▾</span></div></div>
      <div style={fld()}><label style={lbl()}>Status</label><div style={{position:"relative"}}><select style={sel()} value={f.status} onChange={e=>setF(p=>({...p,status:e.target.value}))}>{Object.keys(STATUS_C).map(s=><option key={s}>{s}</option>)}</select><span style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",pointerEvents:"none",color:G.mu,fontSize:11}}>▾</span></div></div>
      <div style={{display:"flex",gap:10}}><button style={{...btnG(),flex:1}} onClick={onClose}>Cancel</button><button style={{...btn(),flex:2,opacity:saving?.7:1}} onClick={save} disabled={saving}>{saving?"Saving...":"Save Changes"}</button></div>
    </Modal>
  );
}

function AddModal({ onClose }) {
  const [f,setF]=useState({name:"",phone:"",service:SERVICES[0],date:todayStr(),time:"09:00",status:"Scheduled"});
  const [saving,setSaving]=useState(false);
  const save = async () => {
    if(!f.name.trim()||!f.phone.trim()) return alert("Name and phone are required.");
    setSaving(true);
    try {
      await addDoc(collection(db,"appointments"),{ ...f, intakeForm:null, reminder:false, notes:"", createdAt:new Date().toISOString() });
      onClose();
    } catch(e){ alert("Failed to add. Try again."); }
    setSaving(false);
  };
  return (
    <Modal title="New Appointment" onClose={onClose}>
      {[["name","Patient Name","text"],["phone","Phone (WhatsApp)","tel"],["date","Date","date"],["time","Time","time"]].map(([k,l,t])=>(
        <div key={k} style={fld()}><label style={lbl()}>{l}</label><input style={inp()} type={t} value={f[k]} onChange={e=>setF(p=>({...p,[k]:e.target.value}))}/></div>
      ))}
      <div style={fld()}><label style={lbl()}>Service</label><div style={{position:"relative"}}><select style={sel()} value={f.service} onChange={e=>setF(p=>({...p,service:e.target.value}))}>{SERVICES.map(s=><option key={s}>{s}</option>)}</select><span style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",pointerEvents:"none",color:G.mu,fontSize:11}}>▾</span></div></div>
      <div style={{display:"flex",gap:10}}><button style={{...btnG(),flex:1}} onClick={onClose}>Cancel</button><button style={{...btn(),flex:2,opacity:saving?.7:1}} onClick={save} disabled={saving}>{saving?"Saving...":"Add Appointment"}</button></div>
    </Modal>
  );
}

// ── DASHBOARD PAGES ───────────────────────────────────────────────────────────
function Overview({ apts }) {
  const t=todayStr();
  const stats=[
    {label:"Today",     n:apts.filter(a=>a.date===t).length,                        c:G.pri},
    {label:"Upcoming",  n:apts.filter(a=>a.date>t&&a.status==="Scheduled").length,  c:"#15803D"},
    {label:"Confirmed", n:apts.filter(a=>a.status==="Confirmed").length,             c:"#15803D"},
    {label:"Missed",    n:apts.filter(a=>a.status==="Missed").length,               c:G.err},
  ];
  return (
    <>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:22}}>
        {stats.map((s,i)=><div key={i} style={card()}><div style={{fontSize:26,fontWeight:700,color:s.c,lineHeight:1}}>{s.n}</div><div style={{fontSize:12,color:G.mu,marginTop:5}}>{s.label}</div></div>)}
      </div>
      <div style={{fontSize:14,fontWeight:700,marginBottom:12}}>Today — {fmt(t)}</div>
      <AptTable rows={apts.filter(a=>a.date===t)} compact/>
    </>
  );
}

function AppointmentsPage({ apts }) {
  const [fil,setFil]=useState({date:"",status:"",search:""});
  const [viewA,setViewA]=useState(null);
  const [editA,setEditA]=useState(null);
  const [addNew,setAddNew]=useState(false);
  const rows=apts.filter(a=>(!fil.date||a.date===fil.date)&&(!fil.status||a.status===fil.status)&&(!fil.search||a.name.toLowerCase().includes(fil.search.toLowerCase())));
  return (
    <>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
        <div style={{fontSize:14,fontWeight:700}}>All Appointments</div>
        <button style={{...btn(),width:"auto",padding:"8px 14px",fontSize:13,display:"flex",alignItems:"center",gap:5}} onClick={()=>setAddNew(true)}>{I.plus} New</button>
      </div>
      <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
        <input style={{...inp(),flex:1,minWidth:110,padding:"9px 12px",fontSize:13}} type="text" placeholder="Search..." value={fil.search} onChange={e=>setFil(p=>({...p,search:e.target.value}))}/>
        <input style={{...inp(),width:"auto",padding:"9px 12px",fontSize:13}} type="date" value={fil.date} onChange={e=>setFil(p=>({...p,date:e.target.value}))}/>
        <select style={{...sel(),width:"auto",padding:"9px 12px",fontSize:13}} value={fil.status} onChange={e=>setFil(p=>({...p,status:e.target.value}))}>
          <option value="">All</option>{Object.keys(STATUS_C).map(s=><option key={s}>{s}</option>)}
        </select>
      </div>
      <AptTable rows={rows} onView={setViewA} onEdit={setEditA}/>
      {viewA&&<ViewModal apt={viewA} onClose={()=>setViewA(null)}/>}
      {editA&&<EditModal apt={editA} onClose={()=>setEditA(null)}/>}
      {addNew&&<AddModal onClose={()=>setAddNew(false)}/>}
    </>
  );
}

function PatientsPage({ apts }) {
  const [sel,setSel]=useState(null);
  const map={};
  apts.forEach(a=>{if(!map[a.phone])map[a.phone]={name:a.name,phone:a.phone,visits:[]};map[a.phone].visits.push(a);});
  const patients=Object.values(map);
  if(sel){
    const p=map[sel];
    return (
      <>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18}}>
          <span style={{cursor:"pointer",color:G.pri,fontWeight:600,fontSize:13}} onClick={()=>setSel(null)}>← Patients</span>
          <span style={{color:G.mu,fontSize:13}}>/ {p.name}</span>
        </div>
        <div style={{...card(),display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
          <div style={{width:44,height:44,borderRadius:"50%",background:G.priL,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,color:G.pri,fontWeight:700}}>{p.name[0]}</div>
          <div><div style={{fontWeight:600}}>{p.name}</div><div style={{fontSize:12,color:G.mu}}>{p.phone} · {p.visits.length} visit{p.visits.length!==1?"s":""}</div></div>
        </div>
        <div style={{fontSize:14,fontWeight:700,marginBottom:12}}>Visit History</div>
        <AptTable rows={p.visits} compact/>
      </>
    );
  }
  return (
    <>
      <div style={{fontSize:14,fontWeight:700,marginBottom:12}}>Patients ({patients.length})</div>
      <div style={{background:G.surf,borderRadius:14,border:`1px solid ${G.bdr}`,overflow:"hidden",overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:360}}>
          <thead style={{background:"#F8FAFC",borderBottom:`1px solid ${G.bdr}`}}>
            <tr>{["Patient","Phone","Visits","Last Visit",""].map(h=><th key={h} style={thS()}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {patients.map((p,i)=>{
              const last=p.visits.slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
              return (
                <tr key={p.phone} style={{background:i%2===0?G.surf:"#FAFBFC"}}>
                  <td style={tdS()}><div style={{fontWeight:600}}>{p.name}</div></td>
                  <td style={{...tdS(),color:G.mu}}>{p.phone}</td>
                  <td style={tdS()}>{p.visits.length}</td>
                  <td style={tdS()}>{fmt(last.date)}</td>
                  <td style={tdS(false)}><button style={sBtn(G.priL,G.pri)} onClick={()=>setSel(p.phone)}>History</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!patients.length&&<div style={{padding:24,textAlign:"center",color:G.mu,fontSize:13}}>No patients yet.</div>}
      </div>
    </>
  );
}

function RemindersPage({ apts }) {
  const upcoming=apts.filter(a=>a.date>=todayStr()&&["Scheduled","Confirmed"].includes(a.status));
  const [template,setTemplate]=useState(DEFAULT_TPL);
  const [editing,setEditing]=useState(false);
  const [draft,setDraft]=useState(template);
  const [saved,setSaved]=useState(false);

  const buildMsg = a => template.replace(/\[Name\]/g,a.name.split(" ")[0]).replace(/\[Date\]/g,fmt(a.date)).replace(/\[Time\]/g,a.time);

  const simulate = async a => {
    try { await updateDoc(doc(db,"appointments",a.id),{reminder:true}); } catch(e){}
    alert(`📱 WhatsApp Reminder Simulated\n\nTo: ${a.phone}\n\n"${buildMsg(a)}"`);
  };

  const saveTemplate = () => { setTemplate(draft); setEditing(false); setSaved(true); setTimeout(()=>setSaved(false),2500); };

  return (
    <>
      <div style={{background:"#F0F9FF",border:"1px solid #BAE6FD",borderRadius:12,padding:"13px 15px",marginBottom:16,display:"flex",gap:10}}>
        <span style={{color:G.acc}}>{I.wa}</span>
        <div><div style={{fontSize:13,fontWeight:600,color:"#0C4A6E"}}>WhatsApp Integration Active</div><div style={{fontSize:12,color:"#0369A1",marginTop:2}}>Auto-sends 24h before appointments. Trigger manually below.</div></div>
      </div>
      <div style={{background:G.surf,borderRadius:14,border:`1px solid ${G.bdr}`,overflow:"hidden",overflowX:"auto",marginBottom:16}}>
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:380}}>
          <thead style={{background:"#F8FAFC",borderBottom:`1px solid ${G.bdr}`}}>
            <tr>{["Patient","Appointment","Status","Reminder",""].map(h=><th key={h} style={thS()}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {upcoming.map((a,i)=>(
              <tr key={a.id} style={{background:i%2===0?G.surf:"#FAFBFC"}}>
                <td style={tdS()}><div style={{fontWeight:600}}>{a.name}</div><div style={{fontSize:11,color:G.mu}}>{a.phone}</div></td>
                <td style={tdS()}>{fmt(a.date)} · {a.time}</td>
                <td style={tdS()}><StatusBadge s={a.status}/></td>
                <td style={tdS()}>{a.reminder?<span style={{color:"#15803D",fontSize:12,fontWeight:600}}>✓ Sent</span>:<span style={{color:G.fa,fontSize:12}}>Pending</span>}</td>
                <td style={tdS(false)}><button style={{...sBtn("#F0FDF4","#15803D"),display:"flex",alignItems:"center",gap:4}} onClick={()=>simulate(a)}>{I.wa} Send</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!upcoming.length&&<div style={{padding:24,textAlign:"center",color:G.mu,fontSize:13}}>No upcoming appointments to remind.</div>}
      </div>
      <div style={card()}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
          <div style={{fontSize:14,fontWeight:700}}>Reminder Message Template</div>
          {!editing?<button style={{...sBtn(G.priL,G.pri),display:"flex",alignItems:"center",gap:4}} onClick={()=>{setDraft(template);setEditing(true);}}>{I.edit} Edit</button>
          :<div style={{display:"flex",gap:8}}><button style={sBtn("#F1F5F9",G.mu)} onClick={()=>setEditing(false)}>Cancel</button><button style={sBtn("#F0FDF4","#15803D")} onClick={saveTemplate}>Save</button></div>}
        </div>
        {saved&&<div style={{background:"#F0FDF4",border:"1px solid #BBF7D0",borderRadius:8,padding:"9px 14px",fontSize:13,color:"#15803D",marginBottom:12}}>✓ Template saved</div>}
        {editing?(
          <>
            <div style={{marginBottom:10}}>
              <div style={{fontSize:12,color:G.mu,marginBottom:6}}>Tap to insert a variable:</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {["[Name]","[Date]","[Time]"].map(tag=><button key={tag} style={{padding:"4px 10px",background:G.priL,color:G.pri,border:"none",borderRadius:6,fontSize:12,fontWeight:600,cursor:"pointer"}} onClick={()=>setDraft(d=>d+tag)}>{tag}</button>)}
              </div>
            </div>
            <textarea style={{...inp(),resize:"vertical",minHeight:110,fontFamily:"monospace",fontSize:13,lineHeight:1.6}} value={draft} onChange={e=>setDraft(e.target.value)}/>
            <div style={{fontSize:12,color:G.mu,marginTop:8}}>Use <strong>[Name]</strong>, <strong>[Date]</strong>, <strong>[Time]</strong> — auto-filled when sending.</div>
          </>
        ):(
          <div style={{background:"#F8FAFC",borderRadius:8,padding:"12px 14px",fontSize:13,color:G.mu,lineHeight:1.65,fontFamily:"monospace",whiteSpace:"pre-wrap"}}>"{template}"</div>
        )}
      </div>
    </>
  );
}

function ReportsPage({ apts }) {
  const {s,e}=weekRange();
  const wk=apts.filter(a=>a.date>=s&&a.date<=e);
  const mo=apts.filter(a=>a.date.startsWith(`${new Date().getFullYear()}-${pad(new Date().getMonth()+1)}`));
  const st=list=>({total:list.length,confirmed:list.filter(a=>a.status==="Confirmed").length,completed:list.filter(a=>a.status==="Completed").length,missed:list.filter(a=>a.status==="Missed").length,scheduled:list.filter(a=>a.status==="Scheduled").length});
  const svcMap={}; apts.forEach(a=>{svcMap[a.service]=(svcMap[a.service]||0)+1;});
  const topSvcs=Object.entries(svcMap).sort((a,b)=>b[1]-a[1]);
  return (
    <>
      {[["This Week",st(wk)],["This Month",st(mo)]].map(([label,sv])=>(
        <div key={label} style={{marginBottom:20}}>
          <div style={{fontSize:13,fontWeight:600,color:G.mu,marginBottom:10}}>{label}</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {[["Total",sv.total,G.pri],["Confirmed",sv.confirmed,"#15803D"],["Completed",sv.completed,G.mu],["Missed",sv.missed,G.err],["Scheduled",sv.scheduled,G.wa]].map(([l,n,c])=>(
              <div key={l} style={{...card(),padding:"14px 16px"}}><div style={{fontSize:22,fontWeight:700,color:c,lineHeight:1}}>{n}</div><div style={{fontSize:12,color:G.mu,marginTop:5}}>{l}</div></div>
            ))}
          </div>
        </div>
      ))}
      <div style={{fontSize:14,fontWeight:700,marginBottom:10}}>Top Services</div>
      <div style={{background:G.surf,borderRadius:14,border:`1px solid ${G.bdr}`,overflow:"hidden"}}>
        {topSvcs.length?topSvcs.map(([svc,count],i)=>(
          <div key={svc} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 16px",borderBottom:i<topSvcs.length-1?`1px solid ${G.bdr}`:"none"}}>
            <span style={{fontSize:13}}>{svc}</span>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <div style={{height:5,borderRadius:3,background:G.priL,width:70,overflow:"hidden"}}><div style={{height:"100%",width:`${(count/apts.length)*100}%`,background:G.pri,borderRadius:3}}/></div>
              <span style={{fontSize:12,fontWeight:600,color:G.mu,minWidth:14,textAlign:"right"}}>{count}</span>
            </div>
          </div>
        )):<div style={{padding:24,textAlign:"center",color:G.mu,fontSize:13}}>No data yet.</div>}
      </div>
    </>
  );
}

// ── DASHBOARD SHELL ───────────────────────────────────────────────────────────
function Dashboard({ onLogout }) {
  const [nav,setNav]   = useState("overview");
  const [apts,setApts] = useState([]);
  const [loading,setLoading] = useState(true);

  // Real-time listener from Firestore
  useEffect(() => {
    const q = query(collection(db,"appointments"), orderBy("createdAt","desc"));
    const unsub = onSnapshot(q, snap => {
      setApts(snap.docs.map(d => ({ id:d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, []);

  const NAV=[
    {id:"overview",     label:"Overview",     icon:I.home},
    {id:"appointments", label:"Appointments", icon:I.cal},
    {id:"patients",     label:"Patients",     icon:I.users},
    {id:"reminders",    label:"Reminders",    icon:I.bell},
    {id:"reports",      label:"Reports",      icon:I.chart},
  ];
  const title=NAV.find(n=>n.id===nav)?.label;

  return (
    <div style={{fontFamily:"'DM Sans',sans-serif",display:"flex",flexDirection:"column",minHeight:"100vh"}}>
      <style>{`
        .sh-desk{display:flex!important;}
        .mob-bar,.bnav{display:none!important;}
        @media(max-width:640px){
          .sh-desk{display:none!important;}
          .mob-bar,.bnav{display:flex!important;}
          .main-p{padding:14px 14px 86px!important;}
          .desk-tb{display:none!important;}
        }
        .bnav{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid ${G.bdr};z-index:100;padding:6px 0 10px;justify-content:space-around;}
        .bni{display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;padding:4px 8px;}
        .bni span{font-size:10px;font-weight:600;}
      `}</style>

      {/* Mobile top bar */}
      <div className="mob-bar" style={{background:G.side,padding:"13px 16px",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:50,flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:9}}>
          <div style={{width:30,height:30,borderRadius:7,background:`linear-gradient(135deg,${G.pri},${G.acc})`,display:"flex",alignItems:"center",justifyContent:"center"}}>{I.pulse}</div>
          <div><div style={{fontSize:13,fontWeight:700,color:"#fff"}}>{CLINIC_SHORT}</div><div style={{fontSize:10,color:"rgba(255,255,255,.4)"}}>{title}</div></div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          {loading&&<div style={{width:16,height:16,border:"2px solid rgba(255,255,255,.3)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .7s linear infinite"}}/>}
          <span style={{fontSize:11,color:"rgba(255,255,255,.4)"}}>{new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"short"})}</span>
          <span style={{cursor:"pointer",color:"rgba(255,255,255,.45)"}} onClick={onLogout}>{I.logout}</span>
        </div>
      </div>

      <div style={{display:"flex",flex:1}}>
        {/* Desktop sidebar */}
        <div className="sh-desk" style={{width:230,background:G.side,flexDirection:"column",padding:"20px 0",position:"sticky",top:0,height:"100vh",overflowY:"auto",flexShrink:0}}>
          <div style={{padding:"0 16px 18px",borderBottom:"1px solid rgba(255,255,255,.08)"}}>
            <div style={{display:"flex",alignItems:"center",gap:9}}>
              <div style={{width:33,height:33,borderRadius:8,background:`linear-gradient(135deg,${G.pri},${G.acc})`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{I.pulse}</div>
              <div><div style={{fontSize:15,fontWeight:700,color:"#fff"}}>{CLINIC_SHORT}</div><div style={{fontSize:10,color:"rgba(255,255,255,.38)",marginTop:1}}>{CLINIC_TAGLINE}</div></div>
            </div>
          </div>
          <div style={{padding:"12px 0",flex:1}}>
            {NAV.map(n=>(
              <div key={n.id} onClick={()=>setNav(n.id)} style={{display:"flex",alignItems:"center",gap:9,padding:"10px 16px",cursor:"pointer",fontSize:13,fontWeight:500,color:nav===n.id?"#fff":"rgba(255,255,255,.55)",background:nav===n.id?G.sideAct:"transparent",margin:"1px 8px",borderRadius:8,transition:"background .15s"}}>
                <span style={{opacity:nav===n.id?1:.7}}>{n.icon}</span>{n.label}
              </div>
            ))}
          </div>
          <div style={{padding:"0 8px"}}>
            <div onClick={onLogout} style={{display:"flex",alignItems:"center",gap:9,padding:"10px 16px",cursor:"pointer",fontSize:13,color:"rgba(255,255,255,.38)",margin:"1px 8px",borderRadius:8}}>{I.logout} Logout</div>
          </div>
        </div>

        {/* Main */}
        <div className="main-p" style={{flex:1,padding:"22px 26px",overflowX:"hidden",minWidth:0}}>
          <div className="desk-tb" style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:22}}>
            <div style={{fontSize:19,fontWeight:700,color:G.tx,letterSpacing:"-0.3px"}}>{title}</div>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              {loading&&<div style={{fontSize:12,color:G.mu}}>Syncing...</div>}
              <div style={{fontSize:12,color:G.mu}}>{new Date().toLocaleDateString("en-GB",{weekday:"long",day:"2-digit",month:"long",year:"numeric"})}</div>
            </div>
          </div>
          {loading ? <Spinner/> : <>
            {nav==="overview"     && <Overview      apts={apts}/>}
            {nav==="appointments" && <AppointmentsPage apts={apts}/>}
            {nav==="patients"     && <PatientsPage  apts={apts}/>}
            {nav==="reminders"    && <RemindersPage apts={apts}/>}
            {nav==="reports"      && <ReportsPage   apts={apts}/>}
          </>}
        </div>
      </div>

      {/* Mobile bottom nav */}
      <div className="bnav">
        {NAV.map(n=>(
          <div key={n.id} className="bni" onClick={()=>setNav(n.id)}>
            <span style={{color:nav===n.id?G.pri:G.fa}}>{n.icon}</span>
            <span style={{color:nav===n.id?G.pri:G.fa}}>{n.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── ROOT ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [view,setView] = useState("booking");
  return (
    <div style={{fontFamily:"'DM Sans','Segoe UI',sans-serif",background:G.bg,minHeight:"100vh",color:G.tx}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        body{background:#F7F9FC;}
        button:hover{opacity:.9;}
        input:focus,select:focus,textarea:focus{border-color:#1A56DB!important;box-shadow:0 0 0 3px rgba(26,86,219,.1);}
        ::-webkit-scrollbar{width:5px;height:5px;}::-webkit-scrollbar-thumb{background:#CBD5E1;border-radius:4px;}
        @keyframes spin{to{transform:rotate(360deg);}}
      `}</style>
      {view==="booking"   && <PublicBooking onAdmin={()=>setView("login")}/>}
      {view==="login"     && <AdminLogin onLogin={()=>setView("dashboard")} onBack={()=>setView("booking")}/>}
      {view==="dashboard" && <Dashboard onLogout={()=>setView("booking")}/>}
    </div>
  );
}
