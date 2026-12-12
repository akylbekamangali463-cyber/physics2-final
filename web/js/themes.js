
;(()=>{
 const allowed=['gold','paper','slate'];const legacy={classic:'paper',ocean:'slate',violet:'slate'};const select=document.getElementById('theme-select');
 function apply(value){const mapped=legacy[value]||value,t=allowed.includes(mapped)?mapped:'paper';document.body.dataset.theme=t;select.value=t;try{localStorage.setItem('physics2-theme',t)}catch{}}
 apply(document.body.dataset.theme||'paper');select.addEventListener('change',()=>apply(select.value));
 const settings=document.querySelector('.display-settings');
 document.addEventListener('click',e=>{if(settings?.open&&!settings.contains(e.target))settings.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&settings?.open){settings.open=false;settings.querySelector('summary').focus()}});
})();
