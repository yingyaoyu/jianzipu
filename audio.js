'use strict';
// The full V5 study uses its original master and a new, timing-matched reference.
// The other scores use the project's 61 pitched samples with an in-browser scheduler.
let context,bankReady,bank=[],previewVoice;
function soundContext(){
  if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
  if(context.state==='suspended')context.resume();
  return context
}
function prepareSamples(){
  const ctx=soundContext();
  if(!bankReady)bankReady=loadScript('samples.js').then(async()=>{
    bank=await Promise.all(qinSamples.map(async ([h,key,data])=>{
      const bytes=Uint8Array.from(atob(data),x=>x.charCodeAt(0));
      return {h,key,sample:await ctx.decodeAudioData(bytes.buffer)}
    }));
    window.qinSamples=null
  }).catch(e=>{bankReady=null;throw e});
  return bankReady
}
function nearest(midi,h,n){
  let a=bank.filter(x=>x.h===+!!h);
  let distance=Math.min(...a.map(x=>Math.abs(x.key-midi)));
  a=a.filter(x=>Math.abs(x.key-midi)<distance+.0001);
  return a[n%a.length]
}
function pluck(dest,midi,h,when,dur,n,level,speed=1){
  const a=nearest(midi,h,n),ctx=context,v=ctx.createBufferSource(),gain=ctx.createGain();
  v.buffer=a.sample;v.playbackRate.value=2**((midi-a.key)/12);
  const end=when+Math.max(.06,dur/speed);
  gain.gain.setValueAtTime(0,when);
  gain.gain.linearRampToValueAtTime(level,when+.007);
  gain.gain.setTargetAtTime(0,end,Math.min(.24,.08+dur*.08));
  v.connect(gain).connect(dest);
  v.start(when);v.stop(end+1.25);
  return v
}
let previewGeneration=0;
function stopPreview(){previewGeneration++;if(previewVoice){try{previewVoice.stop()}catch{}previewVoice=null}}
async function audition(freq,h=false){
  stopPreview();let req=previewGeneration;
  const ctx=soundContext();await prepareSamples();
  if(req!==previewGeneration)return;
  previewVoice=pluck(ctx.destination,69+12*Math.log2(freq/440),h,ctx.currentTime+.005,1.7,0,.74)
}
function makeMix(){
  let ctx=soundContext(),bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),tone=ctx.createBiquadFilter();
  bus.gain.value=.72;tone.type='lowpass';tone.frequency.value=7800;
  comp.threshold.value=-13;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.25;
  bus.connect(tone).connect(comp).connect(ctx.destination);
  const room=ctx.createConvolver(),length=Math.ceil(ctx.sampleRate*1.6),ir=ctx.createBuffer(2,length,ctx.sampleRate);
  for(let ch=0;ch<2;ch++){
    const a=ir.getChannelData(ch);
    for(let i=Math.floor(ctx.sampleRate*.018);i<length;i++)a[i]=(Math.random()*2-1)*Math.exp(-7*i/length)
  }
  room.buffer=ir;
  const wet=ctx.createGain();wet.gain.value=.16;
  tone.connect(room).connect(wet).connect(comp);
  return {bus,stop(){bus.disconnect();comp.disconnect();room.disconnect()}}
}
const onset=(e,m=mode)=>m?e.ref:e.at,duration=(e,m=mode)=>part(m?e.rd:e.d);
function transport(meta,data,changed,fail){
  let state='paused',at=0,origin=0,raf,timer,mix,pointer=0,stamp=0,rate=1,player,voices=[],sequence=[];
  const pilot=meta.id===0;
  const length=()=>meta.duration[mode]+(pilot?3.2:1.3);
  function now(){
    if(state!=='playing')return at;
    return Math.max(0,Math.min(length(),pilot?player.currentTime:at+(context.currentTime-origin)*rate))
  }
  function tick(){
    if(state!=='playing')return;
    if(now()>=length()-.012){finish();return}
    changed();raf=requestAnimationFrame(tick)
  }
  function pause(){
    at=now();stamp++;state='paused';cancelAnimationFrame(raf);clearInterval(timer);
    if(player){player.onended=null;player.pause()}
    if(mix){mix.stop();mix=null}
    for(let voice of voices)try{voice.stop()}catch{}
    voices=[];
  }
  function finish(){pause();at=length();changed()}
  function schedule(){
    const to=now()+.38*rate;
    while(pointer<sequence.length&&sequence[pointer].at<=to){
      const e=sequence[pointer++];if(e.at<at-.001)continue;
      const time=Math.max(context.currentTime,origin+(e.at-at)/rate);
      const voice=pluck(mix.bus,e.midi,e.harm,time,e.duration,e.take,e.gain,rate);
      voices.push(voice);voice.onended=()=>{let i=voices.indexOf(voice);if(i>=0)voices.splice(i,1)}
    }
  }
  function sequenceForMode(){
    const out=[],prev=new Map(),count={},layers={};
    for(const e of data.events)if(e.midi!=null&&!e.tie)layers[e.slot]=(layers[e.slot]||0)+1;
    for(const e of data.events){
      if(e.midi==null)continue;
      const pitch=e.playMidi??e.midi,harm=e.playMidi!=null?e.rule[2]==='harmonic':e.harm;
      let earlier=prev.get(pitch);
      if(e.tie&&earlier&&Math.abs(earlier.at+earlier.duration-onset(e))<.0001){earlier.duration+=duration(e);continue}
      const key=pitch+':'+!!harm;
      let a={midi:pitch,harm,at:onset(e),duration:duration(e),take:count[key]||0,gain:(e.id.endsWith(':e1')?.96:.84)/Math.sqrt(layers[e.slot]||1)};
      count[key]=a.take+1;
      prev.set(pitch,a);out.push(a)
    }
    return out
  }
  async function play(){
    if(state!=='paused')return;
    if(at>=length()-.03)at=0;
    stopPreview();
    const req=++stamp;state='loading';changed();
    try{
      if(pilot){
        const src=''+(mode?'reference':'predicted')+'.mp3';
        if(!player||player.getAttribute('src')!==src){player=new Audio(src);player.preload='auto'}
        player.currentTime=at;player.playbackRate=rate;player.preservesPitch=true;
        player.onended=finish;
        await player.play();
        if(stamp!==req)return
      }else{
        const ctx=soundContext();
        await Promise.all([prepareSamples(),ctx.resume()]);
        if(stamp!==req)return;
        sequence=sequenceForMode();origin=ctx.currentTime+.025;pointer=0;mix=makeMix();
        while(pointer<sequence.length&&sequence[pointer].at<at-.001)pointer++;
        // Rearticulate the note under the playhead on a mid-note seek.
        for(let j=pointer-1;j>=0&&sequence[j].at>at-12;j--){
          let e=sequence[j],remain=e.at+e.duration-at;
          if(remain>.05)voices.push(pluck(mix.bus,e.midi,e.harm,origin,remain,e.take,e.gain*.83,rate))
        }
        timer=setInterval(schedule,55)
      }
      state='playing';if(!pilot)schedule();tick()
    }catch(e){if(stamp===req){pause();fail(e);changed()}}
  }
  function seek(t,resume=state!=='paused'){pause();at=Math.max(0,Math.min(length(),t));changed();if(resume)play()}
  return {get active(){return state!=='paused'},get state(){return state},now,length,seek,play,pause,
    speed(v){let resume=state!=='paused';pause();rate=v;if(resume)play()},
    toggle(){if(state!=='paused'){pause();changed()}else play()},
    dispose(){pause();if(player){player.removeAttribute('src');player.load();player=null}}}
}
