
;(()=>{
 const allowed=['gold','paper','slate'];const legacy={classic:'paper',ocean:'slate',violet:'slate'};const select=document.getElementById('theme-select');
 function apply(value){const mapped=legacy[value]||value,t=allowed.includes(mapped)?mapped:'paper';document.body.dataset.theme=t;select.value=t;try{localStorage.setItem('physics2-theme',t)}catch{}}
 apply(document.body.dataset.theme||'paper');select.addEventListener('change',()=>apply(select.value));
 const main=document.getElementById('app');const seen=new WeakSet();const timers=new WeakMap();
 main.addEventListener('click',e=>{const cover=e.target.closest('button.card-art');if(!cover)return;if(document.body.classList.contains('motion-off')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const card=cover.closest('.lecture-card');clearTimeout(timers.get(card));card.classList.remove('cover-burst');requestAnimationFrame(()=>{card.classList.add('cover-burst');timers.set(card,setTimeout(()=>card.classList.remove('cover-burst'),1200))})});
 const visible='IntersectionObserver'in window?new IntersectionObserver(items=>{items.forEach(i=>i.target.classList.toggle('cover-paused',!i.isIntersecting))},{rootMargin:'100px'}):null;
 function attach(){main.querySelectorAll('.lecture-card').forEach(card=>{if(seen.has(card))return;seen.add(card);visible?.observe(card)})}
 let pending=false;new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;attach()})}).observe(main,{childList:true,subtree:true});attach();
 document.addEventListener('visibilitychange',()=>main.querySelectorAll('.lecture-card').forEach(card=>card.classList.toggle('cover-paused',document.hidden)));
})();
