'use strict';
function listenLink(label='Compare two phrasings'){
 return '<a class="primary" href="#listen">'+icon('wave')+label+'</a>'
}
function findings(){
 return `<section class="findings" aria-label="Selected experiments">
 <div class="eyebrow">Research results</div><h2>What can a score tell us?</h2>
 <p>Each experiment answers a different question. The listening example uses a reviewed reading. The experiments below measure what the computer can recover on its own or with specified inputs.</p>
 <div class="findGrid">${[
 ['segmentation','Where does each sign begin?','98.74%','AP50 on 205 historical pages','Locate the marks'],
 ['recognition','What do the hands do?','95.21%','Exact readings of 4,276 main glyphs','Examine unfamiliar glyphs'],
 ['generation','Which pitches follow?','60.29%','Reference notes matched in 31 development pieces','Trace the pitch rules'],
 ['generation','How long should a note last?','11.90 → 8.07','Mean gap in pattern frequencies, in percentage points','Compare rhythm models']
 ].map(([route,title,v,cap,go],i)=>`<a href="#${route}/results${i===3?'/timing':''}"><h3>${title}</h3><strong>${v}</strong><span>${cap}</span><b>${go} →</b></a>`).join('')}</div></section>`
}
function readResults(){
 return sectionTitle('Can familiar parts form an unfamiliar glyph?')+
 `<p>R10 searches the training gallery, reads the whole crop and checks components such as finger positions and ordered string pairs. A ranker chooses one complete reading. One wrong digit makes the whole reading incorrect.</p>
 <div class="tableWrap"><table><thead><tr><th>Verified main glyphs</th><th>Images</th><th>R9 first choice</th><th>R10 first choice</th><th>R10 top 5</th></tr></thead><tbody>
 <tr><td>Tianwenge, volumes 17–18</td><td>4,276</td><td>95.16%</td><td><b>95.21%</b></td><td>97.66%</td></tr>
 <tr><td>Unseen combinations in those volumes</td><td>488</td><td>74.59%</td><td>74.39%</td><td>82.99%</td></tr>
 <tr><td>Real-JZ, external test</td><td>2,339</td><td>51.95%</td><td>52.67%</td><td>70.76%</td></tr>
 <tr><td>Unseen combinations in Real-JZ</td><td>153</td><td>24.18%</td><td>24.18%</td><td>30.07%</td></tr>
 </tbody></table></div>
 <p>Unseen means the complete reading was absent from the training labels. Top five asks whether any of five suggestions matches. R10 recovered 27 of 66 readings missing from the earlier candidate lists, yet none ranked first. Simply widening the search found 23 of those 27.</p>
 <p>The tests use pre-cut images. I used volumes 6–14 for training, 15–16 for model selection and ranking, and 17–18 for evaluation. R10 draws on 46,415 main glyphs and 2,257 auxiliary annotations. R9 errors informed the revisions, so this is a follow-up comparison. For Real-JZ I converted prediction spellings before official scoring. The earlier R8-B fallback reached 53.44% there.</p>`
}
function pitchStudy(){
 return sectionTitle('How much pitch can the rules recover?',listenLink('Hear bar 20'))+
 `<p>A slide changes pitch while the previous pluck is still sounding. The rule engine tracks hand position across signs and expands compound gestures into sounds. This experiment uses saved crop readings, known piece boundaries and tuning. It does not use the reviewed reading heard in bar 20.</p>
 <div class="tableWrap"><table><thead><tr><th>31 development pieces</th><th>V4.1</th><th>V4.2</th></tr></thead><tbody>
 <tr><td>Matched notes out of 20,262</td><td>11,948</td><td>12,216</td></tr>
 <tr><td>Pitch agreement including octave</td><td>58.97%</td><td><b>60.29%</b></td></tr>
 <tr><td>F1 including extra predictions</td><td>65.29%</td><td>66.50%</td></tr></tbody></table></div>
 <p>V4.2 carries some hand positions to neighboring strings and expands additional slides and multi-note gestures. It gained 436 matches and lost 168. Agreement rose in 25 pieces, stayed level in three and fell in three.</p>
 <details class="studyNote"><summary>How tuning and missing notes affect this score</summary>
 <p>Both versions used the same 16,417 regions on 153 pages. I aligned pitch sequences with the corrected MusicXML v3 references and divided exact pitches by the number of reference notes. After checking the tuning tables in <i>Yu Ge</i> and <i>Feng Yun Ji Hui</i>, I adjusted the reference registers. This changed V4.2 from 54.59% to 60.29% with identical predictions. The gain attributable to the revised rules under the same scoring convention is 1.32 percentage points.</p>
 <p>A separate check held the region groups fixed and excluded tied continuations and repeat reuse. V4.2 matched entire groups in 8,379 of 12,233 single-note cases (68.50%) and 650 of 2,936 multi-note cases (22.14%). In only 1,077 multi-note groups did the predicted and reference note counts agree.</p></details>`+
 sectionTitle('What changes when I keep a gesture together?')+
 `<section id="timing"><p>I used the same bidirectional LSTM with reference pitches, measure boundaries and gesture groupings. I changed how I drew durations. The figures show the mean absolute difference between generated and printed pattern frequencies in percentage points. Smaller gaps mean closer agreement with print.</p>
 <div class="tableWrap"><table><thead><tr><th>Sampling method</th><th>28 pieces, seven folds</th><th>Original eight test pieces</th></tr></thead><tbody>
 <tr><td>One note at a time</td><td>11.90</td><td>16.58</td></tr><tr><td>Group by note count</td><td>12.15</td><td>13.32</td></tr><tr><td>Group by gesture</td><td><b>8.07</b></td><td>14.75</td></tr></tbody></table></div>
 <p>The 28-piece comparison covers 92 conditions. The eight-piece check covers 66. Grouping by gesture beat independent notes on both, but grouping by note count did better on the eight pieces. These tests measure frequencies. They cannot tell us which performance a musician prefers.</p></section>`
}
function mountListening(){
 const host=$('#main')
 let zh=false
 const clip=new Audio()
 let serial=0
 function reset(){
  ++serial;clip.pause();clip.onended=null
  $$('.listenLane').forEach(el=>{el.classList.remove('sounding');el.style.setProperty('--play','0%')})
  if($('#playing'))$('#playing').textContent=''
 }
 function show(){
  const l=(en,cn)=>zh?cn:en
  const lane=(n,d,labels)=>`<div class="listenRow"><button class="lineBtn" data-choice="${n}">${icon('play')}${n?'B':'A'}　${n?l('Model timing','模型时值'):l('Score timing','参考谱时值')}</button>
   <div id="lane${n}" class="listenLane">${d.map((v,i)=>`<div style="flex:${v}"><b>${['D3','E3','G3','E3'][i]}</b><small>${labels[i]}</small><span>${v===3?'¾':v===2?'½':'¼'}</span></div>`).join('')}</div></div>`
  const labels=zh?['勾','上','挑','下']:['Pluck','Up','Pluck','Down']
  host.innerHTML=`<section id="listening" lang="${zh?'zh-CN':'en'}">
  <div class="listenTop"><span class="eyebrow">Guqin Yin　古琴吟　 /　 ${l('Bar 20','第 20 小节')}</span><button class="lineBtn" id="language">${zh?'English':'中文'}</button></div>
  <h1>${l('Two plucks, four pitches','拨两次弦，听到四个音高')}</h1>
  <p>${l('Listen for the first upward slide. In which version does the left hand reach E3 later? The second pluck lands on beat two in both.','听第一下拨弦之后的上滑。哪一版的左手更晚滑到 E3？两个版本的第二次拨弦都落在第二拍。')}</p>
  <div class="listenCard"><div class="listenActions"><button class="primary" data-choice="2">${icon('wave')}${l('Compare A and B','依次听 A 和 B')}</button><button id="halt" class="lineBtn">${l('Stop','停止')}</button><span role="status" id="playing"></span></div>
  <div class="phrase"><div><b>勾　上</b><span>${l('String 4 · hui 9 to 7.9','四弦 · 九徽到七徽九分')}</span></div><div><b>挑　下</b><span>${l('String 5 · hui 7.6 to 9','五弦 · 七徽六分到九徽')}</span></div></div>
  ${lane(0,[2,2,2,2],labels)}${lane(1,[3,1,2,2],labels)}
  <p class="listenHint">${l('Widths show beats. Green marks a pluck. Peach marks a slide target. In B the first note lasts ¾ of a beat, leaving ¼ for the next pitch.','色块宽度表示拍数。绿色是拨弦，陶红色是滑音落点。B 版第一个音占四分之三拍，给下一个音留下四分之一拍。')}</p></div>
  <h3>${l('When would you start moving your hand?','你会在什么时候开始走手？')}</h3>
  <p>${l('Both excerpts use the same reviewed fingering and sampled guqin. A follows the printed durations. B uses an earlier timing model. The automatic pitch experiment and the newer Rhythm Lab are separate studies.','两段合成试听使用同一套校读指法和古琴采样。A 采用谱面时值，B 使用早期节奏模型。自动推音评测与新版节奏实验室是另外两项实验。')}</p>
  <div class="listenActions"><a class="smallLink" href="#results/0/65">${l('Hear the full passage','听完整乐段')} →</a><a class="smallLink" href="#generation/results">${l('Explore the evidence','查看实验结果')} →</a></div></section>`
  $('#language').onclick=()=>{reset();zh=!zh;show()}
  $('#halt').onclick=reset
  $$('[data-choice]').forEach(b=>b.onclick=async()=>{
   reset()
   const choice=+b.dataset.choice,v=serial
   clip.src=['bar20-a.mp3','bar20-b.mp3','bar20-ab.mp3'][choice]
   const status=$('#playing')
   const frame=()=>{
    if(v!==serial||clip.ended)return
    const t=clip.currentTime
    const n=choice===2?(t<2?0:t<2.45?-1:1):choice
    status.textContent=n<0?'…':l('Playing ','播放中 ')+(n?'B':'A')
    $$('.listenLane').forEach((el,j)=>{el.classList.toggle('sounding',j===n);el.style.setProperty('--play',Math.min(100,Math.max(0,(t-(choice===2&&j?2.45:0))*50))+'%')})
    requestAnimationFrame(frame)
   }
   clip.onended=()=>{if(v===serial){reset();status.textContent=l('Finished','播放完成')}}
   try{await clip.play();frame()}catch(e){if(v===serial)status.textContent=l('Audio unavailable. Please retry.','音频无法加载，请重试。')}
  })
 }
 show()
 return ()=>{reset();clip.removeAttribute('src');clip.load()}
}
