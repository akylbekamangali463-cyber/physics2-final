import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import worker from '../dist/worker.js';
const db=new DatabaseSync(':memory:');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())db.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
const DB={prepare(sql){return{bind(...args){return{async all(){return{results:db.prepare(sql).all(...args)}},async run(){return db.prepare(sql).run(...args)}}}}},async batch(stmts){db.exec('BEGIN');try{const result=[];for(const s of stmts)result.push(await s.run());db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}};
const env={DB,AUTH_PASSWORD_PEPPER:'test-only-pepper-not-for-production'};
function send(path='/',{body,method=body===undefined?'GET':'POST',cookie,headers={}}={}){return worker.fetch(new Request('https://physics.example'+path,{method,headers:{'CF-Connecting-IP':'192.0.2.10',...(cookie?{Cookie:cookie}:{}),...(body===undefined?{}:{'Content-Type':'application/json',Origin:'https://physics.example'}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})}),env)}
const credentials={name:'Alice',email:'alice@example.test',password:'Test account password 123!'};let aliceCookie,bobCookie;
test('landing offers independent accounts; anonymous progress is protected',async()=>{const r=await send('/');const html=await r.text();assert.equal(r.status,200);assert.match(html,/isGuest":true/);assert.match(html,/id="app"/);assert.doesNotMatch(html,/id="auth-form"/);assert.doesNotMatch(html,/signin-with-chatgpt/);assert.equal((await send('/api/progress')).status,401)});
test('registration hashes the password and issues a protected session',async()=>{const r=await send('/api/auth/register',{body:credentials});assert.equal(r.status,201);const c=r.headers.get('Set-Cookie');assert.match(c,/HttpOnly/);assert.match(c,/Secure/);assert.match(c,/SameSite=Lax/);aliceCookie=c.split(';')[0];const row=db.prepare('SELECT * FROM app_accounts WHERE email = ?').get(credentials.email);assert.notEqual(row.password_hash,credentials.password);assert.equal(row.password_hash.length,64);assert.equal(row.password_salt.length,32)});
test('duplicate accounts and incorrect passwords are rejected',async()=>{assert.equal((await send('/api/auth/register',{body:credentials})).status,409);assert.equal((await send('/api/auth/login',{body:{email:credentials.email,password:'Wrong password 123!'}})).status,401)});
test('email and password login works',async()=>{const r=await send('/api/auth/login',{body:{email:credentials.email,password:credentials.password}});assert.equal(r.status,200);aliceCookie=r.headers.get('Set-Cookie').split(';')[0];assert.equal((await(await send('/api/me',{cookie:aliceCookie})).json()).user.displayName,'Alice')});
test('saved progress is isolated by account',async()=>{const r=await send('/api/auth/register',{body:{name:'Bob',email:'bob@example.test',password:'Another test password 123!'}});assert.equal(r.status,201);bobCookie=r.headers.get('Set-Cookie').split(';')[0];const now=Date.now();assert.equal((await send('/api/progress',{cookie:aliceCookie,method:'PUT',body:{records:{'1-1':{correct:true,attempts:1,updated:now}}}})).status,200);assert.deepEqual((await(await send('/api/progress',{cookie:bobCookie})).json()).records,{});assert.equal((await(await send('/api/progress',{cookie:aliceCookie})).json()).records['1-1'].correct,true)});
test('invalid writes and cross-origin requests are rejected',async()=>{assert.equal((await send('/api/progress',{cookie:aliceCookie,method:'PUT',body:{records:{'16-1':{correct:true,attempts:1,updated:Date.now()}}}})).status,400);assert.equal((await send('/api/auth/login',{body:credentials,headers:{Origin:'https://untrusted.test'}})).status,403)});
test('logout revokes the session; forged tokens cannot authenticate',async()=>{assert.equal((await send('/api/auth/logout',{cookie:aliceCookie,method:'POST'})).status,200);assert.equal((await send('/api/me',{cookie:aliceCookie})).status,401);assert.equal((await send('/api/me',{cookie:'__Host-physics_session='+'0'.repeat(64)})).status,401)});

test('optional account page and guest access without database configuration',async()=>{const login=await send('/account');assert.match(await login.text(),/Continue without an account/);const guest=await worker.fetch(new Request('https://physics.example/'),{});assert.equal(guest.status,200);assert.match(await guest.text(),/isGuest":true/);const signedIn=await send('/',{cookie:bobCookie});const html=await signedIn.text();assert.match(html,/"displayName":"Bob"/);assert.doesNotMatch(html,/"isGuest":true/)});

test('guest answers persist across reloads without progress API calls',async()=>{
 const {createContext,runInContext}=await import('node:vm');
 const saved=new Map();let requests=0;
 function boot(){
  const elements=new Map();
  const element=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',addEventListener(){},querySelectorAll(selector){this.buttons=selector==='[data-final-answer]'?[...this.innerHTML.matchAll(/data-final-answer="(\d+)"/g)].map(m=>({dataset:{finalAnswer:m[1]}})):[];return this.buttons},querySelector(){return null}});return elements.get(id)};
  const window={PHYSICS_ACCOUNT:{id:'guest',isGuest:true},addEventListener(){},scrollTo(){}};
  const context=createContext({window,document:{getElementById:element,querySelectorAll:()=>[],addEventListener(){},activeElement:{tagName:'BODY'}},localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},location:{hash:'#home'},addEventListener(){},setTimeout,clearTimeout,fetch:async()=>{requests++;throw Error('Guest must not sync')},AbortSignal});
  const source=readFileSync(new URL('../web/js/app.js',import.meta.url),'utf8').replace('__QUESTION_BANK__',readFileSync(new URL('../data/questions.json',import.meta.url),'utf8'));
  runInContext(readFileSync(new URL('../web/js/math.js',import.meta.url),'utf8'),context);runInContext(readFileSync(new URL('../web/js/practice.js',import.meta.url),'utf8').replace('__PRACTICE_BANK__',readFileSync(new URL('../data/practice.json',import.meta.url),'utf8')),context);runInContext(readFileSync(new URL('../web/js/final-review.js',import.meta.url),'utf8'),context);runInContext(source,context);return context;
 }
 const first=boot();await new Promise(resolve=>setImmediate(resolve));
 runInContext("start(lectures[0].questions,'Guest test','lecture');choose(0)",first);
 assert.equal(saved.size,2);
 const second=boot();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(runInContext('Object.keys(records).length',second),1);
 assert.equal(runInContext('session.answers.length',second),1);
 runInContext('flushCloudProgress()',second);
 assert.equal(requests,0);
 runInContext("location.hash='#document/solutions/35';route()",second);
 assert.match(runInContext("document.getElementById('app').innerHTML",second),/Tungsten filament/);
 assert.doesNotMatch(runInContext("document.getElementById('app').innerHTML",second),/<iframe/);
 assert.equal(runInContext('window.PHYSICS_PRACTICES.flatMap(g=>g.tasks).length',second),89);
 runInContext("location.hash='#document/solutions/31';route()",second);
 assert.match(runInContext("document.getElementById('app').innerHTML",second),/De Broglie wavelength/);
 runInContext("location.hash='#materials';route()",second);
 assert.match(runInContext("document.getElementById('app').innerHTML",second),/Practice problems &amp; solutions/);
 assert.match(runInContext("document.getElementById('app').innerHTML",second),/document\/solutions\/39/);
 runInContext("location.hash='#document/final/14';route()",second);
 assert.match(runInContext("document.getElementById('app').innerHTML",second),/Compton scattering/);
 assert.doesNotMatch(runInContext("document.getElementById('app').innerHTML",second),/<iframe/);
 assert.equal(runInContext('window.PHYSICS_FINAL_ITEMS.length',second),10);
 runInContext("document.getElementById('app').buttons[1].onclick()",second);
 assert.match(runInContext("document.getElementById('app').innerHTML",second),/Correct\./);
 runInContext("location.hash='#document/final/999';route()",second);
 assert.match(runInContext("document.getElementById('app').innerHTML",second),/Bohr model/);
});


test('current question IDs are accepted and retired IDs are rejected without deleting historical rows',async()=>{
 const current=await send('/api/progress',{cookie:bobCookie,method:'PUT',body:{records:{'1-21':{correct:true,attempts:1,updated:Date.now()}}}});assert.equal(current.status,200);
 const retired=await send('/api/progress',{cookie:bobCookie,method:'PUT',body:{records:{'1-2':{correct:true,attempts:1,updated:Date.now()}}}});assert.equal(retired.status,400);
 const user=(await(await send('/api/me',{cookie:bobCookie})).json()).user;
 db.prepare('INSERT INTO user_progress VALUES (?, ?, ?, ?, ?)').run(user.id,'1-2',1,1,Date.now());
 const records=(await(await send('/api/progress',{cookie:bobCookie})).json()).records;assert.ok(records['1-21']);assert.equal(records['1-2'],undefined);
});
test('public theory remains available if session lookup storage is temporarily unavailable',async()=>{
 const failingDB={prepare(){throw Error('Test database offline')}};
 const r=await worker.fetch(new Request('https://physics.example/',{headers:{Cookie:bobCookie}}),{DB:failingDB});assert.equal(r.status,200);assert.match(await r.text(),/isGuest":true/);
 const api=await worker.fetch(new Request('https://physics.example/api/me',{headers:{Cookie:bobCookie}}),{DB:failingDB});assert.equal(api.status,503);
});
