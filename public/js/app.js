const $=s=>document.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms)),STEP=230;
const CL=['#ff4d6d','#2ee59d','#ffc933','#4d9bff'],DK=['#a3122f','#0b8a5c','#b88400','#1b5fc4'],CN=['الأحمر','الأخضر','الأصفر','الأزرق'],ST=[0,13,26,39];
const TR=[[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],[13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14],[6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6]];
const HM=[[[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],[[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],[[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],[[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]]];
const BO=[[0,0],[9,0],[9,9],[0,9]],SAFE=[8,21,34,47],EMO=['😂','😡','👏','😭','🔥','😎','🙏','🤬','😍','🤯','👀','💀'],PH=['يلا بسرعة ⏰','حظ حلو 🍀','ولا يهمك 😏','GG 🤝','متاكلش قطعتي 🙏','ههههه 😂','برافو عليك 👏','ده انت جامد 🔥'];
let ws,me={},S=null,room,prevTurn=-1,lastDice={},mode='create',ICE=[{urls:'stun:stun.l.google.com:19302'}];
const cid=localStorage.cid||(localStorage.cid=Math.random().toString(36).slice(2)+Date.now().toString(36));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// sound
let AC;
function tone(f,d=.12,ty='sine',t0=0,v=.15){try{AC=AC||new(window.AudioContext||webkitAudioContext)();AC.resume();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+t0;o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d)}catch{}}
const seq=(fs,d,ty,gap,v)=>fs.forEach((f,i)=>tone(f,d,ty,i*gap,v));
const SFX={roll:()=>{seq([0,1,2,3,4,5].map(()=>250+Math.random()*350),.05,'square',.05,.05);tone(140,.12,'sine',.58,.25);tone(170,.08,'sine',.76,.15)},move:()=>tone(500+Math.random()*80,.07,'triangle',0,.12),capture:()=>seq([500,400,300,200],.12,'sawtooth',.07,.1),home:()=>seq([523,659,784,1047],.15,'triangle',.08),win:()=>seq([523,659,784,1047,784,1047,1319],.2,'triangle',.12),chat:()=>tone(880,.08),join:()=>seq([600,800],.1,'sine',.09),leave:()=>seq([500,350],.12,'sine',.09),turn:()=>seq([660,880],.1,'sine',.1,.12)};
function toast(t){const d=document.createElement('div');d.className='t';d.textContent=t;$('#toasts').appendChild(d);setTimeout(()=>d.remove(),3500)}
// board
const B=$('#board');B.innerHTML='<div id="bg" style="position:absolute;inset:0"></div>';const G=$('#bg');
let R=0;
const rotC=(x,y)=>{for(let k=0;k<R;k++)[x,y]=[14-y,x];return[x,y]},rotP=(x,y)=>{for(let k=0;k<R;k++)[x,y]=[15-y,x];return[x,y]};
function cellEl(x,y,bg,txt,cls=''){[x,y]=rotC(x,y);const d=document.createElement('div');d.className='c '+cls;d.style.cssText=`left:${x*100/15}%;top:${y*100/15}%;${bg?'--bg:'+bg:''}`;d.innerHTML=txt?`<span>${txt}</span>`:'';G.appendChild(d)}
function buildBoard(){G.innerHTML='';
  BO.forEach(([x,y],c)=>{let bx=x,by=y;for(let k=0;k<R;k++)[bx,by]=[9-by,bx];
    const b=document.createElement('div');b.className='base';b.id='base'+c;b.style.cssText=`left:${bx*100/15}%;top:${by*100/15}%;--c:${CL[c]};background:linear-gradient(145deg,${CL[c]},${DK[c]})`;b.innerHTML='<i></i>';G.appendChild(b);
    [[2,2],[4,2],[2,4],[4,4]].forEach(([a,e])=>{const[px,py]=rotP(x+a,y+e),s=document.createElement('div');s.className='spot';s.style.left=px*100/15+'%';s.style.top=py*100/15+'%';G.appendChild(s)})});
  TR.forEach(([x,y],i)=>{const c=ST.indexOf(i);cellEl(x,y,c>=0?CL[c]:'',c>=0?'➜':SAFE.includes(i)?'★':'',c>=0?'s':'')});
  HM.forEach((h,c)=>h.slice(0,5).forEach(([x,y])=>cellEl(x,y,CL[c])));
  G.insertAdjacentHTML('beforeend',`<div id="ctr" style="background:conic-gradient(from ${-45+R*90}deg,#2ee59d 0 25%,#ffc933 0 50%,#4d9bff 0 75%,#ff4d6d 0 100%)"></div>`)}
buildBoard();
// tags + 3D dice
const T=[],ROT={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]},DA={},PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const POS=['left:0;top:0','right:0;top:0','right:0;bottom:0','left:0;bottom:0'];
for(let c=0;c<4;c++){const t=document.createElement('div');t.className='tag glass'+(c==1||c==2?' r':'');t.style.cssText=POS[c]+';--c:'+CL[c];
  t.innerHTML=`<div class="dw"><b class="sdw"></b><div class="dc"><div class="cube">${[1,2,3,4,5,6].map(n=>`<div class="f f${n}">${Array.from({length:9},(_,i)=>`<i class="${PIPS[n].includes(i)?'on':''}"></i>`).join('')}</div>`).join('')}</div></div></div><div class="inf"></div>`;
  t.querySelector('.dw').onclick=()=>{if(S&&c===me.color&&S.started&&!S.over&&S.turn===c&&!S.rolled)send({t:'roll'})};
  $('.bw').appendChild(t);T.push(t);t.hidden=true}
function placeTags(){T.forEach((t,c)=>{const s=(c+R)%4;t.style.cssText=POS[s]+';--c:'+CL[c];t.classList.toggle('r',s==1||s==2)})}
function setView(c){const n=(3-c+4)%4;if(n===R)return;R=n;buildBoard();placeTags();if(S)layout()}
placeTags();
function setDice(c,n,spin){
  const a=DA[c]||(DA[c]=[0,0]),[rx,ry]=ROT[n],t=T[c],cube=t.querySelector('.cube'),sg=()=>Math.random()<.5?1:-1;
  const f=`rotateX(${a[0]}deg) rotateY(${a[1]}deg) rotateZ(0deg)`;
  a[0]=Math.round(a[0]/360)*360+(spin?360*(1+(Math.random()*2|0))*sg():0)+rx;a[1]=Math.round(a[1]/360)*360+(spin?360*(1+(Math.random()*2|0))*sg():0)+ry;
  cube.style.transform=`rotateX(${a[0]}deg) rotateY(${a[1]}deg)`;
  if(!spin)return;
  const D=1000,base='rotateX(-14deg) rotateY(-18deg)',y=(v,s)=>`translateY(${v}px) scale(${s}) ${base}`;
  cube.animate([{transform:f},{transform:`rotateX(${a[0]}deg) rotateY(${a[1]}deg) rotateZ(${360*sg()}deg)`}],{duration:D,easing:'cubic-bezier(.2,.7,.25,1)'});
  t.querySelector('.dc').animate([{transform:y(0,1),easing:'ease-out'},{transform:y(-50,1.3),offset:.3,easing:'ease-in'},{transform:y(0,1),offset:.58,easing:'ease-out'},{transform:y(-16,1.08),offset:.76,easing:'ease-in'},{transform:y(0,1)}],{duration:D});
  t.querySelector('.sdw').animate([{transform:'scale(1)',opacity:.5},{transform:'scale(.55)',opacity:.18,offset:.3},{transform:'scale(1)',opacity:.5,offset:.58},{transform:'scale(.8)',opacity:.3,offset:.76},{transform:'scale(1)',opacity:.5}],{duration:D});
  t.style.zIndex=50;setTimeout(()=>t.style.zIndex='',D+100)}
// pieces (hop step by step)
const PE={},shown={},walking={};
function ctr(c,i,p){let x,y;if(p<0){const[bx,by]=BO[c];x=bx+(i%2?4:2);y=by+(i>1?4:2)}else{[x,y]=p<=50?TR[(ST[c]+p)%52]:HM[c][p-51];x+=.5;y+=.5}return rotP(x,y)}
const canPick=()=>S.started&&!S.over&&S.turn===me.color&&S.rolled&&S.movable.length&&!Object.values(walking).some(Boolean);
function ensure(c,i){const k=c+'-'+i;if(!PE[k]){const e=PE[k]=document.createElement('div');e.className='pc';e.style.cssText=`--c:${CL[c]};--d:${DK[c]}`;e.innerHTML='<div class="in"><b class="sh"></b><b class="bd"></b><b class="hd"></b></div>';e.onclick=()=>{if(c!==me.color||!canPick())return;const m=S.movable.find(x=>S.pieces[c][x]===S.pieces[c][i]);if(m!==undefined)send({t:'move',i:m})};B.appendChild(e)}return k}
function layout(){
  const g={};
  S.players.forEach(pl=>{for(let i=0;i<4;i++){const k=ensure(pl.color,i);if(shown[k]===undefined)shown[k]=S.pieces[pl.color][i];const[x,y]=ctr(pl.color,i,shown[k]);(g[x+','+y]=g[x+','+y]||[]).push([k,pl.color,i,x,y])}});
  const cp=canPick();
  Object.values(g).forEach(a=>a.forEach(([k,c,i,x,y],j)=>{const e=PE[k],n=a.length,o=n>1?(j-(n-1)/2)*1.7:0;e.style.display='';e.style.left=x*100/15+o+'%';e.style.top=y*100/15+'%';e.style.zIndex=Math.round(y*2)+(walking[k]?20:0);e.classList.toggle('can',cp&&c===me.color&&S.movable.some(m=>S.pieces[c][m]===S.pieces[c][i]))}));
  Object.keys(PE).forEach(k=>{if(!S.players.some(p=>p.color==k[0]))PE[k].style.display='none'});
}
async function walk(k,c,i){if(walking[k])return;walking[k]=1;
  while(S&&shown[k]!==S.pieces[c][i]){const t=S.pieces[c][i],s=shown[k];
    if(t<0||t<s){shown[k]=t;layout();await sleep(380);continue}
    shown[k]=s<0?0:s+1;layout();const h=PE[k].firstChild;h.classList.remove('hop');void h.offsetWidth;h.classList.add('hop');SFX.move();await sleep(STEP)}
  walking[k]=0;layout()}
// render
function render(){
  const myTurn=S.started&&!S.over&&S.turn===me.color,host=S.players[0]&&S.players[0].pid===me.pid;
  for(let c=0;c<4;c++){const pl=S.players.find(p=>p.color===c),t=T[c];t.hidden=!pl;if(!pl)continue;
    if(S.dice&&c===S.turn&&lastDice[c]!==S.dice){lastDice[c]=S.dice;setDice(c,S.dice,false)}
    t.classList.toggle('turn',S.started&&!S.over&&S.turn===c);t.classList.toggle('off',!pl.online);t.classList.toggle('go',c===me.color&&myTurn&&!S.rolled);
    t.querySelector('.inf').innerHTML=`<b>${pl.pid===S.players[0].pid?'👑 ':''}${esc(pl.name)}</b><small><i class="av"></i>${pl.pid===me.pid?'أنت':pl.online?'متصل':'🚪 خرج'}${pl.voice&&pl.online?' 🎙️':''}${S.winners.includes(c)?' 🏅'+(S.winners.indexOf(c)+1):''}</small>`}
  const tp=S.players.find(p=>p.color===S.turn),a=$('#act');let m='';a.hidden=true;
  if(!S.started){m=host?(S.players.length<2?'ابعت رابط الغرفة لأصحابك 🔗':'جاهزين؟ ابدأ اللعبة!'):'بانتظار المضيف…';if(host){a.hidden=false;a.textContent='▶ ابدأ اللعبة';a.disabled=S.players.length<2;a.onclick=()=>send({t:'start'})}}
  else if(S.over)m='انتهت اللعبة 🏁';else if(myTurn)m=S.rolled?'اختر القطعة 👆':'دورك! اضغط على النرد 🎲';else m=`دور ${tp?esc(tp.name):''} ⏳`;
  $('#msg').textContent=m;layout();
  S.players.forEach(pl=>{for(let i=0;i<4;i++){const k=pl.color+'-'+i;if(shown[k]!==S.pieces[pl.color][i])walk(k,pl.color,i)}});
  const o=$('#over');
  if(S.over){const md=['🥇','🥈','🥉','4️⃣'],alone=S.alone===me.pid;o.hidden=false;o.innerHTML=`<div class="glass card">${alone?'<h2>🏆 انت الفايز!</h2><small>كل اللاعبين خرجوا</small>':'<h2>🏆 النتيجة</h2>'}${S.winners.map((c,i)=>`<div style="color:${CL[c]}">${md[i]} ${esc((S.players.find(p=>p.color===c)||{}).name||CN[c])}</div>`).join('')}${host?'<button class="btn" id="rs">🔄 العب مرة ثانية</button>':'<small>بانتظار المضيف…</small>'}</div>`;if(host)$('#rs').onclick=()=>send({t:'restart'});if(alone)SFX.win()}else o.hidden=true;
  if(myTurn&&!S.rolled&&prevTurn!==S.turn)SFX.turn();prevTurn=S.started?S.turn:-1;syncVoice();
}
// emoji + phrases
EMO.forEach(e=>{const b=document.createElement('button');b.textContent=e;b.onclick=()=>{send({t:'emote',e});closeSheet()};$('#pe').appendChild(b)});
PH.forEach((q,i)=>{const b=document.createElement('button');b.textContent=q;b.onclick=()=>{send({t:'say',i});closeSheet()};$('#pp').appendChild(b)});
function openSheet(w){$('#sheet').hidden=false;$('#pe').hidden=w!=='e';$('#pp').hidden=w!=='p';$('#sht').textContent=w==='e'?'اختر إيموجي':'اختر رسالة سريعة'}
function closeSheet(){$('#sheet').hidden=true}
$('.shbg').onclick=closeSheet;$('#bem').onclick=e=>{e.stopPropagation();openSheet('e')};$('#bph').onclick=e=>{e.stopPropagation();openSheet('p')};
document.addEventListener('click',()=>{Object.values(pcs).forEach(x=>x.au.paused&&x.au.play().catch(()=>{}))});
function bubble(c,cls,txt){const t=T[c];if(!t)return;const b=document.createElement('div');b.className='bub '+cls;b.textContent=txt;t.appendChild(b);setTimeout(()=>b.remove(),3300);SFX.chat()}
$('#ex').onclick=()=>{if(!confirm('تخرج من الغرفة؟'))return;localStorage.removeItem('ludo_s');send({t:'leave'});if(ws)ws.onclose=null;Object.keys(pcs).forEach(closePc);if(mic)mic.stop();setTimeout(()=>location.href='/',200)};
$('#cp').onclick=async()=>{const u=location.origin+'/r/'+room;try{await navigator.clipboard.writeText(u);toast('تم نسخ رابط الغرفة ✅')}catch{prompt('انسخ الرابط:',u)}};
// PWA
let dp;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e});
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('#ins').hidden=true;
$('#ins').onclick=async()=>{if(dp){dp.prompt();dp=null}else toast('من قائمة المتصفح ⋮ (أو زر المشاركة ⬆️ في آيفون) اختر "إضافة إلى الشاشة الرئيسية"')};
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
// network
const send=o=>ws&&ws.readyState===1&&ws.send(JSON.stringify(o));
setInterval(()=>send({t:'ping'}),25000);
function connect(){
  ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
  ws.onopen=()=>send({t:'join',room,cid,name:localStorage.name,mode});
  ws.onclose=()=>{Object.keys(pcs).forEach(closePc);toast('⚠️ انقطع الاتصال… جاري إعادة المحاولة');setTimeout(connect,2000)};
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.t==='me'){me=m;ICE=m.ice||ICE;mode='rejoin';setView(me.color);send({t:'voice',on:true})}
    else if(m.t==='err'){ws.onclose=null;ws.close();$('#game').hidden=true;$('#lobby').hidden=false;localStorage.removeItem('ludo_s');$('#le').textContent='🚫 '+m.msg;history.replaceState(null,'','/');mode='create'}
    else if(m.t==='state'){S=m;render()}
    else if(m.t==='say')bubble(m.color,'tx',PH[m.i]||'');
    else if(m.t==='emote')bubble(m.color,'em',m.e);
    else if(m.t==='rtc')onRtc(m.from,m.data);
    else if(m.t==='ev')onEv(m);
  };
}
function onEv(m){
  const nm=(S&&S.players.find(p=>p.color===m.color)||{}).name||'';
  if(m.k==='join'){if(m.color!==me.color){toast(`👋 ${m.name} ${m.re?'رجع':'دخل'} الغرفة`);SFX.join()}}
  else if(m.k==='leave'){toast(m.bye?`🚪 ${m.name} خرج من الغرفة`:`🔌 ${m.name} انقطع اتصاله`);SFX.leave()}
  else if(m.k==='roll'){lastDice[m.color]=m.dice;setDice(m.color,m.dice,true);SFX.roll()}
  else if(m.k==='capture'){SFX.capture();toast(`💥 ${nm} أكل قطعة!`)}
  else if(m.k==='home'){SFX.home();toast(`🏠 ${nm} وصّل قطعة للبيت`)}
  else if(m.k==='win'){SFX.win();toast(`🏆 ${nm} خلّص — المركز ${m.place}`)}
  else if(m.k==='start'){toast('🎲 بدأت اللعبة! بالتوفيق');SFX.join()}
}
// voice: everyone listens automatically, mic button unmutes you
let mic=null,micOn=false,spk=true;const pcs={};
$('#bmic').onclick=async e=>{e.stopPropagation();
  if(!mic){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return toast('🎙️ المايك ما يشتغلش إلا لو الموقع https، وافتحه من كروم/سفاري مش من داخل واتساب');
    try{mic=(await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})).getAudioTracks()[0]}catch(err){return toast(err.name==='NotAllowedError'?'اسمح للمتصفح باستخدام المايك من إعدادات الموقع':'ما لقيت مايك شغال ('+err.name+')')}
    Object.values(pcs).forEach(x=>x.tr.sender.replaceTrack(mic));micOn=true}
  else{micOn=!micOn;mic.enabled=micOn}
  $('#bmic').classList.toggle('off',!micOn);$('#bmic').classList.toggle('on',micOn);toast(micOn?'🎙️ المايك شغال':'🔇 المايك مكتوم')};
$('#bspk').onclick=e=>{e.stopPropagation();spk=!spk;Object.values(pcs).forEach(x=>x.au.muted=!spk);$('#bspk').classList.toggle('off',!spk);$('#bspk').classList.toggle('on',spk);toast(spk?'🔊 السماعة شغالة':'🔇 السماعة مكتومة')};
function closePc(id){const x=pcs[id];if(x){x.pc.close();x.au.srcObject=null;x.au.remove();delete pcs[id]}}
function syncVoice(){S.players.forEach(p=>{if(p.pid!==me.pid&&p.voice&&p.online&&!pcs[p.pid])mkPc(p.pid,me.pid<p.pid)});Object.keys(pcs).forEach(id=>{if(!S.players.some(p=>p.pid===id&&p.voice&&p.online))closePc(id)})}
async function mkPc(id,init){
  const pc=new RTCPeerConnection({iceServers:ICE}),au=new Audio();au.autoplay=true;au.playsInline=true;au.muted=!spk;document.body.appendChild(au);
  const tr=pc.addTransceiver('audio',{direction:'sendrecv'}),x=pcs[id]={pc,au,tr,q:[]};
  if(mic)tr.sender.replaceTrack(mic);
  pc.onicecandidate=e=>e.candidate&&send({t:'rtc',to:id,data:{c:e.candidate}});
  pc.ontrack=e=>{au.srcObject=e.streams[0]||new MediaStream([e.track]);au.play().catch(()=>{})};
  pc.onconnectionstatechange=()=>{const s=pc.connectionState,n=(S.players.find(p=>p.pid===id)||{}).name||'';if(s==='connected')toast('🎧 الصوت متصل مع '+n);if(s==='failed')toast('⚠️ فشل الصوت مع '+n+' — الشبكة تحتاج سيرفر TURN')};
  if(init){await pc.setLocalDescription(await pc.createOffer());send({t:'rtc',to:id,data:{d:pc.localDescription}})}
}
async function onRtc(from,data){
  if(data.d&&data.d.type==='offer'&&pcs[from]&&pcs[from].pc.remoteDescription)closePc(from);if(!pcs[from])await mkPc(from,false);const x=pcs[from],pc=x.pc;
  try{if(data.d){await pc.setRemoteDescription(data.d);for(const c of x.q.splice(0))await pc.addIceCandidate(c);if(data.d.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());send({t:'rtc',to:from,data:{d:pc.localDescription}})}}
  else if(data.c){pc.remoteDescription?await pc.addIceCandidate(data.c):x.q.push(data.c)}}catch{}
}
// start
const rm=location.pathname.match(/^\/r\/([A-Za-z0-9]+)/);
$('#nm').value=localStorage.name||'';
const cl=s=>String(s).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8),rnd=()=>Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
function tab(j){$('#tc').classList.toggle('on',!j);$('#tj').classList.toggle('on',j);$('#panC').hidden=!!j;$('#panJ').hidden=!j;$('#le').textContent=''}
$('#tc').onclick=()=>tab(0);$('#tj').onclick=()=>tab(1);
function enter(id,md){const n=$('#nm').value.trim();
  if(!n){$('#le').textContent='اكتب اسمك الأول';return $('#nm').focus()}
  if(id.length<3){$('#le').textContent='رقم الغرفة ٣ حروف/أرقام إنجليزي على الأقل';return}
  localStorage.name=n;localStorage.ludo_s=JSON.stringify({room:id});room=id;mode=md;$('#le').textContent='';history.pushState(null,'','/r/'+id);
  $('#lobby').hidden=true;$('#game').hidden=false;$('#rc').textContent=id;connect();
  if(!isSecureContext)setTimeout(()=>toast('⚠️ الرابط مش https — المايك مش هيشتغل'),1500)}
$('#bc').onclick=()=>enter(cl($('#rid1').value)||rnd(),'create');
$('#bj').onclick=()=>enter(cl($('#rid2').value),'join');
$('#nm').onkeydown=e=>e.key==='Enter'&&($('#panJ').hidden?$('#bc'):$('#bj')).click();
$('#rid1').onkeydown=e=>e.key==='Enter'&&$('#bc').click();$('#rid2').onkeydown=e=>e.key==='Enter'&&$('#bj').click();
if(rm){tab(1);$('#rid2').value=rm[1].toUpperCase();$('#lp').textContent='تمت دعوتك للغرفة '+rm[1].toUpperCase()}
const sv=(()=>{try{return JSON.parse(localStorage.ludo_s||'null')}catch{return null}})();
if(rm&&sv&&sv.room===rm[1].toUpperCase()&&localStorage.name)enter(rm[1].toUpperCase(),'rejoin');
else if(!rm&&sv&&sv.room&&localStorage.name){$('#rj').hidden=false;$('#rj').textContent='↩️ رجوع للغرفة '+sv.room;$('#rj').onclick=()=>enter(sv.room,'rejoin')}
