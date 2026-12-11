
;(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let preference;try{preference=localStorage.getItem('physics2-motion')}catch{}
 let active=preference!=='off'&&!reduce.matches;
 const backdrop=document.createElement('div');backdrop.className='scene-atmosphere';backdrop.setAttribute('aria-hidden','true');backdrop.innerHTML='<div class="scene-orb"></div><div class="scene-orb secondary"></div><div class="scene-wave"></div><div class="scene-wave second"></div>';document.body.prepend(backdrop);
 const toggle=document.createElement('button');toggle.className='motion-switch';toggle.type='button';toggle.setAttribute('aria-label','Toggle decorative animations');document.querySelector('footer').append(toggle);
 function sync(){document.body.classList.toggle('motion-off',!active);toggle.textContent=active?'Motion: on':'Motion: off';toggle.setAttribute('aria-pressed',String(active))}
 sync();toggle.onclick=()=>{active=!active&&!reduce.matches;sync();try{localStorage.setItem('physics2-motion',active?'on':'off')}catch{}};
 reduce.addEventListener?.('change',e=>{if(e.matches){active=false;sync()}});
 const main=document.getElementById('app'),bound=new WeakSet();
 const observer='IntersectionObserver' in window?new IntersectionObserver(items=>{items.forEach(item=>{if(item.isIntersecting){item.target.classList.add('visible');observer.unobserve(item.target)}})},{threshold:.08,rootMargin:'35px'}):null;
 if(observer)document.body.classList.add('motion-ready');
 function setup(){
  main.querySelectorAll('.hero,.lecture-card,.panel,.stat,.page-title,.quiz-panel').forEach((el,i)=>{
   if(bound.has(el))return;bound.add(el);
   if(observer){el.classList.add('reveal');el.style.setProperty('--reveal-delay',Math.min(i%4*65,195)+'ms');observer.observe(el)}
   if(!el.classList.contains('lecture-card'))return;
   let frame=0;
   function reset(){cancelAnimationFrame(frame);el.style.setProperty('--tilt-x','0deg');el.style.setProperty('--tilt-y','0deg')}
   el.addEventListener('pointermove',e=>{if(!active||e.pointerType!=='mouse'||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const b=el.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y=Math.max(0,Math.min(1,(e.clientY-b.top)/b.height));el.style.setProperty('--tilt-x',(0.5-y)*8+'deg');el.style.setProperty('--tilt-y',(x-.5)*10+'deg');el.style.setProperty('--light-x',x*100+'%');el.style.setProperty('--light-y',y*100+'%')})},{passive:true});
   el.addEventListener('pointerleave',reset);el.addEventListener('blur',reset);
  });
 }
 let pending=false;new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;setup()})}).observe(main,{childList:true,subtree:true});setup();
 document.addEventListener('visibilitychange',()=>{backdrop.style.visibility=document.hidden?'hidden':'visible'});
})();
