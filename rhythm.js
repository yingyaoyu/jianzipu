'use strict';
const labLink=()=>'<a class="primary" href="#generation/demo">'+icon('wave')+' Generate rhythm</a>';
function labIntro(){
 return sectionTitle('From gesture to rhythm',labLink())+
  '<p>One sign can sound several notes. What does the fingering tell us about their timing? The rhythm lab keeps the pitches fixed and lets you hear the same gesture with different durations.</p>'+
  explanation([['01　Read a bar','The R3 reader proposes gestures from cropped tablature. We use the paired score for pitch classes, note order, group boundaries and measures. The older player below has its own pitch and timing models.'],['02　Predict durations','A bidirectional LSTM reads the bar in both directions. For each onset it estimates a distribution over 15 durations. The network learns written durations. No rule tells it to make a roll fast.'],['03　Draw a pattern','Match training examples by gesture, written form and onset count. Multiply each pattern count by the geometric mean of its note probabilities. Normalize and sample once. Without a match we sample note by note.']])+
 '<div class="panel labNote"><h3>Can it invent a different rhythm?</h3><p>With a matching library, only observed patterns are possible within that group. If there is one candidate it always wins. Independent sampling can produce new combinations. Even with a library, successive groups can form a new sequence.</p><a href="#generation/results" class="smallLink">Separate the two contributions →</a></div>';
}
function labDataset(){
 return sectionTitle('Rhythm study · aligned edition V3',labLink())+
 metrics([['22 works','Training · 12,101 events'],['6 works','Validation · 2,693 events'],['8 works','Test · 3,291 events'],['5,105 bars','18,085 duration targets']])+
 '<p>Partitions are disjoint by work. Training supplies the pattern counts. Validation loss selects checkpoints. Of 5,729 bars, 460 touch unresolved readings and 164 more lack a main glyph link. Chord members share duration. R3 supplies predicted fingering features. Reference pitches and bar boundaries are known. This study uses the frozen alignment before the latest listening review.</p>'+
 '<details class="labDetails"><summary>View split by work</summary>'+['train','validation','test'].map(p=>'<p><b>'+p.toUpperCase()+'</b>　'+songs.filter(x=>x.split===p).map(x=>esc(x.zh)).join(' · ')+'</p>').join('')+'</details>'+sectionTitle('Earlier alignment and review');
}
function labResults(){
 const labels={'滚':'Fast roll','进复':'Advance & return','退复':'Retreat & return','勾剔':'Gou–ti','历':'Li','抹挑':'Mo–tiao'};
 function table(keys,cols){
  return '<div class="labTable"><table><thead><tr><th>Gesture</th><th>Groups</th>'+cols.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rhythmInfo.results.map(r=>'<tr><td><b>'+r.gesture+'</b> '+labels[r.gesture]+'</td><td>'+r[keys[0]]+'</td>'+keys.slice(1).map(k=>'<td>'+Number(r[k]).toFixed(2)+'%</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 }
 return sectionTitle('What does the network learn?',labLink())+
 '<p>Probability that one generated rhythm meets a condition. For 滚 the gap between each pair of attacks must be at most ¼ of a quarter note. For the other rows the two durations must match. The two return gestures use separate written signs. These are hypotheses, and a higher probability need not mean a better performance.</p>'+
 '<h3 class="labSub">1　Turn the library off</h3><p>Each model samples notes independently. The position control keeps pitch context, group length, note index and written form. GR adds gesture, technique, finger and ornament. The last column replaces the action features in GR while retaining pitches and note count.</p>'+
 table(['groups','pitch','position','GR','swap'],['Pitch','+ Position','+ Fingering (GR)','GR · swapped'])+
 '<p>For rolls, fingering adds 11.48 percentage points over position alone. All three training runs move in the same direction (+13.49, +12.98, +7.96). The eight groups come from five test works, four from Qi Yan Hui. The small sample limits generalization. Li and gou–ti show no similar gain.</p>'+
 '<h3 class="labSub">2　Hold the candidate library fixed</h3><p>Here every method sees exactly the same gesture-specific candidates. Count-only sampling uses training frequencies. The two networks reweight those counts. We exclude unmatched groups from all three columns.</p>'+
 table(['supported','library_only','library_position','library_GR'],['Counts only','Counts × position','Counts × GR'])+
 '<p>Only six rolls have candidates. On those six, adding fingering to the network gives little extra benefit. The library already encodes the action. Across all eight rolls the full generator reaches <b>81.79%</b>, including two groups that fall back to independent GR draws.</p>'+
 '<details class="labDetails"><summary>Study design and limits</summary><p>Results use the original eight held-out works, averaged over three seeds and then over groups. No individual listening draw enters the tables. The new control was trained with the same split, optimizer and early stopping procedure. The swap control uses up to eight other training gestures of the same length. These substitutions may be musically unusual. The original roll baseline of 70.69% mixes counts with GR fallback. The matched table above excludes that fallback.</p><p>These exploratory checks use the same test works viewed during model development. Fresh works and independent performance judgments are needed for confirmation. In the written scores only one of six retreat-and-return groups is equal. A strong tendency to equalize those durations can be a mismatch.</p></details>';
}
function labHTML(){
 const choices=rhythmInfo.manifest.map(([id])=>'<option value="'+id+'">'+songs[id].en+'　'+songs[id].zh+'</option>').join('');
 return '<section class="lab"><div class="eyebrow">Rhythm lab　/　10 works</div><h1>One gesture, <em>many rhythms</em></h1><p>Choose a work to generate a new timing. Listen to the same pitches in the score and in the model’s rendition.</p>'+
 '<div class="labDesk"><div class="labForm"><label>Work<select id="labWork">'+choices+'</select></label><label>Generator<select id="labMethod"><option value="full">BiLSTM + library</option><option value="gr">BiLSTM · no library</option><option value="position">No fingering · no library</option><option value="prior">Library counts + fallback</option><option value="fixed">No fingering + library</option></select></label><button class="primary" id="labDraw">'+icon('reset')+' Generate again</button></div>'+
 '<div id="labStatus" role="status"></div><div id="labReady" hidden><div class="labPick"><label>Focus on<select id="labGroup"></select></label><button class="lineBtn" id="labCompare">'+icon('wave')+' Compare both</button></div>'+
 '<div id="labTracks"></div><div id="labDetail"></div>'+
 '<div class="labPlay"><select aria-label="Playback range" id="labRange"><option value="group">Gesture</option><option value="bar" selected>Whole bar</option><option value="all">Whole work</option></select><button class="lineBtn" id="labA">'+icon('play')+' Score</button><button class="primary" id="labB">'+icon('play')+' Generated</button><button class="lineBtn" id="labStop">Stop</button><label>Tempo <select id="labTempo"><option>48</option><option selected>72</option><option>96</option><option>120</option></select> bpm</label></div><div id="labNow"></div><input type="range" aria-label="Playback progress" id="labSeek" min="0" max="1000" value="0" disabled>'+
 '<details class="labDetails"><summary>Inspect the selected gesture’s training patterns</summary><div id="labWeights"></div></details></div></div>'+
 '<div class="labFoot"><a class="lineBtn" href="#generation/results">See the controlled comparisons →</a><a class="lineBtn" href="#generation/data">View data split</a><a class="lineBtn" href="#results">Earlier score player</a></div>'+
 '<p class="labFine">The browser samples from precomputed model distributions for eight test and two validation works. The pitch sequence, chord attacks and order stay fixed. Excluded bars retain written timing. Library counts use training pieces only. Groups without candidates fall back to independent draws, including in counts mode. This listening demo does not enforce bar totals or reconstruct expressive slides. Chords sound together and tied segments are rearticulated. One beat here is a quarter note.</p></section>';
}
function mountLab(){
 const el=k=>$('#lab'+k),labels=rhythmInfo.labels;
 let score,prob,meta,focus,draws=[],drawNo=0,request=0,session=0,clock=0,mix,seed,version=0,voices=[],phase=null;
 const pick=(w,u)=>{let x=u*w.reduce((a,b)=>a+b,0);for(let j=0;j<w.length;j++)if((x-=w[j])<0)return j;return w.length-1};
 function weights(unit,model){
  const patterns=rhythmInfo.libs[unit[2]];
  if(!patterns)return [];
  return patterns.map(([count,...ix])=>count*(model==='prior'?1:Math.exp(ix.reduce((sum,k,l)=>sum+Math.log(probAt(unit[4]+l,k,model)),0)/ix.length)));
 }
 function probAt(i,k,model){
  const m=['position','fixed'].includes(model)?0:1;
  return Math.exp(-prob[15*((3*m+seed)*score.size+i)+k]/1000)
 }
 function draw(reset){
  stop();
  if(reset){drawNo++;seed=Math.floor(Math.random()*3);draws=score.a.map(u=>u[3].map(()=>Math.random()))}
  const method=el('Method').value;
  score.out=score.a.map((unit,i)=>{
   let [bar,tag,code,ev,off]=unit,ref=ev.map(a=>a[0]),w=weights(unit,method);
   let a=off<0?ref:code&&!['position','gr'].includes(method)?rhythmInfo.libs[code][pick(w,draws[i][0])].slice(1).map(j=>labels[j]):ev.map((e,l)=>labels[pick(labels.map((x,k)=>probAt(off+l,k,method)),draws[i][l])]);
   return [ref,a]
  });
  const total=score.a.reduce((s,u)=>s+u[3].length,0);
  el('Status').textContent=(score.split==='test'?'Test':'Validation')+' work　·　'+score.size+' of '+total+' onsets sampled　·　'+(total-score.size)+' kept as written　·　Draw '+drawNo+' / seed '+(232+seed);
  show(focus);
 }
 function show(i){
  const unit=score.a[i], [m,k,code,ev,off]=unit,ds=score.out[i],method=el('Method').value;
  const w=weights(unit,method),pats=rhythmInfo.libs[code]||[],active=w.length&&!['position','gr'].includes(method);
  const span=Math.max(...ds.map(a=>a.reduce((n,x)=>n+part(x),0)));
  el('Tracks').innerHTML='<div class="labHead"><strong>'+esc(k||'·')+'</strong><span>Bar '+m+'　·　'+ev.length+' onset'+(ev.length===1?'':'s')+'</span></div>'+ds.map((a,j)=>'<div class="labLane"><b>'+(j?'Generated':'Score')+'</b><div class="labNotes">'+a.map((t,l)=>'<div data-tone="'+j+'-'+l+'" style="width:'+100*part(t)/span+'%"><span>'+(ev[l].slice(1).map(note).join('·')||'–')+'</span><strong>'+t+'</strong></div>').join('')+'</div></div>').join('');
  el('Detail').textContent=(off<0?'Excluded bar · score timing':active?w.length===1?'Only one matching pattern · fixed rhythm':w.length+' training patterns · '+(method==='prior'?'counts only':'weighted draw'):code?'Independent note draws · library off':'No matching pattern used · independent draws')+'　·　'+(ds[0].join()==ds[1].join()?'Same durations as score':'Different durations');
  const sum=w.reduce((x,y)=>x+y,0),cnt=pats.reduce((x,y)=>x+y[0],0);
  el('Weights').innerHTML=w.length?'<p>'+(active?'This draw uses the right column.':'The library is off. The right column shows how these predictions would reweight it.')+'</p><div class="labTable"><table><tr><th>Beats in order</th><th>Seen</th><th>By count</th><th>Weighted</th></tr>'+pats.map(([c,...ix],l)=>'<tr><td>'+ix.map(x=>labels[x]).join('　')+'</td><td>'+c+'</td><td>'+pct(c/cnt)+'</td><td>'+pct(w[l]/sum)+'</td></tr>').join('')+'</table></div>':'<p>No eligible template for this group.</p>';
 }
 async function select(){
  const id=+el('Work').value,r=++request;
  stop();el('Ready').hidden=true;el('Draw').disabled=el('Method').disabled=true;el('Status').textContent='Opening score…';
  try{
   await loadScript('rhythm-'+id+'.js');
   if(r!==request)return;
   meta=songs[id];score=rhythmScores[id];score.split=meta.split;
   const bytes=Uint8Array.from(atob(score.q),v=>v.charCodeAt(0));
   prob=new Uint16Array(bytes.buffer);
   if(prob.length!==score.size*90)throw Error('Missing probabilities');
   focus=score.links.find(l=>score.a[l][1]==='滚'&&rhythmInfo.libs[score.a[l][2]]?.length>1)??score.start;
   el('Group').innerHTML=score.links.map(i=>'<option value="'+i+'">Bar '+score.a[i][0]+'　'+esc(score.a[i][1])+' · '+score.a[i][3].length+' notes　#'+(i+1)+'</option>').join('');
   el('Group').value=focus;el('Ready').hidden=false;drawNo=0;draw(true);el('Draw').disabled=el('Method').disabled=false;
  }catch(e){if(r===request)el('Status').textContent='Could not load this work. Choose another or refresh.'}
 }
 function stop(){
  session++;clearInterval(clock);for(const v of voices){try{v.stop()}catch{}}voices=[];
  if(mix){mix.stop();mix=null}
  phase=null;el('Seek').disabled=true;el('Seek').value=0;el('Now').textContent='';if(score?.out)show(focus)
 }
 function schedule(modes){
  const range=el('Range').value,tempo=60/+el('Tempo').value,events=[];let time=0;
  for(const mode of modes){
   if(events.length)time+=.65;
   score.a.forEach(([bar,k,c,a],i)=>{
    if(range==='group'&&i!==focus||range==='bar'&&bar!==score.a[focus][0])return;
    a.forEach(([d,...p],l)=>{
     const dur=part(score.out[i][mode][l])*tempo;
     events.push({i,l,mode,p,dur,time,bar});time+=dur
    })
   })
  }
  return {events,time,modes}
 }
 async function play(modes,offset=0){
  stop();const sid=session;
  try{
   el('Now').textContent='Preparing guqin samples…';const ctx=soundContext();await prepareSamples();if(sid!==session)return;
   const plan=phase=schedule(modes),{time,events}=plan;
   mix=makeMix();let k=Math.max(0,events.findLastIndex(e=>e.time<=offset*time)),j=k,prev=-1,last=-1;
   const zero=ctx.currentTime+.06-events[k].time;el('Seek').disabled=false;
   function tick(){
    if(sid!==session)return;
    const now=ctx.currentTime-zero;
    if(now>=time+.35){stop();el('Now').textContent='Playback complete';return}
    while(k<events.length&&events[k].time<now+.32){
     const e=events[k++];
     if(e.time<now-.12)continue;
     e.p.forEach((p,x)=>voices.push(pluck(mix.bus,p,false,Math.max(ctx.currentTime,e.time+zero),e.dur,e.i+e.l+x,.69/Math.sqrt(e.p.length))))
    }
    el('Seek').value=Math.min(1000,Math.max(0,now/time*1000));
    while(j+1<events.length&&events[j+1].time<=now)j++;
    if(j!==prev){
     const e=events[j];if(last!==e.i){show(e.i);last=e.i}
     $$('#labTracks .lit').forEach(b=>b.classList.remove('lit'));$('#labTracks [data-tone="'+e.mode+'-'+e.l+'"]')?.classList.add('lit');
     el('Now').textContent=(e.mode?'Generated':'Score')+'　·　Bar '+e.bar+'　·　'+timeLabel(Math.max(0,now))+' / '+timeLabel(time);prev=j
    }
   }
   tick();clock=setInterval(tick,28)
  }catch(e){if(sid===session){stop();el('Now').textContent='Audio unavailable. Reload to retry.'}}
 }
 el('Draw').onclick=()=>draw(true);el('Method').onchange=()=>draw(false);el('Work').onchange=select;
 el('Group').onchange=()=>{focus=+el('Group').value;stop()};
 el('A').onclick=()=>play([0]);el('B').onclick=()=>play([1]);el('Compare').onclick=()=>play([0,1]);el('Stop').onclick=stop;
 el('Seek').onchange=e=>{if(phase)play(phase.modes,+e.target.value/1000)};
 el('Range').onchange=el('Tempo').onchange=stop;
 select();return ()=>{request++;stop()}
}
