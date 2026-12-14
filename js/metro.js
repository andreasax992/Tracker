'use strict';
/* =====================================================================
   METRÓNOMO: audio con Web Audio (sin conexión), compases, subdivisiones, tap tempo y enlace con tus piezas.
   El reloj de audio planifica los golpes con antelación (≈120 ms) para que no se desajusten aunque la pantalla vaya lenta.
   ===================================================================== */
const METRO={bpm:100,beats:4,sub:1,vol:.8,running:false,ctx:null,timer:null,next:0,i:0,taps:[],silent:null};
const clampBpm=n=>Math.max(30,Math.min(300,Math.round(+n||100)));
/* tap tempo: media de los últimos intervalos (los toques separados más de 2 s empiezan de nuevo) */
function tapBpm(times){
  const t=[];for(const x of times){if(t.length&&x-t[t.length-1]>2000)t.length=0;t.push(x)}
  const u=t.slice(-6);if(u.length<2)return null;let sum=0;for(let i=1;i<u.length;i++)sum+=u[i]-u[i-1];return clampBpm(60000/(sum/(u.length-1)));
}
/* posición i dentro del compás → {beat, sub, accent, kind} */
function metroTick(i,beats,sub){const pos=i%(beats*sub),beat=Math.floor(pos/sub),s=pos%sub;return{beat,sub:s,accent:pos===0,kind:pos===0?'accent':s===0?'beat':'sub'}}
const METRO_SOUND={accent:[1500,1],beat:[1000,.7],sub:[800,.35]};
function metroLoad(){const m=(S&&S.settings&&S.settings.metro)||{};METRO.bpm=clampBpm(m.bpm||METRO.bpm);METRO.beats=Math.max(1,Math.min(12,Math.round(+m.beats)||METRO.beats));METRO.sub=[1,2,3,4].includes(+m.sub)?+m.sub:METRO.sub;METRO.vol=m.vol>=0&&m.vol<=1?+m.vol:METRO.vol}
function metroSave(){S.settings.metro={bpm:METRO.bpm,beats:METRO.beats,sub:METRO.sub,vol:METRO.vol};save()}
function metroClick(t,kind){
  const c=METRO.ctx,o=c.createOscillator(),g=c.createGain(),[f,v]=METRO_SOUND[kind];o.type='square';o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*METRO.vol,t+.002);g.gain.linearRampToValueAtTime(0,t+(kind==='sub'?.025:.045));
  o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.06);
}
function metroPump(){
  const c=METRO.ctx;if(!c||!METRO.running)return;
  while(METRO.next<c.currentTime+.12){
    const k=metroTick(METRO.i,METRO.beats,METRO.sub);metroClick(METRO.next,k.kind);
    const delay=Math.max(0,(METRO.next-c.currentTime)*1000);setTimeout(()=>metroFlash(k),delay);
    METRO.next+=60/METRO.bpm/METRO.sub;METRO.i++;
  }
}
/* iOS: el audio web se silencia con el interruptor de silencio; reproducir un audio vacío en bucle lo trata como «reproducción» */
function metroUnlock(){
  try{if(!METRO.silent){const a=document.createElement('audio');a.setAttribute('playsinline','');a.loop=true;a.volume=.01;
      a.src='data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAgICAgICAgICAgICAgICA';METRO.silent=a}
    const p=METRO.silent.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}
}
function metroStart(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC){toast('Tu navegador no permite audio: usa los puntos de pulso como guía visual');return false}
  try{METRO.ctx=METRO.ctx||new AC();if(METRO.ctx.resume)METRO.ctx.resume()}catch(e){toast('No se pudo iniciar el audio');return false}
  metroUnlock();METRO.i=0;METRO.next=METRO.ctx.currentTime+.06;METRO.running=true;clearInterval(METRO.timer);METRO.timer=setInterval(metroPump,25);metroPump();metroRefresh();return true;
}
function metroStop(){METRO.running=false;clearInterval(METRO.timer);METRO.timer=null;try{if(METRO.silent)METRO.silent.pause()}catch(e){}metroRefresh()}
function metroToggle(){METRO.running?metroStop():metroStart()}
function metroSet(k,v){
  if(k==='bpm')METRO.bpm=clampBpm(v);else if(k==='beats')METRO.beats=Math.max(1,Math.min(12,Math.round(+v)||4));else if(k==='sub')METRO.sub=[1,2,3,4].includes(+v)?+v:1;else if(k==='vol')METRO.vol=Math.max(0,Math.min(1,+v));
  if(k==='beats'||k==='sub')METRO.i=0;metroSave();metroRefresh();
}
function metroTap(){METRO.taps.push(Date.now());if(METRO.taps.length>12)METRO.taps.shift();const b=tapBpm(METRO.taps);if(b)metroSet('bpm',b)}
/* ---------- pantalla ---------- */
function metroFlash(k){document.querySelectorAll('.metro-dots').forEach(box=>{[...box.children].forEach((d,i)=>d.classList.toggle('on',i===k.beat&&k.sub===0||(i===k.beat&&k.sub>0&&d.classList.contains('on'))));box.classList.toggle('pulse',k.accent)})}
function metroRefresh(){
  document.querySelectorAll('[data-metro=bpm]').forEach(e=>{e.textContent=METRO.bpm});
  document.querySelectorAll('[data-metro=toggle]').forEach(e=>{e.textContent=METRO.running?'■ Parar':'▶ Iniciar';e.setAttribute('aria-pressed',String(METRO.running))});
  document.querySelectorAll('.metro-dots').forEach(box=>{if(box.children.length!==METRO.beats){box.innerHTML='';for(let i=0;i<METRO.beats;i++)box.append(h('span',{class:'metro-dot'}))}if(!METRO.running)[...box.children].forEach(d=>d.classList.remove('on'))});
  document.querySelectorAll('[data-metro=save]').forEach(e=>{e.textContent='Guardar ♩='+METRO.bpm+' en una sesión'});
  document.querySelectorAll('input[data-metro=slider]').forEach(e=>{if(+e.value!==METRO.bpm)e.value=METRO.bpm});
}
function metroControls(){
  metroLoad();
  const step=(d)=>h('button',{type:'button',class:'btn sm','aria-label':(d>0?'Subir ':'Bajar ')+Math.abs(d)+' pulsaciones por minuto',onclick:()=>metroSet('bpm',METRO.bpm+d)},(d>0?'+':'−')+Math.abs(d));
  const sel=(key,label,opts)=>h('label',{class:'f'},h('span',{},label),h('select',{'aria-label':label,onchange:e=>metroSet(key,e.target.value)},opts.map(o=>h('option',{value:o[0],selected:+METRO[key]===+o[0]},o[1]))));
  const pcs=(S.pieces||[]).filter(p=>p.status!=='done');
  const pbox=h('div',{});
  const fillPiece=()=>{pbox.innerHTML='';const p=pcs.find(x=>x.id===METRO.piece);if(!p)return;const r=pieceStats(p);
    pbox.append(h('div',{class:'row'},r.lastBpm?h('button',{type:'button',class:'btn sm',onclick:()=>metroSet('bpm',r.lastBpm)},'Tempo actual ♩='+r.lastBpm):null,p.tempo?h('button',{type:'button',class:'btn sm',onclick:()=>metroSet('bpm',p.tempo)},'Objetivo ♩='+p.tempo):null,
      h('button',{type:'button',class:'btn sm','data-metro':'save',onclick:()=>{const hb=p.instrument&&hab(p.instrument)?p.instrument:'';document.querySelectorAll('.metro').forEach(m=>{const d=m.closest('dialog');if(d)d.close()});editSession({date:today(),ref:hb,min:null,activity:'Práctica',goal:'',notes:'',piece:p.id,bpm:METRO.bpm})}},'Guardar ♩='+METRO.bpm+' en una sesión')))};
  const box=h('div',{class:'metro'},
    h('div',{class:'row',style:'justify-content:center;gap:6px'},step(-5),step(-1),h('div',{class:'metro-bpm'},h('b',{'data-metro':'bpm','aria-live':'off'},String(METRO.bpm)),h('small',{},' ♩ / min')),step(1),step(5)),
    h('input',{type:'range',min:30,max:300,value:METRO.bpm,'data-metro':'slider','aria-label':'Tempo',style:'width:100%',oninput:e=>metroSet('bpm',e.target.value)}),
    h('div',{class:'metro-dots','aria-hidden':'true'},Array.from({length:METRO.beats},()=>h('span',{class:'metro-dot'}))),
    h('div',{class:'row',style:'justify-content:center;margin:8px 0'},h('button',{type:'button',class:'btn pri','data-metro':'toggle','aria-pressed':String(METRO.running),onclick:metroToggle},METRO.running?'■ Parar':'▶ Iniciar'),h('button',{type:'button',class:'btn',onclick:metroTap},'👆 Marcar tempo')),
    h('div',{class:'grid g2'},sel('beats','Pulsos por compás',Array.from({length:12},(_,i)=>[i+1,String(i+1)])),sel('sub','Subdivisión',[[1,'Sin subdividir'],[2,'Corcheas (2)'],[3,'Tresillos (3)'],[4,'Semicorcheas (4)']])),
    h('label',{class:'f'},h('span',{},'Volumen'),h('input',{type:'range',min:0,max:1,step:.05,value:METRO.vol,'aria-label':'Volumen',onchange:e=>metroSet('vol',e.target.value)})),
    pcs.length?h('div',{},h('label',{class:'f'},h('span',{},'Pieza (para usar su tempo)'),h('select',{'aria-label':'Pieza del metrónomo',onchange:e=>{METRO.piece=e.target.value;fillPiece()}},[['','—'],...pcs.map(p=>[p.id,p.title])].map(o=>h('option',{value:o[0],selected:(METRO.piece||'')===o[0]},o[1])))),pbox):null,
    h('p',{class:'muted small'},'En el iPhone el audio web puede quedar en silencio con el interruptor de silencio activado; sube el volumen del móvil y, si no suena, desactívalo. Los puntos de arriba marcan el pulso sin sonido.'));
  fillPiece();setTimeout(metroRefresh,0);return box;
}
function metroCard(app){app.append(h('div',{class:'card'},h('h2',{},'Metrónomo'),metroControls()))}
function metroDialog(){dlg('Metrónomo',metroControls(),()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cerrar')],'sheet')}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&METRO.running)metroStop()});
