'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');const fs=require('fs'),path=require('path');
const fx=n=>fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8');
module.exports={name:'Recordatorios exportados al Calendario',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent,D='2026-11-12';S().settings.todayOverride=D;
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  const cnt=(s,x)=>s.split(x).length-1;
  /* ---------- datos y migración ---------- */
  ok(Array.isArray(S().reminders)&&S().reminders.length===0&&HT.SCHEMA===11,'datos nuevos: lista de recordatorios vacía y formato 11');
  const v9=clone(S());delete v9.reminders;v9.schema=9;ok(HT.migrate(v9).schema===11&&HT.migrate(clone(v9)).reminders.length===0,'migración 9→10: lista vacía, nada más cambia');
  ok(HT.migrate(JSON.parse(fx('legacy-schema1-v1.json'))).schema===11,'una copia del formato 1 migra en cadena hasta el 11');
  /* ---------- archivo .ics ---------- */
  const R=(id,title,time,days,o)=>Object.assign({id,title,time,days,habit:'',from:'',to:'',active:true},o||{});
  S().reminders=[R('r1','Revisar agenda','08:00',[]),R('r2','Preparar la mochila','22:30',[1,2,3,4,5],{from:'2026-11-14',to:'2026-12-20'}),R('r3','Estirar, un poco; ahora','23:55',[6,7]),R('r4','Pausado','09:00',[],{active:false}),R('r5','','09:00',[]),R('r6','Sin hora válida','9:00',[])];HT.save();
  const ics=HT.makeRemindersICS({seq:4}),blocks=ics.split('BEGIN:VEVENT').slice(1);
  ok(blocks.length===3&&!ics.includes('Pausado')&&!ics.includes('Sin hora válida'),'solo se exportan los activos con título y hora válida (3 de 6)');
  const b1=blocks[0];ok(b1.includes('UID:rem-r1@mi-tracker')&&b1.includes('DTSTART:20261112T080000')&&b1.includes('DTEND:20261112T081000')&&b1.includes('RRULE:FREQ=DAILY;UNTIL=20271112T235959')&&b1.includes('SEQUENCE:4')&&b1.includes('TRANSP:TRANSPARENT')&&b1.includes('SUMMARY:Revisar agenda'),'recordatorio diario: empieza hoy, 10 minutos, repetición diaria durante un año, versión y sin ocupar tiempo');
  ok(b1.includes('BEGIN:VALARM')&&b1.includes('ACTION:DISPLAY')&&b1.includes('TRIGGER:PT0S')&&b1.includes('DESCRIPTION:Revisar agenda'),'con una alarma a la hora exacta');
  const b2=blocks[1];ok(b2.includes('DTSTART:20261116T223000')&&b2.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;UNTIL=20261220T235959')&&b2.includes('DTEND:20261116T224000'),'de lunes a viernes desde el sábado 14 empieza el lunes 16 y termina en la fecha elegida');
  const b3=blocks[2];ok(b3.includes('RRULE:FREQ=WEEKLY;BYDAY=SA,SU')&&b3.includes('DTSTART:20261114T235500')&&b3.includes('DTEND:20261114T235900')&&b3.includes('SUMMARY:Estirar\\, un poco\\; ahora'),'fines de semana: la hora de fin no pasa de las 23:59 y se escapan comas y punto y coma');
  S().reminders=[R('r7','Hoy es jueves','07:00',[4])];ok(HT.makeRemindersICS().includes('DTSTART:20261112T070000'),'si hoy es uno de los días elegidos, empieza hoy');S().reminders=[R('r8','Solo domingos','07:00',[7])];ok(HT.makeRemindersICS().includes('DTSTART:20261115T070000'),'si no, el siguiente día elegido');
  S().reminders=[R('r1','Revisar agenda','08:00',[])];
  ok(cnt(HT.makeICS(),'BEGIN:VEVENT')+1===cnt(HT.makeFullICS(),'BEGIN:VEVENT')-cnt(HT.makeEventsICS(),'BEGIN:VEVENT')*0&&HT.makeFullICS().includes('UID:rem-r1@mi-tracker'),'el archivo completo incluye los recordatorios');
  ok(!HT.makeFullICS({reminders:false}).includes('rem-r1')&&HT.makeFullICS({reminders:true}).includes('rem-r1'),'se pueden dejar fuera');S().settings.icsReminders=false;ok(!HT.makeFullICS().includes('rem-r1')&&HT.makeRemindersICS().includes('rem-r1'),'el ajuste «No incluir» afecta al archivo completo pero no al de solo recordatorios');S().settings.icsReminders=true;
  ok(ics.split('\r\n').every(l=>Array.from(l).length<=75),'ninguna línea supera 75 caracteres');
  /* ---------- reimportar no duplica ---------- */
  HT.icsPreview(HT.makeFullICS({seq:1}),'mi-tracker.ics');ok(dlg().textContent.includes('0 eventos nuevos'),'reimportar el archivo completo reconoce los recordatorios como ya existentes');btn(dlg(),'Cancelar').click();
  const lone=HT.makeRemindersICS({seq:2});S().reminders=[];HT.icsPreview(lone,'rec.ics');ok(dlg().textContent.includes('1 eventos nuevos'),'si borraste el recordatorio, el archivo lo trae como nuevo evento');btn(dlg(),'Cancelar').click();
  /* ---------- pantalla ---------- */
  HT.UI.tab='ajustes';HT.render();ok(T().includes('Recordatorios')&&T().includes('Sin recordatorios.')&&T().includes('no puede lanzar avisos fiables en iOS')&&!btn(doc,'⬇ Solo recordatorios (.ics)'),'Ajustes explica el límite de iOS y la solución; sin recordatorios no ofrece exportar');
  btn(doc,'+ Recordatorio').click();let d=dlg();btn(d,'Guardar').click();ok(S().reminders.length===0&&!!dlg(),'sin título ni hora no se guarda');
  set(fld(d,'Qué quieres recordar'),'Revisar agenda');btn(d,'Guardar').click();ok(S().reminders.length===0&&!!dlg(),'sin hora tampoco');
  set(fld(d,'Hora'),'21:30');set(fld(d,'Qué días'),'weekdays');set(fld(d,'Desde (opcional)'),'2026-12-10');set(fld(d,'Hasta (opcional)'),'2026-12-01');btn(d,'Guardar').click();ok(S().reminders.length===0,'una fecha final anterior no se acepta');
  set(fld(d,'Hasta (opcional)'),'');btn(d,'Guardar').click();const r1=S().reminders[0];
  ok(S().reminders.length===1&&r1.title==='Revisar agenda'&&r1.time==='21:30'&&JSON.stringify(r1.days)==='[1,2,3,4,5]'&&r1.from==='2026-12-10'&&r1.active===true&&!!r1.mod&&r1.id,'recordatorio guardado con título, hora, días y fecha de inicio');
  ok(T().includes('21:30')&&T().includes('Revisar agenda')&&T().includes('De lunes a viernes')&&!!btn(doc,'⬇ Solo recordatorios (.ics)'),'aparece en la lista con sus días y ya se puede exportar');
  /* hábito relacionado: el título se toma del hábito si lo dejas vacío */
  const hb=S().habits[0];btn(doc,'+ Recordatorio').click();d=dlg();set(fld(d,'Hora'),'07:45');set(fld(d,'Hábito relacionado (opcional)'),hb.id);btn(d,'Guardar').click();
  const r2=S().reminders.find(r=>r.id!==r1.id);ok(r2&&r2.title===hb.name&&r2.habit===hb.id&&JSON.stringify(r2.days)==='[]','con un hábito elegido y sin título, usa el nombre del hábito');
  ok([...doc.querySelectorAll('#app .item .pill')].filter(p=>/^\d{2}:\d{2}$/.test(p.textContent)).map(p=>p.textContent).join()==='07:45,21:30'||T().indexOf('07:45')<T().indexOf('21:30'),'la lista va ordenada por hora');
  /* editar: pausar y borrar */
  [...doc.querySelectorAll('#app .item')].find(r=>r.textContent.includes('21:30')).click();d=dlg();ok(fld(d,'Qué días').value==='weekdays'&&fld(d,'Estado').value==='yes','al editar se ven los días y el estado');set(fld(d,'Estado'),'no');btn(d,'Guardar').click();
  ok(S().reminders.find(r=>r.id===r1.id).active===false&&T().includes('pausado')&&!HT.makeRemindersICS().includes('21:30'.replace(':','')+'00'),'un recordatorio pausado se atenúa y no se exporta');
  [...doc.querySelectorAll('#app .item')].find(r=>r.textContent.includes('21:30')).click();btn(dlg(),'Eliminar').click();ok(S().reminders.length===1,'borrar un recordatorio');
  /* exportar desde la pantalla */
  a.downloads.length=0;const s0=+S().settings.icsSeq||0;btn(doc,'⬇ Solo recordatorios (.ics)').click();ok(a.downloads[0].name==='recordatorios.ics'&&a.downloads[0].type==='text/calendar'&&a.downloads[0].text.includes('TRIGGER:PT0S')&&a.downloads[0].text.includes('SEQUENCE:'+(s0+1))&&S().settings.icsSeq===s0+1,'el botón descarga recordatorios.ics y sube el número de versión');
  btn(doc,'No incluir').click();ok(S().settings.icsReminders===false&&!HT.makeFullICS().includes('rem-'),'«No incluir en Todo» se guarda');btn(doc,'Incluir en «Todo»').click();ok(S().settings.icsReminders===true&&T().includes('no lo he podido probar en un iPhone'),'y se puede volver a incluir; la pantalla avisa de lo que no está comprobado');
  /* ---------- exportar, importar, validar ---------- */
  S().reminders=[R('r1','Revisar agenda','08:00',[1,3])];HT.save();const exp=JSON.parse(HT.exportData());
  ok(exp.reminders.length===1&&exp.meta.counts.reminders===1&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.analyzeImport(JSON.stringify(exp)).warnings.length===0,'la exportación incluye los recordatorios');
  const bad=clone(exp);bad.reminders[0].time='8:00';bad.reminders[0].days='lunes';const ab=HT.analyzeImport(JSON.stringify(bad));ok(ab.ok&&ab.warnings.some(x=>/1 recordatorios sin hora válida/.test(x))&&Array.isArray(ab.data.reminders[0].days),'hora rota: avisa; días con formato roto: se reparan');
  const dup=clone(exp);dup.reminders.push(clone(dup.reminders[0]));ok(HT.analyzeImport(JSON.stringify(dup)).errors.some(x=>/repetidos/.test(x)),'identificadores repetidos: se rechaza');
  const cur=clone(S()),imp=clone(S());imp.reminders=[R('rZ','Otro','10:00',[])];ok(HT.applyImport(cur,imp,{mode:'sel',sets:{events:'merge'}}).reminders.length===2&&HT.applyImport(cur,imp,{mode:'sel',sets:{events:'replace'}}).reminders.length===1,'importar «eventos» trae también los recordatorios (añadir o reemplazar)');
  ok(HT.analyzeImport(fx('legacy-schema1-v5.json')).data.reminders.length===0,'una copia antigua se importa sin recordatorios');
  /* ---------- persistir ---------- */
  const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}ok(a.errors.length===0,'sin errores de JavaScript');a.close();
  const b=await loadApp({storage:dump});b.HT.S.settings.todayOverride=D;ok(b.HT.S.reminders.length===1&&b.HT.makeRemindersICS().includes('BYDAY=MO,WE'),'al volver a abrir, los recordatorios siguen');b.close();
}};
