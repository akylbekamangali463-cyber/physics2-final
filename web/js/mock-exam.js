window.PhysicsExam=(()=>{
 const duration=30*60*1000,key=()=> 'physics2-mock-v1:'+window.PHYSICS_ACCOUNT.id;
 let clock=null;
 function stopTimer(){if(clock!==null){clearInterval(clock);clock=null}}
 function valid(e){
  if(!e||typeof e!=='object'||typeof e.submitted!=='boolean'||typeof e.graded!=='boolean'||!Array.isArray(e.ids)||e.ids.length!==20||new Set(e.ids).size!==20||!Array.isArray(e.options)||e.options.length!==20||!e.answers||Array.isArray(e.answers)||typeof e.answers!=='object')return false;
  if(!Number.isFinite(e.started)||!Number.isFinite(e.deadline)||e.deadline-e.started!==duration||!Number.isInteger(e.index)||e.index<0||e.index>19)return false;
  return e.ids.every((id,i)=>{const q=all.find(q=>q.id===id),opts=e.options[i];return q&&Array.isArray(opts)&&opts.length===4&&new Set(opts).size===4&&opts.every(o=>[q.answer,...q.distractors].includes(o))&&(e.answers[id]===undefined||opts.includes(e.answers[id]))});
 }
 function load(){try{const e=JSON.parse(localStorage.getItem(key()));return valid(e)?e:null}catch{return null}}
 function save(e){try{localStorage.setItem(key(),JSON.stringify(e))}catch{}}
 function startExam(){
  const oneEach=lectures.map(l=>shuffle(all.filter(q=>q.lecture===l.id))[0]),extras=shuffle(all.filter(q=>!oneEach.some(a=>a.id===q.id))).slice(0,5),qs=shuffle([...oneEach,...extras]);
  const now=Date.now(),e={ids:qs.map(q=>q.id),options:qs.map(q=>shuffle([q.answer,...q.distractors])),answers:{},index:0,started:now,deadline:now+duration,submitted:false,graded:false};save(e);
  if(location.hash==='#exam')render(e);else location.hash='exam';
 }
 function finish(e){if(!valid(e))return;e.submitted=true;save(e);render(e)}
 function render(explicit){
  stopTimer();const e=explicit||load();
  if(!e){app.innerHTML=title('MOCK EXAM','Practise under exam conditions.','Twenty questions sampled across all 15 units. Thirty minutes. Answers and explanations stay hidden until you finish.')+'<section class="panel"><h2>Ready to test yourself?</h2><p>You can leave and resume in this browser; the clock keeps running. Unanswered questions count as incorrect. This is a practice simulation, not an official exam prediction.</p><button class="btn primary" id="mock-start">Start 30-minute mock exam</button></section>';document.getElementById('mock-start').onclick=startExam;return}
  if(!e.submitted&&Date.now()>=e.deadline){e.submitted=true;save(e)}
  if(e.submitted){
   if(!e.graded){for(const id of e.ids){if(e.answers[id]===undefined)continue;const q=all.find(q=>q.id===id);records[id]={correct:e.answers[id]===q.answer,attempts:(records[id]?.attempts||0)+1,updated:Date.now()}}persist();e.graded=true;save(e)}
   const score=e.ids.filter(id=>e.answers[id]===all.find(q=>q.id===id).answer).length,unanswered=e.ids.filter(id=>e.answers[id]===undefined).length;
   app.innerHTML=title('MOCK EXAM REVIEW','Make every mistake useful.','Your lecture-question progress has been updated for the questions you answered.')+'<section class="panel"><div class="score">'+score+'<small> / 20</small></div><h2>'+Math.round(score/20*100)+'% correct</h2><p>'+unanswered+' unanswered · suggested next step: review the explanations, then return to the corresponding theory.</p><div class="actions"><button class="btn primary" id="mock-restart">Start a new exam</button><a class="btn ghost" href="#course">Back to the learning path</a></div></section><div class="mock-review">'+e.ids.map((id,i)=>{const q=all.find(q=>q.id===id),right=e.answers[id]===q.answer;return '<details class="panel"><summary>'+String(i+1).padStart(2,'0')+' · '+(right?'Correct':'Review')+' · '+esc(q.question)+'</summary><p>Your answer: '+esc(e.answers[id]===undefined?'Not answered':e.answers[id])+'</p><p><strong>Correct answer: '+esc(q.answer)+'</strong></p><p>'+esc(q.explanation)+'</p><a class="text-link" href="#learn/'+q.lecture+'/0">Review unit '+q.lecture+' theory →</a></details>'}).join('')+'</div>';
   document.getElementById('mock-restart').onclick=startExam;return;
  }
  const q=all.find(q=>q.id===e.ids[e.index]),count=e.ids.filter(id=>e.answers[id]!==undefined).length;
  app.innerHTML='<div class="exam-heading"><a class="text-link" href="#prepare">Save & leave</a><span class="badge">MOCK EXAM · ANSWERS HIDDEN</span></div><div class="mock-layout"><aside class="panel"><div class="eyebrow">TIME REMAINING</div><strong id="mock-clock" class="mock-clock" role="timer"></strong><p class="small muted">'+count+' / 20 answered</p><nav class="mock-grid" aria-label="Exam questions">'+e.ids.map((id,i)=>'<button class="btn '+(e.answers[id]!==undefined?'answered':'ghost')+' '+(i===e.index?'current':'')+'" data-mock-go="'+i+'" aria-label="Question '+(i+1)+(e.answers[id]!==undefined?', answered':'')+'" '+(i===e.index?'aria-current="step"':'')+'>'+(i+1)+'</button>').join('')+'</nav><button class="btn" id="mock-finish">Finish & review</button></aside><article class="panel"><div class="eyebrow">QUESTION '+(e.index+1)+' OF 20 · UNIT '+q.lecture+'</div><h1 class="question">'+esc(q.question)+'</h1><div>'+e.options[e.index].map((v,i)=>'<button type="button" class="option '+(e.answers[q.id]===v?'selected-answer':'')+'" data-mock-answer="'+i+'" aria-pressed="'+String(e.answers[q.id]===v)+'"><span class="key">'+String.fromCharCode(65+i)+'</span><span>'+esc(v)+'</span></button>').join('')+'</div><div class="lesson-navigation"><button class="btn ghost" id="mock-prev" '+(e.index===0?'disabled':'')+'>← Previous</button><button class="btn primary" id="mock-next">'+(e.index===19?'Finish exam':'Next question →')+'</button></div><p class="notice">You may change answers before finishing. There is one best answer per question.</p></article></div>';
  app.querySelectorAll('[data-mock-go]').forEach(b=>b.onclick=()=>{e.index=Number(b.dataset.mockGo);save(e);render(e)});
  app.querySelectorAll('[data-mock-answer]').forEach(b=>b.onclick=()=>{if(Date.now()>=e.deadline){finish(e);return}e.answers[q.id]=e.options[e.index][Number(b.dataset.mockAnswer)];save(e);render(e)});
  document.getElementById('mock-prev').onclick=()=>{if(e.index>0){e.index--;save(e);render(e)}};
  document.getElementById('mock-next').onclick=()=>{if(e.index===19)finish(e);else{e.index++;save(e);render(e)}};
  document.getElementById('mock-finish').onclick=()=>finish(e);
  function tick(){const left=Math.max(0,Math.ceil((e.deadline-Date.now())/1000)),el=document.getElementById('mock-clock');if(el)el.textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');if(!left)finish(e)}
  tick();if(!e.submitted)clock=setInterval(tick,1000);
 }
 return {render,startExam,stopTimer,valid,load};
})();

