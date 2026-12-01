'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');
module.exports={name:'Importar pasos desde el portapapeles (Atajos / Salud)',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent,D='2026-11-12';S().settings.todayOverride=D;
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  /* ---------- números ---------- */
  const N=HT.parseStepsNumber;
  ok(N('8423')===8423&&N('8.423')===8423&&N('8,423')===8423&&N('8\u00a0423')===8423&&N('8 423')===8423&&N('10.000')===10000&&N('123.456')===123456&&N('0')===0,'miles con punto, coma o espacio (y espacio duro de iOS)');
  ok(N('8423,5')===8424&&N('8423.5')===8424&&N('12,5')===13&&N('8.423,7')===8424&&N('8,423.7')===8424,'decimales: se redondea al paso');
  ok(N('abc')===null&&N('-5')===null&&N('300000')===null&&N('')===null,'texto, negativos y cifras imposibles → no válido');
  /* ---------- líneas ---------- */
  const P=HT.parseSteps;
  ok(JSON.stringify(P('8423').rows)==='[{"date":null,"steps":8423}]','solo el número: sin fecha (se elige el día al importar)');
  ok(JSON.stringify(P('2026-11-12: 8423').rows)==='[{"date":"2026-11-12","steps":8423}]'&&P('2026-11-12T00:00:00 8423').rows[0].date==='2026-11-12'&&P('2026-11-12 08:30 9100').rows[0].steps===9100,'fecha ISO, con hora o sin ella');
  ok(JSON.stringify(P('12/11/2026: 8.423').rows)==='[{"date":"2026-11-12","steps":8423}]'&&P('1.11.2026 - 5000').rows[0].date==='2026-11-01','fecha día/mes/año con barras o puntos');
  const m=P('10/11/2026: 7000\n11/11/2026: 9.500;12/11/2026: 11000\n\nhola\n13/45/2026: 4000');ok(m.rows.length===3&&m.rows.map(r=>r.steps).join()==='7000,9500,11000'&&m.bad.length===2,'varias líneas (saltos o punto y coma); las líneas sin número o con fecha imposible se apartan');
  ok(P('Pasos 8423 hoy').rows[0].steps===8423&&P('').rows.length===0&&P(null).rows.length===0,'texto alrededor; vacío o nulo no da filas');
  /* ---------- sin hábito de pasos ---------- */
  HT.UI.tab='ajustes';HT.render();ok(!btn(doc,'📋 Pegar pasos (Atajos / Salud)'),'sin hábito de pasos no se ofrece pegar');
  HT.stepsPreview('8423');ok(dlg().textContent.includes('Primero crea el hábito «Pasos»'),'la vista previa explica que falta el hábito');const l0=Object.keys(S().logs).length;btn(dlg(),'Importar').click();await sleep(50);ok(Object.keys(S().logs).length===l0,'y no importa nada');btn(dlg(),'Cancelar').click();
  btn(doc,'+ Crear el hábito «Pasos»').click();const ph=S().habits.find(h=>h.name==='Pasos'),ex=S().habits.find(h=>/^ejercicio/i.test(h.name));ex.mode='daily';ex.od=30;HT.save();HT.render();
  ok(!!btn(doc,'📋 Pegar pasos (Atajos / Salud)')&&T().includes('Cómo traer los pasos de la app Salud')&&T().includes('Buscar muestras de Salud')&&T().includes('Copiar al portapapeles'),'con el hábito: botón de pegar y la receta del Atajo (con la aviso de que los nombres pueden variar)');
  ok(T().includes('pueden variar según tu versión de iOS'),'la receta es honesta sobre las diferencias entre versiones');
  /* ---------- pegar a mano (sin portapapeles) ---------- */
  btn(doc,'📋 Pegar pasos (Atajos / Salud)').click();ok(dlg().querySelector('textarea[aria-label="Pasos pegados"]')&&dlg().textContent.includes('Pega aquí'),'sin acceso al portapapeles se abre un cuadro para pegar');
  set(dlg().querySelector('textarea'),'hola, esto no es un número');btn(dlg(),'Revisar').click();ok(dlg().textContent.includes('No se pueden importar los pasos')&&dlg().textContent.includes('No se ha cambiado nada'),'texto sin números: se explica y no cambia nada');btn(dlg(),'Cerrar').click();
  btn(doc,'📋 Pegar pasos (Atajos / Salud)').click();set(dlg().querySelector('textarea'),'8423');btn(dlg(),'Revisar').click();
  ok(dlg().textContent.includes('Importar pasos: vista previa')&&dlg().textContent.includes('8.423')&&dlg().textContent.includes('+34 min')&&dlg().textContent.includes('Día al que se apuntan')&&dlg().textContent.includes('Hoy (12/11)'),'vista previa: pasos, minutos que suman (8.423 → +34 min) y día');
  const n0=(await HT.listSnaps()).length;btn(dlg(),'Cancelar').click();await sleep(50);ok(S().logs[D]===undefined||S().logs[D][ph.id]===undefined,'cancelar no cambia nada');
  btn(doc,'📋 Pegar pasos (Atajos / Salud)').click();set(dlg().querySelector('textarea'),'8423');btn(dlg(),'Revisar').click();set(dlg().querySelector('select[aria-label="Día"]'),'ayer');ok(dlg().textContent.includes('11/11'),'se puede apuntar a ayer (por si el atajo se ejecuta pasada la medianoche)');
  btn(dlg(),'Importar').click();await sleep(400);
  ok(S().logs['2026-11-11'][ph.id]===8423&&(S().logs[D]||{})[ph.id]===undefined,'los pasos se apuntan en el día elegido (ayer)');
  ok((await HT.listSnaps()).length>n0&&(await HT.listSnaps()).some(s=>/importar pasos/.test(s.reason)),'antes de importar se guardó una copia recuperable');
  ok(Math.abs(HT.stepMin(ex.id,'2026-11-11')-34.23)<1e-9,'y suman minutos al ejercicio de ese día (34,23 min)');
  /* ---------- varias líneas con fechas ---------- */
  HT.stepsPreview('2026-11-12: 9000\n2026-11-20: 5000\n2026-10-01: 7000\n11/11/2026: 6000');
  const tx=dlg().textContent;ok(tx.includes('(futuro: se omite)')&&tx.includes('(anterior al inicio: se omite)')&&!dlg().textContent.includes('Día al que se apuntan'),'fechas futuras o anteriores al inicio se omiten; con fecha no se pregunta el día');
  ok(tx.includes('Si el día ya tiene pasos')&&tx.includes('8.423')&&tx.includes('6.000'),'si un día ya tenía pasos, la vista previa lo muestra y ofrece sustituir o conservar');
  set(dlg().querySelector('select[aria-label="Si ya hay pasos"]'),'keep');btn(dlg(),'Importar').click();await sleep(400);
  ok(S().logs['2026-11-11'][ph.id]===8423&&S().logs[D][ph.id]===9000&&!S().logs['2026-11-20']&&!S().logs['2026-10-01'],'«conservar» deja el valor anterior, añade el nuevo día y omite futuros y anteriores al inicio');
  HT.stepsPreview('11/11/2026: 6000');btn(dlg(),'Importar').click();await sleep(400);ok(S().logs['2026-11-11'][ph.id]===6000,'«sustituir» (por defecto) pisa el valor anterior');
  /* ---------- portapapeles disponible ---------- */
  Object.defineProperty(w.navigator,'clipboard',{value:{readText:()=>Promise.resolve('9500')},configurable:true});
  HT.stepsPasteFlow();await sleep(60);ok(dlg()&&dlg().textContent.includes('Importar pasos: vista previa')&&dlg().textContent.includes('9.500'),'con portapapeles: abre directamente la vista previa');btn(dlg(),'Cancelar').click();
  Object.defineProperty(w.navigator,'clipboard',{value:{readText:()=>Promise.resolve('hola')},configurable:true});HT.stepsPasteFlow();await sleep(60);ok(dlg().querySelector('textarea'),'si el portapapeles no contiene pasos: ofrece pegar a mano');btn(dlg(),'Cancelar').click();
  Object.defineProperty(w.navigator,'clipboard',{value:{readText:()=>Promise.reject(new Error('denegado'))},configurable:true});HT.stepsPasteFlow();await sleep(60);ok(dlg().querySelector('textarea'),'si iOS deniega el permiso de pegar: ofrece pegar a mano');btn(dlg(),'Cancelar').click();
  /* ---------- botón en Hoy ---------- */
  HT.UI.tab='hoy';HT.UI.date=D;HT.render();const rows=[...doc.querySelectorAll('.hrow')],pr=rows.find(r=>r.querySelector('.name').firstChild.textContent==='Pasos');
  ok(pr&&!![...pr.querySelectorAll('button')].find(b=>b.textContent==='📋 Pegar de Salud')&&[...doc.querySelectorAll('#app button')].filter(b=>b.textContent==='📋 Pegar de Salud').length===1,'solo la fila de Pasos en Hoy tiene el botón «Pegar de Salud»');
  [...pr.querySelectorAll('button')].find(b=>b.textContent==='📋 Pegar de Salud').click();await sleep(60);ok(!!dlg(),'y abre el flujo');btn(dlg(),'Cancelar').click();
  ok(a.errors.length===0,'sin errores de JavaScript');a.close();
}};
