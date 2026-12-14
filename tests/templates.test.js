'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');const fs=require('fs'),path=require('path');
const fx=n=>fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8');
module.exports={name:'Plantillas de tareas',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent;S().settings.todayOverride='2026-10-21';
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);
  /* ---------- datos y migración ---------- */
  ok(Array.isArray(S().templates)&&S().templates.length===2&&HT.SCHEMA===11,'datos de ejemplo: dos plantillas y formato 11');
  const v7=clone(S());delete v7.templates;v7.schema=7;ok(HT.migrate(v7).schema===11&&HT.migrate(clone(v7)).templates.length===0,'migración 7→8: lista vacía (no se inventa nada en datos existentes)');
  const m1=HT.migrate(JSON.parse(fx('legacy-schema1-v1.json')));ok(m1.schema===11&&m1.templates.length===0&&m1.weekNotes.length===0,'una copia del formato 1 migra en cadena hasta el 11');
  /* ---------- crear tarea desde plantilla ---------- */
  const tp=S().templates[0],t0=HT.taskFromTemplate(tp);
  ok(t0.title===tp.name&&t0.sub.length===tp.steps.length&&t0.sub.every(x=>x.d===false&&x.t)&&t0.status==='todo'&&t0.due===''&&t0.assigned==='2026-10-21'&&t0.est===tp.est&&!t0.id,'la tarea sale con el título, los pasos como subtareas sin hacer y sin fecha de entrega');
  HT.UI.tab='tareas';HT.render();ok(T().includes('Plantillas de tareas')&&T().includes(tp.name)&&!!btn(doc,'+ Desde plantilla'),'Tareas muestra la lista de plantillas y el botón');
  btn(doc,'+ Desde plantilla').click();let dl=doc.querySelector('dialog[open]');ok(dl.textContent.includes('Nueva tarea desde plantilla')&&dl.textContent.includes(tp.name)&&dl.textContent.includes('pasos'),'el selector lista las plantillas con su número de pasos');
  const n0=S().tasks.length;[...dl.querySelectorAll('.item')][0].click();dl=doc.querySelector('dialog[open]');
  ok(dl.textContent.includes('Nueva tarea')&&fld(dl,'Tarea / deberes').value===tp.name&&fld(dl,'Subtareas (una por línea; empieza con [x] si ya está hecha)').value.split('\n').length===tp.steps.length,'se abre el formulario de tarea ya relleno (sin guardar nada aún)');
  ok(S().tasks.length===n0,'elegir la plantilla no crea la tarea hasta guardar');
  set(fld(dl,'Fecha de entrega'),'2026-11-05');btn(dl,'Guardar').click();const nt=S().tasks[S().tasks.length-1];
  ok(S().tasks.length===n0+1&&nt.title===tp.name&&nt.due==='2026-11-05'&&nt.sub.length===tp.steps.length&&nt.sub.every(x=>!x.d)&&Math.abs(HT.taskPending(nt)-tp.est)<1e-9,'la tarea se guarda con sus subtareas y se puede planificar');
  ok(tp.steps.length>=3&&S().templates[0].steps.length===tp.steps.length,'la plantilla original no cambia al usarla');
  /* ---------- crear, editar y borrar plantillas ---------- */
  btn(doc,'+ Plantilla').click();dl=doc.querySelector('dialog[open]');btn(dl,'Guardar').click();ok(S().templates.length===2&&!!doc.querySelector('dialog[open]'),'una plantilla sin nombre no se guarda');
  set(fld(dl,'Nombre (será el título de la tarea)'),'Preparar un concierto');set(fld(dl,'Tiempo estimado (h)'),'10');set(fld(dl,'Prioridad'),'high');set(fld(dl,'Pasos (uno por línea)'),'Elegir repertorio\n\n  Ensayo con pianista  \nEnsayo general\n');btn(dl,'Guardar').click();
  const np=S().templates[2];ok(S().templates.length===3&&np.name==='Preparar un concierto'&&np.est===10&&np.priority==='high'&&JSON.stringify(np.steps)==='["Elegir repertorio","Ensayo con pianista","Ensayo general"]'&&!!np.mod,'plantilla nueva: líneas vacías y espacios sobrantes se limpian');
  [...doc.querySelectorAll('#app .item')].find(r=>r.textContent.includes('Preparar un concierto')).click();dl=doc.querySelector('dialog[open]');set(fld(dl,'Pasos (uno por línea)'),'Solo un paso');btn(dl,'Guardar').click();ok(S().templates.length===3&&S().templates[2].steps.length===1,'editar una plantilla no crea otra');
  [...doc.querySelectorAll('#app .item')].find(r=>r.textContent.includes('Preparar un concierto')).click();btn(doc.querySelector('dialog[open]'),'Eliminar').click();ok(S().templates.length===2,'borrar una plantilla');
  /* ---------- guardar una tarea como plantilla ---------- */
  const t1={id:'tk1',subject:'',title:'Memoria del máster',assigned:'2026-10-14',due:'2026-11-30',est:20,done:3,priority:'high',status:'doing',notes:'n',sub:[{t:'Introducción',d:true},{t:'Marco teórico',d:false}]};S().tasks.push(t1);HT.save();
  w.editTask(t1);dl=doc.querySelector('dialog[open]');ok(!!btn(dl,'Guardar como plantilla'),'una tarea existente ofrece guardarla como plantilla');btn(dl,'Guardar como plantilla').click();dl=doc.querySelector('dialog[open]');
  ok(fld(dl,'Nombre (será el título de la tarea)').value==='Memoria del máster'&&fld(dl,'Pasos (uno por línea)').value==='Introducción\nMarco teórico'&&fld(dl,'Tiempo estimado (h)').value==='20','se abre la plantilla con título, tiempo y pasos de la tarea (sin lo ya hecho ni fechas)');
  btn(dl,'Guardar').click();const fp=S().templates[S().templates.length-1];ok(fp.name==='Memoria del máster'&&fp.steps.length===2&&S().tasks.find(x=>x.id==='tk1').sub[0].d===true,'se guarda sin alterar la tarea original');
  w.editTask({subject:'',title:'',assigned:'2026-10-21',due:'',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[]});dl=doc.querySelector('dialog[open]');ok(!btn(dl,'Guardar como plantilla'),'una tarea nueva no ofrece guardar como plantilla');btn(dl,'Cancelar').click();
  /* ---------- sin plantillas ---------- */
  const keep=S().templates;S().templates=[];HT.render();btn(doc,'+ Desde plantilla').click();ok(doc.querySelector('dialog[open]').textContent.includes('Aún no hay plantillas'),'sin plantillas, el selector lo explica');btn(doc.querySelector('dialog[open]'),'Cancelar').click();S().templates=keep;
  /* ---------- exportar, importar, validar ---------- */
  HT.save();const exp=JSON.parse(HT.exportData());ok(exp.templates.length===keep.length&&exp.meta.counts.templates===keep.length&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.analyzeImport(JSON.stringify(exp)).warnings.length===0,'la exportación incluye las plantillas con su recuento');
  const dup=clone(exp);dup.templates.push(clone(dup.templates[0]));ok(HT.analyzeImport(JSON.stringify(dup)).errors.some(x=>/repetidos/.test(x)),'plantillas con identificador repetido: se rechaza');
  const cur=clone(S()),imp=clone(S());imp.templates=[{id:'tpX',name:'Otra',steps:['a']}];
  ok(HT.applyImport(cur,imp,{mode:'sel',sets:{tasks:'merge'}}).templates.length===cur.templates.length+1&&HT.applyImport(cur,imp,{mode:'sel',sets:{tasks:'replace'}}).templates.length===1,'importar tareas trae también sus plantillas (añadir o reemplazar)');
  ok(HT.analyzeImport(fx('legacy-schema1-v5.json')).data.templates.length===0,'una copia antigua se importa sin plantillas');
  /* ---------- persistencia ---------- */
  HT.save();const nT=S().templates.length,dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}a.close();
  const b=await loadApp({storage:dump});ok(b.HT.S.templates.length===nT&&b.HT.S.templates.some(x=>x.name==='Memoria del máster'),'al volver a abrir, las plantillas siguen');b.close();
}};
