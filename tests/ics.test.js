'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');
module.exports={name:'Exportar a .ics: horario, eventos y entregas (identificadores estables, avisos, versiones)',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent;S().settings.todayOverride='2026-11-12';
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const cnt=(s,x)=>s.split(x).length-1,lines=s=>s.split('\r\n');
  const act=S().classes.filter(c=>{const sj=S().subjects.find(x=>x.id===c.subject);return sj&&sj.active});
  const c0=act[0],sj0=S().subjects.find(x=>x.id===c0.subject);const dow=d=>((new Date(d+'T12:00:00').getDay()+6)%7)+1;
  let first='2026-10-14';while(dow(first)!==c0.day)first=HT.addD(first,1);const second=HT.addD(first,7),third=HT.addD(first,14);
  /* ---------- horario ---------- */
  const ics=HT.makeICS();
  ok(ics.startsWith('BEGIN:VCALENDAR')&&ics.endsWith('END:VCALENDAR')&&/\r\n/.test(ics)&&ics.includes('X-WR-CALNAME:Mi Tracker')&&cnt(ics,'BEGIN:VEVENT')===cnt(ics,'END:VEVENT'),'archivo .ics válido con saltos de línea CRLF y nombre de calendario');
  ok(ics.includes('UID:'+c0.id+'@mi-tracker')&&ics.includes('RRULE:FREQ=WEEKLY')&&ics.includes('SEQUENCE:0')&&ics.includes('LAST-MODIFIED:'),'cada clase lleva identificador fijo, repetición semanal, versión y fecha de modificación');
  ok(HT.makeICS({seq:7}).includes('SEQUENCE:7')&&!HT.makeICS({seq:7}).includes('SEQUENCE:0'),'la versión se puede subir en cada exportación');
  const uids=s=>(s.match(/UID:[^\r\n]+/g)||[]).sort().join();ok(uids(HT.makeICS({seq:1}))===uids(HT.makeICS({seq:2})),'los identificadores no cambian entre exportaciones (así el calendario puede actualizar en vez de duplicar)');
  ok(lines(ics).every(l=>l.length<=75),'ninguna línea supera 75 caracteres');
  /* festivo, cancelación y cambio de una sola clase */
  S().holidays=[{id:'f1',label:'Festivo',from:first,to:first,center:''}];
  S().overrides=[{id:'o1',cls:c0.id,date:second,cancel:false,start:'13:00',end:'15:00',room:'Sala X'},{id:'o2',cls:c0.id,date:third,cancel:true}];HT.save();
  const ic2=HT.makeICS(),blk=ic2.split('BEGIN:VEVENT').filter(b=>b.includes('UID:'+c0.id+'@mi-tracker'));
  const dt=d=>d.replace(/-/g,''),st=c0.start.replace(':','')+'00';
  ok(blk.length===2&&blk[0].includes('EXDATE:')&&blk[0].includes(dt(first)+'T'+st)&&blk[0].includes(dt(third)+'T'+st),'el festivo y la clase cancelada se excluyen de la serie');
  ok(blk[1].includes('RECURRENCE-ID:'+dt(second)+'T'+st)&&blk[1].includes('DTSTART:'+dt(second)+'T130000')&&blk[1].includes('DTEND:'+dt(second)+'T150000')&&blk[1].includes('LOCATION:Sala X'),'un cambio de hora o aula de un solo día va como esa ocurrencia modificada de la misma serie');
  ok(!ic2.includes('RECURRENCE-ID:'+dt(third)),'la cancelada no genera ocurrencia modificada');S().holidays=[];S().overrides=[];
  /* ---------- avisos ---------- */
  ok(!HT.makeICS().includes('VALARM'),'sin aviso configurado no se añaden alarmas');
  const al=HT.makeICS({alarm:15});ok(cnt(al,'BEGIN:VALARM')===cnt(al,'BEGIN:VEVENT')&&cnt(al,'TRIGGER:-PT15M')===cnt(al,'BEGIN:VEVENT'),'con aviso de 15 minutos, cada clase lo lleva');
  S().events=[{id:'e1',title:'Ensayo, con coma',type:'other',date:'2026-11-20',time:'19:00',notes:'Llevar partituras',rep:{freq:'weekly',every:1,count:3}},{id:'e2',title:'Todo el día',type:'other',date:'2026-11-25',time:'',notes:''}];
  S().tasks.push({id:'k1',subject:sj0.id,title:'Entrega del comentario',due:'2026-11-18',est:2,done:0,priority:'mid',status:'todo',notes:'Ver rúbrica',sub:[]},{id:'k2',subject:'',title:'Ya hecha',due:'2026-11-19',est:1,done:0,priority:'mid',status:'done',notes:'',sub:[]},{id:'k3',subject:'',title:'Sin fecha',due:'',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[]});HT.save();
  const ev=HT.makeEventsICS({alarm:30}),evb=ev.split('BEGIN:VEVENT').slice(1);
  ok(evb[0].includes('TRIGGER:-PT30M')&&evb[1].includes('TRIGGER:-PT15H'),'evento con hora: aviso de 30 min antes; de todo el día: a las 9:00 del día anterior');
  /* ---------- entregas ---------- */
  const tl=HT.icsTaskLines(HT.makeFullICS&&{seq:3,alarm:0,tasks:true}).join('\r\n');
  ok(cnt(tl,'BEGIN:VEVENT')===1&&tl.includes('UID:task-k1@mi-tracker')&&tl.includes('DTSTART;VALUE=DATE:20261118')&&tl.includes('SUMMARY:Entrega: Entrega del comentario ('+sj0.name+')')&&tl.includes('TRANSP:TRANSPARENT')&&tl.includes('SEQUENCE:3'),'solo las entregas pendientes con fecha: todo el día, con asignatura, sin ocupar tiempo');
  ok(!tl.includes('Ya hecha')&&!tl.includes('Sin fecha'),'las hechas y las sin fecha no se exportan');
  /* ---------- todo junto ---------- */
  const full=HT.makeFullICS({seq:1}),nCls=cnt(HT.makeICS(),'BEGIN:VEVENT');
  ok(cnt(full,'BEGIN:VCALENDAR')===1&&cnt(full,'BEGIN:VEVENT')===nCls+2+1&&full.includes('RRULE:FREQ=WEEKLY;UNTIL')&&full.includes('RRULE:FREQ=WEEKLY;INTERVAL=1;COUNT=3'),'el archivo completo une horario ('+nCls+' clases), 2 eventos y 1 entrega en un solo calendario');
  ok(!HT.makeFullICS({tasks:false}).includes('Entrega:')&&HT.makeFullICS({tasks:true}).includes('Entrega:'),'las entregas se pueden dejar fuera');
  /* ---------- líneas largas y volver a leerlo ---------- */
  const long='Concierto de fin de curso con repertorio «Pavana, op. 50», “Sicilienne”; ensayo general 🎷 y recepción con familias y amistades del conservatorio';
  S().events.push({id:'e3',title:long,type:'concert',date:'2026-12-10',time:'18:00',notes:'N'.repeat(200)});HT.save();
  const f2=HT.makeFullICS({seq:2});ok(lines(f2).every(l=>Array.from(l).length<=75)&&lines(f2).some(l=>l.startsWith(' ')),'las líneas largas se parten (con acentos, comas y emoji) sin pasar de 75 caracteres');
  const back=HT.parseICS(f2);ok(back.events.some(e=>e.title===long)&&back.events.find(e=>e.title===long).notes==='N'.repeat(200),'al volver a leerlo se recupera el texto íntegro');
  ok(back.events.some(e=>e.title==='Ensayo, con coma'&&e.rep&&e.rep.count===3)&&back.events.some(e=>e.title.startsWith('Entrega: ')&&e.date==='2026-11-18'&&e.time===''),'y los eventos, sus repeticiones y las entregas');
  /* ---------- reimportar lo exportado no duplica ---------- */
  HT.icsPreview(f2,'mi-tracker.ics');let tx=dlg().textContent;
  ok(tx.includes('0 eventos nuevos')&&/ya existen/.test(tx),'reimportar el archivo completo: todo se reconoce como ya existente (eventos, clases y entregas)');btn(dlg(),'Cancelar').click();
  const removed=S().events.pop();HT.icsPreview(f2,'mi-tracker.ics');ok(dlg().textContent.includes('1 eventos nuevos'),'si borraste un evento, ese sí vuelve como nuevo');btn(dlg(),'Cancelar').click();S().events.push(removed);
  /* ---------- descarga: la versión sube sola ---------- */
  const s0=+S().settings.icsSeq||0;HT.icsDownload('a.ics',HT.makeFullICS);HT.icsDownload('b.ics',HT.makeEventsICS);
  ok(S().settings.icsSeq===s0+2&&a.downloads[0].text.includes('SEQUENCE:'+(s0+1))&&a.downloads[1].text.includes('SEQUENCE:'+(s0+2))&&a.downloads[0].name==='a.ics','cada exportación sube el número de versión (SEQUENCE '+(s0+1)+', '+(s0+2)+')');
  /* ---------- pantallas ---------- */
  HT.UI.tab='cal';HT.render();ok(!!btn(doc,'⬇ Solo eventos (.ics)')&&!!btn(doc,'⬇ Todo: horario, eventos y entregas (.ics)')&&T().includes('no he podido probarlo en un iPhone'),'el calendario ofrece exportar todo o solo eventos, y avisa de lo que no está comprobado');
  const sel=doc.querySelector('select[aria-label="Aviso al exportar"]');set(sel,'30');ok(S().settings.icsAlarm===30,'elegir el aviso se guarda');
  a.downloads.length=0;btn(doc,'⬇ Todo: horario, eventos y entregas (.ics)').click();const dl=a.downloads[0];
  ok(dl.name==='mi-tracker.ics'&&dl.type==='text/calendar'&&dl.text.includes('TRIGGER:-PT30M')&&dl.text.includes('Entrega: Entrega del comentario'),'el botón descarga el archivo con aviso y con entregas');
  btn(doc,'Sin entregas').click();a.downloads.length=0;btn(doc,'⬇ Todo: horario, eventos y entregas (.ics)').click();ok(!a.downloads[0].text.includes('Entrega:')&&a.downloads[0].text.includes('SEQUENCE:'),'«Sin entregas» las deja fuera');
  HT.UI.tab='horario';HT.render();a.downloads.length=0;btn(doc,'📅 Calendario (.ics)').click();ok(a.downloads[0].name==='horario.ics'&&a.downloads[0].text.includes('SEQUENCE:')&&!a.downloads[0].text.includes('Ensayo'),'el botón del horario exporta solo las clases (con versión)');
  /* ---------- exportar y persistir ---------- */
  HT.save();const exp=JSON.parse(HT.exportData());ok(exp.settings.icsAlarm===30&&exp.settings.icsTasks===false&&exp.settings.icsSeq>=3&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.SCHEMA===11,'la configuración se exporta y no cambia el formato de datos');
  const seq=S().settings.icsSeq,dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}a.close();
  const b=await loadApp({storage:dump});ok(b.HT.S.settings.icsSeq===seq&&b.HT.S.settings.icsAlarm===30,'al volver a abrir, el número de versión continúa donde se quedó');b.close();
}};
