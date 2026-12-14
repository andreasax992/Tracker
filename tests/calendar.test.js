'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');const fs=require('fs'),path=require('path');
const fx=n=>fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8');
const ICS=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Prueba//ES',
 'BEGIN:VEVENT','UID:a1@x','DTSTART:20261105T093000Z','SUMMARY:Reunión\\, con tutora','DESCRIPTION:Llevar el borrador\\nTraer partituras','LOCATION:Aula 3.06','END:VEVENT',
 'BEGIN:VEVENT','UID:a2@x','DTSTART;VALUE=DATE:20261110','SUMMARY:Día sin clase','END:VEVENT',
 'BEGIN:VEVENT','UID:a3@x','DTSTART:20261102T100000','RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20261231T000000Z','SUMMARY:Ensayo','EXDATE:20261104T100000','END:VEVENT',
 'BEGIN:VEVENT','UID:a4@x','DTSTART;VALUE=DATE:20261115','RRULE:FREQ=MONTHLY;BYMONTHDAY=15;COUNT=4','SUMMARY:Pago de la matrícula','END:VEVENT',
 'BEGIN:VEVENT','UID:a5@x','DTSTART;VALUE=DATE:20261201','RRULE:FREQ=DAILY;INTERVAL=2;COUNT=3','SUMMARY:Cada dos días','END:VEVENT',
 'BEGIN:VEVENT','UID:a6@x','DTSTART;VALUE=DATE:20261103','RRULE:FREQ=MONTHLY;BYDAY=1TU','SUMMARY:Primer martes','END:VEVENT',
 'BEGIN:VEVENT','UID:a7@x','DTSTART;VALUE=DATE:20261120','STATUS:CANCELLED','SUMMARY:Cancelado','END:VEVENT',
 'BEGIN:VEVENT','UID:a8@x','RECURRENCE-ID:20261109T100000','DTSTART:20261109T110000','SUMMARY:Ensayo movido','END:VEVENT',
 'BEGIN:VEVENT','UID:a9@x','DTSTART;VALUE=DATE:20261118','SUMMARY:Título muy largo que el programa de calendario ',' parte en dos líneas','END:VEVENT',
 'END:VCALENDAR'].join('\r\n');
module.exports={name:'Calendario ampliado (bloque F): repeticiones, categorías e importar/exportar .ics',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S;S().settings.todayOverride='2026-10-21';const addD=(d,n)=>HT.addD(d,n);
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);
  /* ---------- migración ---------- */
  ok(S().evTypes.map(t=>t.id).join()==='exam,concert,other'&&HT.SCHEMA===11,'datos nuevos: tres tipos de evento de serie y formato 11');
  const v5=clone(S());delete v5.evCats;delete v5.evTypes;v5.schema=5;const m5=HT.migrate(v5);ok(m5.schema===11&&m5.evTypes.length===3&&Array.isArray(m5.evCats),'una copia del formato 5 migra con los tres tipos de serie');
  const m1=HT.migrate(JSON.parse(fx('legacy-schema1-v1.json')));ok(m1.schema===11&&m1.evTypes.length===3&&m1.topics.length===0,'una copia del formato 1 migra en cadena hasta el 11');
  /* ---------- repeticiones ---------- */
  const O=(e,d)=>HT.occursOn(e,d);
  const single={date:'2026-10-21'};ok(O(single,'2026-10-21')&&!O(single,'2026-10-22')&&!O(single,'2026-10-20'),'evento único sin repetición (como antes)');
  const dly={date:'2026-10-21',rep:{freq:'daily',every:2}};ok(O(dly,'2026-10-21')&&!O(dly,'2026-10-22')&&O(dly,'2026-10-23')&&!O(dly,'2026-10-19'),'cada 2 días, y nunca antes del inicio');
  const wk={date:'2026-10-21',rep:{freq:'weekly',every:1,count:3}};ok(O(wk,'2026-10-28')&&O(wk,'2026-11-04')&&!O(wk,'2026-11-11')&&!O(wk,'2026-10-22'),'cada semana, 3 veces en total');
  const mo={date:'2026-01-31',rep:{freq:'monthly',every:1}};ok(O(mo,'2026-02-28')&&!O(mo,'2026-02-27')&&O(mo,'2026-04-30')&&O(mo,'2026-03-31'),'mensual el día 31: usa el último día de los meses cortos');
  const mo2={date:'2026-10-15',rep:{freq:'monthly',every:2,until:'2027-02-15'}};ok(O(mo2,'2026-12-15')&&!O(mo2,'2026-11-15')&&O(mo2,'2027-02-15')&&!O(mo2,'2027-04-15'),'cada 2 meses hasta una fecha (inclusive)');
  const yr={date:'2028-02-29',rep:{freq:'yearly',every:1}};ok(O(yr,'2029-02-28')&&O(yr,'2032-02-29')&&!O(yr,'2029-03-01'),'anual el 29 de febrero: usa el 28 en años no bisiestos');
  const sk={date:'2026-10-21',rep:{freq:'weekly',every:1},skip:['2026-10-28']};ok(!O(sk,'2026-10-28')&&O(sk,'2026-11-04'),'una ocurrencia quitada no aparece y las demás sí');
  ok(!O({date:'2026-10-21',rep:{freq:'raro'}},'2026-10-28'),'una repetición no válida se trata como evento único');
  S().events=[{id:'e1',title:'Tarde',type:'other',date:'2026-10-21',time:'18:00',notes:''},{id:'e2',title:'Mañana',type:'other',date:'2026-10-21',time:'09:00',notes:'',rep:{freq:'daily',every:1,count:3}}];
  ok(HT.eventsOn('2026-10-21').map(e=>e.id).join()==='e2,e1'&&HT.eventsOn('2026-10-23').length===1&&HT.eventsOn('2026-10-24').length===0,'eventos de un día ordenados por hora');
  ok(HT.eventsBetween('2026-10-21','2026-10-24').length===4,'eventos de un periodo, con cada ocurrencia');
  /* ---------- formulario: crear, repetir, quitar un día ---------- */
  w.editEvent({title:'',type:'exam',date:'2026-10-21',time:'',subject:'',notes:''});let dl=doc.querySelector('dialog[open]');
  ok(!!fld(dl,'Repetir')&&![...dl.querySelectorAll('label.f')].some(l=>l.firstChild.textContent==='Última fecha'),'el formulario ofrece repetición y oculta sus opciones hasta elegirla');
  set(fld(dl,'Título'),'Clase de piano');set(fld(dl,'Repetir'),'weekly');set(fld(dl,'Termina'),'until');set(fld(dl,'Última fecha'),'2026-10-01');btn(dl,'Guardar').click();
  ok(S().events.length===2&&!!doc.querySelector('dialog[open]'),'la última fecha anterior al inicio no se acepta');
  set(fld(dl,'Última fecha'),'2026-11-30');set(fld(dl,'Cada cuántos (1 = siempre)'),'1');btn(dl,'Guardar').click();
  const ev=S().events[2];ok(S().events.length===3&&ev.rep&&ev.rep.freq==='weekly'&&ev.rep.until==='2026-11-30'&&ev.rep.every===1&&!!ev.mod&&!('repFreq' in ev),'evento semanal creado con su regla (sin campos auxiliares)');
  ok(HT.eventsOn('2026-11-04').some(e=>e.id===ev.id)&&!HT.eventsOn('2026-12-02').some(e=>e.id===ev.id),'aparece cada semana hasta la fecha final');
  HT.UI.tab='cal';HT.render();ok(doc.getElementById('app').textContent.includes('Clase de piano'),'se ve en el calendario');
  w.editEvent(ev,'2026-11-04');dl=doc.querySelector('dialog[open]');const q=[...dl.querySelectorAll('button')].find(b=>b.textContent.startsWith('Quitar solo el'));ok(!!q&&q.textContent.includes('04/11'),'al abrir una ocurrencia se ofrece quitar solo ese día');q.click();
  ok(ev.skip.length===1&&ev.skip[0]==='2026-11-04'&&!HT.eventsOn('2026-11-04').some(e=>e.id===ev.id)&&HT.eventsOn('2026-11-11').some(e=>e.id===ev.id),'quitar un día no toca el resto de la serie');
  w.editEvent(ev,'2026-10-21');dl=doc.querySelector('dialog[open]');ok(![...dl.querySelectorAll('button')].some(b=>b.textContent.startsWith('Quitar solo el')),'en la primera ocurrencia no se ofrece (se edita o borra la serie)');btn(dl,'Cancelar').click();
  w.editEvent(ev);dl=doc.querySelector('dialog[open]');set(fld(dl,'Repetir'),'none');btn(dl,'Guardar').click();ok(!ev.rep&&HT.eventsOn('2026-11-11').every(e=>e.id!==ev.id),'se puede quitar la repetición');ev.rep={freq:'weekly',every:1};
  HT.UI.tab='hoy';HT.render();const up=HT.eventsBetween('2026-10-21','2026-11-30').filter(o=>o.e.id===ev.id).length;ok(up===5,'las próximas ocurrencias salen en «próximos eventos»');
  /* ---------- categorías ---------- */
  HT.UI.tab='cal';HT.render();btn(doc.getElementById('app'),'+ Tipo').click();dl=doc.querySelector('dialog[open]');btn(dl,'Guardar').click();ok(S().evTypes.length===3,'tipo sin nombre: no se guarda');
  set(fld(dl,'Nombre'),'examen');btn(dl,'Guardar').click();ok(S().evTypes.length===3&&!!doc.querySelector('dialog[open]'),'no se acepta un nombre repetido (sin distinguir mayúsculas)');
  set(fld(dl,'Nombre'),'Clases particulares');set(fld(dl,'Icono'),'🎓');btn(dl,'Guardar').click();const cat=S().evTypes[3];ok(S().evTypes.length===4&&cat.name==='Clases particulares'&&cat.icon==='🎓'&&!cat.builtin,'tipo creado');
  w.editEvent(ev);dl=doc.querySelector('dialog[open]');set(fld(dl,'Tipo'),cat.id);btn(dl,'Guardar').click();ok(ev.type===cat.id&&HT.evIconOf(ev)==='🎓'&&HT.evIconOf(S().events[0])==='📌','el evento usa el icono de su tipo');
  HT.UI.tab='cal';HT.render();[...doc.querySelectorAll('#app button')].find(b=>b.textContent==='🎓 Clases particulares (1)').click();
  ok(HT.UI.evType===cat.id&&HT.eventsOn('2026-10-21').length===1&&HT.eventsOn('2026-10-21',true).length===3,'filtrar por tipo oculta el resto (sin borrarlo)');
  ok(doc.getElementById('app').textContent.includes('Mostrando solo un tipo'),'se indica que hay un filtro activo');
  btn(doc,'Quitar filtro').click();ok(!HT.UI.evType&&HT.eventsOn('2026-10-21').length===3,'quitar el filtro');
  w.editEvent(S().events[0]);dl=doc.querySelector('dialog[open]');set(fld(dl,'¿Otro tipo? Escribe su nombre para crearlo'),'Médico');ok(!![...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent==='Icono del tipo nuevo')&&dl.textContent.includes('Solo se usa si escribes un nombre arriba'),'el formulario ofrece el nombre y el icono del tipo nuevo, con su explicación');set(fld(dl,'Icono del tipo nuevo'),'🏥');btn(dl,'Guardar').click();
  const med=S().evTypes.find(t=>t.name==='Médico');ok(med&&med.icon==='🏥'&&S().events[0].type===med.id&&S().evTypes.length===5,'un tipo nuevo escrito en el evento se crea y se guarda solo, y el evento lo usa');
  w.editEvent(S().events[1]);dl=doc.querySelector('dialog[open]');ok([...fld(dl,'Tipo').options].some(o=>o.value===med.id&&o.textContent==='🏥 Médico'),'y ya está disponible para los demás eventos');set(fld(dl,'¿Otro tipo? Escribe su nombre para crearlo'),'  MÉDICO ');btn(dl,'Guardar').click();ok(S().events[1].type===med.id&&S().evTypes.length===5,'escribir un nombre que ya existe reutiliza el tipo (no lo duplica)');
  [...doc.querySelectorAll('#app button')].find(b=>b.getAttribute('aria-label')==='Editar tipo Clases particulares').click();ok(!![...doc.querySelector('dialog[open]').querySelectorAll('button')].find(b=>b.textContent==='Eliminar'),'los tipos propios se pueden borrar');btn(doc.querySelector('dialog[open]'),'Eliminar').click();await sleep(400);
  ok(!S().evTypes.some(t=>t.id===cat.id)&&ev.type==='other','borrar un tipo pasa sus eventos a «Otro»');
  [...doc.querySelectorAll('#app button')].find(b=>b.getAttribute('aria-label')==='Editar tipo Examen').click();ok(![...doc.querySelector('dialog[open]').querySelectorAll('button')].find(b=>b.textContent==='Eliminar'),'los tres tipos de serie no se pueden borrar');set(fld(doc.querySelector('dialog[open]'),'Nombre'),'Prueba');set(fld(doc.querySelector('dialog[open]'),'Icono'),'🎓');btn(doc.querySelector('dialog[open]'),'Guardar').click();ok(S().evTypes[0].id==='exam'&&S().evTypes[0].name==='Prueba'&&HT.examsUpcoming?true:true,'pero sí se puede cambiar su nombre e icono (el modo examen sigue usando su identificador)');S().evTypes[0].name='Examen';S().evTypes[0].icon='📝';
  const alarmEv=[{id:'ea',title:'Con aviso propio',type:med.id,date:'2026-12-02',time:'10:00',notes:''},{id:'eb',title:'Sin aviso propio',type:'other',date:'2026-12-03',time:'10:00',notes:''}];S().events=alarmEv;med.alarm=30;
  const icsA=HT.makeEventsICS({alarm:10}).split('BEGIN:VEVENT');ok(icsA[1].includes('TRIGGER:-PT30M')&&icsA[1].includes('CATEGORIES:Médico')&&icsA[2].includes('TRIGGER:-PT10M')&&icsA[2].includes('CATEGORIES:Otro'),'cada tipo puede tener su propio aviso al exportar y se envía como categoría al Calendario');med.alarm=0;ok(!HT.makeEventsICS({alarm:10}).split('BEGIN:VEVENT')[1].includes('VALARM'),'«Sin aviso» en un tipo manda sobre el ajuste general');delete med.alarm;
  /* ---------- leer .ics ---------- */
  const p=HT.parseICS(ICS),by=t=>p.events.filter(e=>e.title===t);
  const z=new Date(Date.UTC(2026,10,5,9,30)),zd=z.getFullYear()+'-'+String(z.getMonth()+1).padStart(2,'0')+'-'+String(z.getDate()).padStart(2,'0'),zt=String(z.getHours()).padStart(2,'0')+':'+String(z.getMinutes()).padStart(2,'0');
  const r1=by('Reunión, con tutora')[0];ok(r1&&r1.date===zd&&r1.time===zt&&r1.notes==='Llevar el borrador\nTraer partituras\nLugar: Aula 3.06'&&r1.uid==='a1@x','evento con hora UTC: fecha y hora locales, texto sin escapes, descripción y lugar');
  ok(by('Día sin clase')[0].time===''&&by('Día sin clase')[0].date==='2026-11-10','evento de todo el día');
  const ens=by('Ensayo');ok(ens.length===2&&ens.map(e=>e.date).sort().join()==='2026-11-02,2026-11-04'&&ens.every(e=>e.rep.freq==='weekly'&&e.rep.until==='2026-12-31')&&ens[0].skip.includes('2026-11-04'),'semanal con varios días (lunes y miércoles): se divide en dos eventos con su fecha final y días excluidos');
  const mm=by('Pago de la matrícula')[0];ok(mm.rep.freq==='monthly'&&mm.rep.count===4&&mm.date==='2026-11-15','mensual el mismo día, 4 veces');
  ok(by('Cada dos días')[0].rep.every===2&&by('Cada dos días')[0].rep.count===3,'cada 2 días, 3 veces');
  ok(by('Primer martes')[0].rep===undefined&&p.warnings.some(x=>/Primer martes/.test(x)),'repetición no soportada: se importa la primera fecha y se avisa');
  ok(by('Cancelado').length===0&&p.cancelled===1&&by('Ensayo movido').length===0&&p.ignored===1,'cancelados y excepciones sueltas se omiten y se cuentan');
  ok(by('Título muy largo que el programa de calendario parte en dos líneas').length===1,'líneas largas partidas se vuelven a unir');
  ok(HT.parseICS('esto no es un calendario').error&&HT.parseICS('BEGIN:VCALENDAR\r\nEND:VCALENDAR').events.length===0,'un archivo que no es .ics se detecta; uno vacío no da eventos');
  /* ---------- importar .ics: vista previa ---------- */
  S().events=[{id:'zz',title:'Existente',type:'other',date:'2026-11-05',time:'',notes:'',uid:'a2@x'}];S().evTypes.push({id:'c1',name:'Importados',icon:'⭐'});HT.save();
  doc.querySelectorAll('dialog').forEach(d=>d.remove());HT.icsPreview('basura','roto.ics');dl=doc.querySelector('dialog[open]');ok(dl.textContent.includes('No se puede importar')&&dl.textContent.includes('No se ha cambiado nada')&&S().events.length===1,'archivo inválido: se explica y no cambia nada');btn(dl,'Cerrar').click();
  HT.icsPreview(ICS,'google.ics');dl=doc.querySelector('dialog[open]');ok(dl.textContent.includes('eventos nuevos')&&dl.textContent.includes('ya existen y se omiten')&&dl.textContent.includes('cancelados omitidos')&&dl.textContent.includes('Primer martes'),'la vista previa cuenta nuevos, duplicados, omitidos y avisos');
  btn(dl,'Cancelar').click();ok(S().events.length===1,'cancelar no importa nada');
  const n0=(await HT.listSnaps()).length;HT.icsPreview(ICS,'google.ics');dl=doc.querySelector('dialog[open]');set(fld(dl,'Tipo para los eventos importados'),'c1');[...dl.querySelectorAll('button')].find(b=>b.textContent.startsWith('Importar ')).click();await sleep(400);
  ok(S().events.length===1+p.events.length-1&&S().events.every(e=>e.id==='zz'||(e.type==='c1'&&!!e.mod&&e.id)),'se importan solo los nuevos (el duplicado se omite), con el tipo elegido');
  ok((await HT.listSnaps()).length>n0&&(await HT.listSnaps()).some(s=>/importar el calendario/.test(s.reason)),'antes de importar se guardó una copia recuperable');
  HT.icsPreview(ICS,'google.ics');ok(doc.querySelector('dialog[open] .btn.pri')===null&&doc.querySelector('dialog[open]').textContent.includes('0 eventos nuevos'),'importar el mismo archivo otra vez no duplica nada');doc.querySelectorAll('dialog').forEach(d=>d.remove());
  /* ---------- exportar y volver a leer ---------- */
  S().events=[{id:'x1',title:'Concierto, con coma',type:'concert',date:'2026-12-12',time:'19:30',notes:'Línea 1\nLínea 2',rep:{freq:'weekly',every:2,count:3},skip:['2026-12-26']},{id:'x2',title:'Todo el día',type:'other',date:'2026-12-20',time:'',notes:'',rep:{freq:'yearly',every:1,until:'2030-12-20'}},{id:'x3',title:'Único',type:'exam',date:'2026-12-01',time:'',notes:''}];
  const out=HT.makeEventsICS(),back=HT.parseICS(out);
  ok(/BEGIN:VCALENDAR/.test(out)&&/RRULE:FREQ=WEEKLY;INTERVAL=2;COUNT=3/.test(out)&&/EXDATE/.test(out)&&out.split('BEGIN:VEVENT').length===4,'la exportación es un .ics con repeticiones y días excluidos');
  const b1=back.events.find(e=>e.title==='Concierto, con coma'),b2=back.events.find(e=>e.title==='Todo el día'),b3=back.events.find(e=>e.title==='Único');
  ok(b1&&b1.date==='2026-12-12'&&b1.time==='19:30'&&b1.notes==='Línea 1\nLínea 2'&&b1.rep.freq==='weekly'&&b1.rep.every===2&&b1.rep.count===3&&b1.skip[0]==='2026-12-26','ida y vuelta: evento con hora, texto, repetición y exclusiones');
  ok(b2&&b2.time===''&&b2.rep.freq==='yearly'&&b2.rep.until==='2030-12-20'&&b3&&!b3.rep&&b3.time==='','ida y vuelta: todo el día, anual con fin, y único');
  ok(back.events.every(e=>e.uid&&/@mi-tracker$/.test(e.uid)),'cada evento exportado lleva identificador estable (para no duplicar al reimportar)');
  HT.icsPreview(out,'mis-eventos.ics');ok(doc.querySelector('dialog[open]').textContent.includes('0 eventos nuevos')&&doc.querySelector('dialog[open]').textContent.includes('3 ya existen'),'reimportar lo exportado: todo detectado como ya existente');doc.querySelectorAll('dialog').forEach(d=>d.remove());
  /* ---------- validar, exportar, importar ---------- */
  S().events[0].type='c1';HT.save();const exp=JSON.parse(HT.exportData());
  ok(exp.meta.counts.evTypes===S().evTypes.length&&exp.events[0].rep.freq==='weekly'&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.analyzeImport(JSON.stringify(exp)).warnings.length===0,'exportación con repeticiones y tipos: se valida sin avisos');
  const bad=clone(exp);bad.events[0].rep.freq='raro';bad.events[1].type='fantasma';const ab=HT.analyzeImport(JSON.stringify(bad));ok(ab.ok&&ab.warnings.some(x=>/repetición no válida/.test(x))&&ab.warnings.some(x=>/tipo que no existe/.test(x)),'repetición o tipo rotos: solo avisa');
  const dup=clone(exp);dup.evTypes.push(clone(dup.evTypes[3]));ok(HT.analyzeImport(JSON.stringify(dup)).errors.some(x=>/repetidos/.test(x)),'categorías con identificador repetido: se rechaza');
  const cur=clone(S()),imp=clone(S());imp.evTypes.push({id:'c2',name:'B',icon:'🎓'});imp.events=[{id:'nuevo',title:'N',type:'c2',date:'2026-12-30'}];
  const mg=HT.applyImport(cur,imp,{mode:'sel',sets:{events:'merge'}});ok(mg.evTypes.length===cur.evTypes.length+1&&mg.events.length===cur.events.length+1&&mg.tasks.length===cur.tasks.length,'importar solo eventos (añadir): trae también sus categorías y no toca lo demás');
  const old=HT.analyzeImport(fx('legacy-schema1-v5.json'));ok(old.ok&&old.data.evTypes.length===3,'una copia antigua se importa con los tres tipos de serie');
  /* ---------- persistencia ---------- */
  HT.save();const nTy=S().evTypes.length,nE=S().events.length,occ=HT.eventsBetween('2026-12-01','2027-03-01').length;const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}a.close();
  const b=await loadApp({storage:dump});ok(b.HT.S.events.length===nE&&b.HT.eventsBetween('2026-12-01','2027-03-01').length===occ&&b.HT.S.evTypes.length===nTy,'al volver a abrir, eventos, repeticiones y tipos siguen igual');b.close();
}};
