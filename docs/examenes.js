// Simulador de exámenes. Los datos (BANCO) los inserta generar.py desde examenes/banco.json
(()=>{
const B=BANCO,P=B.preguntas,X=$('#ex'),L='abcd',TODAS=Object.keys(P),NT=[...new Set(TODAS.map(i=>P[i].tema))].sort();
const lee=(k,d)=>{try{return JSON.parse(G.get(k))||d}catch(e){return d}},pon=(k,v)=>G.set(k,JSON.stringify(v));
// «ult»: último resultado de cada pregunta (1 bien, 0 mal). «his»: exámenes hechos. «act»: el que está a medias
let ult=lee('ex-ult',{}),his=lee('ex-his',[]),S=lee('ex-act',null);
if(S&&(!Array.isArray(S.ids)||!S.ids.length||S.ids.some(i=>!P[i])))S=null;
const num=(x,d=2)=>x.toFixed(d).replace('.',','),baraja=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const falladas=()=>TODAS.filter(i=>ult[i]===0),guarda=()=>pon('ex-act',S&&!S.fin?S:null);
const reloj=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const visible=()=>$('#examenes').classList.contains('ver')&&!document.hidden;
function empieza(ids,nombre,practica){S={ids,nombre,practica,r:{},i:0,seg:0,fin:false};guarda();pinta(true)}
function nota(s){let a=0,f=0;s.ids.forEach(i=>{if(s.r[i]!=null)s.r[i]==P[i].correcta?a++:f++});const n=s.ids.length;return{a,f,b:n-a-f,n,nota:(a*.5-f*.2)*20/n}}
function cuerpo(id,corrige){const p=P[id],r=S.r[id];
 return (p.contexto?`<div class="ctx">${p.contexto}</div>`:'')+`<div class="enun">${p.enunciado}</div>`+(p.figura?`<div class="fig">${B.figuras[p.figura]}</div>`:'')+
 `<div class="ops" role="group" aria-label="Opciones">`+p.opciones.map((o,k)=>{let c='',m='';if(corrige){if(k==p.correcta){c=' bien';m=' <b class="m">✓ Correcta</b>'}else if(k===r){c=' mal';m=' <b class="m">✗ Tu respuesta</b>'}}else if(k===r)c=' sel';
  return `<button class="op${c}" data-k="${k}" aria-pressed="${k===r}"${corrige?' disabled':''}><b>${L[k]})</b><span>${o}${m}</span></button>`}).join('')+'</div>'+
 (corrige?`<div class="exp"><p>${p.explicacion}</p>${p.duda?`<p class="duda"><b>Respuesta discutible.</b> ${p.duda}</p>`:''}<p><a href="#${p.enlace}">Repasar en los apuntes: tema ${p.tema}</a></p></div>`:'')}
function inicio(){const f=falladas().length,h=Object.keys(ult).length;
 X.innerHTML=(S&&!S.fin?`<div class="caja aviso"><b>Tienes un examen a medias:</b> ${S.nombre}, ${Object.keys(S.r).length} de ${S.ids.length} respondidas.<div class="fila"><button class="pri" data-a="sigue">Continuar</button><button data-a="tira">Descartar</button></div></div>`:'')+
 `<div class="caja"><h2>Examen a tu medida</h2><p>Preguntas al azar del banco.</p><fieldset><legend>Temas</legend><div class="chips">${NT.map(t=>`<label><input type="checkbox" name="t" value="${t}" checked> Tema ${t} <small>(${TODAS.filter(i=>P[i].tema==t).length})</small></label>`).join('')}</div></fieldset>
 <div class="fila"><label>Preguntas <select id="ex-n"><option>10</option><option selected>20</option><option>40</option><option value="999">Todas</option></select></label><label>Corregir <select id="ex-m"><option value="0">al final, como en el examen</option><option value="1">después de cada pregunta</option></select></label></div>
 ${f?`<label class="solo"><input type="checkbox" id="ex-f"> Solo las que fallé la última vez (${f})</label>`:''}<div class="fila"><button class="pri" data-a="azar">Empezar</button><span id="ex-e" role="status"></span></div></div>
 <h2>Exámenes reales</h2><p>Las preguntas de cada convocatoria, en su orden. Si una se repite con otros números o las opciones cambiadas de sitio, se usa la misma versión. A los de 2020 les faltan 4, sobre recuperación de fallos y ajuste, que no entran en los 8 temas.</p><div class="reales">${B.examenes.map((e,k)=>{const m=his.filter(x=>x.n==e.nombre).map(x=>x.p);return `<button data-x="${k}"><b>${e.nombre}</b><small>${m.length?`Mejor nota: ${num(Math.max(...m))}`:'Sin hacer'}${e.preguntas.length==20?'':` · ${e.preguntas.length} preguntas`}</small></button>`}).join('')}</div>
 <h2>Tu progreso</h2>${h?`<p>Has respondido ${h} de ${TODAS.length} preguntas del banco. La última vez acertaste ${h-f}.</p>`:'<p>Aún no has hecho ningún examen en este dispositivo.</p>'}
 ${his.length?`<div class="tabla"><table><tr><th>Fecha</th><th>Examen</th><th>Nota</th><th>Tiempo</th></tr>${his.slice(-10).reverse().map(x=>`<tr><td>${x.d}</td><td>${x.n}</td><td>${num(x.p)}</td><td>${reloj(x.s)}</td></tr>`).join('')}</table></div>`:''}
 ${h||his.length?'<p><button data-a="borra">Borrar mi progreso</button></p>':''}<p><small>El progreso se guarda solo en este navegador: no pasa del móvil al ordenador.</small></p>`}
function pregunta(){const id=S.ids[S.i],n=S.ids.length,c=S.practica&&S.r[id]!=null,u=S.i==n-1;
 X.innerHTML=`<div class="barra"><b>${S.nombre}</b><span>Pregunta ${S.i+1} de ${n}</span><span id="ex-s">${reloj(S.seg)}</span></div>
 <h2 class="ph" tabindex="-1">Pregunta ${S.i+1}</h2>${cuerpo(id,c)}
 ${!c&&S.r[id]!=null?'<p><button data-a="quita">Dejar en blanco</button></p>':''}
 <div class="fila nav"><button data-a="ant"${S.i?'':' disabled'}>← Anterior</button>${u?'':`<button class="${c||!S.practica?'pri':''}" data-a="sig">Siguiente →</button>`}<button class="fin${u?' pri':''}" data-a="fin">${S.practica?'Terminar':'Entregar'}</button></div><div id="ex-c" role="status"></div>
 <div class="mapa" aria-label="Ir a una pregunta">${S.ids.map((q,k)=>{const r=S.r[q],e=r==null?'':S.practica?(r==P[q].correcta?' bien':' mal'):' hecha';return `<button class="${k==S.i?'aqui':''}${e}" data-i="${k}" aria-label="Pregunta ${k+1}${r==null?', en blanco':', respondida'}">${k+1}</button>`}).join('')}</div>
 <p><button data-a="sale">Guardar y salir</button></p>`}
function resultado(){const t=nota(S),T={};S.ids.forEach(i=>{const o=T[P[i].tema]=T[P[i].tema]||[0,0];o[1]++;if(S.r[i]===P[i].correcta)o[0]++});const mal=S.ids.filter(i=>S.r[i]!==P[i].correcta);
 X.innerHTML=`<div class="caja"><h2 class="ph" tabindex="-1">Nota: ${num(t.nota)} sobre 10</h2><p>${S.nombre}: ${t.a} aciertos, ${t.f} fallos y ${t.b} en blanco, en ${reloj(S.seg)}.</p><p><small>${t.n==20?'Cada acierto suma 0,5 y cada fallo resta 0,2.':'Cada acierto suma y cada fallo resta en la misma proporción que en el examen (0,5 y 0,2), ajustado a 10.'}</small></p>
 <div class="tabla"><table><tr><th>Tema</th><th>Aciertos</th></tr>${Object.keys(T).sort().map(k=>`<tr><td>Tema ${k}</td><td>${T[k][0]} de ${T[k][1]}</td></tr>`).join('')}</table></div>
 <div class="fila">${mal.length?`<button class="pri" data-a="repite">Practicar las ${mal.length} no acertadas</button>`:''}<button data-a="otro">Volver a exámenes</button></div></div>
 <h2>Corrección</h2>${S.ids.map((i,k)=>`<section class="rev"><h3>Pregunta ${k+1} · ${S.r[i]==null?'En blanco':S.r[i]==P[i].correcta?'Acertada':'Fallada'}</h3>${cuerpo(i,true)}</section>`).join('')}`}
function pinta(arriba){S&&!S.fuera?S.fin?resultado():pregunta():inicio();$('#ex-info').hidden=!!(S&&!S.fuera);if(arriba&&visible()){scrollTo(0,0);const f=X.querySelector('.ph');f&&f.focus({preventScroll:true})}}
function termina(){S.fin=true;S.ids.forEach(i=>{if(S.r[i]!=null)ult[i]=+(S.r[i]==P[i].correcta)});pon('ex-ult',ult);
 if(Object.keys(S.r).length){his.push({d:new Date().toLocaleDateString('es-ES'),n:S.nombre,p:nota(S).nota,s:S.seg});his=his.slice(-100);pon('ex-his',his)}guarda();pinta(true)}
const A={
 sigue(){S.fuera=false;pinta(true)},tira(){S=null;guarda();pinta()},sale(){S.fuera=true;guarda();pinta(true)},otro(){S=null;guarda();pinta(true)},
 ant(){S.i--;guarda();pinta(true)},sig(){S.i++;guarda();pinta(true)},quita(){delete S.r[S.ids[S.i]];guarda();pinta()},
 fin(){const b=S.ids.length-Object.keys(S.r).length;if(b){$('#ex-c').innerHTML=`<div class="caja aviso">${b==1?'Queda 1 pregunta':`Quedan ${b} preguntas`} en blanco. No restan. <button class="pri" data-a="ya">Terminar igualmente</button></div>`;$('#ex-c button').focus()}else termina()},ya:termina,
 repite(){empieza(baraja(S.ids.filter(i=>S.r[i]!==P[i].correcta)),'Repaso de no acertadas',true)},
 azar(){const t=[...X.querySelectorAll('[name=t]:checked')].map(c=>+c.value),f=$('#ex-f')&&$('#ex-f').checked,c=(f?falladas():TODAS).filter(i=>t.includes(P[i].tema));
  if(!c.length){$('#ex-e').textContent=t.length?'No hay preguntas falladas en esos temas.':'Elige al menos un tema.';return}
  empieza(baraja(c).slice(0,+$('#ex-n').value),f?'Repaso de falladas':t.length==NT.length?'Examen al azar':'Tema'+(t.length>1?'s ':' ')+t.join(', '),$('#ex-m').value=='1')},
 borra(e){if(e.dataset.ok){ult={};his=[];pon('ex-ult',ult);pon('ex-his',his);pinta()}else{e.dataset.ok=1;e.textContent='Pulsa otra vez para borrarlo todo'}}};
X.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.a)A[d.a](b);else if(d.x!=null)empieza([...B.examenes[d.x].preguntas],B.examenes[d.x].nombre,false);
 else if(d.i!=null){S.i=+d.i;guarda();pinta(true)}
 else if(d.k!=null&&S&&!S.fin){S.r[S.ids[S.i]]=+d.k;guarda();pinta();const o=X.querySelector(`[data-k="${d.k}"]`);o.disabled||o.focus({preventScroll:true})}};
// Botones «Practicar» de la guía. Si hay un examen a medias, pide confirmación antes de descartarlo
document.addEventListener('click',e=>{const b=e.target.closest('[data-prac]');if(!b)return;
 if(S&&!S.fin&&Object.keys(S.r).length&&!b.dataset.ok){b.dataset.ok=1;b.dataset.t=b.textContent;b.textContent='Tienes un examen a medias. Pulsa otra vez para descartarlo y practicar';return}
 if(b.dataset.ok){b.textContent=b.dataset.t;delete b.dataset.ok}
 addEventListener('hashchange',()=>empieza(baraja(b.dataset.prac.split(' ')).slice(0,10),b.dataset.n,true),{once:true});location.hash='#examenes'});
setInterval(()=>{if(S&&!S.fin&&!S.fuera&&visible()){S.seg++;const r=$('#ex-s');if(r)r.textContent=reloj(S.seg);if(S.seg%5==0)guarda()}},1000);
if(S)S.fuera=true;pinta();
})();
