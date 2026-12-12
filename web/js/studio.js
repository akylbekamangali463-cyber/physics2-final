(()=>{
 const main=document.getElementById('app'),bound=new WeakSet();
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 function enabled(){return !reduce.matches&&!document.body.classList.contains('motion-off')&&!document.hidden}
 function setup(){
  main.querySelectorAll('.studio-hero').forEach(hero=>{
   if(bound.has(hero))return;bound.add(hero);
   let frame=0;
   const reset=()=>{cancelAnimationFrame(frame);hero.style.setProperty('--hero-x','0px');hero.style.setProperty('--hero-y','0px')};
   hero.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!enabled()||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
    cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
     const r=hero.getBoundingClientRect();
     hero.style.setProperty('--hero-x',((e.clientX-r.left)/r.width-.5)*14+'px');
     hero.style.setProperty('--hero-y',((e.clientY-r.top)/r.height-.5)*10+'px');
    });
   },{passive:true});
   hero.addEventListener('pointerleave',reset);

  });
 }
 let pending=false;
 new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;setup()})}).observe(main,{childList:true});
 function resetAll(){main.querySelectorAll('.studio-hero').forEach(hero=>{hero.style.setProperty('--hero-x','0px');hero.style.setProperty('--hero-y','0px')})}
 reduce.addEventListener?.('change',resetAll);document.addEventListener('visibilitychange',resetAll);
 setup();
})();

