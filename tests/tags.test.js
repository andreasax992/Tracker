'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');const fs=require('fs'),path=require('path');
const fx=n=>fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8');
module.exports={name:'Etiquetas en tareas y sesiones',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent;S().settings.todayOverride='2026-10-21';
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);
  /* ---------- utilidades ---------- */
  const P=HT.parseTags;
  ok(JSON.stringify(P('Examen, #examen ,  Repertorio;  urgente\nSaxo  alto'))==='["Examen","Repertorio","urgente","Saxo alto"]','parseTags: separa por comas, punto y coma y saltos de línea; quita # y espacios; ignora repetidas sin distinguir mayúsculas');
  ok(P('').length===0&&P(null).length===0&&P(' , ;; ').length===0,'parseTags: vacío o solo separadores → ninguna');
  ok(P(Array.from({length:15},(_,i)=>'t'+i).join(',')).length===10&&P('x'.repeat(60))[0].length===40,'máximo 10 etiquetas por elemento y 40 caracteres cada una');
  ok(HT.tagsOf({tags:['a',' ',5,null,'b']}).join()==='a,b'&&HT.tagsOf({tags:'a'}).length===0&&HT.tagsOf(null).length===0&&HT.tagsOf({}).length===0,'tagsOf ignora lo que no sean textos');
  ok(HT.hasTag({tags:['Examen']},'examen')&&!HT.hasTag({tags:['Examen']},'otra')&&HT.hasTag({},'')&&!HT.hasTag({},'x'),'hasTag sin distinguir mayúsculas; sin filtro todo pasa');
  /* ---------- tareas ---------- */
  S().tasks.push({id:'k1',subject:'',title:'Tarea A',due:'2026-10-30',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[],tags:['Examen','teoría']},{id:'k2',subject:'',title:'Tarea B',due:'2026-10-31',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[],tags:['práctica']},{id:'k3',subject:'',title:'Tarea C',due:'2026-11-01',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[]});HT.save();
  HT.UI.tab='tareas';HT.render();
  ok(T().includes('#Examen')&&T().includes('#teoría')&&T().includes('#práctica'),'las tareas muestran sus etiquetas');
  const sel=()=>[...doc.querySelectorAll('#app select')].find(s=>s.getAttribute('aria-label')==='Etiqueta');
  ok(!!sel()&&[...sel().options].map(o=>o.textContent).join('|').includes('#Examen (1)'),'el filtro de etiquetas lista las que existen con su cuenta');
  const listed=()=>[...doc.querySelectorAll('#app input[type=checkbox]')].map(i=>i.getAttribute('aria-label')||'').join('|');
  set(sel(),'Examen');ok(listed().includes('Tarea A')&&!listed().includes('Tarea B')&&!listed().includes('Tarea C'),'filtrar por etiqueta deja solo esas tareas');
  ok(sel().value==='Examen'||sel().value==='examen','el filtro se mantiene seleccionado');
  set(sel(),'');ok(listed().includes('Tarea A')&&listed().includes('Tarea B')&&listed().includes('Tarea C'),'quitar el filtro las muestra todas');
  w.editTask(S().tasks.find(x=>x.id==='k3'));let dl=doc.querySelector('dialog[open]');
  ok(fld(dl,'Etiquetas (separadas por comas)').value===''&&dl.textContent.includes('Existentes: ')&&dl.textContent.includes('Examen'),'el formulario ofrece las etiquetas existentes como ayuda');
  set(fld(dl,'Etiquetas (separadas por comas)'),'#Examen, Urgente , examen');btn(dl,'Guardar').click();
  const k3=S().tasks.find(x=>x.id==='k3');ok(JSON.stringify(k3.tags)==='["Examen","Urgente"]'&&!('tagsTxt' in k3),'se guardan normalizadas (sin repetidas) y sin campos auxiliares');
  w.editTask(k3);dl=doc.querySelector('dialog[open]');ok(fld(dl,'Etiquetas (separadas por comas)').value==='Examen, Urgente','al editar se ven como texto');set(fld(dl,'Etiquetas (separadas por comas)'),'');btn(dl,'Guardar').click();ok(HT.tagsOf(S().tasks.find(x=>x.id==='k3')).length===0,'vaciar el campo quita las etiquetas');
  w.search('teoría');const rs=doc.querySelector('dialog[open]');ok(rs&&rs.textContent.includes('Tarea A')&&!rs.textContent.includes('Tarea B'),'la búsqueda global encuentra tareas por etiqueta');btn(rs,'Cerrar').click();
  /* ---------- sesiones ---------- */
  const sid=S().subjects[0].id;HT.addSession({date:'2026-10-20',ref:sid,min:60,tags:['Examen']});HT.addSession({date:'2026-10-19',ref:sid,min:30,tags:['repertorio','examen']});HT.addSession({date:'2026-10-18',ref:sid,min:45});
  HT.UI.tab='estudio';HT.UI.estTab='ses';HT.UI.sessP=30;HT.UI.sessRef='';HT.render();
  ok(T().includes('#Examen')&&T().includes('#repertorio')&&T().includes('Por etiqueta'),'las sesiones muestran sus etiquetas y el reparto por etiqueta');
  const bars=[...doc.querySelectorAll('#app .card')].find(c=>c.textContent.includes('Por etiqueta')).textContent;ok(bars.includes('#Examen')&&bars.includes('1,5 h')&&bars.includes('#repertorio')&&bars.includes('0,5 h'),'horas por etiqueta (60+30 min = 1,5 h; 30 min = 0,5 h) sin distinguir mayúsculas');
  const ss=[...doc.querySelectorAll('#app select')].find(s=>s.getAttribute('aria-label')==='Etiqueta');set(ss,'repertorio');
  ok(doc.querySelectorAll('#app .item').length===1&&T().includes('30 min'),'filtrar sesiones por etiqueta');set([...doc.querySelectorAll('#app select')].find(s=>s.getAttribute('aria-label')==='Etiqueta'),'');
  HT.UI.date='2026-10-21';HT.UI.tab='hoy';HT.render();[...doc.querySelectorAll('#app button')].find(b=>b.textContent==='+ Sesión').click();dl=doc.querySelector('dialog[open]');
  set(fld(dl,'Asignatura o hábito (instrumento)'),sid);set(fld(dl,'Minutos'),'20');set(fld(dl,'Etiquetas (separadas por comas)'),'Lectura, examen');btn(dl,'Guardar').click();
  const ns=S().sessions[S().sessions.length-1];ok(JSON.stringify(ns.tags)==='["Lectura","examen"]'&&ns.min===20,'una sesión nueva guarda sus etiquetas');
  const ses=S().sessions[0];w.editSession(ses);dl=doc.querySelector('dialog[open]');ok(fld(dl,'Etiquetas (separadas por comas)').value===tagStr(ses),'al editar una sesión se ven sus etiquetas');btn(dl,'Cancelar').click();
  function tagStr(x){return HT.tagsOf(x).join(', ')}
  /* ---------- gestión: renombrar y quitar ---------- */
  const before=HT.allTags().map(o=>o.tag.toLowerCase()+':'+o.n).join();ok(HT.allTags()[0].tag.toLowerCase()==='examen'&&HT.allTags()[0].n>=4,'allTags cuenta tareas y sesiones juntas, de mayor a menor uso');
  HT.UI.tab='ajustes';HT.render();ok(T().includes('Etiquetas')&&T().includes('#Examen')&&T().includes('#repertorio'),'Ajustes lista las etiquetas con su uso');
  const n0=(await HT.listSnaps()).length;doc.querySelector('button[aria-label="Renombrar etiqueta repertorio"]').click();dl=doc.querySelector('dialog[open]');set(fld(dl,'Nuevo nombre (si ya existe, se unen)'),'Examen');btn(dl,'Guardar').click();await sleep(400);
  const merged=S().sessions.find(x=>x.date==='2026-10-19');ok(JSON.stringify(merged.tags)==='["Examen"]'&&!HT.allTags().some(o=>o.tag.toLowerCase()==='repertorio'),'renombrar a una existente las une sin repetir');
  ok((await HT.listSnaps()).length>n0&&(await HT.listSnaps()).some(s=>/renombrar la etiqueta/.test(s.reason)),'antes de renombrar se guardó una copia recuperable');
  HT.UI.tab='ajustes';HT.render();doc.querySelector('button[aria-label="Quitar etiqueta Lectura"]').click();await sleep(400);
  ok(!HT.allTags().some(o=>o.tag==='Lectura')&&S().sessions.some(x=>x.id===ns.id)&&S().sessions.find(x=>x.id===ns.id).min===20,'quitar una etiqueta no borra el elemento');
  const rn=HT.renameTag('Examen','Prueba final');ok(rn>=4&&HT.allTags()[0].tag==='Prueba final'&&!HT.allTags().some(o=>o.tag==='Examen'),'renombrar cambia todas las apariciones');
  ok(HT.renameTag('Prueba final','  ')===0&&HT.deleteTag('no-existe')===0,'nombre vacío o etiqueta inexistente: no hace nada');
  /* ---------- exportar, importar, validar ---------- */
  HT.save();const exp=JSON.parse(HT.exportData());ok(exp.tasks.some(t=>t.tags&&t.tags.length)&&exp.sessions.some(s=>s.tags&&s.tags.length)&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.analyzeImport(JSON.stringify(exp)).warnings.length===0,'la exportación conserva las etiquetas y se valida sin avisos');
  const bad=clone(exp);bad.tasks[0].tags='texto';bad.sessions[0].tags=[1,2];const ab=HT.analyzeImport(JSON.stringify(bad));ok(ab.ok&&ab.warnings.some(x=>/etiquetas no válidas/.test(x)),'etiquetas con formato roto: solo avisa (se ignoran)');
  ok(HT.tagsOf(HT.applyImport(S(),HT.analyzeImport(JSON.stringify(exp)).data,{mode:'all'}).tasks.find(t=>t.id==='k1')).length===2,'importar todo conserva las etiquetas');
  ok(HT.analyzeImport(fx('legacy-schema1-v5.json')).ok&&HT.schemaStill===undefined&&HT.SCHEMA===11,'las copias antiguas siguen importándose y el formato de datos no cambia por las etiquetas');
  /* ---------- persistencia ---------- */
  HT.save();const nTags=HT.allTags().length,dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}a.close();
  const b=await loadApp({storage:dump});ok(b.HT.allTags().length===nTags&&b.HT.tagsOf(b.HT.S.tasks.find(t=>t.id==='k1')).length===2,'al volver a abrir, las etiquetas siguen');b.close();
}};
