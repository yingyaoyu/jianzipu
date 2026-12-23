'use strict';
let archiveReady,archiveState={p:'twg6-0001',id:'G010',lang:'both',list:'page',split:'',role:'',search:'',layer:'truth',volume:'',status:'',limit:0};
const roles=roleNames;
const archStatus=['Manually checked','Visually reviewed','Corroborated','Illegible','Excluded'];
let pageMap,lookup,allRegions,revisionMap;
async function readyArchive(){
  if(!archiveReady)archiveReady=Promise.all(['collection','training','detector','recognition','experiments'].map(k=>loadScript(k+'.js'+(k==='detector'?'?v=seg30':'')))).then(()=>{
    pageMap=new Map();lookup=new Map();allRegions=[];
    for(const p of collection){
      pageMap.set(p.id,p);
      for(const a of p.boxes){
        let r={page:p,code:a[0],id:p.id+'-'+a[0],xy:a.slice(1,5),role:a[5],label:a[6],status:a[7],cat:a[8],fields:a[9]};
        lookup.set(r.id,r);allRegions.push(r)
      }
      p.regions=p.boxes.map(a=>lookup.get(p.id+'-'+a[0]))
    }
    revisionMap=new Map(readings.changes.map(a=>[a[0],a]));
  }).catch(err=>{archiveReady=null;throw err});
  return archiveReady
}
const cropRegion=r=>crop(archivePath(r.page.id),r.page.w,r.page.h,r.xy,r.label||'Image detail');
function locationLink(id,content,cl=''){if(!["twg10-0080","twg11-0018","twg12-0016","twg13-0007","twg14-0015","twg15-0001","twg16-0001","twg17-0001","twg18-0001","twg6-0001","twg6-0004","twg6-0051","twg6-0083","twg7-0008","twg8-0010","twg8-0012","twg9-0012","twg9-0020"].some(p=>id.startsWith(p+'-')))return `<span class="${cl}" title="${id}">${content}</span>`;return `<a class="${cl}" href="#datasets/archive/${id}">${content}</a>`}
function initArchive(id='',layer=''){
  const root=$('#archive');
  const s=archiveState;
  let filtered=[],matches=[],imageZoom=1,notes={},storage=true;
  const init=lookup.get(id)||pageMap.get(id)?.regions[0];
  if(init)Object.assign(s,{p:init.page.id,id:init.code,split:'',volume:'',role:'',search:'',exact:false,status:'',list:'page',layer:layer||'truth',limit:0});
  try{notes=JSON.parse(localStorage.getItem('js-archive-v1')||'{}')}catch{storage=false}
  function currentPage(){return pageMap.get(s.p)}
  const item=()=>lookup.get(s.p+'-'+s.id);
  const optsAny=(label,arr,v)=>option('',label,!v)+opts(arr,v);
  root.innerHTML=`<div class="arcTop">
    <div class="segmented"><button id="byPage" aria-pressed="${s.list==='page'}">Pages</button><button id="byCrop" aria-pressed="${s.list==='crop'}">Crops</button></div>
    <label class="search">${icon('search',17)}<input type="search" id="archiveSearch" placeholder="Page, box ID or label" value="${esc(s.search)}" aria-label="Search scans and labels"></label>
    <select id="split" aria-label="Split">${optsAny('All splits',[['train','Training'],['val','Validation'],['test','Test']],s.split)}</select>
    <select id="vol" aria-label="Volume">${optsAny('All volumes',Array.from({length:13},(_,i)=>[String(i+6),'Vol. '+(i+6)]),s.volume)}</select>
    <select id="role" aria-label="Visual category">${optsAny('All roles',roles.map((a,i)=>[String(i),a]),s.role)}</select>
    <select id="check" aria-label="Review status">${optsAny('All labels',[['revised','Revised labels'],['flag','My flags'],['eval','Validation queries'],...(runs[2]?[['diff','Readers disagree'],['r1miss','R1 errors']]:[]),...archStatus.map((a,i)=>[String(i),a])],s.status)}</select>
    <button class="lineBtn" id="clear">Reset</button></div>
    <div class="arcNav"><span id="found"></span><span class="spacer"></span>${ib('prPage','left','Previous page or set')}<select id="pageId" aria-label="Select score page"></select>${ib('nxPage','right','Next page or set')}</div>
    <div class="archiveLayout"><div id="arcLeft"></div><aside id="arcLabel"></aside></div>`;
  function updateNotes(id,change){
    notes[id]=Object.assign(notes[id]||{},change);
    if(!notes[id].flag&&!notes[id].text)delete notes[id];
    try{localStorage.setItem('js-archive-v1',JSON.stringify(notes))}catch{storage=false}
    $('#saved').textContent=storage?'Saved on this browser':'Session only · export to keep'
  }
  function currentIndex(){return s.list==='page'?matches.findIndex(p=>p.id===s.p):s.limit}
  function filteredPage(){return currentPage().regions.filter(filterRegion)}
  function filterRegion(r){
    const q=s.search.trim().toLowerCase();
    return (!s.split||s.split===r.page.split)&&(!s.volume||+s.volume===r.page.vol)&&(!s.role||+s.role===r.role)&&(!s.status||
      (s.status==='flag'?notes[r.id]?.flag:s.status==='revised'?revisionMap.has(r.id):s.status==='eval'?!!readings.val[r.id]:s.status==='r1miss'?!!readings.val[r.id]&&runs[2].read[r.id]!==r.label:s.status==='diff'?!!readings.val[r.id]&&runs[0].read[r.id]!==runs[2].read[r.id]:+s.status===r.status))&&
      (!q||(s.exact?r.label===q:r.id.toLowerCase().includes(q)||r.label.includes(q)||r.cat.toLowerCase().includes(q)))
  }
  function panel(){
    const r=item(),p=currentPage(),opts=s.list==='page'?filteredPage():filtered;
    if(!r)return;
    const ix=opts.indexOf(r);
    const before=revisionMap.get(r.id);
    const refs=readings.val[r.id]||[];
    $('#arcLabel').innerHTML=`<div class="currentTop">${ib('backCrop','left','Previous region')}<select id="region" aria-label="Choose a region">${(s.list==='page'?opts:filtered.slice(s.limit*24,s.limit*24+24)).map(a=>option(a.id,a.code+' · '+(a.label||archStatus[a.status]),a===r)).join('')}</select>${ib('nextCrop','right','Next region')}</div>
      <div class="glyphTitle">${cropRegion(r)}<div><span class="caption">${roles[r.role]}</span><h3>${s.lang==='en'?r.code:esc(r.label||'—')}</h3><small>${archStatus[r.status]}</small></div></div>
      <div class="segmented langs">${[['both','Both'],['zh','中文'],['en','English']].map(([k,v])=>`<button data-lang="${k}" aria-pressed="${s.lang===k}">${v}</button>`).join('')}</div>
      ${s.lang==='zh'?`<p>${['主减字','小注组','独立数字','段题','其他'][r.role]} · ${esc(r.label)||'无标注'}</p>`:explain(r.label,r.role,r.cat,r.fields)}
      <div class="meta"><span>${splitLabel[p.split]} · Vol. ${p.vol}</span><code>${r.id}</code><code>${r.xy.join(', ')} px</code></div>
      ${before?`<div class="correction"><span>${esc(before[3])}</span><del>${esc(before[1])}</del> <b>${esc(r.label)}</b></div>`:''}
      ${r.label?'<button id="similar" class="textBtn">Find this label across volumes</button>':''}
      ${refs.length?`<div class="runReads"><span>Reference</span><b>${esc(r.label)}</b>${runs.map((m,k)=>`<span>${k===0?'Nearest':k===1?'Known role':m.method+' · epoch '+m.epoch}</span><b class="${m.read[r.id]===r.label?'match':'diff'}">${esc(m.read[r.id]||'No reading')}</b>`).join('')}</div>`:''}
      ${refs.length?`<details open><summary>Training matches · cosine similarity</summary><div class="neighbours">${refs.map(([k,sim])=>{let j=lookup.get(k);if(!j){let [txt,pic]=thumbnails[k];return `<button data-enlarge="${k}" title="${k}"><img src="data:image/png;base64,${pic}" alt="Training crop"><span>${esc(txt)}</span><small>${sim.toFixed(2)}</small></button>`}return `<button data-related="${k}" title="${k}">${cropRegion(j)}<span>${esc(j.label)}</span><small>${sim.toFixed(2)}</small></button>`}).join('')}</div></details>`:''}
      <details class="notes"><summary>Review notes ${notes[r.id]?'· saved':''}</summary><label><input type="checkbox" id="flag" ${notes[r.id]?.flag?'checked':''}> Flag this box</label><textarea id="memo" aria-label="Review note" placeholder="Note a stroke, label or boundary">${esc(notes[r.id]?.text)}</textarea><div id="saved" class="hint">${storage?'Local to this browser':'Session only'}</div><button id="export" class="lineBtn">Export notes</button></details>`;
    $('#arcLabel').scrollTop=0;
    $('#backCrop').disabled=ix<1;$('#nextCrop').disabled=ix===opts.length-1;
    $('#backCrop').onclick=()=>choose(opts[ix-1]);$('#nextCrop').onclick=()=>choose(opts[ix+1]);
    $('#region').onchange=e=>choose(lookup.get(e.target.value));
    $$('#arcLabel [data-lang]').forEach(b=>b.onclick=()=>{s.lang=b.dataset.lang;panel()});
    $$('#arcLabel [data-related]').forEach(b=>b.onclick=()=>initArchive(b.dataset.related));
    $$('[data-enlarge]').forEach(b=>b.onclick=()=>{
      const k=b.dataset.enlarge,[name,pic]=thumbnails[k],dlg=document.createElement('dialog');
      dlg.innerHTML=`<button class="lineBtn">Close</button><img style="padding:20px;max-width:64vw;max-height:60vh;margin:auto" src="data:image/png;base64,${pic}" alt="Training image"><h3>${esc(name)}</h3><code>${k}</code>`;
      document.body.append(dlg);$('button',dlg).onclick=()=>dlg.close();dlg.onclose=()=>dlg.remove();dlg.showModal()
    });
    if($('#similar'))$('#similar').onclick=()=>{
      Object.assign(s,{list:'crop',split:'',role:String(r.role),volume:'',status:'',search:r.label,exact:true,limit:0});
      initArchive()
    };
    $('#memo').oninput=e=>updateNotes(r.id,{text:e.target.value});
    $('#flag').onchange=e=>updateNotes(r.id,{flag:e.target.checked});
    $('#export').onclick=()=>saveFile('jianzipu-notes.json',JSON.stringify({version:'JZ-TWG 1.0.3',notes},null,2))
  }
  function choose(r){
    if(!r)return;
    const same=s.p===r.page.id;
    s.p=r.page.id;s.id=r.code;
    if(s.list==='crop'){s.limit=Math.floor(filtered.indexOf(r)/24);render();return}
    if(!same){imageZoom=1;render();return}
    $$('#arcLeft [data-box]').forEach(b=>b.classList.toggle('active',b.dataset.box===r.id));panel();
    const t=$('#arcLeft .active[data-box]'),viewport=$('.archiveViewport');
    if(t&&viewport&&imageZoom>1){
      const a=t.getBoundingClientRect(),b=viewport.getBoundingClientRect();
      if(a.left<b.left||a.right>b.right||a.top<b.top||a.bottom>b.bottom)viewport.scrollBy({top:a.top-b.top-b.height*.4,left:a.left-b.left-b.width*.45})
    }
  }
  function render(){
    const none=!filtered.length;
    const pageMode=s.list==='page';
    const groups=pageMode?matches.length:Math.ceil(filtered.length/24);
    $('#found').textContent=`${nfmt(matches.length)} pages · ${nfmt(filtered.length)} boxes`;
    $('#pageId').innerHTML=pageMode?matches.map((p,i)=>option(i,p.id,p.id===s.p)).join(''):Array.from({length:groups},(_,i)=>option(i,'Set '+(i+1)+' of '+groups,s.limit===i)).join('');
    $('#prPage').disabled=none||currentIndex()<1;$('#nxPage').disabled=none||currentIndex()===groups-1;$('#pageId').disabled=none;
    if(none){$('#arcLeft').innerHTML='<p class="emptyText">No matching regions. Try another label or reset the filters.</p>';$('#arcLabel').innerHTML='';return}
    const p=currentPage(),models=detector.benchmark;
    const model=models[s.detectorIndex||0],sample=model.examples[p.id];
    const pred=sample?sample.boxes:detector.boxes[p.id];
    const caption=sample?model.name+' · '+model.label:'YOLO26s · Studio';
    if(pageMode){
      const a=pred?s.layer:s.layer==='none'?'none':'truth';
      $('#arcLeft').innerHTML=`${sample?`<div class="modelPick"><select id="testDetector" aria-label="Test detector">${models.map((m,i)=>option(i,m.name+' · '+m.label,m===model)).join('')}</select><span aria-live="polite">Full page · ${sample.tp} found · ${sample.fp} extra · ${sample.fn} missed</span></div>`:''}
        <div class="toolbar"><select id="layer" aria-label="Overlay">${opts([['truth','Reviewed boxes'],...pred?[['both','Review + predictions'],['yolo','Predictions']]:[],['none','Original scan']],a)}</select><span class="spacer"></span>${ib('minus','minus','Zoom out')}<button id="fit">Fit</button>${ib('plus','plus','Zoom in')}</div>
        <div class="archiveViewport"><div id="archivePaper" style="aspect-ratio:${p.w}/${p.h}"><img src="${archivePath(p.id)}" alt="Tianwenge volume ${p.vol}, ${p.id}">
        ${a==='truth'||a==='both'?filteredPage().map(r=>`<button class="hit ${r.id===item().id?'active':''}" data-box="${r.id}" title="${r.code} · ${esc(r.label)}" aria-label="${r.code}" style="${boxStyle(r.xy,p.w,p.h)}"></button>`).join(''):''}
        ${pred&&(a==='both'||a==='yolo')?pred.map(b=>`<span class="predictBox" style="${boxStyle(b,p.w,p.h)}" title="Prediction score ${b[4]}"></span>`).join(''):''}</div></div>
        <div class="legend">${a==='none'?'Original page':a!=='yolo'?'<span>Reviewed</span><span>Selected</span>':''}${pred&&['yolo','both'].includes(a)?`<span class="yolo">${caption} · ${pred.length} boxes</span>`:''}<span class="spacer"></span>${p.w} × ${p.h} px</div>`;
      if(sample)$('#testDetector').onchange=e=>{
        s.detectorIndex=+e.target.value;
        if(!['both','yolo'].includes(s.layer))s.layer='both';
        const view=$('.archiveViewport'),x=view.scrollLeft,y=view.scrollTop;
        render();$('.archiveViewport').scrollTo(x,y);$('#testDetector').focus({preventScroll:true})
      };
      $('#layer').onchange=e=>{s.layer=e.target.value;render()};
      function scale(by){
        if(by!==undefined)imageZoom=by?Math.max(1,Math.min(5,imageZoom+by)):1;
        let el=$('#archivePaper'),v=$('.archiveViewport');
        el.style.width=Math.min(v.clientWidth-10,(v.clientHeight-10)*p.w/p.h)*imageZoom+'px';
        $('#minus').disabled=imageZoom<=1;$('#plus').disabled=imageZoom>=5
      }
      $('#minus').onclick=()=>{scale(-.5);choose(item())};$('#plus').onclick=()=>{scale(.5);choose(item())};$('#fit').onclick=()=>scale(0);
      scale()
    }else{
      $('#arcLeft').innerHTML=`<div class="cropGrid">${filtered.slice(s.limit*24,s.limit*24+24).map(r=>`<button class="${r===item()?'active':''}" data-box="${r.id}">${cropRegion(r)}<span>${esc(r.label)||r.code}</span></button>`).join('')}</div><button id="inContext" class="lineBtn">Show original page</button>`;
      $('#inContext').onclick=()=>initArchive(item().id)
    }
    $('#arcLeft').onclick=e=>{const b=e.target.closest('[data-box]');if(b)choose(lookup.get(b.dataset.box))};
    panel()
  }
  function refresh(){
    filtered=allRegions.filter(filterRegion);
    matches=Array.from(new Set(filtered.map(r=>r.page)));
    let ix=filtered.indexOf(item());
    if(ix===-1&&filtered.length){s.p=filtered[0].page.id;s.id=filtered[0].code;ix=0}
    s.limit=Math.max(0,Math.floor(ix/24));render()
  }
  function navigate(i){
    if(s.list==='page'){
      const p=matches[i];if(!p)return;
      s.p=p.id;s.id=filteredPage()[0].code;imageZoom=1
    }else{
      if(!filtered[i*24])return;
      s.limit=i;s.p=filtered[i*24].page.id;s.id=filtered[i*24].code
    }
    render()
  }
  $('#byPage').onclick=()=>{s.list='page';initArchive()};$('#byCrop').onclick=()=>{s.list='crop';initArchive()};
  for(let [k,name] of [['split','split'],['vol','volume'],['role','role'],['check','status']])$('#'+k).onchange=e=>{s[name]=e.target.value;refresh()};
  $('#archiveSearch').oninput=e=>{s.search=e.target.value;s.exact=false;refresh()};
  $('#prPage').onclick=()=>navigate(currentIndex()-1);$('#nxPage').onclick=()=>navigate(currentIndex()+1);$('#pageId').onchange=e=>navigate(+e.target.value);
  $('#clear').onclick=()=>initArchive('twg6-0001-G010');
  refresh()
}
