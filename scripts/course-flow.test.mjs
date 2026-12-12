import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
async function boot(saved=new Map()){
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
 const window={PHYSICS_ACCOUNT:{id:'guest',isGuest:true},addEventListener(){},scrollTo(){},scrollY:0};
 const context=createContext({window,Date:Clock,document:{getElementById:element,querySelectorAll:()=>[],addEventListener(){},activeElement:{tagName:'BODY'},body:{dataset:{}}},localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},location:{hash:'#home'},addEventListener(type,fn){listeners.set(type,fn)},setTimeout,clearTimeout,setInterval(fn){const id=++intervalID;intervals.set(id,fn);return id},clearInterval:id=>intervals.delete(id),requestAnimationFrame:fn=>{fn();return 1},fetch:async()=>{requests++;throw Error('Unexpected guest network request')},AbortSignal});
 for(const name of ['math','course','mock-exam','practice','final-review','app']){
  const source=read('web/js/'+name+'.js').replace('__COURSE_BANK__',read('data/course.json')).replace('__PRACTICE_BANK__',read('data/practice.json')).replace('__QUESTION_BANK__',read('data/questions.json'));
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

