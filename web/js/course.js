const COURSE_BANK=__COURSE_BANK__;
window.PHYSICS_COURSE=COURSE_BANK;
window.PhysicsCourse=(()=>{
 const key=()=> 'physics2-course-v1:'+window.PHYSICS_ACCOUNT.id;
 const stageNames=['Understand · 1','Understand · 2','Understand · 3','Worked example','Your turn','Checkpoint'];
 function state(){
  let raw={};try{raw=JSON.parse(localStorage.getItem(key()))||{}}catch{}
  if(!raw||Array.isArray(raw)||typeof raw!=='object')raw={};
  const valid={};
  for(const u of COURSE_BANK){const p=raw[u.id]||{};valid[u.id]={steps:Array.from({length:5},(_,i)=>p.steps?.[i]===true),best:typeof p.best==='number'&&Number.isFinite(p.best)?Math.max(0,Math.min(1,p.best)):0};}
  return valid;
 }
 function save(data){try{localStorage.setItem(key(),JSON.stringify(data))}catch{}}
 function done(p){return p.steps.every(Boolean)&&p.best>=.8}
 function recommendation(){const s=state(),u=COURSE_BANK.find(u=>!done(s[u.id]))||COURSE_BANK[COURSE_BANK.length-1];const step=s[u.id].steps.findIndex(v=>!v);return{unit:u.id,step:step<0?5:step,completed:COURSE_BANK.every(u=>done(s[u.id]))}}
 function count(){const s=state();return COURSE_BANK.filter(u=>done(s[u.id])).length}
 function progressText(){return count()+' / 15 units complete'}
 function overview(){
  const s=state(),next=recommendation();
  app.innerHTML=title('GUIDED LEARNING','Build understanding, step by step.','Start with the idea, work through an example, solve a problem, then check what you learned. Every unit stays available for revision.')+
  '<section class="panel course-next"><div><span class="eyebrow">'+(next.completed?'COURSE REVIEW':'YOUR NEXT STEP')+'</span><h2>'+esc(lectures.find(l=>l.id===next.unit).title)+'</h2><p>'+progressText()+' · reading and course marks stay in this browser</p></div><a class="btn primary" href="#learn/'+next.unit+'/'+next.step+'">'+(next.completed?'Review the course':'Continue learning')+' →</a></section>'+
  '<div class="course-path">'+COURSE_BANK.map(u=>{
   const p=s[u.id],n=p.steps.findIndex(v=>!v),l=lectures.find(l=>l.id===u.id),completed=done(p),percent=Math.round((p.steps.filter(Boolean).length+(p.best>=.8?1:0))/6*100);
   return '<article class="panel course-unit '+(u.id===next.unit?'recommended':'')+'"><div class="course-number">'+String(u.id).padStart(2,'0')+'</div><div><div class="eyebrow">'+(completed?'COMPLETED':u.id===next.unit?'RECOMMENDED NEXT':'UNIT '+u.id)+'</div><h2>'+esc(l.title)+'</h2><p>'+esc(u.outcomes[0])+'</p><div class="course-unit-meta"><span>3 short readings</span><span>1 worked example</span><span>5-question checkpoint</span></div><div class="track" aria-label="'+percent+' percent of this unit complete"><span style="width:'+percent+'%"></span></div></div><a class="btn '+(u.id===next.unit?'primary':'ghost')+'" href="#learn/'+u.id+'/'+(n<0?5:n)+'">'+(completed?'Review':'Study unit')+' →</a></article>';
  }).join('')+'</div><p class="notice">Completion means reading the three sections, reviewing the example, attempting the practice and scoring at least 4/5 on a checkpoint. Reading marks are self-reported; checkpoint answers are checked.</p>';
 }
 function lesson(id,step=0){
  const u=COURSE_BANK.find(u=>u.id===Number(id));if(!u){location.hash='course';return}
  step=Number(step);if(!Number.isInteger(step)||step<0||step>5)step=0;
  const p=state()[u.id],l=lectures.find(l=>l.id===u.id);
  let body='';
  if(step<3){const s=u.sections[step];body='<span class="eyebrow">UNDERSTAND / '+(step+1)+' OF 3</span><h2>'+esc(s.title)+'</h2>'+s.paragraphs.map(t=>'<p>'+esc(t)+'</p>').join('')+'<div class="lesson-formula"><span>KEY RELATIONSHIP</span><div>'+esc(s.formula)+'</div><p>'+esc(s.meaning)+'</p></div><aside class="lesson-caution"><strong>When this applies</strong><p>'+esc(s.condition)+'</p></aside>'}
  else if(step===3){const e=u.example;body='<span class="eyebrow">WORKED EXAMPLE</span><h2>'+esc(e.title)+'</h2><div class="lesson-given"><strong>Given</strong><p>'+esc(e.given)+'</p></div><ol class="lesson-steps">'+e.steps.map((t,i)=>'<li><span>'+String(i+1).padStart(2,'0')+'</span><p>'+esc(t)+'</p></li>').join('')+'</ol><div class="lesson-answer"><strong>Answer</strong><p>'+esc(e.answer)+'</p></div>'}
  else if(step===4){body='<span class="eyebrow">YOUR TURN</span><h2>Try before you reveal.</h2><p>'+esc(u.exercise.prompt)+'</p><label class="lesson-working-label" for="lesson-working">Your working (optional, saved in this browser)</label><textarea id="lesson-working" rows="5" placeholder="Write the formula, convert units, then substitute."></textarea><details class="lesson-solution"><summary>Reveal the worked solution</summary><p>'+esc(u.exercise.solution)+'</p></details><p class="notice">Compare your method, units and signs, not only your final number.</p>'+(u.practice?'<a class="text-link" href="#practice/'+u.practice+'">More related worked problems →</a>':'<a class="text-link" href="#lectures">Explore the question bank →</a>')}
  else{body='<span class="eyebrow">CHECK YOUR UNDERSTANDING</span><h2>Five questions. One clear goal.</h2><p>Check the main ideas and typical calculations from this unit. You will see an explanation after each answer. Score at least 4/5 to pass; retrying is allowed.</p><ul class="lesson-outcomes">'+u.outcomes.map(t=>'<li>'+esc(t)+'</li>').join('')+'<p class="lesson-score">Best checkpoint score: '+Math.round(p.best*100)+'%</p><button class="btn primary" type="button" data-course-check="'+u.id+'">Start checkpoint →</button>'}
  if(step===5&&p.best>=.8){body+='<div class="lesson-passed"><strong>Checkpoint passed.</strong><p>'+ (p.steps.every(Boolean)?'You have completed this unit. Continue when you are ready.':'Complete any remaining readings and practice steps to finish the unit.')+'</p>'+ (u.id<15?'<a class="btn primary" href="#learn/'+(u.id+1)+'/0">Next unit →</a>':'<a class="btn primary" href="#exam">Try a mock exam →</a>')+'</div>'}
  app.innerHTML='<div class="exam-heading"><a class="text-link" href="#course">← Learning path</a><span class="badge">UNIT '+String(u.id).padStart(2,'0')+' / 15</span></div><section class="lesson-heading"><div class="eyebrow">LEARN PHYSICS II</div><h1>'+esc(l.title)+'</h1></section><div class="lesson-layout"><aside class="panel lesson-sidebar"><nav aria-label="Unit steps">'+stageNames.map((name,i)=>'<a href="#learn/'+u.id+'/'+i+'" class="'+(i===step?'selected':'')+'" '+(i===step?'aria-current="step"':'')+'><span>'+(i<5&&p.steps[i]||i===5&&p.best>=.8?'✓':i+1)+'</span>'+name+'</a>').join('')+'</nav><p class="small muted">No locks. Follow the order or revisit any step.</p></aside><article class="panel lesson-body">'+body+'<div class="lesson-navigation">'+(step>0?'<a class="btn ghost" href="#learn/'+u.id+'/'+(step-1)+'">← Back</a>':'<a class="btn ghost" href="#course">All units</a>')+(step<5?'<button class="btn primary" type="button" data-course-complete="'+u.id+'" data-course-step="'+step+'">'+(p.steps[step]?'Continue':'Mark complete & continue')+' →</button>':'<a class="btn ghost" href="#prepare">Other practice modes →</a>')+'</div></article></div>';
  const working=document.getElementById('lesson-working');
  if(working){const wk=key()+':working:'+u.id;try{working.value=localStorage.getItem(wk)||''}catch{}working.oninput=()=>{try{localStorage.setItem(wk,working.value.slice(0,20000))}catch{}}}
 }
 function complete(id,step){const s=state();if(!s[id]||!Number.isInteger(step)||step<0||step>4)return;s[id].steps[step]=true;save(s);location.hash='learn/'+id+'/'+(step+1)}
 function checkpoint(id,score,total){if(total!==5||!Number.isInteger(score)||score<0||score>total)return;const s=state();if(!s[id])return;s[id].best=Math.max(s[id].best,score/total);save(s)}
 function startCheck(id){const u=COURSE_BANK.find(u=>u.id===Number(id));if(!u)return;const qs=all.filter(q=>q.lecture===u.id),applied=shuffle(qs.filter(q=>q.skill==='application')).slice(0,2),picked=[...applied,...shuffle(qs.filter(q=>!applied.some(a=>a.id===q.id))).slice(0,5-applied.length)];start(picked,'Unit '+u.id+' checkpoint','checkpoint');session.courseUnit=u.id;persist()}
 document.getElementById('app').addEventListener('click',e=>{const c=e.target.closest('[data-course-complete]'),q=e.target.closest('[data-course-check]');if(c)complete(Number(c.dataset.courseComplete),Number(c.dataset.courseStep));if(q)startCheck(Number(q.dataset.courseCheck))});
 return {overview,lesson,state,recommendation,progressText,checkpoint,startCheck};
})();

