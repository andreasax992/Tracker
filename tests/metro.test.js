'use strict';
const {loadApp,sleep,read}=require('./helpers/app');
module.exports={name:'Metrónomo',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent,D='2026-11-12';S().settings.todayOverride=D;const near=(x,y)=>Math.abs(x-y)<1e-9;
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  class MockAC{constructor(){this.currentTime=0;this.destination={};this.osc=[];MockAC.last=this}resume(){this.resumed=true}
    createOscillator(){const o={type:'',frequency:{value:0},connect(){},start(t){o.t=t},stop(t){o.stopT=t}};this.osc.push(o);return o}
    createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}}}}
  w.AudioContext=MockAC;w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=()=>{};
  /* ---------- utilidades ---------- */
  ok(HT.clampBpm(20)===30&&HT.clampBpm(500)===300&&HT.clampBpm('120.4')===120&&HT.clampBpm(NaN)===100&&HT.clampBpm(null)===100&&HT.clampBpm(30)===30&&HT.clampBpm(300)===300,'el tempo se limita a 30–300 (lo no válido vale 100)');
  const tp=HT.tapBpm;ok(tp([0,500,1000,1500])===120&&tp([0,600,1200])===100&&tp([0,480,1020,1500])===120,'«marcar tempo»: media de los intervalos entre toques');
  ok(tp([1000])===null&&tp([])===null&&tp([0,3000])===null,'con un solo toque, o con más de 2 s entre ellos, no hay tempo');
  ok(tp([0,500,5000,5500])===120&&tp([0,100])===300&&tp([0,2000])===30,'una pausa larga reinicia la cuenta; los extremos se limitan');
  ok(tp([0,300,600,900,1200,1500,1800,2100,2400])===200,'se usan los últimos 6 toques');
  const kinds=(b,s,n)=>Array.from({length:n},(_,i)=>HT.metroTick(i,b,s).kind).join();
  ok(kinds(4,1,8)==='accent,beat,beat,beat,accent,beat,beat,beat'&&kinds(3,2,6)==='accent,sub,beat,sub,beat,sub'&&kinds(1,1,3)==='accent,accent,accent','acento en el primer pulso de cada compás; las subdivisiones suenan más suaves');
  ok(HT.metroTick(5,3,2).beat===2&&HT.metroTick(5,3,2).sub===1&&HT.metroTick(6,3,2).accent===true,'posición de pulso y subdivisión dentro del compás');
  /* ---------- planificación del audio ---------- */
  HT.metroSet('beats',3);HT.metroSet('sub',1);HT.metroSet('bpm',120);
  ok(HT.metroStart()===true&&HT.METRO.running===true&&MockAC.last.resumed===true,'iniciar: crea el audio y lo reanuda (iOS lo exige tras un toque)');
  let ctx=MockAC.last;ok(!!HT.METRO.silent&&HT.METRO.silent.loop===true&&/^data:audio\/wav/.test(HT.METRO.silent.src),'activa el audio vacío en bucle (truco para que el interruptor de silencio de iOS no lo calle)');
  const sim=(to)=>{for(let t=ctx.currentTime;t<=to+1e-9;t+=.025){ctx.currentTime=t;HT.metroPump()}};
  sim(3);const st=ctx.osc.map(o=>o.t),fr=ctx.osc.map(o=>o.frequency.value);
  ok(near(st[0],.06)&&st.slice(1).every((t,i)=>near(t-st[i],.5)),'a 120 ♩/min los golpes están separados exactamente 0,5 s (empezando en 0,06 s)');
  ok(fr.slice(0,7).join()==='1500,1000,1000,1500,1000,1000,1500'&&ctx.osc[0].type==='square','acento (1500 Hz) en el primer pulso de cada compás de 3');
  ok(ctx.osc.every(o=>o.stopT>o.t)&&Math.max(...st)<=3.12+1e-9,'cada golpe se detiene solo y no se planifica más allá de 120 ms por delante');
  HT.metroSet('bpm',60);const n1=ctx.osc.length;sim(8);const st2=ctx.osc.slice(n1).map(o=>o.t);ok(st2.length>=3&&st2.slice(1).every((t,i)=>near(t-st2[i],1)),'cambiar el tempo con el metrónomo en marcha se aplica a los siguientes golpes (a 60: 1 s)');
  HT.metroStop();const n2=ctx.osc.length;ctx.currentTime=20;HT.metroPump();ok(HT.METRO.running===false&&HT.METRO.timer===null&&ctx.osc.length===n2,'parar detiene el reloj y no se planifican más golpes');
  HT.metroSet('beats',2);HT.metroSet('sub',2);HT.metroSet('bpm',120);HT.metroStart();ctx=MockAC.last;ctx.osc.length=0;ctx.currentTime=0;HT.METRO.next=.06;HT.METRO.i=0;sim(2.5);
  ok(ctx.osc.slice(0,6).map(o=>o.frequency.value).join()==='1500,800,1000,800,1500,800'&&near(ctx.osc[1].t-ctx.osc[0].t,.25),'con corcheas: dos golpes por pulso (el de subdivisión a 800 Hz, cada 0,25 s)');HT.metroStop();
  HT.metroSet('sub',3);HT.metroSet('bpm',90);HT.metroStart();ctx=MockAC.last;ctx.osc.length=0;HT.METRO.next=ctx.currentTime+.06;HT.METRO.i=0;sim(ctx.currentTime+1.5);ok(near(ctx.osc[1].t-ctx.osc[0].t,60/90/3),'con tresillos, el pulso se divide en 3 partes iguales');HT.metroStop();
  /* ---------- parar si la pantalla se oculta ---------- */
  HT.metroStart();Object.defineProperty(doc,'hidden',{value:true,configurable:true});doc.dispatchEvent(new w.Event('visibilitychange'));ok(HT.METRO.running===false,'si la app pasa a segundo plano, el metrónomo se para (iOS suspendería el audio y se desajustaría)');Object.defineProperty(doc,'hidden',{value:false,configurable:true});
  /* ---------- sin audio ---------- */
  delete w.AudioContext;w.webkitAudioContext=undefined;const r=HT.metroStart();ok(r===false&&HT.METRO.running===false&&doc.body.textContent.includes('no permite audio'),'sin soporte de audio no arranca y lo dice');w.AudioContext=MockAC;
  /* ---------- ajustes guardados ---------- */
  HT.metroSet('bpm',140);HT.metroSet('beats',6);HT.metroSet('sub',2);HT.metroSet('vol',.4);ok(JSON.stringify(S().settings.metro)==='{"bpm":140,"beats":6,"sub":2,"vol":0.4}','la configuración se guarda');
  HT.METRO.bpm=100;HT.METRO.beats=4;HT.metroLoad();ok(HT.METRO.bpm===140&&HT.METRO.beats===6&&HT.METRO.sub===2&&HT.METRO.vol===0.4,'y se recupera al volver a abrir el metrónomo');
  S().settings.metro={bpm:'x',beats:99,sub:7,vol:5};HT.metroLoad();ok(HT.METRO.bpm===100&&HT.METRO.beats===4||HT.METRO.beats<=12,'valores guardados no válidos se corrigen');HT.metroSet('bpm',100);HT.metroSet('beats',4);HT.metroSet('sub',1);HT.metroSet('vol',.8);
  /* ---------- pantalla ---------- */
  HT.UI.tab='estudio';HT.UI.estTab='musica';HT.render();const bpmEl=()=>doc.querySelector('#app [data-metro=bpm]'),slider=()=>doc.querySelector('#app input[data-metro=slider]');
  ok(T().includes('Metrónomo')&&bpmEl().textContent==='100'&&slider().value==='100'&&!!btn(doc,'+5')&&!!btn(doc,'−5')&&!!btn(doc,'+1')&&!!btn(doc,'−1')&&!!btn(doc,'👆 Marcar tempo'),'Repertorio muestra el metrónomo con ± 1 y 5, deslizador y «marcar tempo»');
  btn(doc,'+5').click();ok(HT.METRO.bpm===105&&bpmEl().textContent==='105'&&slider().value==='105','+5 sube el tempo y se ve en el número y en el deslizador');btn(doc,'−1').click();btn(doc,'−1').click();ok(bpmEl().textContent==='103','−1 baja de uno en uno');
  set(slider(),'250');ok(HT.METRO.bpm===250&&bpmEl().textContent==='250','el deslizador cambia el tempo');for(let i=0;i<12;i++)btn(doc,'+5').click();ok(HT.METRO.bpm===300,'no pasa de 300');set(slider(),'30');btn(doc,'−5').click();ok(HT.METRO.bpm===30,'ni baja de 30');HT.metroSet('bpm',100);
  const tog=()=>doc.querySelector('#app [data-metro=toggle]');ok(tog().textContent==='▶ Iniciar'&&tog().getAttribute('aria-pressed')==='false','botón «Iniciar»');tog().click();ok(HT.METRO.running&&tog().textContent==='■ Parar'&&tog().getAttribute('aria-pressed')==='true','al iniciar pasa a «Parar»');
  ctx=MockAC.last;await sleep(150);ok(doc.querySelectorAll('#app .metro-dots .metro-dot')[0].classList.contains('on'),'los puntos marcan el pulso (guía visual sin sonido)');tog().click();ok(!HT.METRO.running&&tog().textContent==='▶ Iniciar','y vuelve a «Iniciar» al parar');
  set(doc.querySelector('select[aria-label="Pulsos por compás"]'),'6');ok(HT.METRO.beats===6&&doc.querySelectorAll('#app .metro-dots .metro-dot').length===6,'cambiar los pulsos por compás cambia los puntos');
  set(doc.querySelector('select[aria-label="Subdivisión"]'),'3');ok(HT.METRO.sub===3&&S().settings.metro.sub===3,'subdivisión en tresillos');set(doc.querySelector('select[aria-label="Subdivisión"]'),'1');set(doc.querySelector('select[aria-label="Pulsos por compás"]'),'4');
  let now=10000;const realNow=w.Date.now;w.Date.now=()=>now;for(const dt of [0,500,500,500]){now+=dt;btn(doc,'👆 Marcar tempo').click()}w.Date.now=realNow;ok(HT.METRO.bpm===120,'«marcar tempo» cuatro veces cada 0,5 s → 120');
  ok(T().includes('interruptor de silencio')&&T().includes('guía visual')||T().includes('sin sonido'),'avisa del interruptor de silencio de iOS y de la guía visual');
  /* ---------- piezas ---------- */
  S().pieces=[{id:'m1',title:'Sonata',status:'learning',tempo:120,due:'',instrument:S().habits.find(h=>h.type==='qty'&&h.unit==='min').id,notes:''}];S().sessions.push({id:'x1',date:'2026-11-10',ref:S().habits.find(h=>h.type==='qty'&&h.unit==='min').id,min:30,activity:'Práctica',goal:'',notes:'',piece:'m1',bpm:96});HT.save();HT.render();
  set(doc.querySelector('#app select[aria-label="Pieza del metrónomo"]'),'m1');ok(!!btn(doc,'Tempo actual ♩=96')&&!!btn(doc,'Objetivo ♩=120'),'al elegir una pieza ofrece su tempo actual y su objetivo');
  btn(doc,'Tempo actual ♩=96').click();ok(HT.METRO.bpm===96,'«Tempo actual» fija el metrónomo en 96');btn(doc,'Objetivo ♩=120').click();ok(HT.METRO.bpm===120,'«Objetivo» lo fija en 120');
  HT.metroSet('bpm',104);btn(doc,'Guardar ♩=104 en una sesión').click();const d=dlg();ok(d.textContent.includes('Nueva sesión')&&fld(d,'Pieza o repertorio (opcional)').value==='m1'&&fld(d,'Tempo alcanzado (bpm, opcional)').value==='104'&&fld(d,'Fecha').value===D&&fld(d,'Tipo de trabajo').value==='Práctica'&&fld(d,'Asignatura o hábito (instrumento)').value===S().pieces[0].instrument,'«Guardar en una sesión» abre la sesión con la pieza, el tempo y el instrumento');btn(d,'Cancelar').click();
  /* ---------- desde el botón «+» ---------- */
  HT.UI.tab='hoy';HT.render();doc.getElementById('fab').click();ok(!!btn(dlg(),'Metrónomo')||dlg().textContent.includes('Metrónomo'),'el menú del «+» incluye el metrónomo');
  [...dlg().querySelectorAll('button')].find(b=>b.textContent.includes('Metrónomo')).click();const md=dlg();ok(md.textContent.includes('Metrónomo')&&!!md.querySelector('[data-metro=toggle]')&&!!btn(md,'Cerrar'),'se abre en una ventana con los mismos controles');
  md.querySelector('[data-metro=toggle]').click();ok(HT.METRO.running,'y se puede iniciar desde ahí');btn(md,'Cerrar').click();ok(!dlg(),'cerrar la ventana no tiene por qué parar el metrónomo (se para con «Parar»)');HT.metroStop();
  /* ---------- archivos y datos ---------- */
  ok(/<script src="js\/metro\.js"><\/script>/.test(read('index.html'))&&/'\.\/js\/metro\.js'/.test(read('sw.js')),'metro.js está en index.html y en la caché sin conexión');
  HT.save();const exp=JSON.parse(HT.exportData());ok(exp.settings.metro&&exp.settings.metro.bpm===104&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.SCHEMA===11,'la configuración se exporta y no cambia el formato de datos');ok(a.errors.length===0,'sin errores de JavaScript');a.close();
}};
