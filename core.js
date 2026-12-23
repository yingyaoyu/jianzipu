'use strict';
const $=(q,root=document)=>root.querySelector(q), $$=(q,root=document)=>Array.from(root.querySelectorAll(q));
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const nfmt=x=>Number(x).toLocaleString('en-US'), pct=(x,d=1)=>(100*x).toFixed(d)+'%';
const part=v=>{let [n,d=1]=String(v).split('/');return +n/d};
const note=m=>m==null?'Rest':['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][Math.round(m)%12]+(Math.floor(Math.round(m)/12)-1);
const hz=m=>440*2**((m-69)/12);
const pad=n=>String(n).padStart(2,'0');
const timeLabel=t=>Math.floor(t/60)+':'+pad(Math.floor(t%60));
const main=$('#main'),songs=catalog.songs;
const icons={
  play:'<path d="M7 4.8a1 1 0 0 1 1.5-.87l11.6 7.2a1 1 0 0 1 0 1.74l-11.6 7.2A1 1 0 0 1 7 19.2Z" stroke="none" fill="currentColor"/>',
  pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  prev:'<path d="M5 5v14M19 5 8 12l11 7z" fill="currentColor"/>',
  next:'<path d="M19 5v14M5 5l11 7-11 7z" fill="currentColor"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>', close:'<path d="M5 5l14 14M19 5 5 19"/>',
  left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
  wave:'<path d="M2 10v4M6 6v12M10 3v18M14 8v8M18 5v14M22 10v4"/>',
  book:'<path d="M12 5Q7 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 0v15"/>',
  boxes:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  expand:'<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',
  flag:'<path d="M5 21V3q4-2 8 0t7 0v10q-4 2-7 0t-8 0"/>',
  note:'<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="16" rx="3" ry="2.5"/>',
  speaker:'<path d="M10 5 5.5 9H2v6h3.5l4.5 4zM15 8q4 4 0 8M18 4q8 8 0 16"/>',
  reset:'<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  cursor:'<circle cx="12" cy="12" r="7"/><path d="M12 2v6m0 8v6M2 12h6m8 0h6"/>',
  search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
  table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18m-18 5h18M10 4v16"/>'
};
const icon=(name,size=18)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const ib=(id,i,t,cl='')=>`<button class="ico ${cl}" id="${id}" title="${esc(t)}" aria-label="${esc(t)}">${icon(i)}</button>`;
const option=(v,t,checked=false)=>`<option value="${esc(v)}" ${checked?'selected':''}>${esc(t)}</option>`;
const opts=(a,v)=>a.map(([k,s])=>option(k,s,k===v)).join('');
const boxStyle=(b,w,h,top=0)=>`left:${100*b[0]/w}%;top:${100*(b[1]-top)/h}%;width:${100*(b[2]-b[0])/w}%;height:${100*(b[3]-b[1])/h}%`;
function crop(path,w,h,[l,t,r,b],alt='Glyph crop'){
  let d=Math.max(r-l,b-t);
  return `<span class="crop"><img alt="${esc(alt)}" src="${path}" style="width:${100*w/d}%;left:${100*((d-r+l)/2-l)/d}%;top:${100*((d-b+t)/2-t)/d}%;clip-path:inset(${100*t/h}% ${100*(1-r/w)}% ${100*(1-b/h)}% ${100*l/w}%)"></span>`
}
const scorePath=p=>'scores/'+p+'.png',archivePath=p=>''+p+'.jpg';
const loaded=new Map();
function loadScript(path){
  if(!loaded.has(path))loaded.set(path,new Promise((resolve,reject)=>{
    let s=document.createElement('script');s.onload=resolve;s.onerror=()=>{loaded.delete(path);reject(Error('Could not open '+path))};s.src=path;document.head.append(s);
  }));
  return loaded.get(path)
}
async function songData(sid){if(!pieces[sid])await loadScript('song'+sid+'.js');return pieces[sid]}
let current=0,selected=0,mode=0,view='overview',disposePage=()=>{},generation=0;
const songSelect=(sid,id='song')=>`<select id="${id}" aria-label="Select score">${songs.map(s=>option(s.id,s.en+'  ·  '+s.zh,s.id===sid)).join('')}</select>`;
function saveFile(name,s,type='application/json'){
  const href=URL.createObjectURL(new Blob([s],{type}));
  const a=document.createElement('a');a.href=href;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(href),10000);
}
function tallCrop(path,w,h,[l,t,r,b]){
  return `<span class="tallCrop" style="aspect-ratio:${r-l}/${b-t}"><img alt="Detail of a vibrato annotation" src="${path}" style="width:${100*w/(r-l)}%;left:${-100*l/(r-l)}%;top:${-100*t/(b-t)}%"></span>`
}
const hands={勾:'Gou · middle in',挑:'Tiao · index out',抹:'Mo · index in',擘:'Bo · thumb in',托:'Tuo · thumb out',打:'Da · ring in',摘:'Zhai · ring out',踢:'Ti · middle out',撮:'Cuo · two strings',拨弦:'Pluck',承接:'Carry over',抹挑:'Mo and tiao',上:'Slide up',下:'Slide down',带起:'Pull off',掐起:'Left-hand pluck',进复:'Advance and return',退复:'Retreat and return',吟:'Yin · vibrato',注:'Descending approach',撞:'Quick excursion',上吟:'Slide up, vibrato',下吟:'Slide down, vibrato',退复吟:'Return, vibrato',绰:'Rising approach',猱:'Wide vibrato',泛起:'Begin harmonics',泛止:'End harmonics',应合:'Match the sounding note',合:'Play together',逗:'Brief inflection',缓:'Slowly',急:'Quickly',少息:'Short pause',不动:'Hold position',至:'Continue to',泛:'Harmonic',散:'Open string',罨:'Hammer on',拂:'Sweep',滚:'Sweep',历:'Successive plucks',轮:'Successive fingers',泼:'Brush',剌:'Reverse brush',锁:'Repeated plucks',掐撮:'Left-hand pinch',掐:'Pinch',蠲:'Quick paired plucks'};
Object.assign(hands,{勾踢:'Gou and ti',就:'Retain position',外:'Beyond hui 13',跪:'Bent ring finger',泼剌:'Brush and reverse',上:'Slide up',进:'Advance',退:'Retreat',复:'Return',双:'Twice',三声:'Three sounds',声:'Sounds',圆:'Alternating strokes',长:'Prolong',换:'Change finger',弹:'Pluck',急:'Quickly',拂:'Index sweep',滚:'Ring finger sweep',按:'Stopped tone',轻:'Lightly',短:'Short',慢:'Slowly',再作:'Repeat',少息:'Pause briefly',放:'Release',开:'Separate',入:'Enter',唤:'Short excursion · tentative',叶:'Possible paired sounds',抓起:'Thumb pull-off to open string',浒:'Pause and rise · tentative',省:'Brief pause',分开:'Move between strokes and return',缓猱:'Slow wide vibrato',急撞:'Rapid excursion',退吟:'Retreat with vibrato',打圆:'Alternate two notes',浒上:'Pause and slide up',长吟:'Sustained vibrato',长猱:'Sustained wide vibrato',退撞:'Retreat and return quickly',少上:'Small upward slide',吟省:'Vibrato and pause',进猱:'Advance with vibrato',分开吟:'Separate the strokes with vibrato',退游吟:'Retreat with moving vibrato',吟上:'Vibrato and slide up',猱上:'Wide vibrato and slide up',留:'Hold',逗下:'Ornament and slide down',分开撞:'Separate the strokes with an excursion',一撞:'One quick excursion',大慢:'Very slowly',缓急收音:'Vary the tempo towards the close',急连:'Connect quickly'});
const fingers={大:'Thumb',名:'Ring finger',中:'Middle finger',食:'Index finger',跪:'Bent ring finger'};
const numbers=['〇','一','二','三','四','五','六','七','八','九','十','十一','十二','十三'];
const cnNumber=t=>numbers.includes(t)?numbers.indexOf(t):Array.from(t).map(k=>numbers.includes(k)?numbers.indexOf(k):k==='半'?'½':k).join(' · ');
const roleNames=['Main glyph','Side annotation','Numeral','Section title','Other mark'];
function components(text,fields){
  if(fields)return [['Left hand',fingers[fields.finger]],['Position',fields.position_raw&&(fields.position_raw==='外'?hands.外:'Hui '+cnNumber(fields.position_raw))],['Tone',hands[fields.tone]],['Right hand',hands[fields.pluck]||fields.pluck],['String',fields.string_raw&&cnNumber(fields.string_raw)]].filter(d=>d[1]);
  let result=[],s=text||'';
  if(fingers[s[0]]){result.push(['Left hand',fingers[s[0]]]);s=s.slice(1)}
  const tokens=s.match(/泛起|泛止|勾踢|泼剌|少息|再作|掐起|带起|掐撮|抹挑|进复|退复|[一二三四五六七八九十半]+|./gu)||[];
  for(const [i,k] of tokens.entries()){
    if(/^[一二三四五六七八九十半]+$/.test(k)){
      const string=i===tokens.length-1&&k.length===1&&numbers.indexOf(k)>0&&numbers.indexOf(k)<=7&&/[勾挑抹擘托打摘踢历带撮罨拂滚]/.test(s);
      result.push([string?'String':i===0&&fingers[text[0]]?'Hui marks':i>0&&tokens[i-1]==='历'?'Strings':'Numerals',cnNumber(k)])
    }else result.push([hands[k]?'Action':'Component',hands[k]||fingers[k]||k+' · unresolved'])
  }
  return result;
}
function tree(label,children){
  return `<div class="tree"><strong>${esc(label)}</strong>${children.map(([k,v])=>`<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>`
}
function englishMark(t,role,cat){
  if(role===2)return 'Numeral sequence · '+cnNumber(t);
  if(role===1&&t==='勾')return 'Hook-shaped side mark · possible repeat cue';
  if(role===3){
    const number=t.match(/^(凡)?([一二三四五六七八九十]+)段$/);
    if(number){
      const num=number[2].startsWith('十')&&number[2].length>1?10+numbers.indexOf(number[2][1]):cnNumber(number[2]);
      return number[1]?num+' sections':'Section '+num
    }
    return ({'终':'End','曲終':'End of the piece','此段':'This section','歌聲':'Singing voice','另起慢收':'Resume and slow to a close','轉':'Transition','商音':'Shang pitch','羽調':'Yu mode','變宮':'Bian gong','尾結':'Coda','缓慢结尾':'Slow ending','一氣連貫':'In one continuous phrase','一氣連絡':'Join in a single breath','前平後昂':'Begin level and rise at the end','轉腔':'Change of melody','入奏復作':'Resume and repeat','入奏':'Enter the passage','關雎':'Guan Ju','陽回大地':'Spring returns to the earth','日暖風和':'Warm sun and gentle breeze','春風舞雩':'Spring wind at the rain altar','花飛':'Petals in flight','終':'End','尾音':'Closing notes','宮調':'Gong mode','宮音':'Gong pitch','陽春':'Spring Sunshine'})[t]||'Section heading · text outside the tablature'
  }
  const gloss=hands[t]||({'分开':'Separate the gestures','如一':'As a single sound','省':'Abbreviated instruction','急吟':'Rapid vibrato','急猱':'Rapid wide vibrato','缓吟':'Slow vibrato','大猱':'Broad vibrato','双吟':'Double vibrato','二吟':'Vibrato twice','双撞':'Two quick excursions','复':'Return','同':'Repeat the preceding gesture','一上':'Slide up once','二上':'Slide up twice','上半':'Slide up half a position','下半':'Slide down half a position','应':'Respond','吟上':'Vibrato, then slide up','退猱':'Retreat with vibrato','打圆':'Alternating strokes','半':'Half','起':'Lift','游吟':'Moving vibrato'})[t];
  if(gloss)return gloss;
  const target=t.match(/^([上下])([一二三四五六七八九十半]+)$/);
  if(target)return 'Slide '+(target[1]==='上'?'up':'down')+' · position marks '+cnNumber(target[2]);
  if(/^[一二三四五六七八九十]+$/.test(t))return 'Numeral · '+cnNumber(t);
  const parts=t.match(/泛起|泛止|带起|进复|退复|游吟|打圆|分开|少息|再作|[一二三四五六七八九十半]+|./gu)||[];
  if(parts.length>1&&parts.every(k=>hands[k]||/^[一二三四五六七八九十半]+$/.test(k)))return parts.map(k=>hands[k]||cnNumber(k)).join(' · ');
  return cat||roleNames[role]
}
function explain(t,role,cat='',fields=null){
  if(!t)return '<p>No training label for this region.</p>';
  if(role===0)return tree('Jianzi',components(t,fields));
  return `<p class="gloss">${esc(englishMark(t,role,cat))}${role===1&&cat&&hands[t]?' · '+esc(cat):''}</p>`
}
function readingOf(e){
  if(!e.rule)return '';
  let [s,h,t]=e.rule;
  return ({open:'散',pressed:'按',harmonic:'泛'})[t]+' '+[e.action,e.left].filter(Boolean).join('')+' '+numbers[s]+'弦'+(h?' '+h+'徽':'')
}
const ruleRows=e=>e.rule?[['String',e.rule[0]],['Position',e.rule[1]?'Hui '+e.rule[1]:'Open'],['Tone',e.rule[2]],['Action',hands[e.action]||hands[e.left]||e.action||'Slide']]:[];
const translations={'主减字':0,'小注组':1,'独立数字':2,'段题':3,'其他':4};
const splitLabel={train:'Training',val:'Validation',validation:'Validation',test:'Test'};
const errorView=e=>`<div class="warning"><h2>Could not load this view</h2><p>${esc(e.message)}. Reload the page and check your connection.</p><a href="#overview">Overview</a></div>`;
