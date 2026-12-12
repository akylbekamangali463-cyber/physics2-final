const SESSION_COOKIE='__Host-physics_session',SESSION_SECONDS=60*60*24*14,ITERATIONS=100000;
const encode=new TextEncoder();
function hex(bytes){return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')}
function unhex(s){return Uint8Array.from(s.match(/.{2}/g)||[],v=>parseInt(v,16))}
function randomHex(n){return hex(crypto.getRandomValues(new Uint8Array(n)))}
async function digest(s){return hex(await crypto.subtle.digest('SHA-256',encode.encode(s)))}
async function passwordHash(password,salt,pepper,iterations=ITERATIONS){const hmac=await crypto.subtle.importKey('raw',encode.encode(pepper),{name:'HMAC',hash:'SHA-256'},false,['sign']);const protectedPassword=await crypto.subtle.sign('HMAC',hmac,encode.encode(password));const key=await crypto.subtle.importKey('raw',protectedPassword,'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(salt),iterations},key,256))}
function constantEqual(a,b){let diff=a.length^b.length;for(let i=0;i<64;i++)diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return diff===0}
function sessionToken(request){return (request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(SESSION_COOKIE+'='))?.slice(SESSION_COOKIE.length+1)||''}
function cookie(token,maxAge=SESSION_SECONDS){return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`}
async function getUser(request,env){const token=sessionToken(request);if(!env.DB||!/^[a-f0-9]{64}$/.test(token))return null;const result=await env.DB.prepare('SELECT a.id, a.display_name FROM app_sessions s JOIN app_accounts a ON a.id = s.user_id WHERE s.token_hash = ? AND s.expires > ?').bind(await digest(token),Date.now()).all();const row=result.results[0];return row?{id:row.id,displayName:row.display_name}:null}
function sameOrigin(request){const origin=request.headers.get('Origin');return !origin||origin===new URL(request.url).origin}
async function authRequest(request,env,action){
 if(request.method!=='POST')return json({error:'Method not allowed.'},405);
 if(!sameOrigin(request))return json({error:'Invalid request origin.'},403);
 if(action==='logout'){const token=sessionToken(request);if(token&&env.DB)await env.DB.prepare('DELETE FROM app_sessions WHERE token_hash = ?').bind(await digest(token)).run();const r=json({ok:true});r.headers.set('Set-Cookie',cookie('',0));return r}
 if(!env.DB)return json({error:'Account service is temporarily unavailable. Please try again.'},503);
 if(!['register','login'].includes(action))return json({error:'Not found.'},404);
 if(!env.AUTH_PASSWORD_PEPPER)return json({error:'Account service is temporarily unavailable. Please try again.'},503);
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return json({error:'JSON is required.'},415);
 const body=await request.text();if(body.length>4096)return json({error:'Request too large.'},413);let data;try{data=JSON.parse(body)}catch{return json({error:'Invalid request.'},400)}
 if(!data||typeof data!=='object'||Array.isArray(data))return json({error:'Invalid request.'},400);
 const email=typeof data.email==='string'?data.email.trim().toLowerCase():'',password=typeof data.password==='string'?data.password:'',name=typeof data.name==='string'?data.name.trim():'';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||password.length<8||password.length>128||(action==='register'&&(!name||name.length>60)))return json({error:action==='register'?'Enter your name, a valid email and a password of 8–128 characters.':'Enter a valid email and password.'},400);
 const now=Date.now(),windowEnd=(Math.floor(now/900000)+1)*900000,ip=request.headers.get('CF-Connecting-IP')||'unknown';
 await env.DB.prepare('DELETE FROM auth_rate_limits WHERE expires < ?').bind(now).run();
 const keys=[await digest('auth-ip|'+ip+'|'+windowEnd),await digest('auth-email|'+email+'|'+windowEnd)];
 await env.DB.batch(keys.map(key=>env.DB.prepare('INSERT INTO auth_rate_limits (rate_key, count, expires) VALUES (?, 1, ?) ON CONFLICT(rate_key) DO UPDATE SET count = count + 1').bind(key,windowEnd)));
 const rate=await env.DB.prepare('SELECT rate_key, count FROM auth_rate_limits WHERE rate_key IN (?, ?)').bind(...keys).all();if(rate.results.some(row=>row.count>(row.rate_key===keys[0]?40:12))){const r=json({error:'Too many attempts. Please try again in 15 minutes.'},429);r.headers.set('Retry-After','900');return r}
 const found=await env.DB.prepare('SELECT id, display_name, password_hash, password_salt, password_iterations FROM app_accounts WHERE email = ?').bind(email).all();let account=found.results[0];
 if(action==='register'){
  if(account)return json({error:'An account with this email already exists. Please log in.'},409);
  const salt=randomHex(16),hash=await passwordHash(password,salt,env.AUTH_PASSWORD_PEPPER);account={id:crypto.randomUUID(),display_name:name};
  try{await env.DB.prepare('INSERT INTO app_accounts (id, email, display_name, password_hash, password_salt, password_iterations, created) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(account.id,email,name,hash,salt,ITERATIONS,now).run()}catch(e){if(String(e).includes('UNIQUE'))return json({error:'An account with this email already exists. Please log in.'},409);throw e}
 }else{
  const hash=await passwordHash(password,account?.password_salt||'00000000000000000000000000000000',env.AUTH_PASSWORD_PEPPER,account?.password_iterations||ITERATIONS);
  if(!account||!constantEqual(hash,account.password_hash))return json({error:'Email or password is incorrect.'},401);
 }
 const token=randomHex(32);await env.DB.prepare('INSERT INTO app_sessions (token_hash, user_id, expires) VALUES (?, ?, ?)').bind(await digest(token),account.id,now+SESSION_SECONDS*1000).run();
 const response=json({ok:true,user:{id:account.id,displayName:account.display_name}},action==='register'?201:200);response.headers.set('Set-Cookie',cookie(token));return response;
}

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
function escaped(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function questionValid(id){return typeof id==='string'&&VALID_QUESTIONS.has(id)}
function rowRecord(row){return{correct:row.correct===1,attempts:row.attempts,updated:row.updated}}
async function progress(request,env,user){if(!user)return json({error:'Sign in to save your progress.'},401);if(!env.DB)return json({error:'Progress storage is temporarily unavailable.'},503);if(request.method==='GET'){const {results}=await env.DB.prepare('SELECT question_id, correct, attempts, updated FROM user_progress WHERE user_id = ?').bind(user.id).all();return json({records:Object.fromEntries(results.filter(row=>questionValid(row.question_id)).map(row=>[row.question_id,rowRecord(row)]))})}
 if(request.method!=='PUT')return json({error:'Method not allowed.'},405);
 const origin=request.headers.get('Origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'Invalid request origin.'},403);
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return json({error:'JSON is required.'},415);
 const text=await request.text();if(text.length>65536)return json({error:'Request too large.'},413);let data;try{data=JSON.parse(text)}catch{return json({error:'Invalid JSON.'},400)}
 if(!data||!data.records||typeof data.records!=='object'||Array.isArray(data.records))return json({error:'Invalid progress data.'},400);
 const entries=Object.entries(data.records);if(entries.length>300)return json({error:'Too many entries.'},400);const now=Date.now();
 for(const [id,v] of entries){if(!questionValid(id)||!v||typeof v.correct!=='boolean'||!Number.isInteger(v.attempts)||v.attempts<1||v.attempts>1000000||!Number.isSafeInteger(v.updated)||v.updated<0||v.updated>now+300000)return json({error:'Invalid progress entry.'},400)}
 if(entries.length)await env.DB.batch(entries.map(([id,v])=>env.DB.prepare('INSERT INTO user_progress (user_id, question_id, correct, attempts, updated) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, question_id) DO UPDATE SET correct = excluded.correct, attempts = MAX(user_progress.attempts, excluded.attempts), updated = excluded.updated WHERE excluded.updated >= user_progress.updated').bind(user.id,id,v.correct?1:0,v.attempts,Math.min(v.updated,now))));
 const {results}=await env.DB.prepare('SELECT question_id, correct, attempts, updated FROM user_progress WHERE user_id = ?').bind(user.id).all();return json({records:Object.fromEntries(results.filter(row=>questionValid(row.question_id)).map(row=>[row.question_id,rowRecord(row)]))});
}
export default {async fetch(request,env){try{const url=new URL(request.url);let user=null;try{user=await getUser(request,env)}catch(error){if(url.pathname.startsWith('/api/'))throw error}if(url.pathname.startsWith('/api/auth/'))return await authRequest(request,env,url.pathname.slice('/api/auth/'.length));if(url.pathname==='/api/progress')return await progress(request,env,user);if(url.pathname==='/api/me')return user?json({user}):json({user:null},401);if(url.pathname==='/favicon.ico')return new Response(null,{status:204});if(url.pathname!=='/'&&url.pathname!=='/index.html'&&url.pathname!=='/account')return new Response('Not found',{status:404});if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});const account=user||{id:'guest',displayName:'Guest',isGuest:true};let html=url.pathname==='/account'&&!user?GATE_HTML:APP_HTML.replace('__ACCOUNT_JSON__',()=>JSON.stringify(account).replace(/</g,'\\u003c')).replace('__ACCOUNT_LABEL__',()=>escaped(account.displayName));return new Response(request.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}})}catch{return json({error:'The service is temporarily unavailable. Please try again.'},503)}}};

