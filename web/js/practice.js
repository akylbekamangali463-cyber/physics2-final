const PRACTICE_BANK=__PRACTICE_BANK__;
window.PHYSICS_PRACTICES=PRACTICE_BANK;
window.renderPracticeStudy=function(page=1,practiceId=null){
 const group=practiceId?PRACTICE_BANK.find(g=>g.id===Number(practiceId)):([...PRACTICE_BANK].reverse().find(g=>g.page<=Number(page))||PRACTICE_BANK[0]);
 if(!group){location.hash='materials';return}
 const key='physics2-practice-reviewed-v1:'+window.PHYSICS_ACCOUNT.id;
 let reviewed={};try{reviewed=JSON.parse(localStorage.getItem(key))||{}}catch{}
 if(!reviewed||typeof reviewed!=='object'||Array.isArray(reviewed))reviewed={};
 const index=PRACTICE_BANK.indexOf(group),done=group.tasks.filter(t=>reviewed[t.id]===true).length;
 const app=document.getElementById('app');
 const card=t=>'<article class="panel practice-task" id="practice-task-'+t.id+'"><div class="practice-task-top"><span class="badge">'+(t.referenceOnly?'REFERENCE ACTIVITY':'WORKED PROBLEM')+'</span><span class="small muted">Source · p. '+t.page+'</span></div><h2>'+esc(t.title)+'</h2><p class="practice-prompt">'+esc(t.prompt)+'</p><details class="practice-solution"><summary>Show formula & solution / Показать решение</summary><div class="formula practice-formula">'+esc(t.formula)+'</div><ol lang="ru">'+t.steps.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol>'+(t.grid?'<div class="sudoku-wrap"><table class="practice-sudoku" aria-label="Solved Sudoku grid"><tbody>'+t.grid.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'')+'<div class="practice-answer" lang="ru"><span>ANSWER / ОТВЕТ</span><p>'+esc(t.answer)+'</p></div></details><div class="practice-task-bottom"><button class="btn '+(reviewed[t.id]?'':'ghost')+'" type="button" data-reviewed="'+t.id+'" aria-pressed="'+String(reviewed[t.id]===true)+'">'+(reviewed[t.id]?'✓ Reviewed · mark unread':'Mark as reviewed')+'</button></div></article>';
 app.innerHTML='<div class="exam-heading"><a class="text-link" href="#materials">← Study materials</a><a class="text-link" href="/materials/worked-solutions.pdf#page='+group.page+'" target="_blank" rel="noopener">Original PDF ↗</a></div><section class="practice-intro"><div class="eyebrow">WORKED SOLUTIONS · PRACTICE '+group.id+'</div><h1>'+esc(group.title.replace(/^Practice \d+ [—-] /,''))+'</h1><p>Read the problem, try it yourself, then reveal the formula and worked solution. English problems · Russian explanations.</p></section><div class="practice-layout"><aside class="panel practice-sidebar"><label class="eyebrow" for="practice-select">CHOOSE A PRACTICE</label><select id="practice-select">'+PRACTICE_BANK.map(g=>'<option value="'+g.id+'" '+(g.id===group.id?'selected':'')+'>'+esc(g.title)+'</option>').join('')+'</select><p class="small muted" id="practice-reviewed-count">'+done+' / '+group.tasks.length+' reviewed in this practice</p><div class="track"><span id="practice-reviewed-track" style="width:'+done/group.tasks.length*100+'%"></span></div><nav aria-label="Practice activities">'+group.tasks.map(t=>'<a class="practice-task-link" href="#practice/'+group.id+'/'+t.id+'">'+esc(t.title)+'</a>').join('')+'</nav><p class="small muted">Review marks stay in this browser. They are separate from the 300 lecture questions.</p></aside><div><div class="practice-search"><label for="practice-search">Find a problem</label><input class="search" id="practice-search" type="search" placeholder="Search titles, topics or values…"><span class="small muted">'+group.tasks.length+' activities</span></div><div class="practice-task-list">'+group.tasks.map(card).join('')+'</div><div class="exam-bottom">'+(index>0?'<a class="btn" href="#practice/'+PRACTICE_BANK[index-1].id+'">← Previous practice</a>':'<a class="btn" href="#materials">All materials</a>')+(index<PRACTICE_BANK.length-1?'<a class="btn primary" href="#practice/'+PRACTICE_BANK[index+1].id+'">Next practice →</a>':'<a class="btn primary" href="#document/final">Final exam practice →</a>')+'</div></div></div>';
 document.getElementById('practice-select').onchange=e=>{location.hash='practice/'+e.target.value};
 document.getElementById('practice-search').oninput=e=>{
  const term=e.target.value.trim().toLowerCase();
  const shown=group.tasks.filter(t=>(t.title+' '+t.prompt+' '+t.formula).toLowerCase().includes(term));
  app.querySelector('.practice-task-list').innerHTML=shown.length?shown.map(card).join(''):'<div class="panel"><p>No matching problems in this practice.</p></div>';
 };
 // A single delegated handler is replaced on each render, including after filtering.
 app.onclick=e=>{
  const button=e.target.closest('[data-reviewed]');if(!button||!group.tasks.some(t=>t.id===button.dataset.reviewed))return;
  const id=button.dataset.reviewed;reviewed[id]=reviewed[id]!==true;
  try{localStorage.setItem(key,JSON.stringify(reviewed))}catch{}
  button.textContent=reviewed[id]?'✓ Reviewed · mark unread':'Mark as reviewed';button.setAttribute('aria-pressed',String(reviewed[id]===true));
  const count=group.tasks.filter(t=>reviewed[t.id]===true).length;
  document.getElementById('practice-reviewed-count').textContent=count+' / '+group.tasks.length+' reviewed in this practice';
  document.getElementById('practice-reviewed-track').style.width=count/group.tasks.length*100+'%';
 };
};

