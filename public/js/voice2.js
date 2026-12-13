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
