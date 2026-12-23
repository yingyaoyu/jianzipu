'use strict';
let useVisual=true,listenToRules=false;
const resultHref=(sid=current,event=selected)=>'#results/'+sid+'/'+event;
const studioHead=()=>`<div class="sectionTitle"><h2>Score explorer</h2><a class="smallLink" id="allResults" href="${resultHref()}">${icon('expand',15)} Full results</a></div>`;
function playerHTML(full){
  return `<section class="player" aria-label="Interactive score" id="player">
  <div class="selectRow"><div class="pick">${icon('book',22)}${songSelect(current)}</div>
    <div class="modes segmented" role="group" aria-label="Rhythm"><button data-mode="0">Predicted rhythm</button><button data-mode="1">Reference rhythm</button></div>
  </div>
  <div class="trans">
    <div class="transportButtons">${ib('backNote','prev','Previous event')}<button id="play" aria-label="Play">${icon('play',26)}</button>${ib('nextNote','next','Next event')}</div>
    <time id="elapsed">0:00</time><div id="scrub"><svg id="waveform" viewBox="0 0 800 42" preserveAspectRatio="none" aria-hidden="true"></svg><input aria-label="Playback position" type="range" min="0" max="100" value="0" step=".01" id="timeline"></div><time id="total"></time>
    <select id="speed" aria-label="Playback speed">${[.5,.75,1,1.25,1.5].map(r=>option(r,r+'×',r===1)).join('')}</select>
  </div>
  <div id="readOptions" hidden></div>
  <div id="soundError"  role="status"></div>
  <div class="workspace ${full?'expanded':''}">
    <div class="score">
      <div class="toolbar">
        <span class="micro" id="lineNumber">Score</span><span class="spacer"></span>
        <button id="follow" aria-pressed="true" title="Follow playback">${icon('cursor',16)}<span>Follow</span></button>
        <button id="boxes" aria-pressed="true" title="Toggle event outlines">${icon('boxes',15)} Boxes</button>
        <span class="divider"></span>${ib('zoomOut','minus','Zoom out')}${ib('zoomIn','plus','Zoom in')}
      </div>
      <div id="scoreScroll" tabindex="0" aria-label="Interactive event transcription"><div id="paper"></div></div>
    </div>
    <aside id="inspector"></aside>
  </div>
  <div class="playerNote" id="playerNote"></div>
  </section><p class="exhibitNote">Each column shows the pitch, a typeset reading and the duration in beats. The page and line numbers refer to the printed source. The historical scans are in <a href="#segmentation/results">Segmentation</a>.</p>${full?`<section id="comparison"></section><section id="pitchTest" class="panel"></section><section id="ledger"></section>`:''}`
}
function tile(t){
  const a=Array.from(t||'·'),s=t.includes('\n')?t:a.length<=2?a.join(''):a.slice(0,Math.ceil(a.length/2)).join('')+'\n'+a.slice(Math.ceil(a.length/2)).join('');
  return `<span class="typeset" lang="zh">${esc(s)}</span>`
}
function eventLabel(e){
 const [s,h,t]=e.rule;
 return ({harmonic:'泛',open:'散',pressed:'按'})[t]+(h||'')+'\n'+numbers[s]+'弦'
}
function shortLabel(b){return b?(b.text??b.vision?.[0])||'·':'–'}
function stillCrop(data,b){return `<span class="crop typeCrop">${tile(shortLabel(b))}</span>`}
function rowsHTML(d,links){
  const lines=d.rows.map(()=>[]);
  d.events.forEach((e,i)=>lines[e.line].push(i));
  return lines.map((arr,j)=>{
    let r=d.rows[j];
    const marks=arr.map(i=>{
      const e=d.events[i],b=d.boxes[e.boxes[0]],name=e.kind?eventLabel(e):shortLabel(b),bar=i===0||d.events[i-1].bar!==e.bar;
      const pos=100*e.cursor/r.w;
      return `<div class="eventPos ${bar?'startBar':''}" style="left:${pos}%;width:${100/r.w}%">
      ${bar?'<small>'+e.bar+'</small>':''}<button data-seek="${i}" class="pitchName">${note(e.playMidi??e.midi)}</button>
      <button type="button" class="hit ${b?'':'empty'}" id="ev${i}" aria-label="Event ${i+1}" data-seek="${i}" style="--delay:${(i%10)*22}ms" title="${esc(b?.id||e.rel)}">${tile(name)}</button>
      <span class="beats">${mode?e.rd:e.d}</span></div>`
    }).join('');
    return `<div class="scan" data-line="${j}">${marks}<span class="cursor"></span></div>`
  }).join('')
}

function boxEvents(data){
  const links=data.boxes.map(()=>[]);
  data.events.forEach((e,i)=>e.boxes.forEach(b=>links[b].push(i)));
  return links
}
function barWave(wave){
  const path=wave.map((v,i)=>{
    let h=Math.max(1.4,Math.min(20,Math.pow(v,.76)*19));return `M${(i+.5)*800/wave.length},${21-h}v${2*h}`
  }).join('');
  return `<defs><clipPath id="progressClip"><rect id="clip" height="42" width="0"></rect></clipPath></defs><g stroke-width="${800/wave.length*.58}" stroke-linecap="round"><path stroke="#c6c3b9" d="${path}"/><path clip-path="url(#progressClip)" stroke="var(--red)" d="${path}"/></g><path id="needle" d="M0 0V42" stroke="var(--red)" stroke-width="2"/>`
}
function density(data,len){
  let bins=Array(230).fill(.012);
  for(let e of data.events){
    if(e.midi==null||e.tie)continue;
    let x=Math.min(bins.length-1,Math.floor(onset(e)/len*bins.length));
    bins[x]+=.65+duration(e)*.25+(e.harm?.1:0)
  }
  let max=Math.max(...bins);return bins.map(x=>x/max)
}
function chips(indices,d,active){
  return `<div class="pills">${indices.map(i=>`<button data-seek="${i}" class="${i===active?'active':''}" title="Event ${i+1}">${i+1} · ${note(d.events[i].midi)}</button>`).join('')}</div>`
}
function inspectNote(meta,d,i,links,choice){
  const e=d.events[i],other=choice!=null;
  const box=other?choice:e.boxes[0],b=d.boxes[box];
  if(other&&!links[box].length){
    const mark=meta.id===0?(box===0||b.id.includes('M25')?'泛起':'泛止'):'';
    const proposed=mark||b.text||'No reading';
    return `<div class="micro">Unlinked region</div><div class="glyphTitle">${stillCrop(d,b)}<div><h3>${esc(proposed)}</h3>${mark?hands[mark]:meta.reader+' candidate'}</div></div>${mark?'':explain(b.text,b.role)}<p>This region has no separate timed event. The listening position stays on the last note.</p><code>${b.id}</code><button class="lineBtn" data-seek="${i}">Back to event ${i+1}</button>`
  }
  const pilot=meta.id===0,link=b?links[box]:[];
  const title=pilot?readingOf(e):b?(b.text||'No reading'):e.rel;
  const cap=pilot?'Manual reading':b?meta.reader+' candidate':e.midi==null?'Rest':'No linked crop';
  let pitch=note(e.playMidi??e.midi),freq=e.midi==null?'':(pilot||e.playMidi!=null?e.rule[3]:hz(e.midi)).toFixed(2)+' Hz';
  const gesture=pilot?(e.kind==='slide'?hands[e.left]||'Slide':hands[e.action]||'Pluck'):(e.tie?'Tied continuation':e.rel);
  const rule=e.rule;
  const extra=pilot?tree('Fingering',ruleRows(e)):b&&b.text?explain(b.text,b.role):'';
  let otherNotes=link.length>1?link:d.events.map((v,j)=>v.slot===e.slot?j:-1).filter(j=>j>=0);
  const shot=b?stillCrop(d,e.kind?{...b,text:eventLabel(e)}:b):`<span class="crop blank">${e.midi==null?'𝄽':'–'}</span>`;
  return `<div class="currentTop"><strong class="micro">Event ${i+1} <span>/ ${nfmt(meta.events)}</span></strong><span>Bar ${e.bar}</span></div>
    <div class="glyphTitle">${shot}<div><div class="caption">${cap}</div><h3 lang="${b?'zh':'en'}">${esc(title)}</h3><div>${esc(gesture)}</div></div></div>
    ${e.pending?'<div class="reviewTag">Edition flagged for review</div>':''}
    <div class="noteStats"><div><small>${pilot||e.playMidi!=null?'Rule-based pitch':meta.listen?'Score fallback':'Score pitch'}</small><strong>${pitch}</strong><span>${freq||'Silence'}</span></div>
    <div><small>${mode?'Reference':'Predicted'} duration</small><strong>${mode?e.rd:e.d} <em>${duration(e)===1?'beat':'beats'}</em></strong><span>${mode?'Model':'Score'} · ${mode?e.d:e.rd}</span></div></div>
    ${otherNotes.length>1?chips(otherNotes,d,i):''}
    ${extra}
    ${!pilot&&b?`<div class="ruleText">${rule?`<b>Rule candidate · ${note(rule[4])}</b><br>String ${rule[0]} · ${rule[1]?'hui '+rule[1]:'open'} · ${rule[3].toFixed(1)} Hz`:'String or position unresolved.'} ${e.playMidi!=null?'Printed pitch · '+note(e.midi):'Playback uses the score pitch.'}</div>`:''}
    ${b?`<code>${b.id}</code>${b.vision?`<div class="runReads"><span>Retrieval</span><b>${esc(b.near[0][1])}</b><span>R1 · epoch ${d.recognitionEpoch}</span><b>${esc(b.vision[0]||'No reading')}</b></div>`:''}${!pilot?'<details><summary>Nearest training labels</summary>'+b.near.map(([key,lab,sim])=>locationLink(key,esc(lab)+' · '+sim.toFixed(3),'refLabel')).join('')+'</details>':''}`:'<small>The source row is known. No box was assigned.</small>'}`
}
function mountPlayer(original,source,full){
  const meta={...original},d={...source,boxes:source.boxes.map(b=>({...b})),events:source.events.map(e=>({...e}))};
  const $p=q=>$(q,$('#player'));
  const ev=d.events,links=boxEvents(d),paper=$p('#paper'),scroll=$p('#scoreScroll'),timeline=$p('#timeline'),inspector=$p('#inspector');
  let follow=true,focusBox=null,zoom=1,prev=-1,lastState='',filter='all',find='',page=Math.floor(selected/20),keep=false;
  let frameIds=[],sync=0,tracker,controlResume=false;
  function assignPitches(){
    meta.reader=!meta.id?'Manual':useVisual?'Visual':'Retrieval';
    meta.listen=!!meta.id&&listenToRules;
    if(!meta.id)return;
    for(const b of d.boxes){
      const primary=b.near[0];
      [b.text,b.role]=useVisual?b.vision:[primary[1],translations[primary[3]]]
    }
    ev.forEach((e,i)=>{
      e.rule=useVisual?e.visRule:source.events[i].rule;
      e.playMidi=meta.listen&&e.rule?69+12*Math.log2(e.rule[3]/440):null
    });
    meta.rules=ev.filter(e=>e.rule).length;
    const count=$('#coverage');
    if(count)count.textContent=nfmt(meta.rules)+' of '+nfmt(meta.events)+' events have rule pitches. '+(meta.listen?'Others keep the score pitch.':'Playing score pitches.')
  }
  const player=transport(meta,d,refresh,err=>{$('#soundError').textContent='Audio could not start. '+err.message});
  if(meta.id){
    const opt=$('#readOptions');opt.hidden=false;
    opt.innerHTML=`<label>Reading <select id="reader" aria-label="Reading method">${option(0,'Image retrieval',!useVisual)}${option(1,'Visual R1 · epoch '+d.recognitionEpoch,useVisual)}</select></label>
      <label><input type="checkbox" id="playRules" ${listenToRules?'checked':''}> Play available rule pitches</label><small id="coverage"></small>`;
    function reassign(){
      const playing=player.active,now=player.now();player.pause();stopPreview();
      useVisual=$('#reader').value==='1';listenToRules=$('#playRules').checked;
      assignPitches();prev=-1;updateHeader();
      if(full){page=Math.floor(selected/20);find='';filter='all';initLedger()}
      player.seek(now,playing)
    }
    $('#reader').onchange=$('#playRules').onchange=reassign
  }
  assignPitches();
  if(selected>=ev.length)selected=0;
  let scans;
  function updateHeader(){
    paper.innerHTML=rowsHTML(d,links);scans=$$('.scan',paper);
    $$('.modes button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mode===mode));
    $('#waveform').innerHTML=barWave(d.wave?.[mode]||density(d,player.length()));
    $('#scrub').title=meta.id?'Note-on density. Drag to seek.':'Audio amplitude. Drag to seek.';
    $('#total').textContent=timeLabel(player.length());
    timeline.max=player.length();
    const origin=meta.id?'CRF rhythm · '+splitLabel[meta.crf].toLowerCase()+' piece · '+(meta.listen?'rule estimates with score fallback':'reference pitches'):'Bar-pattern model · hand-read fingerings · rule-based pitches';
    $('#playerNote').innerHTML=`<span>${mode?(meta.id?'Corrected score timing · '+(meta.listen?'rule estimates with score fallback':'reference pitches'):'Corrected score timing · rule-based pitches'):origin}</span><span>${meta.id?'Browser sampler':'V5 sampler'} · 60 BPM</span>`;
  }
  function setFollow(on){follow=on;$('#follow').setAttribute('aria-pressed',on)}
  function center(animate=false){
    if(!follow)return;
    const e=ev[selected],row=scans[e.line];
    const target=$('#ev'+selected);
    if(!row||!target)return;
    const a=scroll.getBoundingClientRect(),r=row.getBoundingClientRect(),b=target.getBoundingClientRect();
    let top=scroll.scrollTop,left=scroll.scrollLeft;
    if(r.top<a.top-1||r.bottom>a.bottom+1||!animate)top+=r.top-a.top-Math.max(0,(a.height-r.height)*.27);
    if(b.left<a.left+25||b.right>a.right-25||!animate)left+=b.left+b.width/2-a.left-a.width*.38;
    scroll.scrollTo({top:Math.max(0,top),left:Math.max(0,left),behavior:animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'})
  }
  function mark(animate){
    for(let node of frameIds)node?.classList.remove('active');
    const e=ev[selected],lineNo=focusBox!=null?d.boxes[focusBox].line:e.line,r=d.rows[lineNo],row=scans[lineNo];
    frameIds=[row,$('#ev'+selected)];frameIds.forEach(node=>node?.classList.add('active'));
    let x=e.cursor;
    const cursor=$('.cursor',row);
    cursor.style.left=x?100*x/r.w+'%':'0';cursor.hidden=!x||focusBox!=null;
    $('#lineNumber').textContent=`Page ${+r.page.split('-')[1]} · Line ${+r.id.slice(-2)}`;
    inspector.innerHTML=inspectNote(meta,d,selected,links,focusBox);inspector.scrollTop=0;
    $('#backNote').disabled=selected===0;$('#nextNote').disabled=selected===ev.length-1;
    if(full){
      showComparison();comparePitch(meta,e,player);
      if(!player.active&&location.hash!==resultHref())history.replaceState(null,'',resultHref());
      if(filter==='all'&&!find&&page!==Math.floor(selected/20)&&!keep){page=Math.floor(selected/20);tableBody()}
      $$('#ledger [data-id].on').forEach(row=>row.classList.remove('on'));$('#ledger [data-id="'+selected+'"]')?.classList.add('on')
    }else $('#allResults').href=resultHref();
    if(!keep)center(animate);
    keep=false
  }
  function eventAt(t){
    let lo=0,hi=ev.length;
    while(lo<hi){let mid=(lo+hi)>>1;if(onset(ev[mid])<=t+.001)lo=mid+1;else hi=mid}
    let j=Math.max(0,lo-1);
    if(ev[j].slot===ev[selected].slot)return selected;
    while(j>0&&ev[j].extra)j--;
    return j
  }
  function refresh(){
    let t=player.now();
    if(player.state==='playing'||t>=player.length()-.01)selected=eventAt(t);
    if(prev!==selected){mark(prev>=0&&player.active);prev=selected}
    let ratio=Math.min(1,t/player.length());
    $('#elapsed').textContent=timeLabel(t);
    $('#clip').setAttribute('width',ratio*800);$('#needle').setAttribute('transform','translate('+ratio*800+',0)');timeline.value=t;
    if(lastState!==player.state){
      if(full&&!player.active&&location.hash!==resultHref())history.replaceState(null,'',resultHref());
      lastState=player.state;$('#play').innerHTML=lastState==='loading'?'<span class="spinner"></span>':icon(player.active?'pause':'play',26);
      $('#play').setAttribute('aria-label',player.active?'Pause':'Play')
    }
  }
  function select(i,force=true){
    selected=Math.max(0,Math.min(ev.length-1,i));prev=-1;focusBox=null;if(force)setFollow(true);
    player.seek(onset(ev[selected]))
  }
  function jump(t,play){selected=eventAt(t);focusBox=null;setFollow(true);player.seek(t,play)}
  function toggle(){focusBox=null;if(!player.active){setFollow(true);prev=-1;$('#soundError').textContent=''}player.toggle()}
  $p('#play').onclick=toggle;
  $('#backNote').onclick=()=>select(selected-1);$('#nextNote').onclick=()=>select(selected+1);
  $('#speed').onchange=e=>player.speed(+e.target.value);
  timeline.onpointerdown=()=>{controlResume=player.active;player.pause()};
  timeline.oninput=()=>jump(+timeline.value,player.active);
  const resume=()=>{if(controlResume){controlResume=false;player.play()}};
  timeline.onchange=resume;timeline.onpointerup=resume;timeline.onpointercancel=resume;
  $('#song').onchange=e=>{current=+e.target.value;selected=0;if(full)location.hash=resultHref();else drawPage(true)};
  $$('.modes button').forEach(b=>b.onclick=()=>{
    const v=+b.dataset.mode;if(v===mode)return;
    const playing=player.active,was=player.now(),e=ev[selected],percent=Math.min(1,Math.max(0,(was-onset(e))/duration(e)));
    player.pause();mode=v;prev=-1;focusBox=null;updateHeader();player.seek(onset(e)+duration(e)*percent,playing)
  });
  paper.onclick=e=>{
    const target=e.target.closest('[data-region]');
    if(!target)return;
    const k=+target.dataset.region;
    if(!links[k].length){player.pause();focusBox=k;keep=true;mark(false);refresh();return}
    const pick=links[k].includes(selected)?links[k][(links[k].indexOf(selected)+1)%links[k].length]:links[k][0];
    select(pick);
  };
  $('#boxes').onclick=e=>e.currentTarget.setAttribute('aria-pressed',!paper.classList.toggle('noBoxes'));
  $('#follow').onclick=()=>{setFollow(!follow);if(follow)center(false)};
  scroll.addEventListener('wheel',e=>{if((Math.abs(e.deltaX)>3||Math.abs(e.deltaY)>3)&&player.active)setFollow(false)},{passive:true});
  scroll.ontouchmove=()=>{if(player.active)setFollow(false)};
  function scale(by){
    zoom=Math.max(1,Math.min(3,zoom+by));paper.style.width=zoom*100+'%';
    $('#zoomOut').disabled=zoom<=1;$('#zoomIn').disabled=zoom>=3;center(false)
  }
  $('#zoomIn').onclick=()=>scale(.35);$('#zoomOut').onclick=()=>scale(-.35);
  function showComparison(){
    let e=ev[selected],p=ev.filter(a=>a.bar===e.bar&&!a.extra);
    const total=key=>p.reduce((n,a)=>n+part(a[key]),0),w=Math.max(total('d'),total('rd'));
    const bar=(key,label)=>`<div class="barCompare"><span>${label}</span><div>${p.map(a=>`<button data-seek="${ev.indexOf(a)}" title="${note(a.midi)} · ${a[key]} beats" class="${e.slot===a.slot?'active':''}" style="width:${part(a[key])/w*100}%"><b>${note(a.midi)}</b>${a[key]}</button>`).join('')}</div><b>${+total(key).toFixed(2)}</b></div>`;
    $('#comparison').innerHTML=`<div class="sectionTitle"><h2>Bar ${e.bar}</h2><div class="row">${ib('lastBar','left','Previous bar')}<span>${e.bar} / ${meta.bars}</span>${ib('newBar','right','Next bar')}</div></div>
    <div class="panel compare"><div class="compareScroll"><div style="min-width:${Math.max(480,p.length*77)}px">${bar('d','Predicted')}${bar('rd','Reference')}</div></div>
    <p class="hint">Widths show quarter-note beats. ${meta.id?'The CRF uses the surrounding pitches and the bar boundaries.':'The model fits every bar to two beats.'} Chord members share an onset.</p></div>`;
    for(const [id,change] of [['lastBar',-1],['newBar',1]]){
      const btn=$('#'+id),target=ev.findIndex(v=>v.bar===e.bar+change);
      btn.disabled=target===-1;btn.onclick=()=>select(target)
    }
  }
  function filterEvents(){
    return ev.map((e,i)=>[e,i]).filter(([e,i])=>(filter==='all'||filter==='diff'&&e.d!==e.rd||filter==='unmapped'&&!e.boxes.length||filter==='rules'&&e.rule||filter==='chord'&&e.rel==='Chord'||filter==='review'&&e.pending||filter==='added'&&!e.source)&&(!find||[e.id,e.bar,note(e.midi),d.boxes[e.boxes[0]]?.id,meta.id?d.boxes[e.boxes[0]]?.text:readingOf(e)].join(' ').toLowerCase().includes(find.toLowerCase())))
  }
  function tableBody(){
    let list=filterEvents(),n=list.length,limit=Math.max(1,Math.ceil(n/20));
    page=Math.min(page,limit-1);
    $('#tableCount').textContent=nfmt(n)+' events · '+(page+1)+' / '+limit;
    $('#prevList').disabled=!page;$('#nextList').disabled=page+1>=limit;
    $('#eventRows').innerHTML=list.slice(page*20,page*20+20).map(([e,i])=>{
      const b=d.boxes[e.boxes[0]],txt=meta.id?b?.text:readingOf(e);
      return `<tr data-id="${i}" data-seek="${i}" class="${i===selected?'on':''}"><td><button>${i+1}</button></td><td>${e.bar}${e.pending?'<small class="attention">Review</small>':!e.source?'<small>Added</small>':''}</td><td>${b?stillCrop(d,e.kind?{...b,text:eventLabel(e)}:b):'–'}</td><td>${esc(txt||e.rel)}<small>${e.rel}</small></td><td>${note(e.midi)}</td><td>${e.rule?note(e.rule[4])+' · '+e.rule[3].toFixed(1)+' Hz':'–'}</td><td>${e.d}</td><td>${e.rd}</td><td class="${e.d===e.rd?'match':'diff'}">${e.d===e.rd?'Match':'Different'}</td></tr>`
    }).join('')||'<tr><td colspan="9">No matching events.</td></tr>'
  }
  function initLedger(){
    $('#ledger').innerHTML=`<div class="sectionTitle"><h2>Event list</h2><button class="lineBtn" id="download">Export CSV</button></div>
    <p>${nfmt(meta.linked)} of ${nfmt(meta.events)} records link to a score region. ${nfmt(meta.rules)} records include a ${meta.id?meta.reader.toLowerCase()+' pitch candidate':'fingering-based pitch'}. ${meta.id?(meta.reader+' readings are hypotheses. The rule column uses the piece’s tuning and the edition’s harmonic flag. Switching pitches leaves the timing fixed. The CRF always receives reference pitch classes.'):'The reading is a manual interpretation. Each pluck or slide has a rule-based pitch. Both versions play those same pitches.'}</p>
    ${meta.id?`<p class="hint">${nfmt(ev.filter(e=>e.rule&&e.rule[4]===e.midi).length)} of ${nfmt(meta.rules)} candidates match the score note to the nearest semitone. To put this edition in the guqin register we shift written pitches by ${meta.shift} semitones for playback. These are working tuning assumptions.</p>`:''}
    <div class="controls"><input type="search" placeholder="Bar, pitch, label or region" aria-label="Search events" id="eventFilter"><select id="scope" aria-label="Event filter"><option value="all">All events</option><option value="diff">Different duration</option><option value="rules">Rule pitch available</option><option value="unmapped">No linked region</option><option value="chord">Chords</option><option value="review">Flagged records</option><option value="added">Added notes</option></select><span class="spacer"></span><span id="tableCount"></span>${ib('prevList','left','Previous events')}${ib('nextList','right','Next events')}</div>
    <div class="tableWrap"><table><thead><tr>${['Event','Bar','Symbol',meta.id?'Candidate':'Reading',meta.id?'Score pitch':'Audio pitch',meta.id?'Rule candidate':'Rule pitch','Model','Score','Duration'].map(k=>'<th>'+k+'</th>').join('')}</tr></thead><tbody id="eventRows"></tbody></table></div>`;
    $('#prevList').onclick=()=>{page--;tableBody()};$('#nextList').onclick=()=>{page++;tableBody()};
    $('#scope').onchange=e=>{filter=e.target.value;page=0;tableBody()};
    $('#eventFilter').oninput=e=>{find=e.target.value.trim();page=0;tableBody()};
    $('#download').onclick=()=>{
      const titles=['event','bar','v2_id','upstream_id','review_flag','box_ids','label_source','label','score_pitch','rule_hz','rule_note','heard_pitch','heard_hz','heard_source','nearest_reading','visual_reading','model_onset','model_beats','score_onset','score_beats','link','model'];
      let rows=filterEvents().map(([e,i])=>[i+1,e.bar,e.id,e.source,e.pending,e.boxes.map(k=>d.boxes[k].id).join(' '),meta.id?(useVisual?'R1 epoch '+d.recognitionEpoch:'nearest candidate'):'manual trial',meta.id?d.boxes[e.boxes[0]]?.text:readingOf(e),note(e.midi),e.rule?.[3],e.rule?note(e.rule[4]):'',note(e.playMidi??e.midi),e.midi==null?'':(e.playMidi!=null||!meta.id?e.rule[3]:hz(e.midi)).toFixed(3),e.midi==null?'rest':e.playMidi!=null||!meta.id?'rule':'score',d.boxes[e.boxes[0]]?.near[0]?.[1],d.boxes[e.boxes[0]]?.vision?.[0],e.at,e.d,e.ref,e.rd,e.rel,meta.id?'pitch CRF':'bar patterns']);
      saveFile(meta.en+'.csv','\uFEFF'+[titles,...rows].map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')
    };
    tableBody()
  }
  function delegate(e){
    const t=e.target.closest('[data-seek]');if(!t)return;
    select(+t.dataset.seek);if(t.closest('#ledger'))$('#player').scrollIntoView({block:'start'})
  }
  function keys(e){
    if(e.target.closest('button,a,select,textarea,input')||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Space'){e.preventDefault();toggle()}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(selected+(e.key==='ArrowLeft'?-1:1))}
  }
  main.addEventListener('click',delegate);document.addEventListener('keydown',keys);
  if(full)initLedger();
  updateHeader();scale(0);player.seek(onset(ev[selected]),false);sync=requestAnimationFrame(()=>center(false));
  if('ResizeObserver' in window){tracker=new ResizeObserver(()=>center(false));tracker.observe(scroll)}
  return ()=>{cancelAnimationFrame(sync);tracker?.disconnect();player.dispose();main.removeEventListener('click',delegate);document.removeEventListener('keydown',keys)}
}

// An editable hypothesis for inspecting a single pitch. This never feeds the CRF.
const lengths=[0,1/8,1/6,1/5,1/4,1/3,2/5,1/2,3/5,2/3,3/4,4/5,5/6,7/8];
const harmonics=[1,8,6,5,4,3,5,2,5,3,4,5,6,8];
function estimate(tuning,s,h,t){
  let i=Math.floor(h),fraction=lengths[i]+(h-i)*((lengths[i+1]||lengths[i])-lengths[i]);
  let factor=t==='open'?1:t==='harmonic'?harmonics[Math.round(h)]:1/fraction;
  const f=hz(tuning[s-1])*factor,m=69+12*Math.log2(f/440);
  return {f,m,factor}
}
function estimateFromScore(meta,e){
  let best=null;
  for(let s=1;s<=7;s++){
    const consider=(h,t)=>{
      const {m}=estimate(meta.tuning,s,h,t),error=Math.abs(m-e.midi);
      if(!best||error<best.error)best={guess:[s,h,t],error}
    };
    if(e.harm){for(let i=1;i<=13;i++)consider(i,'harmonic')}
    else{consider(0,'open');for(let i=130;i>=10;i--)consider(i/10,'pressed')}
  }
  return best.guess
}
function comparePitch(meta,e,player){
  const el=$('#pitchTest');if(!el)return;
  if(e.midi==null){el.innerHTML='<p>This event is a rest. The clock advances without a pitch.</p>';return}
  const [s,h,t]=e.rule||estimateFromScore(meta,e);
  const title=e.rule?(meta.id?'Test the '+meta.reader.toLowerCase()+' candidate':'Test the manual reading'):'Explore a possible fingering';
  const caption=e.rule?(meta.id?'The starting fields come from '+(useVisual?'the R1 reading':'the nearest training image')+' and the edition’s harmonic flag. They can disagree with the printed score.':'The starting fields reproduce the provisional hand reading. Change one field to hear how the pitch changes.'):'No reliable pitch can be read from this region. The starting example works backwards from the reference note to find a close fingering. It is a listening aid only.';
  el.innerHTML=`<div class="pitchCopy"><h3>${title}</h3><p>${caption}</p><small>${meta.id?'Score pitch':'Audio pitch'} · ${note(e.midi)} &nbsp; / &nbsp; Open strings · ${meta.tuning.map(note).join(' ')}</small></div>
  <div class="pitchInputs"><div class="controls">
   <select id="ps" aria-label="Test string">${meta.tuning.map((k,i)=>option(i+1,'String '+(i+1),i+1===s)).join('')}</select>
   <select id="pt" aria-label="Test technique">${opts([['open','Open'],['harmonic','Harmonic'],['pressed','Pressed']],t)}</select>
   <label>Hui <input id="ph" type="number" step="0.1" min="1" max="13" value="${h||7}"></label></div>
   <div class="row"><div id="testValue"></div><button class="lineBtn" id="hearTest">${icon('speaker')} Hear pitch</button></div></div>`;
  const point=$('#ph');
  function update(){
    const str=+$('#ps').value,tone=$('#pt').value;
    point.disabled=tone==='open';point.step=tone==='harmonic'?'1':'0.1';
    if(tone==='harmonic')point.value=Math.round(+point.value);
    const valid=tone==='open'||(point.value!==''&&point.checkValidity());
    $('#hearTest').disabled=!valid;
    if(!valid){$('#testValue').textContent=tone==='harmonic'?'Choose a whole hui from 1 to 13.':'Enter a value from 1 to 13.';return}
    const {m,f,factor}=estimate(meta.tuning,str,+point.value,tone);
    $('#testValue').innerHTML=`<b>${note(m)} · ${f.toFixed(2)} Hz</b><small>${hz(meta.tuning[str-1]).toFixed(2)} Hz × ${+factor.toFixed(4)}</small>`;
    $('#hearTest').onclick=()=>{if(player.active)player.toggle();audition(f,tone==='harmonic')}
  }
  $('#pt').onchange=$('#ps').onchange=point.oninput=update;update()
}
