import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const bank=JSON.parse(await readFile(resolve(root,'data/questions.json'),'utf8'));
if(bank.length!==15||bank.some(l=>l.questions.length!==20))throw Error('Expected 15 lectures with 20 questions each.');
const questions=new Set();for(const l of bank)for(const q of l.questions){if(questions.has(q.id))throw Error('Duplicate question ID.');questions.add(q.id);if(new Set([q.answer,...q.distractors]).size!==4||!q.explanation)throw Error('Invalid question '+q.id)}
const practiceBank=JSON.parse(await readFile(resolve(root,'data/practice.json'),'utf8'));
if(practiceBank.length!==10||practiceBank.flatMap(g=>g.tasks).length!==89||practiceBank.some(g=>g.tasks.some(t=>!t.prompt||!t.formula||!t.steps.length||!t.answer)))throw Error('Invalid native practice bank.');
const atlas='data:image/png;base64,'+(await readFile(resolve(root,'web/assets/lecture-atlas.png'))).toString('base64');
async function page(name){let html=await readFile(resolve(root,'web',name+'.html'),'utf8');const css=((await readFile(resolve(root,'web',name+'.css'),'utf8'))+(name==='app'?'\n'+await readFile(resolve(root,'web/studio.css'),'utf8'):'')).replaceAll('assets/lecture-atlas.png',atlas);html=html.replace('<link rel="stylesheet" href="'+name+'.css">',()=>'<style>'+css+'</style>');for(const match of [...html.matchAll(/<script src="(js\/[^\"]+)"><\/script>/g)]){let script=await readFile(resolve(root,'web',match[1]),'utf8');script=script.replace('__QUESTION_BANK__',()=>JSON.stringify(bank)).replace('__PRACTICE_BANK__',()=>JSON.stringify(practiceBank));html=html.replace(match[0],()=>'<script>'+script.replaceAll('</script','<\\/script')+'</script>')}return html}
const app=await page('app'),login=await page('login'),server=await readFile(resolve(root,'src/worker.js'),'utf8');await mkdir(resolve(root,'dist'),{recursive:true});await writeFile(resolve(root,'dist/worker.js'),'const APP_HTML='+JSON.stringify(app)+';\nconst GATE_HTML='+JSON.stringify(login)+';\n'+server);console.log('Built dist/worker.js · '+questions.size+' questions · 4 themes.');
