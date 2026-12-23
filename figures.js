'use strict';
const stages=['Segmentation','Recognition','Generation','Rendering'];
const descriptions=['Locate each glyph','Read the gestures','Infer pitch and rhythm','Play the performance'];
const stageDescription=[
  'Find the main glyphs, side instructions, numerals and headings on a scanned page. Each crop retains its position in the original score.',
  'A single glyph can encode two hands. The reader first searches for similar images, then separates visible components from their musical interpretation.',
  'A fingering gives a pitch once the tuning is known. A second model estimates how long each sound lasts. Compare its timing with the printed edition.',
  'A pluck starts a recorded sound. A slide moves that sound to another pitch. The sampler follows the event timeline and lets sympathetic strings ring.'
];
const symbolArt=i=>`<svg viewBox="0 0 76 62" width="76" height="62" aria-hidden="true" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linejoin="round" stroke-linecap="round">${[
  `<path stroke-width="1" d="M12 4v54M61 4v54M25 4v54M49 4v54" opacity=".36"/><g class="inktext"><text x="18" y="18">吟</text><text x="18" y="33">入</text><text x="18" y="47">九</text><text x="55" y="17">泛</text><text x="55" y="32">起</text><text x="55" y="48">三</text><text x="37" y="21" font-size="18">散</text><text x="37" y="44" font-size="19">勾</text></g><g stroke="var(--red)" stroke-width="1.5"><path d="M27 6h20v20H27zM27 29h20v20H27zM49 5h13v31H49zM11 20h14v31H11z"/></g>`,
  `<path d="M38 20v9m-24 8v-8h48v8m-24-8v8"/><g stroke="var(--red)"><rect x="27" y="1" width="22" height="20" rx="2"/><rect x="4" y="37" width="20" height="19" rx="2"/><rect x="28" y="37" width="20" height="19" rx="2"/><rect x="52" y="37" width="20" height="19" rx="2"/></g><g class="inktext" style="font-size:14px"><text x="38" y="16">字</text><text x="14" y="51">散</text><text x="38" y="51">勾</text><text x="62" y="51">二</text></g>`,
  `<g opacity=".4" stroke-width=".9">${[16,23,30,37,44].map(y=>`<path d="M4 ${y}h68"/>`).join('')}</g><path d="M17 43V17l20-5v24M17 21l20-5M60 29V5" stroke-width="2"/><path d="M17 18l20-5" stroke-width="4"/><g fill="currentColor"><ellipse transform="rotate(-18 13 44)" cx="13" cy="44" rx="4.7" ry="3.1"/><ellipse transform="rotate(-18 33 37)" cx="33" cy="37" rx="4.7" ry="3.1"/></g><g fill="var(--red)" stroke="var(--red)"><ellipse cx="56" cy="30" rx="4.8" ry="3.3" transform="rotate(-18 56 30)"/><path stroke-width="2.4" d="M60 29V5q1 7 8 8"/></g>`,
  Array.from({length:32},(_,j)=>{const v=1+Math.abs(Math.sin(j*1.83)*Math.sin(j*.38))*Math.exp(-(((j-15)/12)**2))*27;return `<path stroke="${j>11&&j<21?'var(--red)':'currentColor'}" d="M${3+j*2.25} ${31-v}v${2*v}"/>`}).join('')
][i]}</svg>`;
function pathway(){
  return `<div class="pathway" aria-label="Four stages of the experiment">${stages.map((s,i)=>`<a href="#${s.toLowerCase()}"><div class="symbol">${symbolArt(i)}</div><div><h3>${s}</h3><span>${descriptions[i]}</span></div></a>`).join('')}</div>`
}
const line=(d,cl='wire',arrow=true)=>`<path d="${d}" class="${cl}" ${arrow?'marker-end="url(#tip)"':''}/>`;
const txt=(x,y,t,cl='')=>`<text x="${x}" y="${y}" class="${cl}">${t}</text>`;
function node(x,y,w,name,details='',skin=''){
  const h=details?64:44;
  return `<g class="unit ${skin}"><rect x="${x}" y="${y-h/2}" width="${w}" height="${h}" rx="6"/>${txt(x+w/2,y+(details?-4:5),name)}${details?txt(x+w/2,y+16,details,'desc'):''}</g>`
}
const flow=(w,h,content,alt)=>`<div class="flow" tabindex="0"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}" style="min-width:${w*.84}px"><defs><marker id="tip" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3 0 6Z" fill="#858a80"/></marker></defs>${content}</svg></div>`;
const tag=(x,y,t)=>txt(x,y,t,'ftag');
const audioShape=(x,y)=>Array.from({length:42},(_,j)=>{
  let h=2+Math.abs(Math.sin(j*5.67))*Math.exp(-j/17)*39;
  return `<path d="M${x+j*2.6} ${y-h}v${2*h}" stroke="var(--red)" stroke-width="1.6"/>`
}).join('');
function yoloFigure(){
  let a=tag(76,26,'INPUT')+tag(298,26,'BACKBONE')+tag(614,26,'FEATURE FUSION')+tag(887,26,'DETECTION')+tag(1064,26,'OUTPUT');
  a+=`<image x="16" y="80" height="177" width="120" href="twg6-0004.jpg" preserveAspectRatio="xMidYMid meet"/>`+txt(76,279,'1,024 px','desc');
  a+=node(174,161,109,'Stem','Conv × 2')+line('M137 161H172')+line('M283 161H301V79H320');
  for(let j=0;j<3;j++){
    let y=79+j*86;
    a+=node(322,y,143,['P3 · stride 8','P4 · stride 16','P5 · stride 32'][j],['Conv + C3k2','Conv + C3k2','SPPF + C2PSA'][j],'sage');
    if(j<2)a+=line(`M393 ${y+32}v20`);
  }
  a+=line('M465 79H526')+line('M465 165H526')+line('M465 251H720')+line('M489 251V165H526')+line('M601 133V113');
  a+=node(528,79,146,'Join P3','Upsample + C3k2','wheat')+node(528,165,146,'Join P4','Upsample + C3k2','wheat');
  a+=line('M674 79H827')+line('M706 79V165H720')+line('M674 165H720')+line('M803 165H827')+line('M763 197V217')+line('M803 251H827');
  a+=node(722,165,80,'Fuse','↓ 2×','wheat')+node(722,251,80,'Fuse','↓ 2×','wheat');
  for(let j=0;j<3;j++){
    let y=79+j*86;
    a+=node(829,y,126,'Head '+(j+3),['128 × 128','64 × 64','32 × 32'][j],'rose')+line(`M955 ${y}H978V165H996`)
  }
  a+=node(998,165,132,'One class','symbol','dark')+line('M1064 197V219')+node(998,243,132,'NMS · 0.65');
  return flow(1146,302,a,'A page enters a YOLO26s stem and three resolution levels. Two upsampling joins and two downsampling joins feed detection heads at strides 8, 16 and 32.')
}
function recognitionFigure(){
  let a=tag(84,26,'CROP')+tag(292,26,'ENCODER')+tag(566,26,'EVIDENCE')+tag(850,26,'DECISION')+tag(1050,26,'OUTPUT');
  a+=`<image x="22" y="75" width="125" height="125" href="example.png"/>`+txt(84,224,'Image only','desc');
  a+=line('M150 137H173V86H202')+node(204,86,181,'Ink descriptor','32 × 32 · fixed','sage')+line('M385 86H428')+node(430,86,157,'Cosine search','39,392 crops','sage')+line('M587 86H621')+node(623,86,129,'Top five','Labels + scores','sage')+line('M752 86H786')+node(788,86,144,'Pixel match?','Checked, unique','dark');
  a+=line('M932 86H985')+node(987,86,141,'Reuse label','Exact match','sage')+line('M859 118V179');
  a+=line('M174 137V213H202','wire dashed')+node(204,213,181,'ResNet-18','Strides 8 and 16','wheat')+line('M385 213H428','wire dashed')+node(430,213,157,'2D features','Role + 5 queries','wheat')+line('M587 213H621','wire dashed')+node(623,213,129,'Transformer','2 layers · 4 heads','wheat')+line('M752 213H786','wire dashed')+node(788,213,144,'Review gate','Digits + margins','rose')+line('M932 213H985')+node(987,213,141,'Proposal','Human review');
  a+=txt(478,277,'Visual model · independent decoding in R1','desc');
  return flow(1146,298,a,'Training-gallery search and an experimental ResNet-18 and Transformer recognition branch.')
}
function generationFigure(){
  let a=tag(293,26,'PITCH RULES')+tag(811,26,'DURATION ESTIMATION');
  a+=node(15,90,148,'Reading','String + hui','sage')+line('M163 90H197')+node(199,90,176,'Tuning × ratio','Open, stopped, harmonic','sage')+line('M375 90H405')+node(407,90,137,'Pitch','Hz + cents','dark');
  a+=line('M544 90H590')+node(592,90,174,'Bar features','Motion + harmonics','wheat')+line('M766 90H803')+node(805,90,150,'Rank patterns','2 beats per bar','rose')+line('M955 90H985')+node(987,90,143,'Guqin Yin','93 onsets','dark');
  a+=node(199,207,176,'Paired edition','Corrected MusicXML')+line('M375 207H405')+node(407,207,137,'Pitch classes','Rest token','sage');
  a+=line('M544 207H590')+node(592,207,174,'Adjacent pitches','Bar boundaries','wheat')+line('M766 207H803')+node(805,207,150,'Linear CRF','Viterbi decoding','rose')+line('M955 207H985')+node(987,207,143,'35 scores','Duration labels','dark');
  a+=txt(90,211,'Reference input','desc');
  return flow(1146,265,a,'Guqin Yin takes a rule-derived pitch into a two-beat pattern model. The remaining works use the pitch-only CRF with paired score pitches.')
}
function renderFigure(){
  let a=tag(84,26,'EVENTS')+tag(345,26,'VOICE')+tag(609,26,'EXPRESSION')+tag(861,26,'ACOUSTICS')+tag(1050,26,'AUDIO');
  a+=node(19,140,145,'Event clock','Beat + frequency','dark')+line('M164 140H211V84H251')+line('M211 140V198H251');
  a+=node(253,84,178,'New pluck','Sample + transpose','sage')+node(253,198,178,'Slide target','Reuse pluck ID','sage');
  a+=line('M431 84H502')+line('M431 198H502')+node(504,84,193,'Shape the attack','Gain + damping','wheat')+node(504,198,193,'Glide and vibrato','Touch noise','wheat');
  a+=line('M697 84H740V140H778')+line('M697 198H740V140H778')+node(780,140,170,'Body and strings','Room reflections','rose')+line('M950 140H981')+audioShape(997,140);
  return flow(1146,264,a,'V5 schedules plucked voices and linked slides, adds articulation and resonance and mixes stereo audio.')
}
function historyChart(history,key,best){
  const val=history.map(key),top=Math.max(...val),bottom=Math.min(...val);
  const low=Math.floor(bottom*100)/100-.01,high=Math.ceil(top*100)/100+.01;
  const x=i=>66+870*i/(val.length-1),y=v=>200-165*(v-low)/(high-low);
  const path=val.map((v,i)=>`${i?'L':'M'}${x(i)} ${y(v)}`).join(' ');
  let a='';
  for(let i=0;i<=4;i++){
    let v=low+(high-low)*i/4;
    a+=line(`M66 ${y(v)}H936`,'gridline',false)+txt(32,y(v)+4,v.toFixed(3),'desc')
  }
  a+=`<path d="${path}L936 200H66Z" fill="#ab3825" opacity=".055"/><path d="${path}" stroke="var(--red)" stroke-width="2.3" fill="none"/>`;
  val.forEach((v,i)=>{a+=`<circle cx="${x(i)}" cy="${y(v)}" r="${i+1===best?5:3}" fill="var(--red)"><title>Epoch ${i+1} · ${v.toFixed(5)}</title></circle>`;
    if(i===0||(i+1)%(val.length>15?3:1)===0||i===val.length-1)a+=txt(x(i),225,i+1,'desc')
  });
  a+=txt(504,248,'Epoch','desc');
  return flow(975,257,a,'Validation metric per epoch. The chosen epoch is marked with a larger dot.')
}
