import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
async function boot(saved=new Map(),paperFetch=null){
 const elements=new Map(),listeners=new Map(),intervals=new Map();let clock=Date.now(),intervalID=0,requests=0;
 function element(id){
  if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',value:'',style:{},events:{},controls:{},addEventListener(type,fn){(this.events[type]??=[]).push(fn)},querySelectorAll(selector){
   const match=/^\[data-([a-z-]+)\]$/.exec(selector);if(!match)return[];
   const attr=match[1],key=attr.replace(/-([a-z])/g,(_,x)=>x.toUpperCase()),regex=new RegExp('data-'+attr+'="([^"]*)"','g');
   this.controls[selector]=[...this.innerHTML.matchAll(regex)].map(m=>({dataset:{[key]:m[1]},style:{},setAttribute(){}}));
   return this.controls[selector];
  },querySelector(selector){return selector==='.practice-task-list'?element('practice-list'):null},setAttribute(){},scrollIntoView(){}});
  return elements.get(id);
 }
 class Clock extends Date{static now(){return clock}}
 const window={...(paperFetch?{}:{PHYSICS_PAST_PAPERS:JSON.parse(read('data/past-papers.json'))}),PHYSICS_ACCOUNT:{id:'guest',isGuest:true},addEventListener(){},scrollTo(){},scrollY:0};
 const context=createContext({window,Date:Clock,document:{getElementById:element,querySelectorAll:()=>[],addEventListener(){},activeElement:{tagName:'BODY'},body:{dataset:{}}},localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},location:{hash:'#home'},addEventListener(type,fn){listeners.set(type,fn)},setTimeout,clearTimeout,setInterval(fn){const id=++intervalID;intervals.set(id,fn);return id},clearInterval:id=>intervals.delete(id),requestAnimationFrame:fn=>{fn();return 1},fetch:async url=>{requests++;if(paperFetch&&String(url).includes('past-papers-'))return paperFetch();throw Error('Unexpected guest network request')},AbortSignal});
 for(const name of ['math','course','mock-exam','practice','final-review','past-papers','app']){
  const source=read('web/js/'+name+'.js').replace('__PAST_PAPERS_URL__',JSON.stringify('/assets/past-papers-test.json')).replace('__COURSE_BANK__',read('data/course.json')).replace('__PRACTICE_BANK__',read('data/practice.json')).replace('__QUESTION_BANK__',read('data/questions.json'));
  runInContext(source,context);
 }
 await new Promise(resolve=>setImmediate(resolve));
 const run=source=>runInContext(source,context),route=hash=>{context.location.hash=hash;run('route()')};
 return {run,route,saved,element,context,advance:ms=>clock+=ms,requests:()=>requests,intervals};
}
test('all 15 units provide three substantive readings, an example and a self-check problem',async()=>{
 const t=await boot();
 assert.equal(t.run('window.PHYSICS_COURSE.length'),15);
 for(let id=1;id<=15;id++){t.route('#learn/'+id+'/0');assert.match(t.element('app').innerHTML,/KEY RELATIONSHIP/);t.route('#learn/'+id+'/3');assert.match(t.element('app').innerHTML,/WORKED EXAMPLE/);t.route('#learn/'+id+'/4');assert.match(t.element('app').innerHTML,/Reveal the worked solution/)}
 assert.equal(t.requests(),0);
});
test('reading marks persist; checkpoint success alone does not falsely complete unread lessons',async()=>{
 const t=await boot();t.run('window.PhysicsCourse.checkpoint(1,5,5)');
 assert.match(t.run('window.PhysicsCourse.progressText()'),/^0/);
 for(let step=0;step<5;step++){
  t.route('#learn/1/'+step);
  const target={closest:selector=>selector==='[data-course-complete]'?{dataset:{courseComplete:'1',courseStep:String(step)}}:null};
  for(const fn of t.element('app').events.click)fn({target});
 }
 assert.match(t.run('window.PhysicsCourse.progressText()'),/^1/);
 assert.equal(t.run('window.PhysicsCourse.recommendation().unit'),2);
 const reload=await boot(t.saved);assert.equal(reload.run('window.PhysicsCourse.recommendation().unit'),2);
});
test('a real five-question checkpoint checks answers and records its unit result',async()=>{
 const t=await boot();t.run('window.PhysicsCourse.startCheck(3)');t.route('#quiz');
 assert.equal(t.run('session.ids.length'),5);
 assert.equal(t.run('session.courseUnit'),3);
 t.run("for(let i=0;i<5;i++){const q=byId(session.ids[session.index]);choose(session.options[session.index].indexOf(q.answer));next()}");
 assert.equal(t.run('window.PhysicsCourse.state()[3].best'),1);
 assert.match(t.element('app').innerHTML,/Checkpoint passed/);
});
test('mock exam spans all 15 units, hides feedback, resumes and grades only once',async()=>{
 const t=await boot();t.run('window.PhysicsExam.startExam()');t.route('#exam');
 assert.equal(t.run('new Set(window.PhysicsExam.load().ids.map(id=>byId(id).lecture)).size'),15);
 for(let i=0;i<20;i++){
  const correct=t.run('(()=>{const e=window.PhysicsExam.load();return e.options[e.index].indexOf(byId(e.ids[e.index]).answer)})()');
  t.element('app').controls['[data-mock-answer]'][correct].onclick();
  assert.doesNotMatch(t.element('app').innerHTML,/Correct answer:/);
  if(i<19)t.element('mock-next').onclick();
 }
 const reloaded=await boot(t.saved);reloaded.route('#exam');
 assert.equal(reloaded.run('Object.keys(window.PhysicsExam.load().answers).length'),20);
 reloaded.element('mock-finish').onclick();
 assert.match(reloaded.element('app').innerHTML,/100% correct/);
 const attempts=reloaded.run('Object.values(records).reduce((n,v)=>n+v.attempts,0)');
 reloaded.route('#exam');assert.equal(reloaded.run('Object.values(records).reduce((n,v)=>n+v.attempts,0)'),attempts);
});
test('mock exam expires by wall-clock deadline and marks unanswered items incorrect',async()=>{
 const t=await boot();t.run('window.PhysicsExam.startExam()');t.route('#exam');t.advance(30*60*1000+1);t.route('#exam');
 assert.match(t.element('app').innerHTML,/0% correct/);assert.match(t.element('app').innerHTML,/20 unanswered/);
 assert.equal(t.intervals.size,0);
});
test('corrupt quiz state and retired-question progress do not break the application',async()=>{
 const saved=new Map([['physics2-session-v2:guest',JSON.stringify({ids:['1-1'],options:[['wrong']],answers:[],index:0,title:'Broken'})],['physics2-progress-v2:guest',JSON.stringify({'1-2':{correct:true,attempts:1,updated:Date.now()},'1-1':{correct:true,attempts:1,updated:Date.now()},'1-3':{correct:'yes',attempts:-1,updated:0}})]]);
 const t=await boot(saved);assert.equal(t.run('session'),null);assert.equal(t.run('Object.keys(records).join()'),'1-1');assert.match(t.element('app').innerHTML,/A clearer view/);
});
test('83 physics problems include complete readable mathematics and the 6 incomplete references stay optional',async()=>{
 const t=await boot();const bank=JSON.parse(read('data/practice.json')),physics=bank.flatMap(g=>g.tasks).filter(x=>!x.referenceOnly);
 assert.equal(physics.length,83);
 for(const p of physics){assert.ok(p.given&&p.goal&&p.method&&p.unitCheck&&p.note);assert.ok(p.equations.length);for(const eq of p.equations){const html=t.context.window.PhysicsMath.math(eq);assert.doesNotMatch(html,/math-fallback/);assert.match(html,/<math/)}}
 t.route('#practice/12');const html=t.element('app').innerHTML;
 assert.match(html,/FULL ALGEBRA &amp; NUMERICAL SUBSTITUTION|FULL ALGEBRA & NUMERICAL SUBSTITUTION/);
 assert.match(html,/<mfrac>/);assert.match(html,/Optional source references/);assert.doesNotMatch(html,/[А-Яа-яЁё]{3}/);
});
test('legacy theme preferences migrate to the three supported reading themes',()=>{
 for(const [old,wanted] of [['classic','paper'],['ocean','slate'],['violet','slate'],['gold','gold']]){
  const c={document:{body:{dataset:{}}},localStorage:{getItem:()=>old}};createContext(c);runInContext(read('web/js/theme-bootstrap.js'),c);assert.equal(c.document.body.dataset.theme,wanted);
 }
});



test('expanded theory and glossary remain available across every topic',async()=>{
 const t=await boot();let terms=0;
 for(let id=1;id<=15;id++){
  for(let step=0;step<3;step++){
   t.route('#learn/'+id+'/'+step);const html=t.element('app').innerHTML;
   assert.match(html,/Start with the physical picture/);assert.match(html,/See the idea in use/);assert.match(html,/Common mistake/);assert.match(html,/Quick check:/);assert.match(html,/Key terms in plain English/);
   assert.doesNotMatch(html,/undefined|href="#lesson-/);
  }
  t.route('#glossary/'+id);const html=t.element('app').innerHTML;
  const unit=JSON.parse(read('data/course.json'))[id-1];terms+=unit.terms.length;
  assert.equal((html.match(/class="panel glossary-card"/g)||[]).length,unit.terms.length);
  assert.match(html,new RegExp('href="#learn/'+id+'/0"'));
 }
 t.route('#glossary');assert.equal((t.element('app').innerHTML.match(/class="panel glossary-card"/g)||[]).length,terms);
 assert.equal(terms,78);
});
test('term filtering preserves the typed query and reports empty results',async()=>{
 const t=await boot();t.route('#glossary');
 const cards=[{textContent:'Photon: a quantum of electromagnetic energy',hidden:false},{textContent:'Amplitude: maximum displacement',hidden:false}];
 const app=t.element('app');app.querySelectorAll=selector=>selector==='.glossary-card'?cards:[];
 const input=t.element('term-search');input.value='photon';input.oninput();
 assert.equal(cards[0].hidden,false);assert.equal(cards[1].hidden,true);assert.equal(input.value,'photon');assert.equal(t.element('term-count').textContent,'1 matching terms');
 input.value='not-a-term';input.oninput();assert.equal(t.element('terms-empty').hidden,false);
 input.value='';input.oninput();assert.equal(cards.filter(c=>!c.hidden).length,2);assert.equal(t.element('terms-empty').hidden,true);
});


test('past-paper pack preserves eight sheets, deduplicates repeats and renders every worked expression',async()=>{
 const t=await boot(),bank=JSON.parse(read('data/past-papers.json'));
 assert.equal(bank.sources.length,8);assert.equal(bank.items.length,75);assert.equal(new Set(bank.items.map(q=>q.id)).size,75);
 assert.equal(bank.items.filter(q=>q.kind==='problem').length,30);
 const dark=bank.items.find(q=>q.id==='dark-rings');assert.deepEqual(dark.sources,['ticket-1','ticket-2']);
 for(const q of bank.items){
  assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert.equal(q.choices[q.answer],q.answerText);
  assert.ok(bank.topics[q.topic]);assert.ok(q.steps.length&&q.check);
  for(const eq of q.equations)assert.doesNotMatch(t.context.window.PhysicsMath.math(eq),/math-fallback/);
  t.route('#past-papers/all/'+q.id);const html=t.element('app').innerHTML;
  assert.match(html,/THE THEORY BESIDE THE QUESTION/);assert.match(html,/Full solution/);assert.doesNotMatch(html,/undefined/);
 }
 t.route('#prepare');assert.match(t.element('app').innerHTML,/href="#past-papers"/);
});
test('past-paper answers are validated, persisted and kept separate from lecture progress',async()=>{
 const t=await boot(),bank=JSON.parse(read('data/past-papers.json')),q=bank.items.find(q=>q.id==='photo-275');
 t.route('#past-papers/ticket-1/photo-275');assert.doesNotMatch(t.element('app').innerHTML,/Checked answer:/);
 const target={closest:selector=>selector==='[data-paper-answer]'?{dataset:{paperAnswer:String(q.answer)}}:null};
 for(const fn of t.element('app').events.click)fn({target});
 assert.match(t.element('app').innerHTML,/Checked answer:/);assert.equal(t.run('Object.keys(records).length'),0);
 const reloaded=await boot(t.saved);reloaded.route('#past-papers/ticket-1/photo-275');assert.match(reloaded.element('app').innerHTML,/Correct\./);
 const retryTarget={closest:selector=>selector==='[data-paper-retry]'?{}:null};for(const fn of reloaded.element('app').events.click)fn({target:retryTarget});
 assert.doesNotMatch(reloaded.element('app').innerHTML,/Checked answer:/);
});
test('past-paper question data loads on demand and a late response cannot replace another lesson',async()=>{
 let resolve;const pending=new Promise(r=>resolve=r),t=await boot(new Map(),()=>pending);
 assert.equal(t.requests(),0);t.route('#past-papers');assert.equal(t.requests(),1);assert.match(t.element('app').innerHTML,/Loading the past-paper/);
 t.route('#learn/1/0');resolve({ok:true,json:async()=>JSON.parse(read('data/past-papers.json'))});await new Promise(r=>setImmediate(r));
 assert.match(t.element('app').innerHTML,/Start with the physical picture/);assert.doesNotMatch(t.element('app').innerHTML,/unique questions/);
 t.route('#past-papers');assert.match(t.element('app').innerHTML,/75 unique questions/);assert.equal(t.requests(),1);
});
test('checked source discrepancies follow stated data rather than forcing a printed answer',()=>{
 const bank=JSON.parse(read('data/past-papers.json')),get=id=>bank.items.find(q=>q.id===id);
 const h=6.62e-34,c=3e8,me=9.1e-31,work=h*c/275e-9,kinetic=h*c/180e-9-work,speed=Math.sqrt(2*kinetic/me);
 assert.ok(Math.abs(work/1e-19-7.22)<.01);assert.ok(Math.abs(kinetic/1e-19-3.81)<.01);assert.ok(Math.abs(speed/1e5-9.15)<.01);
 assert.match(get('photo-275').answerText,/3.81/);assert.ok(get('photo-275').sourceNote);
 assert.match(get('alpha-composition').answerText,/Two protons and two neutrons/);
 const n=3*589e-9*10/(3.65e-3)**2;assert.ok(Math.abs(n-1.33)<.01);assert.match(get('rings-liquid').answerText,/1.33/);
 const capacitance=1/((2*Math.PI*c/600)**2*40e-6),relative=capacitance/(8.85e-12*.01/1e-4);assert.ok(Math.abs(relative-2.86)<.01);
 assert.match(get('lc-dielectric').answerText,/2.86/);
});
