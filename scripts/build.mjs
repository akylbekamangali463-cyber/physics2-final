import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const bank=JSON.parse(await readFile(resolve(root,'data/questions.json'),'utf8'));
if(bank.length!==15||bank.some(l=>l.questions.length!==20))throw Error('Expected 15 lectures with 20 questions each.');
const questions=new Set();for(const l of bank)for(const q of l.questions){if(questions.has(q.id))throw Error('Duplicate question ID.');questions.add(q.id);if(new Set([q.answer,...q.distractors]).size!==4||!q.explanation)throw Error('Invalid question '+q.id)}
const practiceBank=JSON.parse(await readFile(resolve(root,'data/practice.json'),'utf8'));
if(practiceBank.length!==10||practiceBank.flatMap(g=>g.tasks).length!==89||practiceBank.some(g=>g.tasks.some(t=>!t.prompt||!t.formula||!t.steps.length||!t.answer)))throw Error('Invalid native practice bank.');
const courseBank=JSON.parse(await readFile(resolve(root,'data/course.json'),'utf8'));
if(courseBank.length!==15||courseBank.some((u,i)=>u.id!==i+1||u.sections.length!==3||!u.exercise||!u.terms?.length||u.terms.some(t=>!t.term||!t.definition||!t.example)||u.sections.some(s=>!s.paragraphs.length||!s.formula||!s.intuition||!s.miniExample||!s.commonMistake||!s.recall?.question||!s.recall?.answer)))throw Error('Invalid theory course.');
const paperBank=JSON.parse(await readFile(resolve(root,'data/past-papers.json'),'utf8'));
if(new Set(paperBank.items.map(q=>q.id)).size!==paperBank.items.length||paperBank.items.some(q=>!paperBank.topics[q.topic]||q.choices.length!==4||new Set(q.choices).size!==4||!Number.isInteger(q.answer)||!q.choices[q.answer]||!q.steps.length||q.sources.some(id=>!paperBank.sources.some(s=>s.id===id))))throw Error('Invalid past-paper bank.');
const paperJSON=JSON.stringify(paperBank),paperName='past-papers-'+createHash('sha256').update(paperJSON).digest('hex').slice(0,12)+'.json';
await mkdir(resolve(root,'public/assets'),{recursive:true});await writeFile(resolve(root,'public/assets',paperName),paperJSON);
const atlasBytes=await readFile(resolve(root,'web/assets/lecture-atlas.png'));
const atlasName='lecture-atlas-'+createHash('sha256').update(atlasBytes).digest('hex').slice(0,12)+'.png';
const atlas='/assets/'+atlasName;
await mkdir(resolve(root,'public/assets'),{recursive:true});
await writeFile(resolve(root,'public/assets',atlasName),atlasBytes);
async function page(name){let html=await readFile(resolve(root,'web',name+'.html'),'utf8');const css=((await readFile(resolve(root,'web',name+'.css'),'utf8'))+(name==='app'?'\n'+await readFile(resolve(root,'web/studio.css'),'utf8')+'\n'+await readFile(resolve(root,'web/course.css'),'utf8'):'')).replaceAll('assets/lecture-atlas.png',atlas);html=html.replace('<link rel="stylesheet" href="'+name+'.css">',()=>'<style>'+css+'</style>');for(const match of [...html.matchAll(/<script src="(js\/[^\"]+)"><\/script>/g)]){let script=await readFile(resolve(root,'web',match[1]),'utf8');script=script.replace('__PAST_PAPERS_URL__',()=>JSON.stringify('/assets/'+paperName)).replace('__QUESTION_BANK__',()=>JSON.stringify(bank)).replace('__PRACTICE_BANK__',()=>JSON.stringify(practiceBank)).replace('__COURSE_BANK__',()=>JSON.stringify(courseBank));html=html.replace(match[0],()=>'<script>'+script.replaceAll('</script','<\\/script')+'</script>')}return html}
const app=await page('app'),login=await page('login'),server=await readFile(resolve(root,'src/worker.js'),'utf8');await mkdir(resolve(root,'dist'),{recursive:true});await writeFile(resolve(root,'dist/worker.js'),'const VALID_QUESTIONS=new Set('+JSON.stringify([...questions])+');\nconst APP_HTML='+JSON.stringify(app)+';\nconst GATE_HTML='+JSON.stringify(login)+';\n'+server);console.log('Built dist/worker.js · '+questions.size+' questions · 15 theory units · 3 themes.');


