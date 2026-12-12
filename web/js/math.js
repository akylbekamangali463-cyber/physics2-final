window.PhysicsMath=(()=>{
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const symbols={geq:'≥',leq:'≤',omega:'ω',Omega:'Ω',pi:'π',phi:'φ',lambda:'λ',Delta:'Δ',mu:'μ',sigma:'σ',varepsilon:'ε',epsilon:'ε',hbar:'ℏ',ell:'ℓ',gamma:'γ',theta:'θ',nu:'ν',alpha:'α',beta:'β',tau:'τ',times:'×',cdot:'·',approx:'≈',Rightarrow:'⇒',rightarrow:'→',pm:'±',circ:'°',lvert:'|',rvert:'|',ldots:'…',AA:'Å'};
 const operators=new Set(['geq','leq','times','cdot','approx','Rightarrow','rightarrow','pm','lvert','rvert','circ']);
 function math(source){
  if(typeof source!=='string'||source.length>6000)return '';
  let pos=0,depth=0;
  const skip=()=>{while(/\s/.test(source[pos]||'')&&pos<source.length)pos++};
  function argument(){skip();if(source[pos]==='{'){pos++;const value=sequence('}');if(source[pos]!=='}')throw Error('Unclosed group');pos++;return value}return base(true)}
  function base(single=false){
   skip();const c=source[pos];if(!c)return '<mrow></mrow>';
   if(c==='{')return '<mrow>'+argument()+'</mrow>';
   if(c==='\\'){
    pos++;const m=/^[A-Za-z]+/.exec(source.slice(pos));const command=m?m[0]:source[pos++]||'';if(m)pos+=command.length;
    if(command==='frac'){const n=argument(),d=argument();return '<mfrac><mrow>'+n+'</mrow><mrow>'+d+'</mrow></mfrac>'}
    if(command==='sqrt')return '<msqrt><mrow>'+argument()+'</mrow></msqrt>';
    if(command==='mathrm'||command==='mathcal'){const variant=command==='mathrm'?'normal':'script';return '<mrow>'+argument().replace(/<mi>/g,'<mi mathvariant="'+variant+'">')+'</mrow>'}
    if(command==='left'||command==='right')return '';
    if(['quad',',',';',' '].includes(command))return '<mspace width="'+(command==='quad'?'1em':'0.2em')+'"/>';
    if(['cos','sin','tan','arctan','ln','max','min'].includes(command))return '<mi mathvariant="normal">'+command+'</mi>';
    if(symbols[command])return '<'+(operators.has(command)?'mo':'mi')+'>'+symbols[command]+'</'+(operators.has(command)?'mo':'mi')+'>';
    throw Error('Unsupported mathematical command: '+command);
   }
   if(/[0-9.]/.test(c)){const number=single?c:(/^\d+(?:\.\d*)?|^\.\d+/.exec(source.slice(pos))||[c])[0];pos+=number.length;return '<mn>'+escape(number)+'</mn>'}
   pos++;
   if(/[A-Za-z\u0370-\u03ff]/.test(c))return '<mi>'+escape(c)+'</mi>';
   return '<mo>'+escape(c)+'</mo>';
  }
  function sequence(stop=''){
   if(++depth>40)throw Error('Excessive expression depth');
   const nodes=[];
   while(pos<source.length){skip();if(pos>=source.length||source[pos]===stop)break;let node=base();if(!node)continue;let sub='',sup='';skip();
    while(source[pos]==='_'||source[pos]==='^'){const type=source[pos++],v=argument();if(type==='_')sub=v;else sup=v;skip()}
    if(sub&&sup)node='<msubsup><mrow>'+node+'</mrow><mrow>'+sub+'</mrow><mrow>'+sup+'</mrow></msubsup>';
    else if(sub)node='<msub><mrow>'+node+'</mrow><mrow>'+sub+'</mrow></msub>';
    else if(sup)node='<msup><mrow>'+node+'</mrow><mrow>'+sup+'</mrow></msup>';
    nodes.push(node);
   }
   depth--;return nodes.join('');
  }
  try{return '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mrow>'+sequence()+'</mrow></math>'}catch{return '<span class="math-fallback">'+escape(source)+'</span>'}
 }
 return {math};
})();


