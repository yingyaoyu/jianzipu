'use strict';
const navs=['Overview',...stages,'Datasets'];
$('#nav').innerHTML=navs.map(t=>`<a href="#${t.toLowerCase()}">${t}</a>`).join('');
$('#resultLink').innerHTML=icon('wave')+'Results';
function menu(on){
  $('#menu').innerHTML=icon(on?'close':'menu',23);
  $('#menu').setAttribute('aria-expanded',on);$('#nav').classList.toggle('open',on)
}
menu(false);
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'));
$('header').addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
document.addEventListener('keydown',e=>{if(e.code==='Escape')menu(false)});
$('#skip').onclick=e=>{e.preventDefault();main.focus()};
function showTitle(t){document.title=t+' · Jianzipu Studio'}
function home(){
  return `<div class="intro"><img src="guqin.png" class="landscape" alt="A lacquered guqin above a misty landscape"><div class="introText"><div class="eyebrow">Guqin tablature <span lang="zh">减字谱</span></div>
  <h1>From score to <em>sound</em></h1><p>How much of a performance does the score specify? Hear two plucks and four pitches in <i>Guqin Yin</i>. Listen for the moment the left hand moves.</p><div class="entryLinks">${listenLink()}<a class="smallLink" href="#generation/demo">Rhythm Lab →</a></div></div></div>
  ${pathway()}<section class="demo">${studioHead()}${playerHTML(false)}</section>${findings()}${homeNotes()}`
}
function resultHead(s){
  return `<section class="resultHead">${s.id?'':'<a class="smallLink" href="#listen">Compare the two versions of bar 20 →</a>'}<div class="eyebrow">Performance results</div><h1>${s.en} <span lang="zh">${s.zh}</span></h1><p>Book ${s.book} · ${s.pages} ${s.pages===1?'page':'pages'} · ${nfmt(s.boxes)} regions · ${nfmt(s.events)} events · ${s.id?'Pitch-only CRF with reference pitch input':'Manual reading with rule-based pitch'} · <a href="#segmentation/results">Segmentation results</a></p></section>`
}
const archiveNeeded=(i,t)=>i<=1&&(t==='data'||t==='results');
function installArchive(i,t){
  if(i===1&&t==='data')initRevisions();
  if(i===0&&t==='results'){archiveState.detectorIndex=0;initArchive('twg17-0001','both')}
  else if(i===1&&t==='results')initArchive('twg15-0001-G001');
  else initArchive('twg6-0001-G010')
}
async function drawPage(preserve=false){
  $$('dialog[open]').forEach(d=>d.close());const seq=++generation;disposePage();disposePage=()=>{};stopPreview();
  const parts=location.hash.slice(1).split('/'),k=parts[0]||'overview';
  const i=stages.map(a=>a.toLowerCase()).indexOf(k);
  view=k;const oldScroll=window.scrollY;
  if(!preserve)window.scrollTo(0,0);
  $$('.top a').forEach(a=>a.getAttribute('href')==='#'+k?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const loadMessage=setTimeout(()=>{if(seq===generation)main.innerHTML='<p class="loading">Opening the score collection…</p>'},280);
  try{
    if(k==='listen'){showTitle('Two plucks, four pitches');disposePage=mountListening()}else if(k==='results'||k==='overview'){
      const full=k==='results';
      if(full&&parts[1]!==undefined&&songs[+parts[1]]){current=+parts[1];selected=Math.max(0,Math.min(songs[current].events-1,Math.trunc(+parts[2]||0)))}
      const meta=songs[current],d=await songData(current);if(seq!==generation)return;
      showTitle(full?meta.en+' · Results':'From score to sound');
      main.innerHTML=full?resultHead(meta)+playerHTML(true):home();
      disposePage=mountPlayer(meta,d,full);
      if(!full)$('#hearExample').onclick=()=>audition(hz(60));
      if(full&&location.hash!==resultHref())history.replaceState(null,'',resultHref());
    }else if(i!==-1){
      const tab=i===2&&parts[1]==='demo'?'demo':['data','results'].includes(parts[1])?parts[1]:'model';
      if(archiveNeeded(i,tab))await readyArchive();if(seq!==generation)return;
      const body=tab==='demo'?labHTML():tab==='data'?[segData,recData,musicData,renderData][i]():tab==='results'?[segResults,recResults,generationResults,renderResults][i]():architecture(i);
      showTitle(stages[i]);main.innerHTML=`<article>${chapterHead(i,tab)}${body}${chapterFoot(i,tab)}</article>`;
      if(tab==='demo')disposePage=mountLab();
      if(archiveNeeded(i,tab))installArchive(i,tab);
      if(parts[2]==='timing')$('#timing')?.scrollIntoView();
      if($('#pitchResult'))initPitch();
      if($('#pieceComparison'))initCompare();
      if($('#fixes'))initFixes();
      if($('#samples'))await initSamples();
      $$('audio').forEach(a=>a.onplay=()=>$$('audio').forEach(b=>{if(a!==b)b.pause()}));
    }else if(k==='datasets'){
      const section=['paired','archive','corrections'].includes(parts[1])?parts[1]:'archive';
      showTitle('Datasets');
      if(section!=='paired')await readyArchive();if(seq!==generation)return;
      main.innerHTML=`<article>${pageTitle('Collections','Datasets','Explore selected Tianwenge scans or compare the event transcriptions of 36 modern scores.')}${partNav(k,section,[['archive','Historical scans'],['corrections','Label review'],['paired','Paired scores']])}${section==='paired'?musicData():section==='corrections'?recData():sectionTitle('Tianwenge Qinpu · selected pages')+archiveHTML()}</article>`;
      if(section==='paired')initFixes();
      else{if(section==='corrections')initRevisions();initArchive(parts[2]||'twg6-0001-G010')}
    }else if(k==='sources'){showTitle('Sources');main.innerHTML='<article>'+sourcesHTML()+'</article>'}
    else {location.hash='overview';return}
    if(preserve)window.scrollTo(0,oldScroll);
  }catch(e){console.error(e);if(seq===generation)main.innerHTML=errorView(e)}
  finally{clearTimeout(loadMessage)}
}
window.addEventListener('hashchange',()=>drawPage());
drawPage();
