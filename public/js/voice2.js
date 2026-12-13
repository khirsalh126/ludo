/* voice2.js — fixes one-way voice: the answering side must reuse the transceiver the offer negotiated */
window.onRtc=async function(from,data){
  try{
    if(data.d&&data.d.type==='offer'){
      if(pcs[from])closePc(from);
      await mkPc(from,false);
    }
    const x=pcs[from];if(!x)return;const pc=x.pc;
    if(data.d){
      await pc.setRemoteDescription(data.d);
      for(const c of x.q.splice(0))await pc.addIceCandidate(c).catch(()=>{});
      if(data.d.type==='offer'){
        // use the transceiver that was matched to the offer's m-line, make it send too
        const t=pc.getTransceivers().find(t=>t.mid!==null&&t.receiver.track&&t.receiver.track.kind==='audio');
        if(t){t.direction='sendrecv';x.tr=t;if(typeof mic!=='undefined'&&mic)await t.sender.replaceTrack(mic)}
        await pc.setLocalDescription(await pc.createAnswer());
        send({t:'rtc',to:from,data:{d:pc.localDescription}});
      }
    }else if(data.c){
      pc.remoteDescription?await pc.addIceCandidate(data.c).catch(()=>{}):x.q.push(data.c);
    }
  }catch(e){console.warn('rtc',e)}
};

/* exit without confirm + winner card when everyone else left */
(()=>{
const exit=()=>{localStorage.removeItem('ludo_s');send({t:'leave'});if(ws)ws.onclose=null;Object.keys(pcs).forEach(closePc);if(typeof mic!=='undefined'&&mic)mic.stop();setTimeout(()=>location.href='/',250)};
$('#ex').onclick=exit;
const _render=window.render;
window.render=function(){
  _render();
  if(S&&S.over&&S.alone===me.pid){
    const c=$('#over .card');if(!c)return;
    const rs=c.querySelector('#rs');if(rs)rs.remove();
    c.querySelectorAll('small').forEach(s=>{if(s.textContent.includes('بانتظار'))s.remove()});
    if(!c.querySelector('#lv')){const b=document.createElement('button');b.className='btn';b.id='lv';b.textContent='🚪 خروج';b.onclick=exit;c.appendChild(b)}
  }
};
})();

/* install button: moved from the room header to the lobby */
(()=>{
const old=$('#ins');if(old)old.hidden=true;
if(!(matchMedia('(display-mode: standalone)').matches||navigator.standalone)){
  const st=document.createElement('style');
  st.textContent='#ins2{background:rgba(255,255,255,.1);border:1px solid var(--bd);box-shadow:none;font-size:14px;padding:11px 14px}';
  document.head.appendChild(st);
  const b=document.createElement('button');b.id='ins2';b.className='btn';b.textContent='📲 تثبيت التطبيق على الموبايل';
  b.onclick=()=>old&&old.onclick&&old.onclick();
  const hero=document.querySelector('.hero');if(hero)hero.appendChild(b);
}
})();

/* desktop typing fix: key handlers must not return false (it blocked every keystroke) */
(()=>{
const onEnter=(sel,fn)=>{$(sel).onkeydown=e=>{if(e.key==='Enter')fn()}};
onEnter('#nm',()=>($('#panJ').hidden?$('#bc'):$('#bj')).click());
onEnter('#rid1',()=>$('#bc').click());
onEnter('#rid2',()=>$('#bj').click());
})();

/* realistic dice throw: tumbles onto the player's home on the board, rests, then returns */
window.setDice=function(c,n,spin){
  const a=DA[c]||(DA[c]=[0,0]),[rx,ry]=ROT[n],t=T[c];
  const cube=t.querySelector('.cube'),dc=t.querySelector('.dc'),sh=t.querySelector('.sdw'),dw=t.querySelector('.dw');
  const r=Math.random,sg=()=>r()<.5?-1:1,fx=a[0],fy=a[1];
  a[0]=Math.round(a[0]/360)*360+rx;a[1]=Math.round(a[1]/360)*360+ry;
  cube.style.transform=`rotateX(${a[0]}deg) rotateY(${a[1]}deg)`;
  if(!spin||!cube.animate)return;
  const D=1900,sx=360*(2+(r()*2|0))*sg(),sy=360*(2+(r()*2|0))*sg(),sz=360*(1+(r()*2|0))*sg();
  cube.animate([
    {transform:`rotateX(${fx}deg) rotateY(${fy}deg) rotateZ(0deg)`},
    {transform:`rotateX(${a[0]+sx}deg) rotateY(${a[1]+sy}deg) rotateZ(${sz}deg)`}
  ],{duration:D*.62,easing:'cubic-bezier(.2,.6,.25,1)'});
  const bR=$('#board').getBoundingClientRect(),w=dw.getBoundingClientRect();
  const cx=w.left+w.width/2,cy=w.top+w.height/2,bx=bR.left+bR.width/2,by=bR.top+bR.height/2;
  const tx=bx+(cx<bx?-1:1)*bR.width*.25-cx,ty=by+(cy<by?-1:1)*bR.height*.25-cy;
  const base='rotateX(-12deg) rotateY(-16deg)',S=1.9;
  const k=(x,y,s,q=1,o)=>({transform:`translate(${x}px,${y}px) scale(${s},${s*q}) ${base}`,...(o!=null?{offset:o}:{})});
  dc.animate([
    k(0,0,1,1,0),k(tx*.4,ty*.4-80,1.5,1,.18),k(tx,ty,S*1.08,.9,.4),k(tx,ty-36,S,1,.5),
    k(tx,ty,S*1.04,.95,.6),k(tx,ty-12,S,1,.67),k(tx,ty,S,1,.73),k(tx,ty,S,1,.88),k(0,0,1,1,1)
  ],{duration:D,easing:'ease-in-out'});
  sh.animate([{opacity:.5},{opacity:.12,offset:.2},{opacity:.5,offset:.4},{opacity:.12,offset:.5},{opacity:.5,offset:.6},{opacity:.5}],{duration:D});
  t.style.zIndex=50;dw.style.pointerEvents='none';
  setTimeout(()=>{t.style.zIndex='';dw.style.pointerEvents=''},D+80);
};

/* beveled dice cores + ground shadow on the board */
(()=>{
T.forEach(t=>{const cube=t.querySelector('.cube');if(cube&&!cube.querySelector('.k'))for(let n=1;n<=6;n++){const k=document.createElement('div');k.className='k k'+n;cube.insertBefore(k,cube.firstChild)}});
const prev=window.setDice;
window.setDice=function(c,n,spin){
  prev(c,n,spin);
  if(!spin)return;
  const t=T[c],dw=t.querySelector('.dw');if(!dw.animate)return;
  const bR=$('#board').getBoundingClientRect(),w=dw.getBoundingClientRect();
  const cx=w.left+w.width/2,cy=w.top+w.height/2,bx=bR.left+bR.width/2,by=bR.top+bR.height/2;
  const x=bx+(cx<bx?-1:1)*bR.width*.25,y=by+(cy<by?-1:1)*bR.height*.25+34;
  const s=document.createElement('div');s.className='dsh';s.style.left=x+'px';s.style.top=y+'px';document.body.appendChild(s);
  s.animate([{opacity:0,transform:'scale(.4)'},{opacity:.2,offset:.2},{opacity:.7,transform:'scale(1)',offset:.4},{opacity:.35,offset:.5},{opacity:.7,offset:.6},{opacity:.7,offset:.88},{opacity:0,transform:'scale(.5)'}],{duration:1900});
  setTimeout(()=>s.remove(),1950);
};
})();
