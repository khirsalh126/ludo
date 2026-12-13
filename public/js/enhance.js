/* enhance.js — better dice throw + sturdier voice chat (loaded after app.js) */

/* ── Dice: toss, tumble on 3 axes, bounce, settle ── */
window.setDice=function(c,n,spin){
  const a=DA[c]||(DA[c]=[0,0]),[rx,ry]=ROT[n],t=T[c];
  const cube=t.querySelector('.cube'),dc=t.querySelector('.dc'),sh=t.querySelector('.sdw');
  const r=Math.random,sg=()=>r()<.5?-1:1,fx=a[0],fy=a[1];
  a[0]=Math.round(a[0]/360)*360+rx;a[1]=Math.round(a[1]/360)*360+ry;
  const fin=`rotateX(${a[0]}deg) rotateY(${a[1]}deg)`;
  cube.style.transform=fin;
  if(!spin||!cube.animate)return;
  const D=1150,sx=360*(2+(r()*2|0))*sg(),sy=360*(2+(r()*2|0))*sg(),sz=360*(1+(r()*2|0))*sg(),dx=(r()*28-14)|0;
  cube.animate([
    {transform:`rotateX(${fx}deg) rotateY(${fy}deg) rotateZ(0deg)`},
    {transform:`rotateX(${a[0]+sx}deg) rotateY(${a[1]+sy}deg) rotateZ(${sz}deg)`}
  ],{duration:D,easing:'cubic-bezier(.18,.62,.22,1)'});
  const base='rotateX(-12deg) rotateY(-16deg)',k=(x,y,sx2,sy2)=>`translate(${x}px,${y}px) scale(${sx2},${sy2}) ${base}`;
  dc.animate([
    {transform:k(dx,6,1,1),easing:'cubic-bezier(.3,.7,.4,1)'},
    {transform:k(dx*.35,-58,1.35,1.35),offset:.28,easing:'cubic-bezier(.6,0,.9,.5)'},
    {transform:k(0,0,1.05,.93),offset:.54,easing:'cubic-bezier(.3,.7,.4,1)'},
    {transform:k(0,-20,1.1,1.1),offset:.7,easing:'cubic-bezier(.6,0,.9,.5)'},
    {transform:k(0,0,1.02,.97),offset:.86,easing:'ease-out'},
    {transform:k(0,0,1,1)}
  ],{duration:D});
  sh.animate([
    {transform:'scale(1)',opacity:.5},{transform:'scale(.5)',opacity:.15,offset:.28},
    {transform:'scale(1.1)',opacity:.55,offset:.54},{transform:'scale(.75)',opacity:.28,offset:.7},
    {transform:'scale(1)',opacity:.5}
  ],{duration:D});
  t.style.zIndex=50;setTimeout(()=>t.style.zIndex='',D+100);
};

/* ── Voice ── */
(()=>{
const STUN=['stun:stun.relay.metered.ca:80','stun:stun.cloudflare.com:3478','stun:stun1.l.google.com:19302','stun:stun2.l.google.com:19302','stun:global.stun.twilio.com:3478'].map(urls=>({urls}));
const tries={},pending=new Set(),watch=new Map();let VC;
const unlock=()=>{pending.forEach(au=>au.play().then(()=>pending.delete(au)).catch(()=>{}));if(VC&&VC.state==='suspended')VC.resume()};
['pointerdown','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,unlock,{passive:true}));
const playAu=au=>au.play().catch(()=>{pending.add(au);toast('👆 المس الشاشة لتشغيل الصوت')});

// speaking detector → green ring around the player's card
function level(stream,cb){
  try{VC=VC||new(window.AudioContext||window.webkitAudioContext)();
    const src=VC.createMediaStreamSource(stream),an=VC.createAnalyser();an.fftSize=256;src.connect(an);
    const buf=new Uint8Array(an.frequencyBinCount);
    const iv=setInterval(()=>{an.getByteFrequencyData(buf);let s=0;for(const v of buf)s+=v;cb(s/buf.length>8)},150);
    return()=>{clearInterval(iv);try{src.disconnect()}catch{}cb(false)}
  }catch{return()=>{}}
}
const ring=col=>on=>{const t=T[col];if(t)t.classList.toggle('talk',!!on)};
function watchPeer(id,stream){
  if(watch.has(id))watch.get(id)();
  const p=S&&S.players.find(x=>x.pid===id);if(!p)return;
  watch.set(id,level(stream,ring(p.color)));
}

const _close=closePc;
window.closePc=function(id){if(watch.has(id)){watch.get(id)();watch.delete(id)}_close(id)};

window.mkPc=async function(id,init){
  const pc=new RTCPeerConnection({iceServers:[...ICE,...STUN],iceCandidatePoolSize:2,bundlePolicy:'max-bundle'});
  const au=document.createElement('audio');au.autoplay=true;au.playsInline=true;au.setAttribute('playsinline','');
  au.muted=!spk;au.style.display='none';document.body.appendChild(au);
  const tr=pc.addTransceiver('audio',{direction:'sendrecv'}),x=pcs[id]={pc,au,tr,q:[]};
  if(mic)tr.sender.replaceTrack(mic);
  pc.onicecandidate=e=>e.candidate&&send({t:'rtc',to:id,data:{c:e.candidate}});
  pc.ontrack=e=>{const st=e.streams[0]||new MediaStream([e.track]);au.srcObject=st;playAu(au);watchPeer(id,st)};
  let tm;
  const fail=()=>{
    if(pcs[id]!==x)return;
    if((tries[id]=(tries[id]||0)+1)>3)return toast('⚠️ الصوت ما اتصلش — الشبكة تحتاج سيرفر TURN');
    closePc(id);setTimeout(()=>{if(S)syncVoice()},1200+Math.random()*800);
  };
  pc.onconnectionstatechange=()=>{
    const s=pc.connectionState,n=(S&&S.players.find(p=>p.pid===id)||{}).name||'';
    clearTimeout(tm);
    if(s==='connected'){tries[id]=0;toast('🎧 الصوت متصل مع '+n)}
    else if(s==='disconnected')tm=setTimeout(fail,4000);
    else if(s==='failed')fail();
  };
  tm=setTimeout(()=>{if(pc.connectionState!=='connected')fail()},20000);
  if(init){await pc.setLocalDescription(await pc.createOffer());send({t:'rtc',to:id,data:{d:pc.localDescription}})}
};

$('#bmic').onclick=async e=>{e.stopPropagation();
  if(!mic){
    if(!window.isSecureContext||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)
      return toast('🎙️ المايك يحتاج رابط https — افتح الموقع من كروم/سفاري مش من داخل واتساب');
    try{
      const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      mic=st.getAudioTracks()[0];
      if(me&&me.color!==undefined)level(st,on=>ring(me.color)(on&&micOn));
    }catch(err){return toast(err.name==='NotAllowedError'?'اسمح للمتصفح باستخدام المايك من إعدادات الموقع':'ما لقيت مايك شغال ('+err.name+')')}
    Object.values(pcs).forEach(x=>x.tr.sender.replaceTrack(mic));micOn=true;
  }else{micOn=!micOn;mic.enabled=micOn}
  $('#bmic').classList.toggle('off',!micOn);$('#bmic').classList.toggle('on',micOn);
  toast(micOn?'🎙️ المايك شغال':'🔇 المايك مكتوم');
};
})();
