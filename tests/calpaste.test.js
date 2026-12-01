'use strict';
const {loadApp,sleep}=require('./helpers/app');
module.exports={name:'Importar eventos del Calendario del iPhone (Atajos)',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent;S().settings.todayOverride='2026-11-12';
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  /* ---------- leer el texto ---------- */
  const P=HT.parseCalText;
  const r1=P('2026-11-20 18:00 | Ensayo general | Auditorio\n20/11/2026 9:30 | Tutoría\n2026-11-25 00:00 | Día de la facultad\n2026-11-26T10:15:00 | Clase particular | Casa | planta 2');
  ok(r1.rows.length===4&&JSON.stringify(r1.rows[0])==='{"date":"2026-11-20","time":"18:00","title":"Ensayo general","notes":"Lugar: Auditorio"}','línea con fecha ISO, hora, título y lugar');
  ok(r1.rows[1].date==='2026-11-20'&&r1.rows[1].time==='09:30'&&r1.rows[1].notes==='','fecha día/mes/año con hora de una cifra, sin lugar');
  ok(r1.rows[2].time===''&&r1.rows[3].time==='10:15'&&r1.rows[3].notes==='Lugar: Casa | planta 2','00:00 = todo el día; hora con segundos y «T»; el lugar conserva las barras');
  const r2=P('hola\n2026-13-45 10:00 | Mal\n2026-11-20 25:00 | Hora imposible\n2026-11-21 10:00 |\n\n2026-11-22 | Solo fecha');
  ok(r2.rows.length===1&&r2.rows[0].time===''&&r2.bad.length===4,'se apartan líneas sin formato, con fecha u hora imposibles o sin título; la fecha sola vale (todo el día)');
  ok(P('').rows.length===0&&P(null).rows.length===0,'vacío o nulo no da filas');
  ok(P('2026-11-20 10:00\tTabulado\tSala').rows.length===1&&P('2026-11-20 10:00\tTabulado\tSala').rows[0].title==='Tabulado','los campos también pueden ir separados por tabulador');
  const many=Array.from({length:450},(_,i)=>'2026-12-01 10:00 | E'+i).join('\n');const rm=P(many);ok(rm.rows.length===400&&rm.over===50,'límite de 400 líneas');
  /* ---------- reconocer lo que ya tienes ---------- */
  const c0=S().classes[0],sj0=S().subjects.find(x=>x.id===c0.subject);const dow=d=>((new Date(d+'T12:00:00').getDay()+6)%7)+1;let cd='2026-11-12';while(dow(cd)!==c0.day)cd=HT.addD(cd,1);
  S().events=[{id:'e1',title:'Ensayo general',type:'other',date:'2026-11-20',time:'18:00',notes:''},{id:'e2',title:'Semanal',type:'other',date:'2026-11-23',time:'10:00',notes:'',rep:{freq:'weekly',every:1}}];
  S().tasks.push({id:'k1',subject:'',title:'Memoria',due:'2026-11-27',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[]});HT.save();
  const K=r=>HT.calKnown(r);
  ok(K({date:'2026-11-20',time:'18:00',title:'  ENSAYO general '})==='evento'&&K({date:'2026-11-20',time:'19:00',title:'Ensayo general'})===null&&K({date:'2026-11-21',time:'18:00',title:'Ensayo general'})===null,'un evento ya existente se reconoce (sin distinguir mayúsculas); otra hora u otro día no');
  ok(K({date:'2026-11-30',time:'10:00',title:'Semanal'})==='evento'&&K({date:'2026-11-24',time:'10:00',title:'Semanal'})===null,'una ocurrencia de un evento que se repite también se reconoce');
  ok(K({date:cd,time:c0.start,title:sj0.name})==='clase'&&K({date:cd,time:'03:00',title:sj0.name})===null,'una clase de tu horario (mismo nombre y hora) se reconoce para no duplicarla');
  ok(K({date:'2026-11-27',time:'',title:'Entrega: Memoria (Pedagogía)'})==='entrega'&&K({date:'2026-11-28',time:'',title:'Entrega: Memoria'})===null,'una entrega que exportaste al Calendario se reconoce');
  /* ---------- vista previa e importación ---------- */
  S().evCats=[{id:'c1',name:'Calendario iPhone',icon:'📱'}];HT.save();
  const text=['2026-11-20 18:00 | Ensayo general | Auditorio','2026-11-30 10:00 | Semanal','2026-11-24 09:30 | Tutoría | Despacho 12','2026-11-24 09:30 | Tutoría | Despacho 12','2026-11-25 00:00 | Día de la facultad',cd+' '+c0.start+' | '+sj0.name,'2026-11-27 00:00 | Entrega: Memoria (X)','basura'].join('\n');
  HT.calPreview(text);const tx=dlg().textContent;
  ok(tx.includes('2 eventos nuevos')&&/4 ya existen/.test(tx)&&tx.includes('2 eventos')&&tx.includes('1 clases del horario')&&tx.includes('1 entregas')&&tx.includes('1 líneas no válidas'),'la vista previa cuenta nuevos (sin repetir líneas iguales), ya existentes por tipo y líneas apartadas');
  ok(tx.includes('Tutoría')&&tx.includes('Día de la facultad')&&!tx.includes('Ensayo general'),'y lista solo los nuevos');
  const n0=(await HT.listSnaps()).length;btn(dlg(),'Cancelar').click();await sleep(50);ok(S().events.length===2&&(await HT.listSnaps()).length===n0,'cancelar no cambia nada ni crea copias');
  HT.calPreview(text);set(dlg().querySelector('select[aria-label="Categoría"]'),'c1');btn(dlg(),'Importar 2').click();await sleep(400);
  const nu=S().events.filter(e=>e.id!=='e1'&&e.id!=='e2');
  ok(nu.length===2&&nu.every(e=>e.cat==='c1'&&e.type==='other'&&!!e.mod&&e.id)&&nu.find(e=>e.title==='Tutoría').notes==='Lugar: Despacho 12'&&nu.find(e=>e.title==='Día de la facultad').time==='','se importan solo los 2 nuevos, con la categoría elegida, el lugar en notas y «todo el día» sin hora');
  ok((await HT.listSnaps()).some(s=>/importar eventos del Calendario/.test(s.reason)),'antes de importar se guardó una copia recuperable');
  HT.calPreview(text);ok(dlg().textContent.includes('0 eventos nuevos')&&!btn(dlg(),'Importar 0')&&!dlg().querySelector('.btn.pri'),'pegar lo mismo otra vez no duplica nada (y no ofrece importar)');btn(dlg(),'Cancelar').click();
  HT.calPreview('esto no es una lista');ok(dlg().textContent.includes('No se pueden importar los eventos')&&dlg().textContent.includes('Primera línea no válida')&&dlg().textContent.includes('No se ha cambiado nada'),'texto sin eventos: se explica el formato y no cambia nada');btn(dlg(),'Cerrar').click();
  /* ---------- portapapeles y pantalla ---------- */
  HT.UI.tab='cal';HT.render();ok(!!btn(doc,'📋 Pegar eventos del Calendario (Atajos)')&&T().includes('Cómo traer eventos del Calendario del iPhone')&&T().includes('Buscar eventos del calendario')&&T().includes('los cambios y borrados no se reflejan')&&T().includes('pueden variar según tu versión de iOS'),'el calendario ofrece el botón y la receta del Atajo, con sus límites explicados');
  btn(doc,'📋 Pegar eventos del Calendario (Atajos)').click();await sleep(50);ok(dlg().querySelector('textarea[aria-label="Eventos pegados"]'),'sin acceso al portapapeles: se abre un cuadro para pegar a mano');
  set(dlg().querySelector('textarea'),'2026-12-03 17:00 | Concierto');btn(dlg(),'Revisar').click();ok(dlg().textContent.includes('1 eventos nuevos')&&dlg().textContent.includes('Concierto'),'pegar a mano → vista previa');btn(dlg(),'Cancelar').click();
  Object.defineProperty(w.navigator,'clipboard',{value:{readText:()=>Promise.resolve('2026-12-04 08:00 | Examen')},configurable:true});HT.calPasteFlow();await sleep(60);ok(dlg().textContent.includes('Importar eventos del Calendario: vista previa')&&dlg().textContent.includes('Examen'),'con portapapeles: abre directamente la vista previa');btn(dlg(),'Cancelar').click();
  Object.defineProperty(w.navigator,'clipboard',{value:{readText:()=>Promise.resolve('hola')},configurable:true});HT.calPasteFlow();await sleep(60);ok(dlg().querySelector('textarea'),'si el portapapeles no tiene eventos: ofrece pegar a mano');btn(dlg(),'Cancelar').click();
  Object.defineProperty(w.navigator,'clipboard',{value:{readText:()=>Promise.reject(new Error('denegado'))},configurable:true});HT.calPasteFlow();await sleep(60);ok(dlg().querySelector('textarea'),'si iOS deniega el permiso: también');btn(dlg(),'Cancelar').click();
  /* ---------- se ve en el calendario y se exporta de vuelta ---------- */
  HT.UI.tab='cal';HT.render();ok(HT.eventsOn('2026-11-24').some(e=>e.title==='Tutoría')&&HT.evIconOf(nu[0])==='📱','los importados aparecen en el calendario con el icono de su categoría');
  const full=HT.makeFullICS({seq:1});ok(full.includes('SUMMARY:Tutoría')&&full.includes('LOCATION')===false||full.includes('SUMMARY:Tutoría'),'y se pueden exportar de nuevo al .ics');
  ok(a.errors.length===0&&HT.SCHEMA===8,'sin errores y sin cambiar el formato de datos');a.close();
}};
