import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  CheckCircle, RefreshCw, UserPlus, Trash2, Download,
  Volume2, VolumeX, Clock, Wifi, WifiOff, AlertTriangle,
  Shield, Activity, X, User, Camera, ClipboardList
} from 'lucide-react';

// ─────────────────────────────────────────────────────────
// 🔥 Firebase Config
// ─────────────────────────────────────────────────────────
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyB8dq_XIdJdhlQngDytfPQbmtql28q69k0",
  authDomain: "studentscan-39b2c.firebaseapp.com",
  projectId: "studentscan-39b2c",
  storageBucket: "studentscan-39b2c.firebasestorage.app",
  messagingSenderId: "1071455398793",
  appId: "1:1071455398793:web:b39785f390438f316b8f58"
};

// ─────────────────────────────────────────────────────────
// ⚙️ Config
// ─────────────────────────────────────────────────────────
const RECOGNITION_THRESHOLD = 0.42;
const MIN_CONFIDENCE_GAP    = 0.08;
const REGISTRATION_FRAMES   = 5;
const FRAME_INTERVAL_MS     = 350;
const SUCCESS_DISPLAY_MS    = 3500;
const PER_STUDENT_COOLDOWN  = 8000;

// ─────────────────────────────────────────────────────────
// 🎨 Global CSS
// ─────────────────────────────────────────────────────────
const GLOBAL_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;700&family=Sarabun:wght@400;600;700;800&display=swap');
  *{box-sizing:border-box}body{margin:0;background:#06090f}
  ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}
  ::-webkit-scrollbar-thumb{background:#1e2d42;border-radius:2px}
  @keyframes scanline{0%{transform:translateY(-100%)}100%{transform:translateY(100vh)}}
  @keyframes blink{0%,100%{opacity:1}50%{opacity:.25}}
  @keyframes slideUp{from{transform:translateY(28px);opacity:0}to{transform:translateY(0);opacity:1}}
  @keyframes fadeIn{from{opacity:0}to{opacity:1}}
  @keyframes cardIn{from{transform:translateX(20px);opacity:0}to{transform:translateX(0);opacity:1}}
  @keyframes pulse{0%{box-shadow:0 0 0 0 rgba(16,185,129,.55)}70%{box-shadow:0 0 0 22px rgba(16,185,129,0)}100%{box-shadow:0 0 0 0 rgba(16,185,129,0)}}
  @keyframes regPulse{0%{box-shadow:0 0 0 0 rgba(168,85,247,.55)}70%{box-shadow:0 0 0 22px rgba(168,85,247,0)}100%{box-shadow:0 0 0 0 rgba(168,85,247,0)}}
  .scanline-anim{animation:scanline 4s linear infinite;background:linear-gradient(to bottom,transparent 40%,rgba(0,255,180,.04) 50%,transparent 60%);pointer-events:none;position:absolute;inset:0;z-index:5}
  .anim-slide-up{animation:slideUp .35s cubic-bezier(.22,.68,0,1.2) both}
  .anim-fade-in{animation:fadeIn .25s ease both}
  .anim-card-in{animation:cardIn .3s cubic-bezier(.22,.68,0,1.2) both}
  .anim-pulse{animation:pulse 1s ease-out}
  .anim-reg-pulse{animation:regPulse 1s ease-out}
  .mono{font-family:'IBM Plex Mono',monospace}.thai{font-family:'Sarabun',sans-serif}
  .input-field{background:#060e1a;border:1px solid #1e2d42;color:#fff;caret-color:#a78bfa;outline:none;transition:border-color .2s}
  .input-field:focus{border-color:#a78bfa}
  .mode-btn{transition:all .25s ease}
  .cam-panel{width:100%;border-bottom:1px solid #0e1a26}
  .sidebar-panel{width:100%;flex:none}

  /* Mobile: camera fills screen, log is compact scrollable strip */
  @media(max-width:1023px){
    .mobile-body{display:flex;flex-direction:column;height:calc(100vh - 48px)}
    .cam-panel{flex:1 1 auto;min-height:0;border-bottom:1px solid #1a2a3a}
    .sidebar-panel{flex:0 0 auto;max-height:30vh;overflow-y:auto;display:flex;flex-direction:column}
    .sidebar-log-list{flex:1;overflow-y:auto}
  }
  /* Desktop: side-by-side */
  @media(min-width:1024px){
    .mobile-body{flex-direction:row;height:100%;overflow:hidden}
    .cam-panel{flex:2 1 0%;width:auto;min-height:0;border-bottom:none;border-right:1px solid #0e1a26}
    .sidebar-panel{flex:1 1 0%;width:auto;overflow:hidden;display:flex;flex-direction:column}
  }`;

// ─────────────────────────────────────────────────────────
// ⚡ Live clock
// ─────────────────────────────────────────────────────────
const useClock = () => {
  const [t,setT] = useState(new Date());
  useEffect(()=>{const id=setInterval(()=>setT(new Date()),1000);return()=>clearInterval(id);},[]);
  return t;
};

// ─────────────────────────────────────────────────────────
// 🟢 Attendance Success Overlay
// ─────────────────────────────────────────────────────────
const SuccessOverlay = ({ student }) => {
  if (!student) return null;
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center anim-fade-in"
         style={{background:'rgba(4,14,8,.9)',backdropFilter:'blur(6px)'}}>
      <div className="anim-slide-up anim-pulse w-24 h-24 rounded-full flex items-center justify-center mb-5"
           style={{background:'radial-gradient(circle,rgba(16,185,129,.2) 0%,transparent 70%)',border:'2px solid #10b981'}}>
        <CheckCircle size={50} className="text-emerald-400"/>
      </div>
      <div className="anim-slide-up text-center px-8" style={{animationDelay:'.07s'}}>
        <img src={student.image} alt=""
          style={{width:72,height:72,borderRadius:14,border:'2px solid #10b981',background:'#0d1a14',display:'block',margin:'0 auto 12px'}}/>
        <p className="thai font-black text-white text-2xl mb-0.5">{student.name}</p>
        <p className="thai text-emerald-400 text-sm">{student.class}</p>
        <p className="mono text-xs mb-3" style={{color:'#2a6050'}}>#{student.id}</p>
        <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-full"
             style={{background:'rgba(16,185,129,.1)',border:'1px solid rgba(16,185,129,.3)'}}>
          <Clock size={12} className="text-emerald-400"/>
          <span className="mono text-emerald-300 text-sm font-bold">บันทึกมาสาย · {student.time}</span>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────
// 🟣 Registration Success Overlay
// ─────────────────────────────────────────────────────────
const RegSuccessOverlay = ({ student }) => {
  if (!student) return null;
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center anim-fade-in"
         style={{background:'rgba(10,4,20,.9)',backdropFilter:'blur(6px)'}}>
      <div className="anim-slide-up anim-reg-pulse w-24 h-24 rounded-full flex items-center justify-center mb-5"
           style={{background:'radial-gradient(circle,rgba(168,85,247,.2) 0%,transparent 70%)',border:'2px solid #a855f7'}}>
        <CheckCircle size={50} className="text-purple-400"/>
      </div>
      <div className="anim-slide-up text-center px-8" style={{animationDelay:'.07s'}}>
        <img src={student.image} alt=""
          style={{width:72,height:72,borderRadius:14,border:'2px solid #a855f7',background:'#1a0d28',display:'block',margin:'0 auto 12px'}}/>
        <p className="thai font-black text-white text-2xl mb-0.5">{student.name}</p>
        <p className="mono text-purple-400 text-sm">#{student.id}</p>
        <p className="thai text-purple-300 text-sm mb-3">{student.class}</p>
        <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-full"
             style={{background:'rgba(168,85,247,.1)',border:'1px solid rgba(168,85,247,.3)'}}>
          <UserPlus size={12} className="text-purple-400"/>
          <span className="mono text-purple-300 text-sm font-bold">ลงทะเบียนสำเร็จแล้ว</span>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────
// 📋 Log Card
// ─────────────────────────────────────────────────────────
const LogCard = ({ log, index }) => (
  <div className="anim-card-in flex items-center gap-3 px-4 py-3 rounded-xl"
       style={{animationDelay:`${index*.04}s`,background:'#0a1220',border:'1px solid #14202e'}}>
    <img
      src={log.image||`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(log.name)}`}
      alt="" style={{width:44,height:44,borderRadius:10,background:'#0d1a28',border:'1px solid #1a2a3a',flexShrink:0}}
    />
    <div style={{flex:1,minWidth:0}}>
      <p className="thai font-bold text-white text-sm" style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{log.name}</p>
      <p className="mono text-xs" style={{color:'#3a5570'}}>{log.class} · <span style={{color:'#4a7090'}}>#{log.studentId}</span></p>
    </div>
    <span className="mono text-xs font-bold px-2 py-1 rounded-lg" style={{flexShrink:0,background:'rgba(249,115,22,.12)',color:'#fb923c',border:'1px solid rgba(249,115,22,.2)'}}>{log.time}</span>
  </div>
);

// ─────────────────────────────────────────────────────────
// 🔢 Stat
// ─────────────────────────────────────────────────────────
const Stat = ({label,value,color}) => (
  <div style={{display:'flex',alignItems:'center',gap:6}}>
    <span className="mono font-black" style={{fontSize:18,color}}>{value}</span>
    <span className="mono" style={{fontSize:11,color:'#2a4050'}}>{label}</span>
  </div>
);

// ─────────────────────────────────────────────────────────
// 🏠 Main App
// ─────────────────────────────────────────────────────────
const App = () => {
  const clock = useClock();

  const [appMode,         setAppMode]         = useState('attendance');
  const [aiStatus,        setAiStatus]        = useState('loading-script');
  const [cameraError,     setCameraError]     = useState(null);
  const [soundEnabled,    setSoundEnabled]    = useState(true);
  const [firebaseStatus,  setFirebaseStatus]  = useState('connecting');
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [attendanceLog,   setAttendanceLog]   = useState([]);

  // Attendance overlay
  const [lastStudent,   setLastStudent]   = useState(null);

  // scannedUsersRef = Set ของ studentId ที่กำลัง "active" อยู่
  // ถ้า ID อยู่ใน Set → AI loop skip ทันที ไม่ reset overlay timer
  // ลบออกหลัง 10s เพื่อให้สแกนใหม่ได้
  const scannedUsersRef = useRef(new Set());

  // Registration
  const [regName,      setRegName]      = useState('');
  const [regId,        setRegId]        = useState('');
  const [regClass,     setRegClass]     = useState('');
  const [regProgress,  setRegProgress]  = useState(0);
  const [regCapturing, setRegCapturing] = useState(false);
  const [regSuccess,   setRegSuccess]   = useState(null);
  const [regToast,     setRegToast]     = useState('');

  // Export
  const [exportMsg, setExportMsg] = useState('');

  // Refs (stale-closure safe)
  const registeredUsersRef = useRef([]);
  const attendanceLogRef   = useRef([]);
  const aiStatusRef        = useRef('loading-script');
  const appModeRef         = useRef('attendance');
  const dbRef              = useRef(null);
  const videoRef           = useRef(null);
  const canvasRef          = useRef(null);

  useEffect(()=>{ registeredUsersRef.current = registeredUsers; },[registeredUsers]);
  useEffect(()=>{ attendanceLogRef.current   = attendanceLog;   },[attendanceLog]);
  useEffect(()=>{ aiStatusRef.current        = aiStatus;        },[aiStatus]);
  useEffect(()=>{ appModeRef.current         = appMode;         },[appMode]);

  // localStorage backup
  useEffect(()=>{
    if(!registeredUsers.length)return;
    localStorage.setItem('face_users',JSON.stringify(registeredUsers.map(u=>({...u,descriptor:Array.from(u.descriptor)}))));
  },[registeredUsers]);
  useEffect(()=>{
    localStorage.setItem('face_logs',JSON.stringify(attendanceLog));
  },[attendanceLog]);

  // ── Firebase ────────────────────────────────────────────
  useEffect(()=>{
    const init=async()=>{
      try{
        const load=(src)=>new Promise((res,rej)=>{
          if(document.querySelector(`script[src="${src}"]`)){res();return;}
          const s=Object.assign(document.createElement('script'),{src,async:true});
          s.onload=res;s.onerror=rej;document.head.appendChild(s);
        });
        await load('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
        await load('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js');
        if(!window.firebase.apps.length)window.firebase.initializeApp(FIREBASE_CONFIG);
        const db=window.firebase.firestore();dbRef.current=db;
        const snap=await db.collection('face_users').get();
        const users=snap.docs.map(d=>({...d.data(),descriptor:new Float32Array(d.data().descriptor)}));
        setRegisteredUsers(users);
        const todayStr=new Date().toDateString();
        const lSnap=await db.collection('attendance_logs').orderBy('timestamp','desc').get();
        const logs=lSnap.docs.map(d=>d.data()).filter(l=>new Date(l.timestamp).toDateString()===todayStr);
        setAttendanceLog(logs);
        setFirebaseStatus('online');
      }catch(err){
        console.error('Firebase:',err);setFirebaseStatus('offline');
        try{
          const ru=localStorage.getItem('face_users');
          if(ru)setRegisteredUsers(JSON.parse(ru).map(u=>({...u,descriptor:new Float32Array(u.descriptor)})));
          const rl=localStorage.getItem('face_logs');
          if(rl)setAttendanceLog(JSON.parse(rl));
        }catch{}
      }
    };
    init();
  },[]);

  // ── Sound ───────────────────────────────────────────────
  const playSound=(type='success')=>{
    if(!soundEnabled)return;
    const ctx=new(window.AudioContext||window.webkitAudioContext)();
    const notes=type==='success'?[[880,0,.15],[1100,.15,.15],[1320,.3,.2]]:[[660,0,.1],[440,.12,.15]];
    notes.forEach(([f,s,d])=>{
      const osc=ctx.createOscillator(),g=ctx.createGain();
      osc.connect(g);g.connect(ctx.destination);
      osc.frequency.value=f;osc.type='sine';
      g.gain.setValueAtTime(.25,ctx.currentTime+s);
      g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+s+d);
      osc.start(ctx.currentTime+s);osc.stop(ctx.currentTime+s+d+.01);
    });
  };

  // ── face-api + camera ───────────────────────────────────
  useEffect(()=>{
    const init=async()=>{
      try{
        if(!window.faceapi){
          await new Promise((res,rej)=>{
            const s=Object.assign(document.createElement('script'),{src:'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js',async:true});
            s.onload=res;s.onerror=()=>rej(new Error('face-api load failed'));document.head.appendChild(s);
          });
        }
        setAiStatus('loading-model');
        const M='https://justadudewhohacks.github.io/face-api.js/models';
        await Promise.all([
          window.faceapi.nets.tinyFaceDetector.loadFromUri(M),
          window.faceapi.nets.faceLandmark68Net.loadFromUri(M),
          window.faceapi.nets.faceRecognitionNet.loadFromUri(M)
        ]);
        setAiStatus('idle');startCamera();
      }catch(e){console.error(e);setAiStatus('error');}
    };
    init();
  },[]);

  const startCamera=async()=>{
    setCameraError(null);
    for(const c of [{video:{facingMode:{exact:'environment'}}},{video:true}]){
      try{const s=await navigator.mediaDevices.getUserMedia(c);if(videoRef.current)videoRef.current.srcObject=s;return;}catch{}
    }
    setCameraError('ไม่สามารถเข้าถึงกล้องได้');
  };

  // ── findBestMatch ────────────────────────────────────────
  const findBestMatch=useCallback((descriptor,users)=>{
    if(!users.length)return null;
    const ranked=users.map(u=>({user:u,dist:window.faceapi.euclideanDistance(descriptor,u.descriptor)})).sort((a,b)=>a.dist-b.dist);
    const best=ranked[0],second=ranked[1];
    if(best.dist>=RECOGNITION_THRESHOLD)return null;
    if(second&&(second.dist-best.dist)<MIN_CONFIDENCE_GAP)return null;
    return best.user;
  },[]);

  // ── AI Detection Loop ────────────────────────────────────
  const handleVideoOnPlay=()=>{
    const video=videoRef.current,canvas=canvasRef.current;
    if(!video||!canvas||!window.faceapi)return;
    const faceapi=window.faceapi;
    const size={width:video.videoWidth,height:video.videoHeight};
    faceapi.matchDimensions(canvas,size);

    const id=setInterval(async()=>{
      const mode=appModeRef.current;
      const s=aiStatusRef.current;
      if(['loading-script','loading-model','registering'].includes(s))return;

      try{
        const dets=await faceapi.detectAllFaces(video,new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptors();
        const resized=faceapi.resizeResults(dets,size);
        const ctx=canvas.getContext('2d');
        ctx.clearRect(0,0,canvas.width,canvas.height);

        if(mode==='attendance'){
          const today=new Date().toDateString();
          resized.forEach(det=>{
            const match=findBestMatch(det.descriptor,registeredUsersRef.current);
            const loggedToday=match?attendanceLogRef.current.some(l=>l.studentId===match.id&&new Date(l.timestamp).toDateString()===today):false;
            // ถ้า ID อยู่ใน scannedUsersRef = กำลังแสดง overlay หรืออยู่ใน cooldown → skip ทันที
            const activeNow=match?scannedUsersRef.current.has(match.id):false;
            const color=match?(loggedToday||activeNow?'#3b82f6':'#10b981'):'#ef4444';
            const label=match?(loggedToday?`${match.name} ✓`:activeNow?`${match.name} ...`:`${match.name}`):'UNKNOWN';
            new faceapi.draw.DrawBox(det.detection.box,{label,boxColor:color,lineWidth:2}).draw(canvas);
            if(match&&s==='idle'&&!loggedToday&&!activeNow){
              processAttendance(match);
            }
          });
        }else{
          resized.forEach(det=>{
            new faceapi.draw.DrawBox(det.detection.box,{label:'READY TO CAPTURE',boxColor:'#a855f7',lineWidth:2}).draw(canvas);
          });
        }
      }catch{}
    },130);
    return()=>clearInterval(id);
  };

  // ── processAttendance — overlay & cooldown แยกกันสมบูรณ์ ──
  const processAttendance=async(user)=>{
    // 1) เพิ่ม ID เข้า Set ทันที → AI loop จะ skip คนนี้ทุก frame ต่อจากนี้
    scannedUsersRef.current.add(user.id);

    // 2) เช็ค duplicate วันนี้ (double guard)
    const today=new Date().toDateString();
    const alreadyLogged=attendanceLogRef.current.some(l=>l.studentId===user.id&&new Date(l.timestamp).toDateString()===today);
    if(alreadyLogged){
      // ยังอยู่ใน Set เพื่อ cooldown แต่ไม่บันทึกซ้ำ
      setTimeout(()=>scannedUsersRef.current.delete(user.id), 10000);
      return;
    }

    // 3) แสดง overlay + เล่นเสียง
    setAiStatus('success'); aiStatusRef.current='success';
    playSound('success');
    const now=new Date(), time=now.toLocaleTimeString('th-TH');
    setLastStudent({...user, time});

    // 4) บันทึก log
    const log={
      id:`${user.id}_${Date.now()}`,
      studentId:user.id, name:user.name, class:user.class, image:user.image,
      time, timestamp:now.toISOString()
    };
    attendanceLogRef.current=[log,...attendanceLogRef.current];
    setAttendanceLog(prev=>[log,...prev]);
    if(dbRef.current){try{await dbRef.current.collection('attendance_logs').doc(log.id).set(log);}catch{}}

    // 5) ปิด overlay หลัง SUCCESS_DISPLAY_MS (ตั้งครั้งเดียว ไม่มี reset)
    setTimeout(()=>{
      setLastStudent(null);
      setAiStatus('idle'); aiStatusRef.current='idle';
    }, SUCCESS_DISPLAY_MS);

    // 6) ลบ ID ออกจาก Set หลัง 10 วินาที (cooldown หมด)
    setTimeout(()=>scannedUsersRef.current.delete(user.id), 10000);
  };

  // ── Registration capture ─────────────────────────────────
  const handleCapture=async()=>{
    if(!regName.trim()||!regId.trim()||!regClass.trim()){
      setRegToast('⚠️ กรุณากรอกข้อมูลให้ครบก่อนจับภาพ');
      setTimeout(()=>setRegToast(''),3000);return;
    }
    const faceapi=window.faceapi,video=videoRef.current;
    if(!faceapi||!video)return;

    setRegCapturing(true);setRegProgress(0);
    setAiStatus('registering');aiStatusRef.current='registering';

    const descriptors=[];
    for(let i=0;i<REGISTRATION_FRAMES;i++){
      setRegProgress(i+1);
      await new Promise(r=>setTimeout(r,FRAME_INTERVAL_MS));
      try{
        const det=await faceapi.detectSingleFace(video,new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();
        if(det)descriptors.push(det.descriptor);
      }catch{}
    }

    setRegCapturing(false);setRegProgress(0);
    setAiStatus('idle');aiStatusRef.current='idle';

    if(descriptors.length<3){
      setRegToast(`⚠️ ได้เพียง ${descriptors.length}/5 เฟรม — ให้นักเรียนหันหน้าตรงแล้วลองใหม่`);
      setTimeout(()=>setRegToast(''),3500);return;
    }

    const avg=new Float32Array(128);
    for(let i=0;i<128;i++)avg[i]=descriptors.reduce((s,d)=>s+d[i],0)/descriptors.length;

    const newUser={
      name:regName.trim(),id:regId.trim(),class:regClass.trim(),
      image:`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(regName)}`,
      descriptor:avg,registeredAt:new Date().toISOString(),framesUsed:descriptors.length
    };
    setRegisteredUsers(prev=>[...prev,newUser]);
    if(dbRef.current){try{await dbRef.current.collection('face_users').doc(newUser.id).set({...newUser,descriptor:Array.from(avg)});}catch{}}

    setRegSuccess(newUser);playSound('success');
    setTimeout(()=>{
      setRegSuccess(null);setRegName('');setRegId('');setRegClass('');
      document.getElementById('reg-id-input')?.focus();
    },2500);
  };

  // ── Export CSV ───────────────────────────────────────────
  const exportCSV=()=>{
    if(!attendanceLog.length)return;
    let csv='data:text/csv;charset=utf-8,\uFEFF';
    csv+='วันที่,เวลา,ชื่อ-นามสกุล,รหัสประจำตัว,ชั้นเรียน\n';
    attendanceLog.forEach(l=>{csv+=`${new Date(l.timestamp).toLocaleDateString('th-TH')},${l.time},${l.name},${l.studentId},${l.class}\r\n`;});
    const a=document.createElement('a');a.href=encodeURI(csv);
    a.download=`มาสาย_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    setExportMsg('✓ ดาวน์โหลด CSV สำเร็จ');setTimeout(()=>setExportMsg(''),2500);
  };

  // ── Export PDF — embed Sarabun Thai font for full Unicode support ──
  const exportPDF=async()=>{
    if(!attendanceLog.length)return;
    setExportMsg('กำลังเตรียม PDF...');
    try{
      // 1) โหลด jsPDF
      if(!window.jspdf){
        await new Promise((res,rej)=>{
          const s=Object.assign(document.createElement('script'),{
            src:'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',async:true
          });
          s.onload=res;s.onerror=rej;document.head.appendChild(s);
        });
      }

      // 2) โหลด Sarabun TTF จาก jsDelivr (รองรับภาษาไทยเต็มรูปแบบ)
      //    ถ้า cache อยู่แล้วให้ข้าม
      if(!window._thaiFont){
        const resp=await fetch('https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/sarabun/Sarabun-Regular.ttf');
        if(!resp.ok)throw new Error('Font fetch failed');
        const buf=await resp.arrayBuffer();
        // แปลงเป็น base64 ด้วย chunked approach (ป้องกัน stack overflow)
        const bytes=new Uint8Array(buf);
        let binary='';
        const chunk=8192;
        for(let i=0;i<bytes.length;i+=chunk){
          binary+=String.fromCharCode(...bytes.subarray(i,i+chunk));
        }
        window._thaiFont=btoa(binary);
      }

      const {jsPDF}=window.jspdf;
      const doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});

      // 3) Embed font — จำเป็นต้องทำก่อน setFont
      doc.addFileToVFS('Sarabun-Regular.ttf', window._thaiFont);
      doc.addFont('Sarabun-Regular.ttf','Sarabun','normal');
      doc.addFileToVFS('Sarabun-Regular.ttf', window._thaiFont);
      doc.addFont('Sarabun-Regular.ttf','Sarabun','bold');
      doc.setFont('Sarabun','normal');

      const pageW=doc.internal.pageSize.getWidth();
      const dateStr=new Date().toLocaleDateString('th-TH',{year:'numeric',month:'long',day:'numeric'});

      // 4) Header
      doc.setFont('Sarabun','normal');
      doc.setFontSize(18);doc.setTextColor(15,23,42);
      doc.text('รายงานนักเรียนมาสาย',pageW/2,18,{align:'center'});
      doc.setFontSize(10);doc.setTextColor(100,116,139);
      doc.text(`วันที่: ${dateStr}   รวม: ${attendanceLog.length} คน`,pageW/2,26,{align:'center'});

      // 5) Table header
      const cols=[12,32,104,136,162];
      const headers=['#','ชื่อ-นามสกุล','รหัสนักเรียน','ชั้น','เวลา'];
      doc.setFillColor(15,23,42);doc.setTextColor(255,255,255);doc.setFontSize(9);
      doc.rect(10,30,pageW-20,8,'F');
      headers.forEach((h,i)=>doc.text(h,cols[i],35.8));

      // 6) Rows
      let y=38;
      doc.setTextColor(30,41,59);
      attendanceLog.forEach((l,idx)=>{
        if(y>272){doc.addPage();y=18;}
        doc.setFillColor(idx%2===0?247:255,idx%2===0?249:255,idx%2===0?251:255);
        doc.rect(10,y,pageW-20,7,'F');
        doc.setFontSize(8.5);
        // ข้อมูลภาษาไทยล้วน — Sarabun font จัดการได้ปกติ
        console.log('[PDF row]',typeof l.name, l.name, l.class); // debug
        [
          String(idx+1),
          l.name||'',
          l.studentId||'',
          l.class||'',
          l.time||''
        ].forEach((v,i)=>doc.text(v,cols[i],y+5));
        y+=7;
      });

      // 7) ดาวน์โหลดตรง — ไม่มี window.open / window.print
      doc.save(`late-report_${new Date().toISOString().slice(0,10)}.pdf`);
      setExportMsg('✓ ดาวน์โหลด PDF สำเร็จ');
      setTimeout(()=>setExportMsg(''),3000);
    }catch(e){
      console.error('PDF error:',e);
      setExportMsg('❌ PDF ล้มเหลว — '+e.message.slice(0,40));
      setTimeout(()=>setExportMsg(''),4000);
    }
  };

  const clearData=()=>{
    if(window.confirm('ล้างข้อมูลในเครื่อง? (Firebase ยังคงอยู่)'))
    {localStorage.clear();window.location.reload();}
  };

  // ── Derived ──────────────────────────────────────────────
  const isLoadingAI  = ['loading-script','loading-model'].includes(aiStatus);
  const todayStr     = new Date().toDateString();
  const todayCount   = attendanceLog.filter(l=>new Date(l.timestamp).toDateString()===todayStr).length;
  const isAttendance = appMode==='attendance';
  const accentGreen  = 'rgba(16,185,129,';
  const accentPurple = 'rgba(168,85,247,';
  const accent       = isAttendance ? accentGreen : accentPurple;
  const accentSolid  = isAttendance ? '#10b981' : '#a855f7';

  // ─────────────────────────────────────────────────────────
  // 🖼️ Render
  // ─────────────────────────────────────────────────────────
  return (
    <>
      <style>{GLOBAL_STYLE}</style>
      <div className="thai flex flex-col h-screen overflow-hidden" style={{background:'#06090f',color:'#c8d8e8'}}>

        {/* ════ TOP NAV ════ */}
        <nav className="shrink-0 flex items-center gap-3 px-4 py-2.5"
             style={{
               background: isAttendance ? '#060d14' : '#0a0614',
               borderBottom: `1px solid ${isAttendance?'#0e2030':'#1a0a30'}`,
               transition:'background .4s,border-color .4s'
             }}>

          {/* Logo */}
          <div className="flex items-center gap-2 mr-1">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                 style={{background:`${accent}.12)`,border:`1px solid ${accent}.3)`,transition:'all .4s'}}>
              <Shield size={14} style={{color:accentSolid}}/>
            </div>
            <div className="hidden sm:block">
              <p className="mono font-bold text-white" style={{fontSize:11,letterSpacing:'.1em'}}>LATE SCANNER</p>
              <p className="mono" style={{fontSize:9,color:'#2a4050'}}>SCHOOL SECURITY v2</p>
            </div>
          </div>

          {/* ═ MODE TABS ═ */}
          <div className="flex items-center rounded-xl p-1 gap-1" style={{background:'#0a1220',border:'1px solid #0e1a26'}}>
            <button onClick={()=>setAppMode('attendance')} className="mode-btn flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold"
              style={{
                background:isAttendance?'linear-gradient(135deg,#064e3b,#065f46)':'transparent',
                color:isAttendance?'#34d399':'#3a5570',
                border:isAttendance?'1px solid rgba(16,185,129,.4)':'1px solid transparent',
                boxShadow:isAttendance?'0 0 18px rgba(16,185,129,.15)':'none'
              }}>
              <ClipboardList size={14}/>
              🎯 เช็คชื่อมาสาย
            </button>
            <button onClick={()=>setAppMode('registration')} className="mode-btn flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold"
              style={{
                background:!isAttendance?'linear-gradient(135deg,#4c1d95,#5b21b6)':'transparent',
                color:!isAttendance?'#c4b5fd':'#3a5570',
                border:!isAttendance?'1px solid rgba(168,85,247,.4)':'1px solid transparent',
                boxShadow:!isAttendance?'0 0 18px rgba(168,85,247,.15)':'none'
              }}>
              <UserPlus size={14}/>
              📝 ลงทะเบียนหน้าใหม่
            </button>
          </div>

          {/* Right */}
          <div className="ml-auto flex items-center gap-2">
            <div className="mono text-right hidden md:block">
              <p className="text-white font-bold" style={{fontSize:14,letterSpacing:'.06em'}}>
                {clock.toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}
              </p>
              <p style={{fontSize:9,color:'#2a4050'}}>{clock.toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'})}</p>
            </div>
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{background:'#0a1220',border:'1px solid #0e1a26'}}>
              {firebaseStatus==='online'
                ?<><Wifi size={10} className="text-emerald-400"/><span className="mono text-emerald-400" style={{fontSize:10}}>CLOUD</span></>
                :firebaseStatus==='offline'
                ?<><WifiOff size={10} className="text-yellow-400"/><span className="mono text-yellow-400" style={{fontSize:10}}>LOCAL</span></>
                :<span className="mono" style={{fontSize:10,color:'#3a5570'}}>...</span>}
            </div>
            <button onClick={()=>setSoundEnabled(v=>!v)} className="w-8 h-8 rounded-lg flex items-center justify-center" style={{background:'#0a1220',border:'1px solid #0e1a26'}}>
              {soundEnabled?<Volume2 size={13} className="text-emerald-400"/>:<VolumeX size={13} style={{color:'#3a5570'}}/>}
            </button>
          </div>
        </nav>

        {/* ════ SPLIT BODY ════ */}
        <div className="mobile-body flex flex-1 overflow-hidden">

          {/* ─ TOP (mobile) / LEFT (desktop): Camera ─ */}
          <div className="cam-panel relative flex flex-col">

            {/* Mode strip */}
            <div className="shrink-0 flex items-center justify-between px-4 py-2"
                 style={{background:`${accent}.05)`,borderBottom:`1px solid ${accent}.1)`}}>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{
                  background: isLoadingAI?'#facc15':accentSolid,
                  boxShadow: isLoadingAI?'none':`0 0 6px ${accentSolid}`,
                  animation: isLoadingAI?'blink 1s infinite':'none'
                }}/>
                <span className="mono text-xs" style={{color:isLoadingAI?'#facc15':accentSolid}}>
                  {isLoadingAI
                    ?(aiStatus==='loading-script'?'LOADING LIBRARY...':'LOADING AI MODEL...')
                    :isAttendance?'ATTENDANCE MODE — SCANNING':'REGISTRATION MODE — CAPTURE READY'}
                </span>
              </div>
              <span className="mono text-xs" style={{color:'#2a4050'}}>{registeredUsers.length} ลงทะเบียนแล้ว</span>
            </div>

            {/* Viewport */}
            <div className="relative flex-1 overflow-hidden" style={{background:'#020408'}}>
              <div className="scanline-anim"/>

              {/* Corner deco */}
              {[
                {pos:'top-3 left-3',    s:{borderTop:`2px solid ${accent}.5)`,borderLeft:`2px solid ${accent}.5)`}},
                {pos:'top-3 right-3',   s:{borderTop:`2px solid ${accent}.5)`,borderRight:`2px solid ${accent}.5)`}},
                {pos:'bottom-3 left-3', s:{borderBottom:`2px solid ${accent}.5)`,borderLeft:`2px solid ${accent}.5)`}},
                {pos:'bottom-3 right-3',s:{borderBottom:`2px solid ${accent}.5)`,borderRight:`2px solid ${accent}.5)`}},
              ].map(({pos,s})=><div key={pos} className={`absolute ${pos} w-5 h-5 z-10`} style={s}/>)}

              {/* AI Loading */}
              {isLoadingAI&&(
                <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4" style={{background:'rgba(4,8,14,.92)'}}>
                  <RefreshCw className="animate-spin text-blue-400" size={36}/>
                  <p className="mono font-bold text-blue-300 tracking-widest text-sm">
                    {aiStatus==='loading-script'?'LOADING AI LIBRARY':'LOADING FACE MODELS'}
                  </p>
                </div>
              )}

              {/* Camera error */}
              {cameraError&&(
                <div className="absolute inset-0 z-40 flex items-center justify-center p-6">
                  <div className="text-center p-8 rounded-2xl" style={{background:'#0d0810',border:'1px solid #3f1010'}}>
                    <AlertTriangle size={36} className="text-red-500 mx-auto mb-3"/>
                    <p className="thai font-bold text-red-400 mb-3">{cameraError}</p>
                    <button onClick={()=>window.location.reload()} className="thai px-5 py-2 rounded-xl text-sm font-bold"
                      style={{background:'#3f0000',color:'#ff6060',border:'1px solid #5f1010'}}>รีโหลด</button>
                  </div>
                </div>
              )}

              <video ref={videoRef} autoPlay muted playsInline onPlay={handleVideoOnPlay} className="absolute inset-0 w-full h-full object-cover"/>
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-cover pointer-events-none"/>

              {/* Overlays */}
              {isAttendance && <SuccessOverlay student={lastStudent}/>}
              {!isAttendance && <RegSuccessOverlay student={regSuccess}/>}

              {/* Registration: capturing progress */}
              {!isAttendance&&regCapturing&&(
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 anim-fade-in"
                     style={{background:'rgba(8,4,20,.88)',backdropFilter:'blur(4px)'}}>
                  <div style={{position:'relative',width:112,height:112}}>
                    <svg viewBox="0 0 120 120" style={{width:'100%',height:'100%',transform:'rotate(-90deg)'}}>
                      <circle cx="60" cy="60" r="52" fill="none" stroke="#1a0a30" strokeWidth="10"/>
                      <circle cx="60" cy="60" r="52" fill="none" stroke="#a855f7" strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${2*Math.PI*52}`}
                        strokeDashoffset={`${2*Math.PI*52*(1-regProgress/REGISTRATION_FRAMES)}`}
                        style={{transition:'stroke-dashoffset .3s ease',filter:'drop-shadow(0 0 8px #a855f7)'}}
                      />
                    </svg>
                    <span className="mono font-black text-purple-400 text-xl"
                          style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center'}}>
                      {regProgress}/{REGISTRATION_FRAMES}
                    </span>
                  </div>
                  <div className="text-center">
                    <p className="thai font-black text-white text-lg mb-1">กำลังจับภาพใบหน้า</p>
                    <p className="mono text-xs" style={{color:'#5a3a80'}}>ให้นักเรียนมองกล้องตรงๆ แล้วขยับซ้าย-ขวาเล็กน้อย</p>
                  </div>
                </div>
              )}

              {/* Registration: Form */}
              {!isAttendance&&!regCapturing&&!regSuccess&&(
                <div className="absolute bottom-0 inset-x-0 z-20 p-4"
                     style={{background:'linear-gradient(to top,rgba(8,4,20,.97) 70%,transparent)'}}>
                  {regToast&&(
                    <div className="mb-3 px-4 py-2.5 rounded-xl mono text-xs font-bold text-center anim-slide-up"
                         style={{background:'rgba(120,40,0,.9)',color:'#fb923c',border:'1px solid #7f3010'}}>
                      {regToast}
                    </div>
                  )}
                  <div className="flex gap-2 mb-2">
                    <div style={{flex:1}}>
                      <p className="mono text-xs mb-1" style={{color:'#7a50a0',letterSpacing:'.06em'}}>รหัสนักเรียน</p>
                      <input id="reg-id-input" value={regId} onChange={e=>setRegId(e.target.value)}
                        placeholder="เช่น 12345" className="input-field thai w-full px-3 py-2.5 rounded-xl text-white text-sm"
                        onKeyDown={e=>e.key==='Enter'&&document.getElementById('reg-class-input')?.focus()}/>
                    </div>
                    <div style={{flex:1}}>
                      <p className="mono text-xs mb-1" style={{color:'#7a50a0',letterSpacing:'.06em'}}>ชั้นเรียน</p>
                      <input id="reg-class-input" value={regClass} onChange={e=>setRegClass(e.target.value)}
                        placeholder="เช่น ม.4/1" className="input-field thai w-full px-3 py-2.5 rounded-xl text-white text-sm"
                        onKeyDown={e=>e.key==='Enter'&&document.getElementById('reg-name-input')?.focus()}/>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <div style={{flex:1}}>
                      <p className="mono text-xs mb-1" style={{color:'#7a50a0',letterSpacing:'.06em'}}>ชื่อ-นามสกุล</p>
                      <input id="reg-name-input" value={regName} onChange={e=>setRegName(e.target.value)}
                        placeholder="เช่น สมชาย ใจดี" className="input-field thai w-full px-3 py-2.5 rounded-xl text-white text-sm"
                        onKeyDown={e=>e.key==='Enter'&&handleCapture()}/>
                    </div>
                    <button onClick={handleCapture}
                      disabled={!regName.trim()||!regId.trim()||!regClass.trim()||regCapturing||isLoadingAI}
                      className="thai flex items-center gap-2 px-5 rounded-xl text-sm font-black self-end"
                      style={{
                        paddingTop:10,paddingBottom:10,
                        background:(regName.trim()&&regId.trim()&&regClass.trim())
                          ?'linear-gradient(135deg,#7e22ce,#9333ea)':'#0d0a20',
                        color:(regName.trim()&&regId.trim()&&regClass.trim())?'#fff':'#3a2060',
                        border:`1px solid ${(regName.trim()&&regId.trim()&&regClass.trim())?'rgba(168,85,247,.5)':'#1a0a30'}`,
                        boxShadow:(regName.trim()&&regId.trim()&&regClass.trim())?'0 4px 20px rgba(168,85,247,.3)':'none',
                        transition:'all .2s'
                      }}>
                      <Camera size={15}/>จับภาพ
                    </button>
                  </div>
                </div>
              )}

              {/* Attendance idle hint */}
              {isAttendance&&aiStatus==='idle'&&!cameraError&&(
                <div className="absolute top-3 inset-x-0 flex justify-center pointer-events-none z-10">
                  <div className="flex items-center gap-2 px-4 py-1.5 rounded-full"
                       style={{background:'rgba(6,9,15,.8)',border:'1px solid #0e1a26',backdropFilter:'blur(8px)'}}>
                    <Activity size={10} className="text-emerald-400" style={{animation:'blink 1.5s infinite'}}/>
                    <span className="mono text-xs" style={{color:'#3a6080'}}>SCANNING · รอนักเรียนมาสาย</span>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom stats */}
            <div className="shrink-0 flex items-center gap-5 px-4 py-2.5"
                 style={{background:'#06090f',borderTop:`1px solid ${isAttendance?'#0e1a26':'#1a0a30'}`}}>
              {isAttendance
                ?<><Stat label="มาสายวันนี้" value={todayCount} color="#fb923c"/>
                   <Stat label="ลงทะเบียน" value={registeredUsers.length} color="#60a5fa"/>
                   <Stat label="THRESHOLD" value={RECOGNITION_THRESHOLD} color="#a78bfa"/></>
                :<><Stat label="ลงทะเบียนแล้ว" value={registeredUsers.length} color="#c4b5fd"/>
                   <Stat label="เฟรม/คน" value={REGISTRATION_FRAMES} color="#a78bfa"/>
                   <span className="mono ml-auto" style={{fontSize:10,color:'#5a3a80'}}>Enter เพื่อเลื่อน field</span></>
              }
            </div>
          </div>

          {/* ─ BOTTOM (mobile) / RIGHT (desktop): Sidebar ─ */}
          <div className="sidebar-panel flex flex-col" style={{background:'#070c14',minWidth:0}}>

            <div className="shrink-0 px-4 py-3" style={{borderBottom:'1px solid #0e1a26'}}>
              <div className="flex items-center justify-between mb-0.5">
                <p className="mono font-bold text-white" style={{fontSize:11,letterSpacing:'.1em'}}>TODAY'S LATE LOG</p>
                <span className="mono text-xs px-2 py-0.5 rounded-md font-bold"
                      style={{background:'rgba(249,115,22,.12)',color:'#fb923c',border:'1px solid rgba(249,115,22,.2)'}}>
                  {todayCount}
                </span>
              </div>
              <p className="thai text-xs" style={{color:'#2a4050'}}>
                {clock.toLocaleDateString('th-TH',{weekday:'long',day:'numeric',month:'long'})}
              </p>
            </div>

            <div className="sidebar-log-list flex-1 overflow-y-auto px-3 py-2" style={{display:'flex',flexDirection:'column',gap:6}}>
              {attendanceLog.length===0
                ?<div className="flex flex-col items-center justify-center h-full gap-3" style={{color:'#1a2a3a'}}>
                   <User size={32}/><p className="thai text-sm">ยังไม่มีนักเรียนมาสาย</p>
                 </div>
                :attendanceLog.map((log,i)=><LogCard key={log.id} log={log} index={i}/>)
              }
            </div>

            <div className="shrink-0 px-3 py-3 space-y-2" style={{borderTop:'1px solid #0e1a26'}}>
              {exportMsg&&(
                <div className="text-center py-1.5 rounded-xl mono text-xs anim-slide-up"
                     style={{background:'rgba(0,80,40,.5)',color:'#34d399',border:'1px solid rgba(16,185,129,.3)'}}>
                  {exportMsg}
                </div>
              )}

              <button onClick={exportPDF} disabled={!attendanceLog.length}
                className="thai w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold"
                style={{
                  background:attendanceLog.length?'rgba(239,68,68,.1)':'transparent',
                  border:'1px solid',borderColor:attendanceLog.length?'rgba(239,68,68,.3)':'#0e1a26',
                  color:attendanceLog.length?'#f87171':'#1a2a3a',transition:'all .2s'
                }}>
                <Download size={13}/>ดาวน์โหลด PDF
              </button>

              <button onClick={exportCSV} disabled={!attendanceLog.length}
                className="thai w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold"
                style={{
                  background:attendanceLog.length?'rgba(16,185,129,.1)':'transparent',
                  border:'1px solid',borderColor:attendanceLog.length?'rgba(16,185,129,.3)':'#0e1a26',
                  color:attendanceLog.length?'#34d399':'#1a2a3a',transition:'all .2s'
                }}>
                <Download size={13}/>ดาวน์โหลด CSV
              </button>

              <button onClick={clearData}
                className="thai w-full flex items-center justify-center gap-2 py-2 rounded-xl text-sm"
                style={{background:'transparent',border:'1px solid #0e1a26',color:'#2a3a4a',transition:'all .2s'}}
                onMouseEnter={e=>{e.currentTarget.style.borderColor='#5f1010';e.currentTarget.style.color='#ef4444';}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor='#0e1a26';e.currentTarget.style.color='#2a3a4a';}}>
                <Trash2 size={12}/>ล้างข้อมูลในเครื่อง
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default App;