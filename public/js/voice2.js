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
