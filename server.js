const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000;
const PUB=path.join(__dirname,'public'),zlib=require('zlib');
const MIME={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'text/javascript;charset=utf-8','.json':'application/json','manifest.json':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.webmanifest':'application/manifest+json'};
const server=http.createServer((q,s)=>{
  const u=decodeURIComponent(q.url.split('?')[0]);
  const H={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'microphone=(self)'};
  if(u==='/healthz'){s.writeHead(200,{'Content-Type':'text/plain'});return s.end('ok')}
  let f=path.normalize(path.join(PUB,u));
  if(!f.startsWith(PUB))f=null;
  let spa=false;
  const serve=file=>fs.readFile(file,(e,d)=>{
    if(e){s.writeHead(404,{...H,'Content-Type':'text/plain;charset=utf-8'});return s.end('404')}
    const ext=path.extname(file),h={...H,'Content-Type':file.endsWith('manifest.json')?MIME['manifest.json']:MIME[ext]||'application/octet-stream','Cache-Control':ext==='.png'?'public,max-age=86400':'no-cache',Vary:'Accept-Encoding'};
    if(/\bgzip\b/.test(q.headers['accept-encoding']||'')&&/\.(html|css|js|json)$/.test(file)){h['Content-Encoding']='gzip';d=zlib.gzipSync(d)}
    s.writeHead(200,h);s.end(d)});
  if(f&&path.extname(f)&&fs.existsSync(f))return serve(f);
  if(path.extname(u))return serve(path.join(PUB,'__none__'));
  serve(path.join(PUB,'index.html'));
});
const wss=new WebSocketServer({server});
const ICE=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}];
if(process.env.TURN_URL)ICE.push({urls:process.env.TURN_URL.split(','),username:process.env.TURN_USER,credential:process.env.TURN_PASS});
const START=[0,13,26,39],SAFE=new Set([0,13,26,39,8,21,34,47]),ORDER=[0,2,1,3],rooms=new Map();
const uid=()=>Math.random().toString(36).slice(2,10);
const fresh=()=>[0,1,2,3].map(()=>[-1,-1,-1,-1]);
function getRoom(id){if(!rooms.has(id))rooms.set(id,{id,players:[],started:false,over:false,turn:0,dice:0,rolled:false,movable:[],winners:[],busy:false,pieces:fresh()});return rooms.get(id)}
const send=(ws,o)=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))};
const bcast=(r,o)=>r.players.forEach(p=>send(p.ws,o));
const ev=(r,k,d={})=>bcast(r,{t:'ev',k,...d});
const push=r=>bcast(r,{t:'state',id:r.id,started:r.started,over:r.over,turn:r.turn,dice:r.dice,rolled:r.rolled,movable:r.movable,pieces:r.pieces,winners:r.winners,alone:r.alone||null,players:r.players.map(p=>({pid:p.pid,name:p.name,color:p.color,online:p.online,voice:!!p.voice}))});
const movable=(r,c,d)=>{const s=new Map();r.pieces[c].forEach((q,i)=>{if((q<0&&d===6)||(q>=0&&q<56&&q+d<=56))if(!s.has(q))s.set(q,i)});return[...s.values()]};
function nextTurn(r,keep){
  r.rolled=false;r.dice=0;r.movable=[];
  {const tp=r.players.find(p=>p.color===r.turn);if(keep&&(!tp||!tp.online))keep=false}
  if(!keep){
    const act=r.players.filter(p=>!r.winners.includes(p.color));
    if(act.length<=1){if(act[0])r.winners.push(act[0].color);r.over=true;return push(r)}
    let c=r.turn,ok=false;
    for(let i=0;i<4&&!ok;i++){c=(c+1)%4;const p=act.find(x=>x.color===c);if(p&&p.online){r.turn=c;ok=true}}
    if(!ok)r.turn=act[0].color;
  }
  push(r);
}
const STEP=230;
function doMove(r,col,i){
  const pcs=r.pieces[col],d=r.dice,old=pcs[i],np=old<0?0:old+d,steps=old<0?1:d;
  let bonus=d===6;pcs[i]=np;r.movable=[];r.busy=true;push(r);
  setTimeout(()=>{
    r.busy=false;let cap=false;
    if(np<=50){const a=(START[col]+np)%52;if(!SAFE.has(a))for(let c=0;c<4;c++)if(c!==col)r.pieces[c].forEach((q,j)=>{if(q>=0&&q<=50&&(START[c]+q)%52===a){r.pieces[c][j]=-1;cap=true}})}
    if(cap){bonus=true;ev(r,'capture',{color:col})}
    if(np===56){bonus=true;ev(r,'home',{color:col});if(pcs.every(q=>q===56)){r.winners.push(col);bonus=false;ev(r,'win',{color:col,place:r.winners.length})}}
    nextTurn(r,bonus);
  },steps*STEP+300);
}
const later=(r,ms,fn)=>{r.busy=true;setTimeout(()=>{r.busy=false;fn()},ms)};
wss.on('connection',ws=>{
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw)}catch{return}
    if(m.t==='ping')return;
    if(m.t==='join'){
      const id=String(m.room||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);if(id.length<3)return;
      const c0=String(m.cid||'').slice(0,40),R=rooms.get(id);
      if(m.mode==='join'&&!R)return send(ws,{t:'err',msg:'الغرفة دي مش موجودة، تأكد من الرقم'});
      if(m.mode==='rejoin'&&!R)return send(ws,{t:'err',msg:'الغرفة دي اتحذفت أو انتهت'});
      if(m.mode==='create'&&R&&R.players.length&&!R.players.some(x=>x.cid===c0))return send(ws,{t:'err',msg:'رقم الغرفة ده مستخدم، اختار رقم تاني'});
      const r=getRoom(id),name=String(m.name||'لاعب').slice(0,14),cid=String(m.cid||'').slice(0,40);
      let p=r.players.find(x=>x.cid===cid),re=!!p;
      if(p){if(p.ws&&p.ws!==ws)try{p.ws.close()}catch{}p.ws=ws;p.online=true;p.bye=false;p.name=name}
      else{
        if(r.started)return send(ws,{t:'err',msg:'اللعبة بدأت بالفعل في هذه الغرفة'});
        if(r.players.length>=4)return send(ws,{t:'err',msg:'الغرفة ممتلئة (٤ لاعبين)'});
        const used=r.players.map(x=>x.color);
        p={cid,pid:uid(),name,color:ORDER.find(c=>!used.includes(c)),ws,online:true};r.players.push(p);
      }
      ws.p=p;ws.r=r;send(ws,{t:'me',pid:p.pid,color:p.color,ice:ICE});
      ev(r,'join',{name:p.name,color:p.color,re});
      const t=r.players.find(x=>x.color===r.turn);
      if(r.started&&!r.over&&t&&!t.online&&!r.busy)nextTurn(r);else push(r);
      return;
    }
    const p=ws.p,r=ws.r;if(!p||!r)return;
    switch(m.t){
      case 'leave':p.bye=true;try{ws.close()}catch{}break;
      case 'say':{const i=m.i|0;if(i>=0&&i<8)bcast(r,{t:'say',color:p.color,i});break}
      case 'emote':bcast(r,{t:'emote',color:p.color,e:String(m.e||'').slice(0,4)});break;
      case 'voice':p.voice=!!m.on;push(r);break;
      case 'rtc':{const to=r.players.find(x=>x.pid===m.to);if(to)send(to.ws,{t:'rtc',from:p.pid,data:m.data});break}
      case 'start':if(r.players[0]===p&&!r.started&&r.players.length>=2){r.started=true;r.over=false;r.alone=null;r.winners=[];r.pieces=fresh();r.turn=Math.min(...r.players.map(x=>x.color));r.rolled=false;r.dice=0;r.movable=[];ev(r,'start');push(r)}break;
      case 'restart':if(r.players[0]===p&&r.over){r.started=false;r.over=false;r.alone=null;r.winners=[];r.pieces=fresh();r.dice=0;r.rolled=false;r.movable=[];push(r)}break;
      case 'roll':{
        if(!r.started||r.over||r.rolled||r.busy||r.turn!==p.color)return;
        r.dice=1+Math.floor(Math.random()*6);r.rolled=true;r.movable=movable(r,p.color,r.dice);
        ev(r,'roll',{color:p.color,dice:r.dice});push(r);
        if(!r.movable.length)later(r,1400,()=>nextTurn(r));
        else if(r.movable.length===1){const i=r.movable[0];later(r,1100,()=>doMove(r,p.color,i))}
        break}
      case 'move':{
        const i=m.i|0;if(!r.started||r.over||!r.rolled||r.busy||r.turn!==p.color||!r.movable.includes(i))return;
        doMove(r,p.color,i);break}
    }
  });
  ws.on('close',()=>{
    const p=ws.p,r=ws.r;if(!p||p.ws!==ws)return;
    p.online=false;p.voice=false;
    ev(r,'leave',{name:p.name,color:p.color,bye:!!p.bye});push(r);
    const drop=()=>{if(rooms.get(r.id)===r)rooms.delete(r.id)};
    const end=()=>{const on=r.players.filter(x=>x.online);
      if(r.started&&!r.over&&on.length===1){const w=on[0];r.alone=w.pid;r.winners=[...r.winners.filter(c=>c!==w.color),w.color];r.over=true;ev(r,'alone');push(r);drop()}
      else if(!on.length&&p.bye)drop()};
    if(!r.started){
      setTimeout(()=>{if(!p.online&&r.players.includes(p)){r.players=r.players.filter(x=>x!==p);push(r)}if(!r.players.some(x=>x.online))drop()},p.bye?0:8000);
    }else{
      setTimeout(()=>{if(!p.online&&r.started&&!r.over&&r.turn===p.color&&!r.busy)nextTurn(r)},p.bye?0:6000);
      setTimeout(end,p.bye?0:15000);
    }
    if(!r.players.some(x=>x.online)&&!p.bye)setTimeout(()=>{if(!r.players.some(x=>x.online))drop()},600000);
  });
});
server.listen(PORT,()=>console.log('Ludo running on http://localhost:'+PORT));
