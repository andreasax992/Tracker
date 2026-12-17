'use strict';
const {loadApp,sleep,read}=require('./helpers/app');
module.exports={name:'Captura rápida: botón «+»',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent;S().settings.todayOverride='2026-11-12';
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent.trim()===t||b.textContent.trim().endsWith(t));const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  const fab=()=>doc.getElementById('fab'),open=()=>{fab().click();return dlg()};
  /* ---------- botón ---------- */
  ok(!!fab()&&fab().textContent==='+'&&fab().getAttribute('aria-label')==='Añadir rápido'&&fab().getAttribute('aria-haspopup')==='dialog'&&fab().tagName==='BUTTON'&&!fab().hidden,'el botón «+» existe, es un botón con etiqueta accesible y está visible');
  for(const t of ['hoy','dash','cal','horario','tareas','estudio','proyectos','informe','ajustes','datos']){HT.UI.tab=t;HT.render();if(!fab()||fab().hidden||doc.querySelectorAll('#fab').length!==1)ok(false,'«+» falla en '+t)}ok(true,'está en todas las pantallas y no se duplica');
  const css=read('css/styles.css');
  ok(/\.fab\{[^}]*z-index:45[^}]*\}/.test(css)&&/\.tabbar\{[^}]*z-index:50/.test(css)&&/\.lock\{[^}]*z-index:400/.test(css)&&/@media \(max-width:700px\)\{\.fab\{bottom:calc\(var\(--sab\) \+ 78px\)\}\}/.test(css)&&/@media print\{\.fab\{display:none!important\}\}/.test(css)&&/var\(--accent-ink,#fff\)/.test(css),'CSS: queda por encima del contenido, por debajo de la barra, del bloqueo y de las ventanas; sube sobre la barra en móvil; no se imprime; sirve en ambos estilos');
  /* ---------- menú ---------- */
  HT.UI.tab='hoy';HT.UI.date='2026-11-12';HT.render();let d=open();
  ok(d.textContent.includes('Añadir')&&['Tarea','Sesión de estudio','Evento','Tema para repasar','Pausar hábitos'].every(x=>!!btn(d,x))&&!btn(d,'Pegar pasos de Salud'),'el menú ofrece tarea, sesión, evento, tema y pausa (y los pasos solo si existe el hábito)');
  btn(d,'Cancelar').click();ok(!dlg()&&S().tasks.length===0,'«Cancelar» lo cierra sin crear nada');
  /* ---------- cada opción abre su formulario ---------- */
  d=open();btn(d,'Tarea').click();d=dlg();ok(d.textContent.includes('Nueva tarea')&&fld(d,'Tarea / deberes').value==='','Tarea → formulario de nueva tarea');
  set(fld(d,'Tarea / deberes'),'Comprar partituras');set(fld(d,'Fecha de entrega'),'2026-11-20');const n0=S().tasks.length;btn(d,'Guardar').click();
  ok(S().tasks.length===n0+1&&S().tasks[S().tasks.length-1].title==='Comprar partituras'&&S().tasks[S().tasks.length-1].due==='2026-11-20','añadir una tarea en dos pasos: «+», «Tarea», título y guardar');
  d=open();btn(d,'Sesión de estudio').click();d=dlg();ok(d.textContent.includes('Nueva sesión')&&fld(d,'Fecha').value==='2026-11-12','Sesión → fecha del día que estás viendo');btn(d,'Cancelar').click();
  d=open();btn(d,'Evento').click();d=dlg();ok(d.textContent.includes('Nuevo evento')&&fld(d,'Fecha').value==='2026-11-12','Evento → fecha del día que estás viendo');btn(d,'Cancelar').click();
  d=open();btn(d,'Tema para repasar').click();d=dlg();ok(d.textContent.includes('Nuevo tema')&&fld(d,'Fecha en que lo estudiaste').value==='2026-11-12','Tema → estudiado el día que estás viendo');btn(d,'Cancelar').click();
  d=open();btn(d,'Pausar hábitos').click();d=dlg();ok(d.textContent.includes('Nueva pausa')&&fld(d,'Desde').value==='2026-11-12'&&fld(d,'Hasta (incluido)').value==='2026-11-18','Pausa → desde ese día y siete días (el último incluido)');btn(d,'Cancelar').click();
  /* ---------- la fecha depende de dónde estás ---------- */
  HT.UI.date='2026-11-05';HT.render();d=open();btn(d,'Evento').click();ok(fld(dlg(),'Fecha').value==='2026-11-05','viendo otro día en Hoy, usa ese día');btn(dlg(),'Cancelar').click();
  HT.UI.tab='tareas';HT.render();d=open();btn(d,'Evento').click();ok(fld(dlg(),'Fecha').value==='2026-11-12','desde otra pantalla usa hoy');btn(dlg(),'Cancelar').click();
  HT.UI.date='2026-11-20';HT.UI.tab='hoy';HT.render();d=open();btn(d,'Tema para repasar').click();ok(fld(dlg(),'Fecha en que lo estudiaste').value==='2026-11-12','un tema no se marca como estudiado en el futuro');btn(dlg(),'Cancelar').click();
  /* ---------- pasos ---------- */
  HT.UI.tab='ajustes';HT.render();btn(doc,'+ Crear el hábito «Pasos»').click();d=open();ok(!!btn(d,'Pegar pasos de Salud'),'con el hábito de pasos aparece «Pegar pasos de Salud»');
  btn(d,'Pegar pasos de Salud').click();await sleep(60);ok(!!dlg().querySelector('textarea[aria-label="Pasos pegados"]'),'y abre el flujo de pegar pasos');btn(dlg(),'Cancelar').click();
  /* ---------- ajuste, bloqueo y persistencia ---------- */
  HT.UI.tab='ajustes';HT.render();ok(!!btn(doc,'Botón «+» visible')&&!!btn(doc,'Sin botón «+»'),'Ajustes permite ocultar el botón');
  btn(doc,'Sin botón «+»').click();ok(S().settings.fab===false&&fab().hidden,'«Sin botón +» lo oculta al momento');HT.UI.tab='hoy';HT.render();ok(fab().hidden,'y se mantiene oculto en otras pantallas');
  HT.UI.tab='ajustes';HT.render();btn(doc,'Botón «+» visible').click();ok(S().settings.fab===true&&!fab().hidden,'y se puede volver a mostrar');
  S().settings.pin='x';HT.showLock(()=>{});HT.render();ok(fab().hidden,'con el bloqueo por PIN activo, el botón se oculta');doc.querySelector('.lock').remove();S().settings.pin='';HT.render();ok(!fab().hidden,'y vuelve al desbloquear');
  S().settings.fab=false;HT.save();const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}ok(a.errors.length===0,'sin errores de JavaScript');a.close();
  const b=await loadApp({storage:dump});ok(b.doc.getElementById('fab').hidden===true&&JSON.parse(JSON.stringify(b.HT.S.settings)).fab===false&&b.HT.SCHEMA===11,'al volver a abrir, la preferencia sigue y el formato de datos no cambia');b.close();
}};
