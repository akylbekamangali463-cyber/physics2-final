;(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 let preference;try{preference=localStorage.getItem('physics2-motion')}catch{}
 let active=preference==='on'&&!reduce.matches;
 const toggle=document.createElement('button');toggle.className='motion-switch';toggle.type='button';toggle.setAttribute('aria-label','Decorative effects');
 (document.getElementById('motion-control')||document.querySelector('footer')).append(toggle);
 let frame=0,target=null;
 function reset(){cancelAnimationFrame(frame);frame=0;if(target){target.style.removeProperty('--tilt-x');target.style.removeProperty('--tilt-y');target=null}}
 function sync(){document.body.classList.toggle('motion-off',!active);toggle.textContent=active?'Effects: on':'Effects: off';toggle.setAttribute('aria-pressed',String(active));if(!active)reset()}
 sync();toggle.onclick=()=>{active=!active&&!reduce.matches;sync();try{localStorage.setItem('physics2-motion',active?'on':'off')}catch{}};
 reduce.addEventListener?.('change',e=>{if(e.matches){active=false;sync()}});
 const main=document.getElementById('app');
 main.addEventListener('pointermove',e=>{
  if(!active||document.hidden||e.pointerType!=='mouse'||!fine.matches)return;
  const card=e.target.closest('.lecture-card');if(!card){reset();return}
  if(target!==card){reset();target=card}if(frame)return;
  const x=e.clientX,y=e.clientY;
  frame=requestAnimationFrame(()=>{frame=0;if(!target?.isConnected)return;const b=target.getBoundingClientRect();target.style.setProperty('--tilt-x',(.5-(y-b.top)/b.height)*4+'deg');target.style.setProperty('--tilt-y',((x-b.left)/b.width-.5)*4+'deg')});
 },{passive:true});
 main.addEventListener('pointerleave',reset);addEventListener('hashchange',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
 // Cards animate only when effects are explicitly enabled and the cover is on screen.
 const observer='IntersectionObserver'in window?new IntersectionObserver(items=>{for(const item of items)item.target.classList.toggle('cover-paused',!item.isIntersecting)},{rootMargin:'80px'}):null;
 function observeCovers(){reset();observer?.disconnect();main.querySelectorAll('.lecture-card').forEach(card=>{card.classList.add('cover-paused');observer?.observe(card)})}
 // Only full page replacement matters. Input, timer and feedback mutations are ignored.
 new MutationObserver(observeCovers).observe(main,{childList:true});observeCovers();
})();
