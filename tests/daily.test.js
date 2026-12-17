'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');
module.exports={name:'Búsqueda ampliada, rutina paso a paso y versión mínima',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent,D='2026-11-12';S().settings.todayOverride=D;
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const btnS=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent.startsWith(t));const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label);
  /* =============================== BÚSQUEDA =============================== */
  const s0=S().subjects[0],hb=S().habits.find(h=>h.type==='qty'&&h.unit==='min');
  S().tasks=[{id:'k1',subject:s0.id,title:'Entrega de armonía',due:'2026-11-20',est:1,done:0,priority:'mid',status:'todo',notes:'Revisar cadencias',sub:[{t:'Escribir análisis',d:false}],tags:['examen']}];
  S().events=[{id:'e1',title:'Tutoría con Marta',type:'other',date:'2026-11-18',time:'10:00',notes:''}];
  S().sessions=[{id:'x1',date:'2026-11-10',ref:hb.id,min:30,activity:'Práctica',goal:'Escalas',notes:'escalas en re mayor muy lentas',piece:'m1',bpm:80,tags:['técnica']},{id:'x2',date:'2026-11-11',ref:s0.id,min:45,activity:'Estudio',goal:'',notes:'',tags:[]}];
  S().topics=[{id:'r1',title:'Modulaciones a tonos vecinos',subject:s0.id,start:'2026-11-01',step:0,next:'2026-11-13',last:'',status:'active',history:[],notes:'Ver apuntes de clase'}];
  S().pieces=[{id:'m1',title:'Pavana',composer:'Gabriel Fauré',status:'learning',notes:'cuidar la afinación',instrument:hb.id}];
  S().projects=[{id:'p1',name:'Memoria del máster',desc:'Capítulo sobre pedagogía vocal',status:'active',due:'2026-12-20'}];S().goals=[{id:'g1',title:'Escribir el marco teórico',project:'p1',kind:'manual',cur:1,target:4,notes:'antes de diciembre'}];
  S().reminders=[{id:'rm1',title:'Revisar la agenda de mañana',time:'21:30',days:[],habit:'',from:'',to:'',active:true}];S().templates=[{id:'tp9',name:'Preparar un recital',est:5,priority:'mid',steps:['Elegir programa','Ensayo general']}];
  S().diary=[{id:'d1',date:'2026-11-09',item:'',min:20,text:'Hoy toqué la Pavana con más calma'}];S().weekNotes=[{id:'w1',week:'2026-11-02',well:'Constancia con el saxo',improve:'Dormir antes',focus:''}];
  S().mood={'2026-11-08':{m:2,e:2,n:'Ánimo bajo tras el examen'}};S().pauses=[];HT.save();
  const open=q=>{doc.querySelectorAll('dialog').forEach(d=>d.remove());HT.search(q);return dlg()};const pills=d=>[...d.querySelectorAll('.pill')].map(p=>p.textContent);
  ok(open('')===null&&!dlg(),'una búsqueda vacía no abre nada');
  let d=open('tutoria');ok(d&&d.textContent.includes('Resultados para «tutoria» (1)')&&pills(d).join()==='Otro'&&d.textContent.includes('Tutoría con Marta · 18/11'),'sin importar tildes: «tutoria» encuentra «Tutoría»; el tipo del evento es su etiqueta');
  ok(pills(open('ARMONIA')).join()==='Tarea'&&open('armonia').textContent.includes('Entrega de armonía'),'ni mayúsculas');
  ok(pills(open('fauré pavana')).includes('Pieza')&&pills(open('FAURE')).join().includes('Pieza')&&pills(open('pavana fauré')).includes('Pieza'),'varias palabras: todas deben aparecer, en cualquier orden (compositor incluido)');
  ok(open('pavana zzz').textContent.includes('Sin resultados')&&open('pavana zzz').textContent.includes('menos palabras'),'si falta una palabra, no hay resultados y lo explica');
  const kinds={'escalas':'Sesión','cadencias':'Tarea','analisis':'Tarea','vecinos':'Tema','pedagogia':'Proyecto','marco teorico':'Objetivo','agenda':'Recordatorio','recital':'Plantilla','calma':'Diario','saxo':'Semana','examen':'Ánimo','tecnica':'Sesión','afinacion':'Pieza'};
  for(const [q,k] of Object.entries(kinds))ok(pills(open(q)).includes(k),'«'+q+'» encuentra algo de tipo «'+k+'»');
  ok(pills(open('armonia')).join()==='Tarea'&&pills(open('examen')).includes('Tarea'),'las etiquetas también se buscan');
  const hn=S().habits[0].name.split(' ')[0];ok(pills(open(hn)).includes('Hábito'),'los hábitos se siguen encontrando');ok(pills(open(s0.name.split(' ')[0])).includes('Asignatura'),'y las asignaturas');
  /* abrir cada resultado lleva a su sitio */
  d=open('escalas');btn(d,'Abrir').click();ok(dlg().textContent.includes('Editar sesión')&&dlg().querySelector('textarea').value.includes('escalas en re mayor'),'«Abrir» una sesión abre su formulario');btn(dlg(),'Cancelar').click();
  d=open('pavana fauré');btn(d,'Abrir').click();ok(dlg().textContent.includes('Editar pieza'),'una pieza abre su formulario');btn(dlg(),'Cancelar').click();
  d=open('Constancia');btn(d,'Abrir').click();ok(HT.UI.tab==='informe'&&HT.UI.repMode==='sem'&&HT.UI.wk==='2026-11-02','una nota semanal lleva al balance de esa semana');
  d=open('examen');[...d.querySelectorAll('.item')].find(r=>r.textContent.includes('Ánimo bajo')).querySelector('button').click();ok(HT.UI.tab==='hoy'&&HT.UI.date==='2026-11-08','una nota de ánimo lleva a ese día');HT.UI.date=D;
  /* límite de resultados */
  S().tasks=Array.from({length:70},(_,i)=>({id:'t'+i,subject:'',title:'Tarea masiva '+i,due:'',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[]}));d=open('masiva');ok(d.textContent.includes('(70)')&&d.textContent.includes('Mostrando 60 de 70')&&d.querySelectorAll('.item').length===60,'más de 60 resultados: muestra 60 y pide afinar');
  S().tasks=[];
  /* ============================ RUTINA PASO A PASO ============================ */
  doc.querySelectorAll('dialog').forEach(x=>x.remove());HT.UI.tab='hoy';HT.UI.date=D;HT.render();
  const cat=S().cats.find(c=>c.name==='Rutina de mañana');S().habits.push({id:'hq1',name:'Cantidad (no sí/no)',cat:cat.id,type:'qty',mode:'daily',sense:'min',nature:'habit',unit:'min',od:30,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[],active:true,role:''},{id:'hn1',name:'Solo domingos',cat:cat.id,type:'yn',mode:'daily',sense:'min',nature:'habit',unit:'',od:null,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[7],active:true,role:''},{id:'hx1',name:'Archivado',cat:cat.id,type:'yn',mode:'daily',sense:'min',nature:'habit',unit:'',od:null,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[],active:false,role:''});HT.save();HT.render();
  const grp=()=>[...doc.querySelectorAll('#app details.grp')].find(g=>g.querySelector('summary').textContent.includes(cat.name));const rb=()=>{const g=grp();return g&&btnS(g,'▶ Paso a paso (')};const N=+rb().textContent.match(/\((\d+)\)/)[1];ok(N>=5,'cada rutina con hábitos pendientes ofrece «▶ Paso a paso (N)» ('+N+')');
  rb().click();d=dlg();const first=d.querySelector('.rname').textContent;
  ok(d.textContent.includes('Rutina paso a paso')&&d.textContent.includes('Paso 1 de '+N+' · Rutina de mañana')&&!!btn(d,'✓ Hecho')&&!!btn(d,'✗ Hoy no')&&!!btn(d,'Saltar →')&&btn(d,'↩ Atrás').disabled&&d.querySelector('.rbtn')&&d.querySelector('.rprog i').style.width==='0%','muestra el primer hábito con botones grandes, progreso y «Atrás» desactivado');
  const names=[first];ok(!['Cantidad (no sí/no)','Solo domingos','Archivado'].includes(first),'no incluye hábitos que no son sí/no, que no aplican hoy o archivados');
  const id1=S().habits.find(h=>h.name===first).id;btn(d,'✓ Hecho').click();ok(S().logs[D][id1]==='yes'&&dlg().textContent.includes('Paso 2 de '+N)&&dlg().querySelector('.rprog i').style.width===Math.round(1/N*100)+'%','«Hecho» lo apunta como Sí y pasa al siguiente');
  btn(dlg(),'↩ Atrás').click();ok(dlg().querySelector('.rname').textContent===first&&dlg().textContent.includes('Respondiste: Sí'),'«Atrás» vuelve y muestra lo que respondiste');
  btn(dlg(),'✗ Hoy no').click();ok(S().logs[D][id1]==='no','se puede cambiar la respuesta');
  const second=dlg().querySelector('.rname').textContent,id2=S().habits.find(h=>h.name===second).id;btn(dlg(),'Saltar →').click();ok((S().logs[D]||{})[id2]===undefined&&dlg().textContent.includes('Paso 3 de '+N),'«Saltar» no apunta nada');
  let steps=3;while(dlg().querySelector('.rname')&&dlg().textContent.includes('Paso '+steps+' de')){btn(dlg(),'✓ Hecho').click();steps++;if(steps>N+2)break}
  ok(dlg().textContent.includes('¡Rutina terminada!')&&dlg().textContent.includes((N-2)+' hechos · 1 no hoy · 1 sin apuntar'),'al final, resumen con lo hecho, lo no hecho y lo saltado');
  ok(!!btn(dlg(),'↩ Volver al último')&&!!btn(dlg(),'Terminar'),'con opción de volver al último');
  btn(dlg(),'Terminar').click();await sleep(50);ok(!dlg()&&!!rb()&&+rb().textContent.match(/\((\d+)\)/)[1]===1,'al terminar, Hoy se actualiza: solo queda pendiente lo saltado (1)');
  rb().click();ok(dlg().querySelector('.rname').textContent===second&&dlg().textContent.includes('Paso 1 de 1'),'volver a abrir la rutina solo ofrece lo que falta');btn(dlg(),'Cerrar').click();
  S().habits.filter(h=>h.cat===cat.id&&h.type==='yn'&&h.active!==false&&h.days.length===0).forEach(h=>{if(S().logs[D][h.id]===undefined)HT.setLog(D,h.id,'yes')});HT.render();ok(!rb(),'sin pendientes el botón desaparece');
  w.eval('routineFlow')(cat.id,D);ok(doc.body.textContent.includes('No queda nada por apuntar en esta rutina'),'y si se invoca igualmente, lo dice');
  HT.UI.date='2026-10-01';HT.render();const before=[...doc.querySelectorAll('#app button')].filter(b=>b.textContent.startsWith('▶ Paso a paso'));ok(before.length===0||before.every(b=>b.disabled),'antes del inicio del seguimiento no se puede');HT.UI.date=D;
  /* ============================ VERSIÓN MÍNIMA ============================ */
  const Q=(id,o)=>Object.assign({id,name:'Práctica '+id,cat:cat.id,type:'qty',mode:'daily',sense:'min',nature:'habit',unit:'min',od:60,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[],active:true,role:'',lowv:10},o||{});
  const hq=Q('lq1');S().habits.push(hq);S().logs={};HT.setLog(D,'lq1',10);HT.save();const sc=()=>HT.score(S().habits.find(h=>h.id==='lq1'),D);
  ok(sc()===0&&HT.lowEnergy(D)===false,'sin check-in, 10 de 60 minutos no cumple');
  HT.setMood(D,'e',3);ok(sc()===0&&!HT.lowEnergy(D),'con energía 3 (normal) tampoco');HT.setMood(D,'e',3);HT.setMood(D,'e',2);ok(HT.lowEnergy(D)&&sc()===1,'con energía 2, basta la versión mínima (10) y cuenta como cumplido');
  HT.setMood(D,'e',2);HT.setMood(D,'e',1);ok(sc()===1,'con energía 1 también');HT.setLog(D,'lq1',5);ok(sc()===0,'pero 5 minutos no llegan ni a la versión mínima');HT.setLog(D,'lq1',10);
  hq.sense='max';ok(HT.lowHabits().every(h=>h.id!=='lq1'),'en hábitos «como máximo» no se aplica');hq.sense='min';hq.lowv=60;ok(!HT.lowHabits().some(h=>h.id==='lq1'),'una versión mínima igual o mayor que el objetivo se ignora');hq.lowv=10;hq.mode='totalWeek';ok(!HT.lowHabits().some(h=>h.id==='lq1'),'en hábitos de total semanal tampoco');hq.mode='daily';
  const hf=Q('lq2',{mode:'freqWeek',freq:2});S().habits.push(hf);HT.setLog('2026-11-10','lq2',10);HT.setLog('2026-11-11','lq2',10);HT.setMood('2026-11-10','e',2);HT.setMood('2026-11-11','e',3);
  const e1=HT.evalHabit(hf,'2026-11-09','2026-11-15');ok(e1.ev===0&&e1.met===0&&HT.score(hf,'2026-11-10')===1&&HT.score(hf,'2026-11-11')===0,'frecuencia semanal: el día de poca energía cuenta (1) y el normal no (0); con 1 de 2 la semana aún abierta no se evalúa');HT.setMood('2026-11-11','e',2);
  const e3=HT.evalHabit(S().habits.find(h=>h.id==='lq2'),'2026-11-09','2026-11-15');ok(e3.ev===1&&e3.met===1,'con dos días de poca energía con la versión mínima, la meta de 2 días se cumple');
  /* en Hoy */
  HT.UI.date=D;HT.UI.tab='hoy';HT.render();ok(T().includes('🌱 poca energía: basta con 10 min'),'en un día de poca energía, Hoy recuerda cuánto basta');
  HT.setMood(D,'e',1);HT.setMood(D,'e',3);HT.render();ok(!T().includes('🌱 poca energía'),'y no aparece si la energía no es baja');
  /* formulario */
  w.editHabit(S().habits.find(h=>h.id==='lq1'));let f=dlg();ok(!!fld(f,'Versión mínima para días de poca energía (opcional)')&&f.textContent.includes('energía 1 o 2'),'el formulario de un hábito de cantidad ofrece la versión mínima y explica cuándo se usa');set(fld(f,'Versión mínima para días de poca energía (opcional)').querySelector('input'),'15');btn(f,'Guardar').click();ok(S().habits.find(h=>h.id==='lq1').lowv===15,'se guarda');
  w.editHabit(S().habits.find(h=>h.type==='yn'));f=dlg();ok(!fld(f,'Versión mínima para días de poca energía (opcional)'),'un hábito sí/no no la ofrece');btn(f,'Cancelar').click();
  const bad=clone(S());bad.habits.find(h=>h.id==='lq1').lowv='mucho';HT.sanitize(bad);ok(bad.habits.find(h=>h.id==='lq1').lowv===null,'un valor roto se repara');
  const exp=JSON.parse(HT.exportData());ok(exp.habits.find(h=>h.id==='lq1').lowv===15&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.SCHEMA===11,'se exporta y no cambia el formato de datos');
  const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}ok(a.errors.length===0,'sin errores de JavaScript');a.close();
  const b=await loadApp({storage:dump});ok(b.HT.S.habits.find(h=>h.id==='lq1').lowv===15,'al volver a abrir, sigue');b.close();
}};
