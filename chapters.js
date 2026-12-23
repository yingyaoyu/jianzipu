'use strict';
const metrics=items=>`<div class="metrics">${items.map(([a,b])=>`<div><strong>${a}</strong><span>${b}</span></div>`).join('')}</div>`;
function pageTitle(k,t,desc){return `<div class="pageTitle"><div class="eyebrow">${k}</div><h1>${t}</h1><p>${desc}</p></div>`}
function partNav(base,section,arr){
 return `<nav class="subnav" aria-label="Sections">${arr.map(([k,v])=>`<a href="#${base}/${k}" ${section===k?'aria-current="page"':''}>${v}</a>`).join('')}</nav>`
}
function sectionTitle(t,link=''){return `<div class="sectionTitle"><h2>${t}</h2>${link}</div>`}
function explanation(rows){return `<div class="explanation">${rows.map(([a,b])=>`<div><h3>${a}</h3><p>${b}</p></div>`).join('')}</div>`}
function fig(title,desc,body){return `<figure class="panel"><h3>${title}</h3><p>${desc}</p>${body}</figure>`}
function chapterHead(i,tab){
 const title=stages[i],base=title.toLowerCase();
 const tabs=[['model','Architecture'],['data','Dataset & review'],['results','Results']];
 if(i===2)tabs.unshift(['demo','Rhythm lab']);
 return (tab==='demo'?'':pageTitle('Research pipeline · '+(i+1)+' of 4',title,stageDescription[i]))+partNav(base,tab,tabs)
}
function chapterFoot(i,tab){
 const links=[['data','Explore dataset'],['results','Inspect results'],['model','View architecture']].filter(([x])=>x!==tab);
 return `<div class="nextChapter"><div>${links.map(([k,v])=>`<a href="#${stages[i].toLowerCase()}/${k}">${v}</a>`).join('')}</div><a class="lineBtn" href="#${i<3?stages[i+1].toLowerCase():'results'}">${i<3?'Next · '+stages[i+1]:'Open score results'}</a></div>`
}
function architecture(i){
 return [
 ()=>fig('YOLO26s · full-page detection','The network searches at three scales. Feature maps from early layers help preserve small side marks alongside much larger glyphs.',yoloFigure())+
 explanation([['Prepare the page','Scale the longer side to 1,024 pixels, preserve the aspect ratio and pad to a square. The input keeps the original column layout.'],['Combine scales','The C3k2 blocks extract local features. Spatial pyramid pooling and attention provide wider context. Upsampling and concatenation join features from different depths.'],['Return to the scan','The one-to-one head returns 21,504 candidates before filtering. Map the corners back to original pixels, suppress overlaps at 0.65 IoU and keep up to 300 regions.']])+
 fig('From COCO weights to guqin tablature','We fine-tuned the 9.95-million-parameter <a href="https://arxiv.org/abs/2606.03748">YOLO26s</a> for 30 epochs. The <a href="https://github.com/ultralytics/ultralytics/blob/main/ultralytics/cfg/models/26/yolo26.yaml">three detection heads</a> share one target class. We read raw predictions from the one-to-one branch and apply our own non-maximum suppression to compare all detectors consistently.',
 '<p>We used AdamW with a starting learning rate of 0.001, batches of two pages, two warm-up epochs and cosine decay. Epoch 27 had the highest validation mAP. A confidence cutoff of 0.27 maximized validation F1 at IoU 0.50.</p><a href="#segmentation/results" class="smallLink">Compare ten detectors on 205 test pages →</a>'),
 ()=>sectionTitle('R10 candidate ranking')+'<p>R10 combines whole-glyph readings, image retrieval and structured candidates. Two ordered string slots distinguish the strings in a pair. Auxiliary text examples expand the character vocabulary. A ranker trained on the validation volumes chooses the first reading. <a href="#recognition/results">See the final comparison</a>.</p>'+fig('Earlier retrieval and visual decoding','The solid upper route runs on the frozen training gallery. The lower route shows the visual decoder. The R1 experiment measures that decoder on its own, with retrieval disabled.',recognitionFigure())+
 explanation([['Image search','Threshold the ink, trim the outer 1% of its mass on each side and blur a 32 × 32 thumbnail. Center and normalize its 1,024 values. The five closest training examples are ranked by cosine similarity.'],['Visual model','ResNet-18 produces two spatial scales. A 256-dimensional embedding supports learned retrieval. Five local queries inspect tone, finger, position, pluck and string. The Transformer decodes up to 48 steps.'],['What the tree means','The model maps Chinese characters to token IDs and then to learned embeddings. The English tree displays the parsed fields. Later experiments add field supervision and a contrastive loss.']])+
 fig('When can a reading be reused?','The early reader accepts an identical pixel match with a checked, unambiguous label. On new scans the top image is only a candidate. R1 trains on character sequences and roles with loss weights of 1 and 0.2. Its visual proposals are shown separately, pending calibration.',''),
 ()=>labIntro()+fig('Earlier experiments · two timing paths','The first path uses hand-read fingerings. The second isolates rhythm prediction by supplying pitches from the paired edition.',generationFigure())+
 explanation([['Calculate pitch','For an open string use its tuned frequency. Pressing at a position with vibrating fraction L gives f₀ / L. At a harmonic node p/q in lowest terms, use q × f₀. Fractional hui interpolate between markers.'],['Rank bar patterns','For Guqin Yin, group simultaneous notes. For the known number of onsets, rank two-beat patterns using smoothed statistics of pitch classes, intervals, direction and harmonics. Accumulate the winning durations.'],['Predict duration labels','For other scores, a linear-chain conditional random field (CRF) scores pitch classes, neighbours, adjacent pairs and boundary tokens. Viterbi decoding chooses a duration sequence per bar. It may change the total length.']])+pitchLab(),
 ()=>fig('V5 · from event to resonance','A performance event carries a source glyph, target frequency, start beat, duration and pluck identity. Simultaneous trajectories can share a beat.',renderFigure())+
 explanation([['Clock and attacks','Map beats to seconds at a fixed tempo or interpolate between timing anchors. Choose a recorded note near the target, rotate between takes, then transpose to the desired frequency.'],['One sound, several targets','A slide keeps the original pluck ID. Move the pitch along its trajectory, add vibrato and scale contact noise with movement. Damp the sound when the same string is stopped again.'],['Space and decay','Short resonances suggest the wooden body. Quiet harmonics of the seven open strings add sympathetic vibration. Frequency-dependent reflections darken the tail before stereo level matching.']])+
 fig('What plays in the explorer','Guqin Yin uses two offline V5 renders. The other 35 pieces use the same project’s sample bank in Web Audio, with pitch shifting, alternating takes, note envelopes, a room response and compression. By default they retain the reference pitches. Select Play available rule pitches to audition the chosen reader’s estimates. Missing estimates fall back to the score. This version has no inferred slides for these 35 works.','')
 ][i]()
}
function pitchLab(){
 return `<div class="panel lab"><div><h3>Hear the pitch rule</h3><p>Change a string, technique or hui marker under standard tuning. The red dot marks the contact point.</p>
 <div class="controls"><select aria-label="String" id="string">${[1,2,3,4,5,6,7].map(k=>option(k,'String '+k,k===7)).join('')}</select><select id="tone" aria-label="Technique"><option value="harmonic">Harmonic</option><option value="pressed">Pressed</option><option value="open">Open</option></select><select id="hui" aria-label="Hui marker">${Array.from({length:13},(_,i)=>option(i+1,'Hui '+(i+1),i===8)).join('')}</select></div></div><div id="stringFigure"></div><div class="row labResult"><span id="pitchResult"></span><button class="primary" id="hearPitch">${icon('speaker')} Hear note</button></div></div>`
}
function initPitch(){
 const positions=[1/8,1/6,1/5,1/4,1/3,2/5,1/2,3/5,2/3,3/4,4/5,5/6,7/8],den=[8,6,5,4,3,5,2,5,3,4,5,6,8];
 function update(){
   let s=+$('#string').value,h=+$('#hui').value-1,t=$('#tone').value,m=songs[0].tuning[s-1],f=hz(m),ratio=t==='open'?1:t==='pressed'?1/positions[h]:den[h];
   let freq=f*ratio;$('#hui').disabled=t==='open';
   $('#stringFigure').innerHTML=`<svg viewBox="0 0 630 158" role="img" aria-label="Seven strings and thirteen markers"><rect x="5" y="2" width="620" height="154" rx="13" fill="#342720"/>${positions.map((v,i)=>`<circle cx="${600-570*v}" cy="22" r="${i===6?5:3.2}" fill="${h===i&&t!=='open'?'#ff9371':'#faf2cf'}"/><text y="43" x="${600-570*v}" fill="#faf2cf" font-size="11" text-anchor="middle">${i+1}</text>`).join('')}${songs[0].tuning.map((m,i)=>`<path d="M30 ${57+i*14}h570" stroke="${i===s-1?'#ff9977':'#e1d7c1'}" stroke-width="${i===s-1?2.7:1}"/>`).join('')}${t==='open'?'':`<circle cx="${600-570*positions[h]}" cy="${57+(s-1)*14}" r="6" fill="#e04f32" stroke="white"/>`}</svg>`;
   $('#pitchResult').innerHTML=`<b>${note(69+12*Math.log2(freq/440))} · ${freq.toFixed(2)} Hz</b> <small>${f.toFixed(2)} Hz × ${+ratio.toFixed(4)}</small>`;
   $('#hearPitch').onclick=()=>audition(freq,t==='harmonic')
 }
 for(let k of ['string','tone','hui'])$('#'+k).onchange=update;update()
}
function splits(){
 const rows=[['Training','6–14',1218,70381,39392],['Validation','15–16',278,16277,7606],['Test','17–18',205,12144,6694]];
 return `<div class="tableWrap"><table><thead><tr><th>Partition</th><th>Volumes</th><th>Pages</th><th>Boxes</th><th>Reviewed labels</th></tr></thead><tbody>${rows.map(a=>`<tr>${a.map(t=>`<td>${typeof t==='number'?nfmt(t):t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}
function segData(){
 return metrics([['1,701','Pages'],['13','Volumes'],['98,802','Reviewed boxes'],['1','Detection class']])+
 sectionTitle('From a scan to a training example')+`<p>Yingkai Liu’s <a href="https://doi.org/10.17632/d6wf3ndx9s.1">JZ-TWG dataset</a> pairs scans of the 1876 <i>Tianwenge Qinpu</i> with 67,795 transcription entries. We marked the position of each visible unit. A compound tablature glyph fills one box. A small instruction such as <span lang="zh">上九</span> also occupies one box, even though it contains two characters.</p>`+
 explanation([['65,314 main glyphs','Each box keeps the fingering components together so the next stage can read them as one gesture.'],['31,026 small annotations','A side instruction can span several characters. Grouping them preserves the instruction alongside the main glyph.'],['2,462 other regions','The inventory also includes 2,094 standalone numerals, 97 headings and 271 other marks. All five types share the detection class <code>symbol</code>.']])+
 sectionTitle('Split by volume','<a class="smallLink" href="#segmentation/results">See test results →</a>')+
 `<p>Whole volumes stay together so neighbouring pages share one split. Training used the frozen v1.0.1 boxes. The v1.0.3 review changed boundaries on 14 training pages. Validation and test images and boxes stayed identical. The last column counts the subset with reviewed readings for recognition.</p>`+splits()+
 sectionTitle('A stroke across a boundary')+`<div class="panel boundary">${[['twg8-0012',[44,907,85,1080],[44,897,85,1065]],['twg9-0020',[41,466,83,579],[41,457,83,579]]].map(([p,old,b])=>{
   let page=pageMap.get(p);return `<div>${[old,b].map((a,i)=>`<figure>${tallCrop(archivePath(p),page.w,page.h,a)}<figcaption>${i?'Revised':'Earlier'}</figcaption></figure>`).join('')}</div>`
 }).join('')}<div><h3>Restoring the top stroke of 吟</h3><p>On two training pages, the first stroke of a vibrato mark fell into the previous box. Four boundaries changed in v1.0.3. The source images and IDs stayed fixed.</p>${locationLink('twg9-0020-A015','Inspect the original','smallLink')}</div></div>`+
 sectionTitle('Explore selected pages')+archiveHTML()
}
function archiveHTML(){
 return `<p>This exhibition includes 18 of the 1,701 historical pages and 28 revision records. Choose a page or crop to see its label and position. Compare ten detectors on the test pages or inspect Studio predictions on the validation pages. Local flags and notes can be exported without changing the archive.</p><section class="archive panel" id="archive"></section>`
}
function recData(){
 return metrics([['67,795','Published entries'],['98,802','Located regions'],['53,692','Reviewed labels'],['39,392','Early training gallery']])+
 sectionTitle('What changed in the transcription')+
 explanation([['Page correspondence','The audit links 93 entries across page boundaries. Another 50 entries lack a matching image page. Two remain unlocated. A duplicated label in volume 14 shifted the following reading.'],['Coverage','An earlier alignment pass added 36 local entries, replaced 24 and excluded 80. The full region inventory also records small instructions, section titles and separate numbers. A box can be silent.'],['Label review','The frozen revision log has 438 edits across 437 IDs. These include 199 numeral or direction edits on side marks, 45 string corrections and 12 position edits. They include local annotation decisions.']])+
 `<div class="panel"><h3>Inspect a revision</h3><div id="revision"></div></div>`+
 sectionTitle('Frozen labels · v1.0.24')+`<p>65,354 main glyphs, 31,088 side annotations, 2,149 standalone numerals, 171 headings and 17 other marks have labels. Nine illegible regions and 14 exclusions retain their locations. The reviewed subset includes manual checks and visual review. Corroborated labels are separate.</p>`+splits()+
 sectionTitle('Read the labels')+`<p>Chinese shows the visible reading. The English view groups component fields into a tree for main glyphs and gives a gloss for the other marks. A field inferred from text still needs musical context.</p>`+archiveHTML()
}
function initRevisions(){
  const edit=readings.changes;
  let i=edit.findIndex(a=>a[0]==='twg6-0051-G004');
  function show(){
    const [id,before,after,category]=edit[i],r=lookup.get(id);
    $('#revision').innerHTML=`<div class="revision">${cropRegion(r)}<div><small>Earlier label</small><h3>${esc(before)}</h3></div><div><small>Revised label</small><h3 class="red">${esc(after)}</h3></div><div><small>${category}</small><br>${locationLink(id,id,'smallLink')}</div><div class="row">${ib('earlierEdit','left','Previous edit')}<select id="edit" aria-label="Choose revision">${edit.map((a,j)=>option(j,(j+1)+' · '+a[3],i===j)).join('')}</select>${ib('laterEdit','right','Next edit')}</div></div>`;
    $('#edit').onchange=e=>{i=+e.target.value;show()};$('#earlierEdit').onclick=()=>{i=(i+edit.length-1)%edit.length;show()};$('#laterEdit').onclick=()=>{i=(i+1)%edit.length;show()}
  }show()
}
function segResults(){
 const {best,history,benchmark}=detector;
 const top=benchmark[0].test,runner=benchmark[1].test;
 const score=x=>pct(x,2);
 const rows=benchmark.map(({name,label,source,test:t},i)=>{
   const s=t.iou50;
   return `<tr class="${i===0?'on':''}"><td><a href="${source}">${name}</a><small>${label}</small></td>
    <td><div class="apValue"><span class="apTrack"><span style="width:${t.AP50_95*100}%"></span></span><b>${score(t.AP50_95)}</b></div></td>
    ${[t.AP50,t.AP75,s.P,s.R,s.F1].map(x=>`<td>${score(x)}</td>`).join('')}
    <td>${nfmt(s.FP)}</td><td>${nfmt(s.FN)}</td></tr>`
 }).join('');
 return metrics([[score(top.AP50_95),'Test mAP 50–95'],[score(top.iou50.F1),'F1 · IoU 0.50'],['12,084','Matches out of 12,144'],['156 / 205','Pages with no misses or extras']])+
 sectionTitle('Ten detectors on the same 205 pages','<a class="lineBtn" download href="segmentation-results.csv">Download results CSV ↓</a>')+
 `<p>Our epoch 27 YOLO26s ranked first on volumes 17 and 18 of <i>Tianwenge Qinpu</i>. It scored <b>${score(top.AP50_95)}</b> mAP, <b>${((top.AP50_95-runner.AP50_95)*100).toFixed(2)} percentage points</b> ahead of the strongest baseline, the YOLO11m Chinese character detector (${score(runner.AP50_95)}).</p>
 <p>We fine-tuned only the Studio model on our <a href="#segmentation/data">tablature boxes</a>. The nine baselines kept their public weights. We chose each detector’s confidence threshold on the validation set. The comparison measures how well those weights transfer to this task.</p>
 <div class="tableWrap segRank" role="region" aria-label="Test results ranked by mean average precision" tabindex="0"><table>
 <thead><tr>${['Detector','mAP 50–95','AP 50','AP 75','Precision','Recall','F1','Extra','Missed'].map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
 <tbody>${rows}</tbody></table></div>
 <p class="segNote">Model names link to their sources. Each bar spans 0 to 100%. Precision, recall, F1 and error counts use IoU ≥ 0.50. The CSV includes the thresholds, validation scores and 201-page sensitivity check, with rates on a 0–1 scale.</p>`+
 explanation([['What counts as a match?','Intersection over union (IoU) measures how much two boxes overlap. At IoU 0.50 the model found 12,084 regions, missed 60 and added 83. The stricter 0.75 cutoff reduced the number of matches to 11,721.'],
 ['Small notes explain most misses','The model found all 8,131 main glyphs at IoU 0.50. Small annotations accounted for 52 of the 60 misses. It found 3,574 of 3,626 annotation groups, compared with 155 for YOLO11m. We used the v1.0.3 region types to count misses.'],
 ['One line can become many boxes','On page 80 of volume 18, the detector split three long text regions into individual characters. That page alone contributed 21 of the 83 extra detections. On 156 pages, every box matched and none were extra.']])+
 `<details class="segMethod"><summary>Evaluation protocol and sensitivity check</summary>
 <p>We calculated <a href="https://github.com/cocodataset/cocoapi/blob/master/PythonAPI/pycocotools/cocoeval.py">COCO box AP</a> at ten IoU cutoffs from 0.50 to 0.95 in steps of 0.05. The mean gives mAP 50–95. All detections share one class. These scores measure localization before crop padding. They do not assess the musical reading.</p>
 <p>YOLO models used 1,024 px inputs, HRCenterNet 512 px and SAM 3 1,008 px. SAM 3 received the text prompt “large printed Chinese character” without points or boxes. We discarded scores below 0.001, applied overlap suppression at IoU 0.65 and kept up to 300 boxes per page. AP uses the top 100. For counts, we matched detections in descending score order to the best unused reference box.</p>
 <p>The 501-class YOLO11n reached a maximum test IoU of 0.341. No detection met the 0.50 cutoff. All validation thresholds tied at zero F1, so the tie rule selected the highest threshold, 0.99.</p>
 <p>Earlier exploratory work included four test pages (17-0023, 17-0067, 17-0081 and 18-0046). Excluding them left 201 pages and 11,883 boxes. Using the same predictions and thresholds, YOLO26s still ranked first at 82.23% mAP.</p></details>`+
 sectionTitle('Compare predictions on a score page')+
 `<p>Choose a detector to see its boxes in amber over the reviewed regions in green. On the first page of volume 17, Studio found all 55 regions. The Chinese character YOLO11m found 45. The two test pages in this gallery support all ten detectors. The two validation examples show Studio predictions only.</p><section class="archive panel" id="archive"></section>`+
 sectionTitle('How we chose epoch 27')+
 fig('Validation · 278 pages across 30 epochs',`Validation mAP peaked at ${score(best.AP50_95)} in epoch ${best.epoch}. We fixed that checkpoint and its confidence threshold of ${best.threshold} before scoring the test volumes. Training used frozen v1.0.1. We reran the final epoch on CPU after a numerical error on the Apple GPU.`,historyChart(history,a=>a.AP50_95,best.epoch))+
 sectionTitle('Will the detector transfer to other editions?')+
 `<p>All 13 volumes come from one edition. Our next step is to test this checkpoint on other guqin collections with different typefaces, margins and printing quality. We then plan to train on several collections and leave one entire book out each time, tracking small-note recall alongside mAP.</p>`
}
function recResults(){
 const labels=['Global retrieval','Known role','R1 · visual','R2 · fields','R3 · contrastive'];
 const visual=runs.filter(r=>r.epoch);
 return readResults()+sectionTitle('Earlier readers on the validation set')+
 `<p>One changed digit can move a finger to a different string. A prediction counts as correct only when the entire reading matches. We compare the same 4,358 manually checked main glyphs from validation volumes 15 and 16.</p>
 <div class="panel bars">${runs.map((r,i)=>progressBar(labels[i],r.exact,r.n,i>0)).join('')}<div class="tableWrap"><table><thead><tr><th>Method</th><th>Input</th><th>Exact reading</th><th>Character error rate</th><th>Digit-only errors</th></tr></thead><tbody>${runs.map((r,i)=>`<tr><td>${labels[i]}${r.epoch?' · epoch '+r.epoch:''}</td><td>${i===1?'Crop + reference role':'Crop only'}</td><td>${pct(r.exact/r.n,2)}</td><td>${pct(r.cer,2)}</td><td>${nfmt(r.digits)}</td></tr>`).join('')}</tbody></table></div></div>`+
 explanation([['Effect of the role','Supplying the correct region type adds three exact matches. A new scan has no known region types, so this row is a diagnostic.'],['Where retrieval fails','The closest image gets the digits alone wrong in 850 readings. A total of 576 reference strings in this group never occur as complete labels in the training gallery.'],['Visual training',visual.map(r=>r.method+' shows epoch '+r.epoch+' from '+r.history.length+' completed validation pass'+(r.history.length===1?'':'es')+'.').join(' ')+' These early snapshots used validation data only. The R10 results above use separate test volumes.']])+
 visual.filter(r=>r.history.length>1).map(r=>fig(r.method+' · validation by epoch','Exact reading rate on the manually checked main glyphs.',historyChart(r.history,x=>x,r.epoch))).join('')+
 sectionTitle('Can the nearest image supply the reading?')+
 `<p>Each query uses a pre-cut validation image. The baseline always returns the closest training image. Top five counts a hit if any of five labels matches the entire visible string.</p><div class="panel bars">${['Manually checked main glyphs','Reviewed main glyphs','All reviewed roles'].map((k,i)=>{
 let [n,a,b]=readings.scores[i];return `<h4>${k} · ${nfmt(n)}</h4>${progressBar('Top one',a,n)}${progressBar('Top five',b,n,true)}`
 }).join('')}</div>`+
 `<p>These are overlapping evaluation groups in v1.0.24. Retrieval cannot return a complete string absent from its gallery. The retrieval scores above use fixed ink features. The Transformer decodes a character sequence directly from pixels.</p>`+
 sectionTitle('Compare a query with its neighbours')+
 `<p>Choose a featured validation crop to compare its reference label, model outputs and five nearest training images. Cosine similarity measures visual proximity. It gives no probability of a correct reading.</p><section class="archive panel" id="archive"></section>`+
 sectionTitle('Earlier tree decoder')+metrics([['897 / 1,060','Wusheng validation · exact tree'],['24 / 109','Ziyuantang transfer · exact tree']])+
 '<p>The earlier DenseNet–TADNet model selected epoch 23 by validation loss. Exact-tree scoring also checks parents and spatial relations, so these two results use a different task and corpus.</p>'
}
function progressBar(t,v,n,alt=false){
 return `<div class="metricBar"><span>${t}</span><div><i class="${alt?'secondary':''}" style="width:${v/n*100}%"></i></div><b>${pct(v/n,2)}</b><small>${nfmt(v)} / ${nfmt(n)}</small></div>`
}
function musicData(){
 return labDataset()+metrics([['71','GitHub scores'],['36','Same-edition pairs'],['161','Printed pages'],['17,084','Cut regions']])+
 sectionTitle('Match the edition before aligning notes')+`<p>The <a href="https://github.com/lukewys/Guqin-Dataset">Guqin-Dataset</a> release contains 71 complete MusicXML scores and 408 section files. The complete works contain 39,623 note records, including 104 rests and 1,798 additional chord tones. Three volumes of <i>Guqin Kaoji Quji</i> match 36 scores. Nineteen other titles refer to different editions and 16 have no match in these books.</p>`+
 explanation([['Locate the tablature','Across 1,141 lines, the upper numbered notation provides a comparison and the lower line supplies the crops. Guqin Yin has 73 hand-drawn boxes. The other 35 use connected ink, spacing and projection rules.'],['Link the events','The first alignment links 20,817 of 21,153 records to 15,923 distinct regions. It leaves 282 unlocated events, 54 rests and 1,161 silent or unmatched boxes. A region can control several attacks.'],['Keep works together','The paired split has 22 training, 6 validation and 8 test pieces. The historical 71-work CRF experiment uses a separate 49 / 11 / 11 split. Repeats and chord tones retain their shared origins.']])+
 sectionTitle('Correction history')+
 `<p>The first pass corrected 48 records in 22 pieces and left three voice choices open. The second pass revised 716 records in 31 pieces and added 63 missing notes and 6 chord tones. Revisions include 595 harmonic marks and 34 duration changes. Some records have both. The playback edition now has 21,222 records in 20,257 onset groups. New entries retain their line without borrowing a box.</p>
 <div class="panel" id="fixes"></div>
 <p class="hint">The second review still flags 1,803 event records and 707 unmatched numbered marks. Changes document the project’s reading of this edition. Counts should not be interpreted as a corpus error rate.</p>`+
 sectionTitle('Paired scores')+`<p>Choose a title to follow the moving cursor. Compare the nearest training label with an early R1 visual prediction. A working rule estimate requires a readable string number and an open-string mark or a supported hui. For each unresolved pitch, playback keeps the corrected edition’s pitch.</p>`+scoreTable()
}
function scoreTable(){
 return `<div class="tableWrap repertoire"><table><thead><tr>${['Score','Book','Pages','Lines','Regions','Links','Events · v2','Pair split'].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${songs.map(s=>`<tr><td><a href="${resultHref(s.id,0)}">${s.en} <small lang="zh">${s.zh}</small></a></td>${[s.book,s.pages,s.lines,s.boxes,s.linked,s.events].map(k=>'<td>'+nfmt(k)+'</td>').join('')}<td>${splitLabel[s.split]}</td></tr>`).join('')}</tbody></table></div>`
}
function initFixes(){
 let pass=1,index=0,req=0;
 async function refreshCorrections(){
  const rows=catalog.corrections.filter(c=>c.stage===pass);
  const token=++req,c=rows[index],meta=songs[c.song],d=await songData(c.song),e=d.events.findIndex(x=>x.id===c.id);
  if(token!==req||!$('#fixes'))return;
  $('#fixes').innerHTML=`<div class="controls"><div class="segmented"><button data-pass="1" aria-pressed="${pass===1}">First pass</button><button data-pass="2" aria-pressed="${pass===2}">Second pass</button></div><span class="spacer"></span>${ib('prFix','left','Previous correction')}<select id="fixIndex" aria-label="Correction">${rows.map((a,k)=>option(k,(k+1)+' · '+songs[a.song].en+' · '+a.id,index===k)).join('')}</select>${ib('nxFix','right','Next correction')}</div>
  <div class="revision"><div><small>${esc(c.field)}</small><h3>${meta.en} · ${c.id}</h3></div><div><small>Earlier value</small><h3>${esc(c.before)}</h3></div><div><small>Review</small><h3 class="red">${esc(c.after||'Open')}</h3></div><a class="lineBtn" href="${resultHref(c.song,e)}">Inspect event</a></div><small>${pass===1?'Values use the source MusicXML register.':'The circle marks a harmonic. The second value gives beats.'} Inspect the event to locate it in the performance.</small>`;
  $$('[data-pass]').forEach(b=>b.onclick=()=>{pass=+b.dataset.pass;index=0;refreshCorrections()});
  $('#fixIndex').onchange=e=>{index=+e.target.value;refreshCorrections()};
  $('#prFix').onclick=()=>{index=(index+rows.length-1)%rows.length;refreshCorrections()};$('#nxFix').onclick=()=>{index=(index+1)%rows.length;refreshCorrections()}
 }refreshCorrections()
}
function generationResults(){
 const t=catalog.transfer,paired=songs.slice(1),total=k=>paired.reduce((a,b)=>a+b[k],0);
 return pitchStudy()+labResults()+sectionTitle('Earlier experiments · rhythm prediction')+
 `<div class="panel bars"><h3>Pitch-only CRF · held-out works</h3><p>5,589 notated events in 11 test pieces, with reference pitch classes and known bar boundaries. The model can see one future pitch.</p>${progressBar('CRF',2647,5589)}${progressBar('Half-beat baseline',2173,5589,true)}<p>Model selection used validation loss on 11 pieces after fitting 26,833 events in 49 training works. The historical evaluation predates the transcription corrections.</p>${historyChart(catalog.report.history,e=>e.validation_nll_per_event,6)}<small>Validation negative log-likelihood per event · lower is better · selected epoch 6</small></div>`+
 sectionTitle('Guqin Yin · a worked reading',`<a class="lineBtn" href="${resultHref(0,0)}">Compare performances</a>`)+
 metrics([['95 / 95','Pitch names in agreement'],['55 / 93','Onset durations in agreement'],['12 / 30','Entire bars in agreement'],['60 / 66','Predicted / reference beats']])+
 explanation([['Trace the pitch','A provisional hand reading expands 69 sounding regions into 70 plucks and 25 slide targets. Two paired attacks each produce two tones at the same instant.'],['Estimate duration','The pattern model excludes Guqin Yin. Of 70 other scores, 62 contributed 6,205 usable two-beat bars. The model assumes the known onset groups and two beats per bar.'],['Read the result','The score was consulted during manual review. An earlier string reading was revised. The corrected reference changed duration agreement from 56 to 55 onsets. This case documents the review process and cannot establish blind accuracy.']])+
 sectionTitle('Earlier pitch studies with different inputs')+
 `<div class="panel bars"><h3>Single glyphs · 286 annotations</h3><p>Under standard tuning, 40 annotations resolve to one pitch, 79 give multiple candidates and 167 remain unresolved. This measures how often the rules can propose a pitch from an existing annotation. Some inputs are fragments.</p>
 <h4>GQ39 · pitch-class agreement</h4>${progressBar('Open string',162,164)}${progressBar('Harmonic',194,211,true)}
 <p>Given the annotated tuning, string, technique and position, the rules agree with the written pitch class for 356 of 375 comparable rows in 21 workbooks. Sixteen of the 19 discrepancies involve harmonics at hui 10. This comparison excludes octaves, tuning deviations and image recognition.</p></div>`+
 sectionTitle('Earlier readers in the 35 playback examples')+
 `<p>We applied both historical readers to the 35 other printed scores. For ${nfmt(t.either)} of ${nfmt(t.events)} events at least one reading supplies the fields for a rule estimate. Reused glyphs are counted once per event. A pitch match means agreement with the corrected edition in the working register, rounded to the nearest semitone.</p>
 <div class="tableWrap"><table><thead><tr><th>Reader</th><th>Events with estimates</th><th>Matches with score pitch</th><th>Agreement among estimates</th></tr></thead><tbody>
 ${[['Image retrieval',total('rules'),total('retrievalMatch')],['Visual R1 · epoch '+t.epoch,t.estimated,t.matched]].map(([label,n,m])=>`<tr><td>${label}</td><td>${nfmt(n)}</td><td>${nfmt(m)}</td><td>${pct(m/n,2)}</td></tr>`).join('')}</tbody></table></div>
 <p class="hint">These figures reflect the full combination of crop quality, image reading, pitch rules and alignment. The tuning and harmonic flags come from the edition. The comparison cannot isolate the quality of a single model.</p>`+
 sectionTitle('Compare any paired score')+`<div class="panel" id="pieceComparison"></div>`
}
function initCompare(){
 const update=sid=>{
  const s=songs[sid];
  $('#pieceComparison').innerHTML=`<div class="controls">${songSelect(sid,'chooseResult')}<span class="spacer"></span><a class="lineBtn" href="${resultHref(sid,0)}">Open score</a></div>
  <p>${s.id?'Pitch-only CRF · '+splitLabel[s.crf]+' partition · reference pitches':'Bar-pattern model · manually read fingerings'} · corrected reference</p>${progressBar('Duration agreement',s.hits,s.slots)}<small>Chord members share one onset. This comparison uses the selected edition and is separate from the historical test above.</small>${s.id?`<p class="hint">Rule pitch agreement · retrieval ${nfmt(s.retrievalMatch)} of ${nfmt(s.rules)} estimates · visual ${nfmt(s.visualMatch)} of ${nfmt(s.visualRules)} estimates.</p>`:''}`;
  $('#chooseResult').onchange=e=>update(+e.target.value)
 };update(current)
}
function renderData(){
 return metrics([['5','Source recordings'],['61','Pitched samples'],['43','Normal takes'],['18','Harmonic takes']])+
 sectionTitle('Listen to the sample bank')+
 `<div class="panel"><p>Recordings by RafaelCaro and xserra were isolated, cleaned and tuned. Two timbral groups approximate normal and harmonic tones. The pitch and timbre of a take do not identify the original string or left-hand technique.</p><div id="samples"></div><div id="sampleStatus" class="hint" role="status"></div></div>`+
 sectionTitle('The event record')+explanation([['Source','A score ID, bar and one or more region IDs link the sounding action to a scan. A rest advances time without a pluck.'],['Fingering','The event lists the string, hui, attack and frequency when available. Unknown fields remain empty. The player uses frequency directly.'],['Time','Fractions of a quarter note represent the beat position and duration. A pluck ID links successive slide targets to a single attack.']])+`<a href="#sources" class="smallLink">Recording sources and attribution</a>`
}
async function initSamples(){
 await prepareBankData();
 if(!$('#samples'))return;
 $('#samples').innerHTML=[0,1].map(h=>`<h4>${h?'Harmonic':'Normal'}</h4><div class="sampleKeys">${Array.from(new Set(sampleMeta.filter(a=>a[0]===h).map(a=>a[1]))).sort((a,b)=>a-b).map(m=>`<button data-key="${m}" data-h="${h}">${note(m)}</button>`).join('')}</div>`).join('');
 let rr={};$('#samples').onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  const k=+b.dataset.key,h=+b.dataset.h,key=k+':'+h;
  const start=++previewGeneration;await prepareSamples();if(start!==previewGeneration||!$('#samples'))return;
  stopPreview();let take=rr[key]||0;rr[key]=take+1;
  const count=bank.filter(v=>v.key===k&&v.h===h).length;
  previewVoice=pluck(context.destination,k,h,context.currentTime+.01,2.4,take,.8);
  $$('#samples button').forEach(x=>x.classList.toggle('active',x===b));
  $('#sampleStatus').textContent=`${note(k)} · ${hz(k).toFixed(2)} Hz · take ${take%count+1} of ${count}`
 }
}
let sampleMeta;
async function prepareBankData(){if(!sampleMeta)await loadScript('index.js')}
function renderResults(){
 return sectionTitle('Listen for a single gesture')+
 `<div class="panel"><h3>Guqin Yin · bar 7</h3><p>One pluck carries three pitch targets, C4, D4 and C4. Listen for a single attack and a rising and falling slide. Change the timing in the player to hear the difference while keeping the fingering fixed.</p><div class="audioPair">${['predicted','reference'].map((v,k)=>`<div><h4>${k?'Corrected reference · 66 beats':'Model timing · 60 beats'}</h4><audio controls preload="metadata" src="${v}.mp3"></audio></div>`).join('')}</div><a class="primary" href="${resultHref(0,18)}">${icon('wave')} Follow bar 7</a></div>`+
 metrics([['70','Plucked voices'],['25','Slide targets'],['63.2 s','Model audio with tail'],['69.2 s','Reference audio with tail']])+
 '<p>Both masters include a 3.2-second release. They use the same hand-read pitch trajectories and sampling choices. The soundboard, contact and room treatments are acoustic approximations. These listening examples have no subjective quality score.</p>'
}
function homeNotes(){
 return `<section class="about"><div><div class="eyebrow">Reading the notation</div><h2>Two hands in one glyph</h2><p>Jianzipu (减字谱) is a compact notation for the seven-string guqin. A player reads fragments of Chinese characters as instructions. A single sign can tell one hand where to stop the string and the other how to pluck it.</p><p>In this example, the thumb stops string six at the seventh <i>hui</i>, a position marker. The middle finger plucks inward. Under standard tuning the result is C4.</p><a href="#datasets/archive/twg6-0001-G010" class="smallLink">View this glyph on its page</a></div>
 <figure class="anatomy"><div class="glyphAnatomy"><img src="example.png" alt="A scanned jianzi for thumb, seventh hui and inward pluck of string six"><span></span><span></span><span></span><span></span></div><div>${tree('大七勾六',[['大 · Left hand','Thumb'],['七 · Position','Hui 7'],['勾 · Pluck','Middle in'],['六 · String','6']])}<button class="lineBtn" id="hearExample">${icon('speaker')} Hear C4</button></div></figure></section>
 <section class="related"><div class="eyebrow">Related work</div>${explanation([['A page of mixed notation','<a href="https://github.com/lizehan1999/JZ-Tab">JZ-Tab</a> reads interleaved text and tablature in column order. Here, every region retains the coordinates needed to return to its scan.'],['A glyph as components','<a href="https://aclanthology.org/2026.acl-long.1356/">JZ-Glyph</a> studies unseen combinations of glyph components. The component view here shows how a reading connects to an action.'],['A performance to inspect','A single mark can lead to several notes. The <a href="#datasets/paired">paired editions</a> let you trace those notes, compare timing and listen to a possible interpretation.']])}</section>`
}
function sourcesHTML(){
 return pageTitle('Jianzipu Studio','Sources & credits','The portfolio presents selected historical scans, original analysis, interactive transcriptions and adapted audio samples.')+
 explanation([['Historical pages','<a href="https://doi.org/10.17632/d6wf3ndx9s.1">JZ-TWG</a> · Tianwenge Qinpu, volumes 6–18. Studio segmentation v1.0.3 and frozen recognition v1.0.24 provide positions and readings.'],['Paired scores','<a href="https://github.com/lukewys/Guqin-Dataset">lukewys/Guqin-Dataset</a> at e7feb0c, matched to three volumes of <i>Guqin Kaoji Quji</i>. The player uses the v1 alignment and v2 corrected event table.'],['Reading the diagrams','Zehan Li et al., <a href="https://aclanthology.org/2026.acl-long.1356/">JZ-Glyph</a> and <a href="https://github.com/lizehan1999/JZ-Tab">JZ-Tab</a>, inspired the page and glyph views. Their model scores are separate from this work.']])+
 sectionTitle('Guqin recordings')+`<div class="panel"><p>The sampler adapts five Freesound recordings under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Adaptations include note isolation, denoising, pitch and envelope adjustments, time stretching, mixing, resonances and compression.</p><ul>
 <li>RafaelCaro · <a href="https://freesound.org/people/RafaelCaro/sounds/176265/">Guqin-song.wav</a> (2013)</li>
 <li>xserra · ${[161908,161907,161906,161905].map((n,i)=>`<a href="https://freesound.org/people/xserra/sounds/${n}/">Guqin-${i+1}.wav</a>`).join(', ')} (2012)</li></ul>
 <a class="smallLink" href="Credits.txt">Credits file</a> · <a class="smallLink" href="samples.csv" download>Sample manifest</a></div>
 <p>The audio licence covers the source recordings. The historical scans and training crops are from Yingkai Liu’s JZ-TWG, version 1, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. The project adds crops, coordinates, label revisions and model predictions. Modern editions are represented by reflowed event diagrams. The printed page images and MusicXML files are omitted. The overview landscape is an AI-generated illustration. The diagrams present research snapshots. They do not update during playback.</p>`
}
