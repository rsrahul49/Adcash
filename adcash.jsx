import { useState, useEffect, useRef } from "react";

// ── CONFIG ──────────────────────────────────────────────────────────────────
const ADMIN_EMAIL = "trendify.indians@gmail.com";
const ADMIN_PASSWORD = "2612.2612";
const ADS_PER_BATCH = 10;
const EARN_PER_BATCH = 3;
const ADMIN_EARN_PER_BATCH = 1;
const MIN_WITHDRAW = 50;

// ── DB (localStorage) ────────────────────────────────────────────────────────
const DB = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  getUsers: () => DB.get("adcash_users") || {},
  saveUsers: (u) => DB.set("adcash_users", u),
  getAdminStats: () => DB.get("adcash_admin") || { totalEarnings: 0, totalPaid: 0 },
  saveAdminStats: (s) => DB.set("adcash_admin", s),
  getWithdrawals: () => DB.get("adcash_withdrawals") || [],
  saveWithdrawals: (w) => DB.set("adcash_withdrawals", w),
};

// ── THEME ────────────────────────────────────────────────────────────────────
const G = {
  bg: "#0a0a0f", card: "#13131a", card2: "#1a1a24", border: "#2a2a3a",
  accent: "#f5c518", accent2: "#ff6b35", green: "#00e676", red: "#ff3d57",
  text: "#f0f0f0", muted: "#888",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=DM+Sans:wght@300;400;500;600&display=swap');
  *{margin:0;padding:0;box-sizing:border-box;}
  body{background:${G.bg};color:${G.text};font-family:'DM Sans',sans-serif;min-height:100vh;}
  ::-webkit-scrollbar{width:4px;}::-webkit-scrollbar-track{background:#111;}::-webkit-scrollbar-thumb{background:#333;border-radius:2px;}
  .app{min-height:100vh;}

  .landing{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;position:relative;overflow:hidden;}
  .landing::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 80% 60% at 50% 0%,rgba(245,197,24,0.08) 0%,transparent 70%),radial-gradient(ellipse 60% 40% at 80% 80%,rgba(255,107,53,0.06) 0%,transparent 60%);pointer-events:none;}
  .orb{position:absolute;border-radius:50%;filter:blur(80px);pointer-events:none;}
  .orb1{width:400px;height:400px;background:rgba(245,197,24,0.05);top:-100px;right:-100px;animation:float 8s ease-in-out infinite;}
  .orb2{width:300px;height:300px;background:rgba(255,107,53,0.05);bottom:-80px;left:-80px;animation:float 10s ease-in-out infinite reverse;}
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-20px)}}

  .logo{font-family:'Syne',sans-serif;font-size:52px;font-weight:800;letter-spacing:-2px;background:linear-gradient(135deg,${G.accent} 0%,${G.accent2} 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:8px;}
  .tagline{color:${G.muted};font-size:16px;letter-spacing:1px;text-transform:uppercase;margin-bottom:48px;}
  .stat-row{display:flex;gap:32px;margin-bottom:48px;}
  .stat-box{text-align:center;}
  .stat-num{font-family:'Syne',sans-serif;font-size:28px;font-weight:700;color:${G.accent};}
  .stat-label{color:${G.muted};font-size:12px;margin-top:4px;}

  .btn{padding:14px 32px;border-radius:12px;border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:15px;font-weight:600;transition:all 0.2s;}
  .btn-primary{background:linear-gradient(135deg,${G.accent},${G.accent2});color:#000;}
  .btn-primary:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(245,197,24,0.3);}
  .btn-outline{background:transparent;border:1px solid ${G.border};color:${G.text};}
  .btn-outline:hover{border-color:${G.accent};color:${G.accent};}
  .btn-sm{padding:8px 18px;font-size:13px;border-radius:8px;}
  .btn-danger{background:rgba(255,61,87,0.15);border:1px solid rgba(255,61,87,0.3);color:${G.red};}
  .btn-danger:hover{background:rgba(255,61,87,0.25);}
  .btn-success{background:rgba(0,230,118,0.15);border:1px solid rgba(0,230,118,0.3);color:${G.green};}
  .btn-success:hover{background:rgba(0,230,118,0.25);}
  .auth-row{display:flex;gap:12px;}

  .overlay{position:fixed;inset:0;background:rgba(0,0,0,0.8);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;z-index:1000;padding:16px;}
  .modal{background:${G.card};border:1px solid ${G.border};border-radius:20px;padding:32px;width:100%;max-width:420px;animation:slideUp 0.3s ease;}
  @keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
  .modal-title{font-family:'Syne',sans-serif;font-size:24px;font-weight:700;margin-bottom:24px;}
  .field{margin-bottom:16px;}
  .field label{display:block;color:${G.muted};font-size:13px;margin-bottom:6px;}
  .field input{width:100%;background:${G.card2};border:1px solid ${G.border};border-radius:10px;padding:12px 16px;color:${G.text};font-family:'DM Sans',sans-serif;font-size:14px;outline:none;transition:border 0.2s;}
  .field input:focus{border-color:${G.accent};}
  .field input::placeholder{color:#444;}
  .error{color:${G.red};font-size:13px;margin-bottom:12px;padding:10px;background:rgba(255,61,87,0.1);border-radius:8px;}
  .success-msg{color:${G.green};font-size:13px;margin-bottom:12px;padding:10px;background:rgba(0,230,118,0.1);border-radius:8px;}
  .modal-footer{text-align:center;margin-top:20px;color:${G.muted};font-size:13px;}
  .link{color:${G.accent};cursor:pointer;text-decoration:underline;}

  .navbar{background:${G.card};border-bottom:1px solid ${G.border};padding:0 24px;height:64px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:100;}
  .nav-logo{font-family:'Syne',sans-serif;font-size:22px;font-weight:800;background:linear-gradient(135deg,${G.accent},${G.accent2});-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
  .nav-right{display:flex;align-items:center;gap:16px;}
  .wallet-badge{background:${G.card2};border:1px solid ${G.border};border-radius:10px;padding:8px 16px;font-size:14px;font-weight:600;color:${G.accent};}

  .tabs{display:flex;gap:4px;background:${G.card2};border-radius:12px;padding:4px;margin:24px;}
  .tab{flex:1;padding:10px;text-align:center;border-radius:8px;cursor:pointer;font-size:14px;font-weight:500;color:${G.muted};transition:all 0.2s;border:none;background:transparent;}
  .tab.active{background:${G.card};color:${G.text};border:1px solid ${G.border};}

  .content{padding:0 24px 40px;}

  .ad-card{background:${G.card};border:1px solid ${G.border};border-radius:20px;padding:32px;text-align:center;margin-bottom:24px;}
  .ad-card h2{font-family:'Syne',sans-serif;font-size:22px;margin-bottom:8px;}
  .ad-card p{color:${G.muted};font-size:14px;margin-bottom:20px;}
  .ad-screen{width:100%;height:180px;background:linear-gradient(135deg,#1a1a2e,#16213e);border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;margin-bottom:20px;border:1px solid ${G.border};position:relative;overflow:hidden;}
  .ad-label{font-size:11px;text-transform:uppercase;letter-spacing:2px;color:${G.muted};margin-bottom:8px;}
  .ad-brand{font-family:'Syne',sans-serif;font-size:32px;font-weight:800;}
  .ad-sub{color:${G.muted};font-size:12px;margin-top:8px;}

  .timer-ring{position:relative;width:80px;height:80px;margin:0 auto 16px;}
  .timer-svg{transform:rotate(-90deg);}
  .timer-track{fill:none;stroke:${G.border};stroke-width:4;}
  .timer-fill{fill:none;stroke-width:4;stroke-linecap:round;transition:stroke-dashoffset 1s linear;}
  .timer-num{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Syne',sans-serif;font-size:22px;font-weight:700;color:${G.accent};}

  .earn-badge{display:inline-flex;align-items:center;gap:8px;background:rgba(0,230,118,0.1);border:1px solid rgba(0,230,118,0.2);border-radius:999px;padding:8px 20px;color:${G.green};font-weight:600;font-size:15px;margin-bottom:16px;}

  .batch-bar-wrap{background:${G.card2};border-radius:12px;padding:16px;margin-bottom:20px;border:1px solid ${G.border};}
  .batch-bar-row{display:flex;justify-content:space-between;margin-bottom:8px;}
  .batch-bar-track{background:${G.border};border-radius:999px;height:10px;overflow:hidden;}
  .batch-bar-fill{height:100%;background:linear-gradient(90deg,#f5c518,#ff6b35);border-radius:999px;transition:width 0.5s ease;}
  .batch-bar-footer{display:flex;justify-content:space-between;margin-top:8px;}

  .wallet-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:24px;}
  .wallet-card{background:${G.card};border:1px solid ${G.border};border-radius:16px;padding:20px;}
  .wallet-card.full{grid-column:1/-1;}
  .wc-label{color:${G.muted};font-size:12px;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;}
  .wc-value{font-family:'Syne',sans-serif;font-size:28px;font-weight:700;}
  .wc-value.green{color:${G.green};}
  .wc-value.yellow{color:${G.accent};}

  .withdraw-form{background:${G.card};border:1px solid ${G.border};border-radius:20px;padding:24px;margin-bottom:24px;}
  .withdraw-form h3{font-family:'Syne',sans-serif;font-size:18px;margin-bottom:20px;}
  .method-tabs{display:flex;gap:8px;margin-bottom:20px;}
  .method-tab{flex:1;padding:10px;text-align:center;border-radius:10px;cursor:pointer;font-size:13px;font-weight:500;border:1px solid ${G.border};background:transparent;color:${G.muted};transition:all 0.2s;}
  .method-tab.active{border-color:${G.accent};color:${G.accent};background:rgba(245,197,24,0.08);}

  .history-list{background:${G.card};border:1px solid ${G.border};border-radius:20px;padding:24px;}
  .history-list h3{font-family:'Syne',sans-serif;font-size:18px;margin-bottom:16px;}
  .history-item{display:flex;justify-content:space-between;align-items:center;padding:14px 0;border-bottom:1px solid ${G.border};}
  .history-item:last-child{border-bottom:none;}
  .hi-left{display:flex;flex-direction:column;gap:4px;}
  .hi-method{font-size:14px;font-weight:500;}
  .hi-date{font-size:12px;color:${G.muted};}
  .hi-amount{font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:${G.accent};}
  .badge{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;}
  .badge-pending{background:rgba(245,197,24,0.15);color:${G.accent};}
  .badge-approved{background:rgba(0,230,118,0.15);color:${G.green};}
  .badge-rejected{background:rgba(255,61,87,0.15);color:${G.red};}

  .admin-header{background:linear-gradient(135deg,${G.card} 0%,${G.card2} 100%);border-bottom:1px solid ${G.border};padding:20px 24px;}
  .admin-header h1{font-family:'Syne',sans-serif;font-size:28px;font-weight:800;}
  .admin-header p{color:${G.muted};font-size:14px;margin-top:4px;}
  .stats-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;margin:24px;}
  .stat-card{background:${G.card};border:1px solid ${G.border};border-radius:16px;padding:20px;}
  .sc-label{color:${G.muted};font-size:12px;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;}
  .sc-value{font-family:'Syne',sans-serif;font-size:26px;font-weight:700;}
  .section{background:${G.card};border:1px solid ${G.border};border-radius:20px;margin:0 24px 24px;overflow:hidden;}
  .section-header{padding:20px 24px;border-bottom:1px solid ${G.border};display:flex;justify-content:space-between;align-items:center;}
  .section-header h3{font-family:'Syne',sans-serif;font-size:18px;}
  .search-bar{background:${G.card2};border:1px solid ${G.border};border-radius:10px;padding:10px 16px;color:${G.text};font-family:'DM Sans',sans-serif;font-size:14px;outline:none;width:200px;}
  .search-bar:focus{border-color:${G.accent};}
  table{width:100%;border-collapse:collapse;}
  th{padding:12px 16px;text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:${G.muted};border-bottom:1px solid ${G.border};background:${G.card2};}
  td{padding:14px 16px;font-size:14px;border-bottom:1px solid rgba(42,42,58,0.5);}
  tr:last-child td{border-bottom:none;}
  tr:hover td{background:rgba(255,255,255,0.02);}
  .user-name{font-weight:600;}
  .user-email{font-size:12px;color:${G.muted};}
  .detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px;}
  .detail-box{background:${G.card2};border-radius:12px;padding:14px;}
  .db-label{color:${G.muted};font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;}
  .db-value{font-family:'Syne',sans-serif;font-size:18px;font-weight:700;}
  .empty{text-align:center;padding:40px;color:${G.muted};}
  .empty-icon{font-size:40px;margin-bottom:12px;}
  .toast{position:fixed;bottom:24px;right:24px;background:${G.card};border:1px solid ${G.border};border-radius:12px;padding:14px 20px;font-size:14px;z-index:9999;animation:toastIn 0.3s ease;max-width:300px;}
  .toast.success{border-color:rgba(0,230,118,0.4);color:${G.green};}
  .toast.error{border-color:rgba(255,61,87,0.4);color:${G.red};}
  @keyframes toastIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  .wr-item{display:flex;justify-content:space-between;align-items:center;padding:16px 24px;border-bottom:1px solid ${G.border};}
  .wr-item:last-child{border-bottom:none;}
  .wr-actions{display:flex;gap:8px;margin-top:8px;}
  .banned-badge{background:rgba(255,61,87,0.15);color:${G.red};border-radius:6px;padding:2px 8px;font-size:11px;}
  .page-title{font-family:'Syne',sans-serif;font-size:20px;font-weight:700;margin-bottom:4px;}
  .page-sub{color:${G.muted};font-size:13px;margin-bottom:24px;}
`;

function uid() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
function fmtDate(ts) { return new Date(ts).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" }); }
function fmtTime(ts) { return new Date(ts).toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" }); }

const AD_BRANDS = [
  { name:"FLIPKART", color:"#2874F0", tagline:"India's Biggest Sale" },
  { name:"AMAZON", color:"#FF9900", tagline:"Deliver Smiles" },
  { name:"SWIGGY", color:"#FC8019", tagline:"Order Food Now" },
  { name:"ZOMATO", color:"#E23744", tagline:"Hunger Solved" },
  { name:"MEESHO", color:"#9C27B0", tagline:"Shop Cheap, Win Big" },
  { name:"MYNTRA", color:"#FF3F6C", tagline:"Fashion Forward" },
];

// ── TOAST ────────────────────────────────────────────────────────────────────
function Toast({ msg, type, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 3000); return () => clearTimeout(t); }, []);
  return <div className={`toast ${type}`}>{msg}</div>;
}

// ── LANDING ──────────────────────────────────────────────────────────────────
function Landing({ onLogin, onRegister }) {
  return (
    <div className="landing">
      <div className="orb orb1" /><div className="orb orb2" />
      <div className="logo">AdCash</div>
      <div className="tagline">Watch Ads · Earn Real Money</div>
      <div className="stat-row">
        <div className="stat-box"><div className="stat-num">₹3</div><div className="stat-label">Per 10 Ads</div></div>
        <div className="stat-box"><div className="stat-num">∞</div><div className="stat-label">Unlimited</div></div>
        <div className="stat-box"><div className="stat-num">UPI</div><div className="stat-label">Withdrawal</div></div>
      </div>
      <div className="auth-row">
        <button className="btn btn-primary" onClick={onRegister}>Get Started Free</button>
        <button className="btn btn-outline" onClick={onLogin}>Login</button>
      </div>
      <p style={{color:G.muted,fontSize:13,marginTop:32,maxWidth:320,textAlign:"center",lineHeight:1.6}}>
        Watch 10 ads per batch, earn ₹3 per batch — unlimited batches! Withdraw via UPI. 100% legit.
      </p>
    </div>
  );
}

// ── REGISTER ─────────────────────────────────────────────────────────────────
function RegisterModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({ name:"", email:"", phone:"", password:"" });
  const [err, setErr] = useState("");
  function handle() {
    if (!form.name || !form.email || !form.phone || !form.password) { setErr("All fields required"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setErr("Invalid email"); return; }
    if (!/^\d{10}$/.test(form.phone)) { setErr("Enter 10-digit phone"); return; }
    const users = DB.getUsers();
    if (users[form.email]) { setErr("Email already registered"); return; }
    const user = { id:uid(), ...form, balance:0, adsWatched:0, totalEarned:0, joinedAt:Date.now(), banned:false };
    users[form.email] = user;
    DB.saveUsers(users);
    onSuccess(user);
  }
  return (
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-title">Create Account 🚀</div>
        {err && <div className="error">{err}</div>}
        <div className="field"><label>Full Name</label><input placeholder="Rahul Sharma" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} /></div>
        <div className="field"><label>Email</label><input placeholder="you@gmail.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} /></div>
        <div className="field"><label>Phone Number</label><input placeholder="9876543210" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} /></div>
        <div className="field"><label>Password</label><input type="password" placeholder="••••••••" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} /></div>
        <button className="btn btn-primary" style={{width:"100%"}} onClick={handle}>Create Account</button>
        <div className="modal-footer">Already have account? <span className="link" onClick={onClose}>Login</span></div>
      </div>
    </div>
  );
}

// ── LOGIN ─────────────────────────────────────────────────────────────────────
function LoginModal({ onClose, onSuccess, onAdmin }) {
  const [form, setForm] = useState({ email:"", password:"" });
  const [err, setErr] = useState("");
  function handle() {
    if (form.email===ADMIN_EMAIL && form.password===ADMIN_PASSWORD) { onAdmin(); return; }
    const users = DB.getUsers();
    const user = users[form.email];
    if (!user) { setErr("Email not found"); return; }
    if (user.password !== form.password) { setErr("Wrong password"); return; }
    if (user.banned) { setErr("Account banned. Contact support."); return; }
    onSuccess(user);
  }
  return (
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-title">Welcome Back 👋</div>
        {err && <div className="error">{err}</div>}
        <div className="field"><label>Email</label><input placeholder="you@gmail.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} /></div>
        <div className="field"><label>Password</label><input type="password" placeholder="••••••••" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} /></div>
        <button className="btn btn-primary" style={{width:"100%"}} onClick={handle}>Login</button>
        <div className="modal-footer">New here? <span className="link" onClick={onClose}>Register</span></div>
      </div>
    </div>
  );
}

// ── AD WATCHER ────────────────────────────────────────────────────────────────
function AdWatcher({ user, onEarned }) {
  const [watching, setWatching] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [done, setDone] = useState(false);
  const [batchComplete, setBatchComplete] = useState(false);
  const [currentBrand, setCurrentBrand] = useState(AD_BRANDS[0]);
  const timerRef = useRef();

  const adsInBatch = user.adsWatched % ADS_PER_BATCH;
  const adsLeftInBatch = ADS_PER_BATCH - adsInBatch;
  const batchProgress = (adsInBatch / ADS_PER_BATCH) * 100;
  const totalBatches = Math.floor(user.adsWatched / ADS_PER_BATCH);

  const TOTAL = 30;
  const circumference = 2 * Math.PI * 34;
  const progress = ((TOTAL - timeLeft) / TOTAL) * circumference;

  function startAd() {
    setWatching(true); setDone(false); setBatchComplete(false); setTimeLeft(TOTAL);
    setCurrentBrand(AD_BRANDS[Math.floor(Math.random() * AD_BRANDS.length)]);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current); setWatching(false); setDone(true); return 0; }
        return t - 1;
      });
    }, 1000);
  }

  function claimAd() {
    setDone(false);
    const users = DB.getUsers();
    const u = users[user.email];
    u.adsWatched += 1;
    const newBatchCount = u.adsWatched % ADS_PER_BATCH;
    let earned = false;
    if (newBatchCount === 0) {
      u.balance += EARN_PER_BATCH;
      u.totalEarned += EARN_PER_BATCH;
      const admin = DB.getAdminStats();
      admin.totalEarnings += ADMIN_EARN_PER_BATCH;
      DB.saveAdminStats(admin);
      earned = true;
    }
    users[user.email] = u;
    DB.saveUsers(users);
    if (earned) setBatchComplete(true);
    onEarned(u, earned);
  }

  return (
    <div className="ad-card">
      <h2>Watch & Earn</h2>
      <p>Watch {ADS_PER_BATCH} ads per batch — earn ₹{EARN_PER_BATCH} per batch, unlimited!</p>

      {/* Batch Progress */}
      <div className="batch-bar-wrap">
        <div className="batch-bar-row">
          <span style={{fontSize:13,color:G.muted}}>Batch Progress</span>
          <span style={{fontSize:13,color:G.accent,fontWeight:600}}>{adsInBatch}/{ADS_PER_BATCH} ads</span>
        </div>
        <div className="batch-bar-track">
          <div className="batch-bar-fill" style={{width:`${batchProgress}%`}} />
        </div>
        <div className="batch-bar-footer">
          <span style={{fontSize:12,color:G.muted}}>{adsLeftInBatch} ads left → ₹{EARN_PER_BATCH}</span>
          <span style={{fontSize:12,color:G.green}}>✅ {totalBatches} batches done</span>
        </div>
      </div>

      {/* Watching */}
      {watching && (
        <>
          <div className="ad-screen" style={{borderColor:currentBrand.color+"44"}}>
            <div className="ad-label">Sponsored Ad</div>
            <div className="ad-brand" style={{color:currentBrand.color}}>{currentBrand.name}</div>
            <div className="ad-sub">{currentBrand.tagline}</div>
          </div>
          <div className="timer-ring">
            <svg className="timer-svg" width="80" height="80" viewBox="0 0 80 80">
              <circle className="timer-track" cx="40" cy="40" r="34"/>
              <circle className="timer-fill" cx="40" cy="40" r="34"
                strokeDasharray={circumference} strokeDashoffset={circumference - progress}
                style={{stroke:currentBrand.color}}/>
            </svg>
            <div className="timer-num">{timeLeft}</div>
          </div>
          <p style={{color:G.muted,fontSize:13}}>Keep watching... don't close!</p>
        </>
      )}

      {/* Batch Complete Banner */}
      {batchComplete && (
        <div style={{background:"rgba(0,230,118,0.1)",border:"1px solid rgba(0,230,118,0.3)",borderRadius:12,padding:20,marginBottom:16,textAlign:"center"}}>
          <div style={{fontSize:40,marginBottom:8}}>🎉</div>
          <div style={{color:G.green,fontWeight:700,fontSize:20,fontFamily:"Syne"}}>₹{EARN_PER_BATCH} Added to Wallet!</div>
          <div style={{color:G.muted,fontSize:13,marginTop:6}}>Batch {totalBatches} complete! Keep going for more!</div>
        </div>
      )}

      {/* Ad Done — Claim */}
      {done && !batchComplete && (
        <>
          <div style={{fontSize:36,marginBottom:12}}>✅</div>
          <div className="earn-badge">Ad {adsInBatch+1}/{ADS_PER_BATCH} Complete!</div>
          <br/>
          <button className="btn btn-success" onClick={claimAd}>
            {(adsInBatch + 1) >= ADS_PER_BATCH ? `🎉 Claim ₹${EARN_PER_BATCH}` : `✅ Next Ad (${adsInBatch+1}/${ADS_PER_BATCH})`}
          </button>
        </>
      )}

      {/* After Batch Complete — Next Batch */}
      {batchComplete && (
        <button className="btn btn-primary" style={{width:"100%",padding:"16px"}} onClick={()=>{setBatchComplete(false);startAd();}}>
          ▶ Start Next Batch
        </button>
      )}

      {/* Start Button */}
      {!watching && !done && !batchComplete && (
        <button className="btn btn-primary" style={{width:"100%",padding:"16px"}} onClick={startAd}>
          ▶ Watch Ad {adsInBatch+1}/{ADS_PER_BATCH}
        </button>
      )}

      <div style={{marginTop:20,color:G.muted,fontSize:13}}>
        Total Ads: <strong style={{color:G.text}}>{user.adsWatched}</strong> &nbsp;|&nbsp;
        Total Earned: <strong style={{color:G.accent}}>₹{user.totalEarned}</strong>
      </div>
    </div>
  );
}

// ── WALLET PAGE ───────────────────────────────────────────────────────────────
function WalletPage({ user, onUpdate, showToast }) {
  const [method, setMethod] = useState("upi");
  const [upiId, setUpiId] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");

  const withdrawals = DB.getWithdrawals().filter(w => w.userId === user.id);

  function submitWithdraw() {
    setErr("");
    const amt = parseFloat(amount);
    if (!amt || amt < MIN_WITHDRAW) { setErr(`Minimum withdrawal is ₹${MIN_WITHDRAW}`); return; }
    if (amt > user.balance) { setErr("Insufficient balance"); return; }
    if (method==="upi" && !upiId && !phone) { setErr("Enter UPI ID or phone number"); return; }
    if (method==="code" && !code) { setErr("Enter redeem code"); return; }

    const req = {
      id:uid(), userId:user.id, userName:user.name, userEmail:user.email,
      method, upiId:method==="upi"?(upiId||phone):"", code:method==="code"?code:"",
      amount:amt, status:"pending", createdAt:Date.now()
    };
    const ws = DB.getWithdrawals(); ws.push(req); DB.saveWithdrawals(ws);
    const users = DB.getUsers();
    users[user.email].balance -= amt;
    DB.saveUsers(users);
    onUpdate(users[user.email]);
    setAmount(""); setUpiId(""); setPhone(""); setCode("");
    showToast("Withdrawal request submitted! Admin will process within 24 hours.", "success");
  }

  return (
    <div className="content">
      <div className="page-title">My Wallet</div>
      <div className="page-sub">Manage your earnings and withdrawals</div>
      <div className="wallet-grid">
        <div className="wallet-card"><div className="wc-label">Available Balance</div><div className="wc-value green">₹{user.balance.toFixed(2)}</div></div>
        <div className="wallet-card"><div className="wc-label">Total Earned</div><div className="wc-value yellow">₹{user.totalEarned.toFixed(2)}</div></div>
        <div className="wallet-card full"><div className="wc-label">Ads Watched · Batches Completed</div><div className="wc-value" style={{fontSize:20}}>{user.adsWatched} ads · {Math.floor(user.adsWatched/ADS_PER_BATCH)} batches</div></div>
      </div>
      <div className="withdraw-form">
        <h3>Request Withdrawal</h3>
        {err && <div className="error">{err}</div>}
        <div className="method-tabs">
          <button className={`method-tab ${method==="upi"?"active":""}`} onClick={()=>setMethod("upi")}>💳 UPI Transfer</button>
          <button className={`method-tab ${method==="code"?"active":""}`} onClick={()=>setMethod("code")}>🎟️ Redeem Code</button>
        </div>
        {method==="upi" && (
          <>
            <div className="field"><label>UPI ID</label><input placeholder="name@upi" value={upiId} onChange={e=>setUpiId(e.target.value)}/></div>
            <div style={{textAlign:"center",color:G.muted,fontSize:13,margin:"8px 0"}}>— or —</div>
            <div className="field"><label>Phone Number (linked to UPI)</label><input placeholder="9876543210" value={phone} onChange={e=>setPhone(e.target.value)}/></div>
          </>
        )}
        {method==="code" && (
          <div className="field"><label>Redeem Code</label><input placeholder="Enter code" value={code} onChange={e=>setCode(e.target.value)}/></div>
        )}
        <div className="field"><label>Amount (Min ₹{MIN_WITHDRAW})</label><input type="number" placeholder={`₹${MIN_WITHDRAW}`} value={amount} onChange={e=>setAmount(e.target.value)}/></div>
        <button className="btn btn-primary" style={{width:"100%"}} onClick={submitWithdraw}>Submit Request</button>
        <p style={{color:G.muted,fontSize:12,textAlign:"center",marginTop:12}}>Admin manually verifies & sends payment within 24 hours</p>
      </div>
      <div className="history-list">
        <h3>Withdrawal History</h3>
        {withdrawals.length===0 ? <div className="empty"><div className="empty-icon">📭</div>No withdrawals yet</div> :
          withdrawals.slice().reverse().map(w=>(
            <div className="history-item" key={w.id}>
              <div className="hi-left">
                <div className="hi-method">{w.method==="upi"?`💳 UPI — ${w.upiId}`:`🎟️ Code — ${w.code}`}</div>
                <div className="hi-date">{fmtDate(w.createdAt)} · {fmtTime(w.createdAt)}</div>
                <span className={`badge badge-${w.status}`}>{w.status.toUpperCase()}</span>
              </div>
              <div className="hi-amount">₹{w.amount}</div>
            </div>
          ))
        }
      </div>
    </div>
  );
}

// ── USER DETAIL MODAL ─────────────────────────────────────────────────────────
function UserDetailModal({ user, onClose, onBanToggle }) {
  const userWithdrawals = DB.getWithdrawals().filter(w=>w.userId===user.id);
  return (
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal" style={{maxWidth:520,maxHeight:"85vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div className="modal-title" style={{margin:0}}>👤 {user.name}</div>
          <button className="btn btn-sm btn-outline" onClick={onClose}>✕ Close</button>
        </div>
        <div className="detail-grid">
          <div className="detail-box"><div className="db-label">Balance</div><div className="db-value" style={{color:G.green}}>₹{user.balance.toFixed(2)}</div></div>
          <div className="detail-box"><div className="db-label">Total Earned</div><div className="db-value" style={{color:G.accent}}>₹{user.totalEarned.toFixed(2)}</div></div>
          <div className="detail-box"><div className="db-label">Ads Watched</div><div className="db-value">{user.adsWatched}</div></div>
          <div className="detail-box"><div className="db-label">Batches Done</div><div className="db-value">{Math.floor(user.adsWatched/ADS_PER_BATCH)}</div></div>
        </div>
        <div style={{background:G.card2,borderRadius:12,padding:16,marginBottom:20}}>
          <div style={{color:G.muted,fontSize:12,marginBottom:8}}>CONTACT INFO</div>
          <div style={{fontSize:14,marginBottom:4}}>📧 {user.email}</div>
          <div style={{fontSize:14}}>📱 {user.phone}</div>
          <div style={{fontSize:14,color:G.muted,marginTop:4}}>Joined: {fmtDate(user.joinedAt)}</div>
        </div>
        <div style={{marginBottom:20}}>
          <div style={{color:G.muted,fontSize:12,marginBottom:12}}>WITHDRAWAL HISTORY ({userWithdrawals.length})</div>
          {userWithdrawals.length===0 ? <div style={{color:G.muted,fontSize:13}}>No withdrawals</div> :
            userWithdrawals.map(w=>(
              <div key={w.id} style={{display:"flex",justifyContent:"space-between",padding:"10px 0",borderBottom:`1px solid ${G.border}`}}>
                <div>
                  <div style={{fontSize:13}}>{w.method==="upi"?`💳 ${w.upiId}`:`🎟️ ${w.code}`}</div>
                  <div style={{fontSize:11,color:G.muted}}>{fmtDate(w.createdAt)}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{color:G.accent,fontWeight:700}}>₹{w.amount}</div>
                  <span className={`badge badge-${w.status}`}>{w.status}</span>
                </div>
              </div>
            ))
          }
        </div>
        <button className={`btn ${user.banned?"btn-success":"btn-danger"}`} style={{width:"100%"}} onClick={()=>onBanToggle(user)}>
          {user.banned?"✅ Unban User":"🚫 Ban User"}
        </button>
      </div>
    </div>
  );
}

// ── ADMIN PANEL ───────────────────────────────────────────────────────────────
function AdminPanel({ onLogout, showToast }) {
  const [tab, setTab] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [, forceUpdate] = useState(0);
  const refresh = () => forceUpdate(n=>n+1);

  const allUsers = Object.values(DB.getUsers());
  const withdrawals = DB.getWithdrawals();
  const adminStats = DB.getAdminStats();
  const pending = withdrawals.filter(w=>w.status==="pending");
  const filtered = allUsers.filter(u=>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.phone.includes(search)
  );

  function approveWithdraw(id) {
    const ws = DB.getWithdrawals();
    const idx = ws.findIndex(w=>w.id===id);
    if (idx!==-1) {
      const admin = DB.getAdminStats();
      admin.totalPaid += ws[idx].amount;
      DB.saveAdminStats(admin);
      ws[idx].status = "approved";
      DB.saveWithdrawals(ws);
      showToast("Withdrawal approved! Send money via UPI now.", "success");
      refresh();
    }
  }

  function rejectWithdraw(id) {
    const ws = DB.getWithdrawals();
    const idx = ws.findIndex(w=>w.id===id);
    if (idx!==-1) {
      const users = DB.getUsers();
      const u = users[ws[idx].userEmail];
      if (u) { u.balance += ws[idx].amount; users[ws[idx].userEmail]=u; DB.saveUsers(users); }
      ws[idx].status = "rejected";
      DB.saveWithdrawals(ws);
      showToast("Rejected & amount refunded to user.", "error");
      refresh();
    }
  }

  function banToggle(user) {
    const users = DB.getUsers();
    users[user.email].banned = !users[user.email].banned;
    DB.saveUsers(users);
    setSelectedUser({...users[user.email]});
    showToast(users[user.email].banned?"User banned.":"User unbanned.", users[user.email].banned?"error":"success");
    refresh();
  }

  return (
    <div className="app">
      <div className="admin-header">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div><h1>AdCash Admin</h1><p>Manage users, withdrawals & earnings</p></div>
          <button className="btn btn-outline btn-sm" onClick={onLogout}>Logout</button>
        </div>
      </div>
      <div className="tabs" style={{margin:"24px 24px 0"}}>
        {["dashboard","users","withdrawals"].map(t=>(
          <button key={t} className={`tab ${tab===t?"active":""}`} onClick={()=>setTab(t)}>
            {t==="dashboard"?"📊 Dashboard":t==="users"?"👥 Users":`💰 Withdrawals${pending.length>0?` (${pending.length})`:""}`}
          </button>
        ))}
      </div>

      {tab==="dashboard" && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><div className="sc-label">Total Users</div><div className="sc-value">{allUsers.length}</div></div>
            <div className="stat-card"><div className="sc-label">Admin Earnings</div><div className="sc-value" style={{color:G.green}}>₹{adminStats.totalEarnings}</div></div>
            <div className="stat-card"><div className="sc-label">Total Paid Out</div><div className="sc-value" style={{color:G.accent}}>₹{adminStats.totalPaid}</div></div>
            <div className="stat-card"><div className="sc-label">Pending Requests</div><div className="sc-value" style={{color:G.red}}>{pending.length}</div></div>
          </div>
          <div className="section">
            <div className="section-header"><h3>Recent Withdrawals</h3></div>
            {withdrawals.length===0 ? <div className="empty"><div className="empty-icon">🎯</div>No activity yet</div> :
              withdrawals.slice().reverse().slice(0,5).map(w=>(
                <div key={w.id} className="wr-item">
                  <div>
                    <div className="user-name">{w.userName}</div>
                    <div className="user-email">{w.method==="upi"?`UPI: ${w.upiId}`:`Code: ${w.code}`}</div>
                    <div className="user-email">{fmtDate(w.createdAt)}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{color:G.accent,fontWeight:700,marginBottom:4}}>₹{w.amount}</div>
                    <span className={`badge badge-${w.status}`}>{w.status}</span>
                  </div>
                </div>
              ))
            }
          </div>
        </>
      )}

      {tab==="users" && (
        <div className="section" style={{margin:"24px"}}>
          <div className="section-header">
            <h3>All Users ({filtered.length})</h3>
            <input className="search-bar" placeholder="Search name, email, phone..." value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          {filtered.length===0 ? <div className="empty"><div className="empty-icon">👥</div>No users found</div> : (
            <div style={{overflowX:"auto"}}>
              <table>
                <thead><tr><th>User</th><th>Phone</th><th>Balance</th><th>Ads</th><th>Earned</th><th>Joined</th><th>Action</th></tr></thead>
                <tbody>
                  {filtered.map(u=>(
                    <tr key={u.id}>
                      <td><div className="user-name">{u.name} {u.banned&&<span className="banned-badge">BANNED</span>}</div><div className="user-email">{u.email}</div></td>
                      <td>{u.phone}</td>
                      <td style={{color:G.green}}>₹{u.balance.toFixed(2)}</td>
                      <td>{u.adsWatched}</td>
                      <td style={{color:G.accent}}>₹{u.totalEarned.toFixed(2)}</td>
                      <td style={{color:G.muted}}>{fmtDate(u.joinedAt)}</td>
                      <td><button className="btn btn-sm btn-outline" onClick={()=>setSelectedUser(u)}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab==="withdrawals" && (
        <div className="section" style={{margin:"24px"}}>
          <div className="section-header"><h3>Withdrawal Requests</h3></div>
          {withdrawals.length===0 ? <div className="empty"><div className="empty-icon">💸</div>No requests yet</div> :
            withdrawals.slice().reverse().map(w=>(
              <div key={w.id} className="wr-item">
                <div>
                  <div className="user-name">{w.userName}</div>
                  <div className="user-email">{w.method==="upi"?`💳 UPI: ${w.upiId}`:`🎟️ Code: ${w.code}`}</div>
                  <div className="user-email">{fmtDate(w.createdAt)} · {fmtTime(w.createdAt)}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{color:G.accent,fontWeight:700,fontFamily:"Syne",fontSize:18}}>₹{w.amount}</div>
                  <span className={`badge badge-${w.status}`}>{w.status.toUpperCase()}</span>
                  {w.status==="pending" && (
                    <div className="wr-actions">
                      <button className="btn btn-sm btn-success" onClick={()=>approveWithdraw(w.id)}>✅ Approve</button>
                      <button className="btn btn-sm btn-danger" onClick={()=>rejectWithdraw(w.id)}>❌ Reject</button>
                    </div>
                  )}
                </div>
              </div>
            ))
          }
        </div>
      )}

      {selectedUser && <UserDetailModal user={selectedUser} onClose={()=>setSelectedUser(null)} onBanToggle={banToggle}/>}
    </div>
  );
}

// ── USER DASHBOARD ────────────────────────────────────────────────────────────
function UserDashboard({ initUser, onLogout, showToast }) {
  const [user, setUser] = useState(initUser);
  const [tab, setTab] = useState("earn");

  function updateUser(u, batchEarned) {
    setUser(u);
    if (batchEarned) showToast(`🎉 ₹${EARN_PER_BATCH} added to your wallet! Batch complete!`, "success");
  }

  return (
    <div className="app">
      <div className="navbar">
        <div className="nav-logo">AdCash</div>
        <div className="nav-right">
          <div className="wallet-badge">₹{user.balance.toFixed(2)}</div>
          <button className="btn btn-outline btn-sm" onClick={onLogout}>Logout</button>
        </div>
      </div>
      <div className="tabs">
        <button className={`tab ${tab==="earn"?"active":""}`} onClick={()=>setTab("earn")}>🎬 Watch & Earn</button>
        <button className={`tab ${tab==="wallet"?"active":""}`} onClick={()=>setTab("wallet")}>💰 Wallet</button>
      </div>
      {tab==="earn" && (
        <div className="content">
          <div className="page-title">Hello, {user.name.split(" ")[0]}! 👋</div>
          <div className="page-sub">Watch 10 ads to earn ₹{EARN_PER_BATCH} — unlimited batches!</div>
          <AdWatcher user={user} onEarned={updateUser}/>
          <div style={{background:G.card,border:`1px solid ${G.border}`,borderRadius:16,padding:20}}>
            <div style={{fontFamily:"Syne",fontSize:16,marginBottom:12}}>How it works</div>
            <div style={{color:G.muted,fontSize:13,lineHeight:1.8}}>
              1. Click "Watch Ad" and see the 30-sec ad<br/>
              2. Complete all 10 ads in a batch<br/>
              3. ₹{EARN_PER_BATCH} automatically added to wallet!<br/>
              4. Start next batch — unlimited times!<br/>
              5. Withdraw when balance ≥ ₹{MIN_WITHDRAW} via UPI
            </div>
          </div>
        </div>
      )}
      {tab==="wallet" && <WalletPage user={user} onUpdate={u=>setUser(u)} showToast={showToast}/>}
    </div>
  );
}

// ── ROOT ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("landing");
  const [user, setUser] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(msg, type="success") { setToast({msg,type,id:uid()}); }

  return (
    <>
      <style>{css}</style>
      <div className="app">
        {screen==="landing" && <Landing onLogin={()=>setScreen("login")} onRegister={()=>setScreen("register")}/>}
        {screen==="register" && <RegisterModal onClose={()=>setScreen("login")} onSuccess={u=>{setUser(u);setScreen("user");showToast("Welcome to AdCash! 🎉");}}/>}
        {screen==="login" && <LoginModal onClose={()=>setScreen("register")} onSuccess={u=>{setUser(u);setScreen("user");showToast(`Welcome back, ${u.name.split(" ")[0]}!`);}} onAdmin={()=>setScreen("admin")}/>}
        {screen==="user" && user && <UserDashboard initUser={user} onLogout={()=>{setUser(null);setScreen("landing");}} showToast={showToast}/>}
        {screen==="admin" && <AdminPanel onLogout={()=>setScreen("landing")} showToast={showToast}/>}
        {toast && <Toast key={toast.id} msg={toast.msg} type={toast.type} onDone={()=>setToast(null)}/>}
      </div>
    </>
  );
}
