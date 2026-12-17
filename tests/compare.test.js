'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');
module.exports={name:'Estadísticas comparativas entre periodos',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent;S().settings.todayOverride='2026-11-10';const near=(x,y)=>Math.abs(x-y)<1e-9;
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);
  const hid=S().habits.find(h=>h.name==='Planificar el día').id,sj=S().subjects[0].id,sj2=S().subjects[1].id;
  /* ---------- periodos preestablecidos ---------- */
  let p=HT.cmpPreset('mes');ok(p.A.from==='2026-11-01'&&p.A.to==='2026-11-30'&&p.B.from==='2026-10-01'&&p.B.to==='2026-10-31','este mes frente al anterior');
  p=HT.cmpPreset('sem');ok(p.A.from==='2026-11-09'&&p.A.to==='2026-11-15'&&p.B.from==='2026-11-02'&&p.B.to==='2026-11-08','esta semana frente a la anterior (lunes a domingo)');
  p=HT.cmpPreset('30');ok(p.A.from==='2026-10-12'&&p.A.to==='2026-11-10'&&p.B.from==='2026-09-12'&&p.B.to==='2026-10-11','últimos 30 días frente a los 30 anteriores');
  ok(HT.prevMonth('2026-01')==='2025-12'&&HT.prevMonth('2026-03')==='2026-02'&&HT.lastOfMonth('2028-02')==='2028-02-29'&&HT.lastOfMonth('2026-02')==='2026-02-28','utilidades de meses (cambio de año y bisiestos)');
  /* ---------- datos: octubre (B) y noviembre (A, a medias: 10 días) ---------- */
  HT.setLog('2026-10-15',sj,2);HT.setLog('2026-10-25',sj,3);HT.setLog('2026-11-03',sj,1);HT.addSession({date:'2026-11-03',ref:sj,min:60});HT.setLog('2026-11-04',sj2,0.5);
  for(const d of ['2026-10-15','2026-10-16','2026-10-17'])HT.setLog(d,hid,'yes');
  HT.setLog('2026-11-02',hid,'yes');HT.setLog('2026-11-03',hid,'yes');HT.setLog('2026-11-04',hid,'no');
  HT.addSession({date:'2026-10-16',ref:sj,min:30});
  S().tasks.push({id:'t1',subject:'',title:'N1',due:'2026-11-05',est:1,done:0,priority:'mid',status:'done',notes:'',sub:[]},{id:'t2',subject:'',title:'N2',due:'2026-11-08',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[]},{id:'t3',subject:'',title:'O1',due:'2026-10-20',est:1,done:0,priority:'mid',status:'done',notes:'',sub:[]});
  S().topics.push({id:'r1',title:'T',subject:'',start:'2026-10-14',step:1,next:'2026-11-20',last:'2026-11-05',status:'active',history:[{date:'2026-11-05',res:'good'},{date:'2026-10-18',res:'good'},{date:'2026-10-30',res:'ok'}]});HT.save();
  /* ---------- cálculo ---------- */
  const r=HT.comparePeriods(p0(),{from:'2026-10-01',to:'2026-10-31'},true);function p0(){return{from:'2026-11-01',to:'2026-11-30'}}
  ok(r.partial&&r.same&&r.da.length===10&&r.db.length===10&&r.db[0]==='2026-10-14'&&r.db[9]==='2026-10-23','periodo actual a medias: el otro se acorta a los mismos 10 días (desde el inicio del seguimiento)');
  ok(near(r.a.study,2.5)&&near(r.b.study,2.5),'horas de estudio: A = 1 h + sesión de 60 min + 0,5 h de otra asignatura; B = 2 h + sesión de 30 min (el día 25 queda fuera)');
  const full=HT.comparePeriods(p0(),{from:'2026-10-01',to:'2026-10-31'},false);ok(full.same===false&&full.db.length===18&&near(full.b.study,5.5),'sin «mismos días» se compara con el mes entero (14 al 31 de octubre: 18 días)');
  ok(r.a.sessions===1&&r.b.sessions===1&&r.a.reviews===1&&r.b.reviews===1,'sesiones y repasos de cada periodo (solo los de esos días)');
  ok(r.tasksA.due===2&&r.tasksA.done===1&&r.tasksB.due===1&&r.tasksB.done===1,'entregas de cada periodo');
  const hp=r.habits.find(x=>x.h.id===hid);ok(hp&&near(hp.a,2/3)&&near(hp.b,1)&&near(hp.d,-1/3),'hábito: 2 de 3 frente a 3 de 3 → baja 33 puntos');
  ok(r.habits.every(x=>x.a!=null&&x.b!=null),'solo se comparan hábitos con datos suficientes en los dos periodos');
  ok(r.subjects.length===2&&near(r.subjects.find(x=>x.s.id===sj).a,2)&&near(r.subjects.find(x=>x.s.id===sj).b,2.5)&&near(r.subjects.find(x=>x.s.id===sj2).a,0.5)&&near(r.subjects.find(x=>x.s.id===sj2).b,0),'horas por asignatura (incluyen las sesiones)');
  const done=HT.comparePeriods({from:'2026-10-01',to:'2026-10-31'},{from:'2026-09-01',to:'2026-09-30'},true);ok(done.partial===false&&done.db.length===0&&done.b===null&&done.habits.length===0,'si el otro periodo es anterior al inicio no hay comparación (sin errores)');
  ok(HT.comparePeriods({from:'2026-12-01',to:'2026-12-31'},{from:'2026-11-01',to:'2026-11-30'},true).da.length===0,'un periodo futuro no tiene días');
  /* ---------- pantalla ---------- */
  HT.UI.tab='informe';HT.UI.repMode='mes';HT.render();ok(['Mensual','Semanal','Comparar'].every(x=>btn(doc,x)),'Informe ofrece tres vistas');
  btn(doc,'Comparar').click();ok(T().includes('Comparar periodos')&&T().includes('A: Noviembre 2026 (10 días)')&&T().includes('B: Octubre 2026 (10 días, mismos días)'),'vista de comparación con los dos periodos y sus días');
  ok(T().includes('Horas de estudio')&&T().includes('Cumplimiento de hábitos')&&T().includes('Entregas hechas')&&!T().includes('NaN')&&!T().includes('undefined'),'tabla de métricas sin NaN ni undefined');
  ok(T().includes('Hábitos que han bajado')&&T().includes('Planificar el día')&&T().includes('100 % → 67 %')&&T().includes('−33 pts'),'lista de hábitos que han bajado con su cambio');
  ok(T().includes('Horas de estudio por asignatura')&&T().includes('2,5 h → 2 h'),'horas por asignatura');
  const row=l=>[...doc.querySelectorAll('#app tbody tr')].find(tr=>tr.firstChild.textContent===l);
  ok(row('Cumplimiento de hábitos').textContent.includes('67 %')&&row('Cumplimiento de hábitos').textContent.includes('100 %')&&row('Cumplimiento de hábitos').querySelector('.pill.bad'),'cumplir menos que antes se marca en rojo');
  ok(row('Horas de estudio').querySelector('.pill.na')&&row('Horas de estudio').querySelector('.pill.na').textContent==='=','sin cambio se muestra «=» en neutro');
  ok(row('Horas de clase').querySelector('.pill.bad')===null&&row('Horas de clase').querySelector('.pill.good')===null,'las horas de clase son neutras (ni mejor ni peor)');
  const chk=doc.querySelector('#app input[type=checkbox]');chk.checked=false;chk.dispatchEvent(new w.Event('change'));ok(HT.UI.cmpSame===false&&T().includes('B: Octubre 2026 (18 días)')&&!T().includes('mismos días)'),'desmarcar «mismos días» compara con el mes entero');chk.checked=true;chk.dispatchEvent(new w.Event('change'));
  set([...doc.querySelectorAll('#app select')].find(s=>s.getAttribute('aria-label')==='Comparación'),'sem');ok(T().includes('A: 09/11 – 15/11 (2 días)')&&T().includes('B: 02/11 – 08/11 (2 días, mismos días)'),'semana frente a semana anterior (mismos días)');
  set([...doc.querySelectorAll('#app select')].find(s=>s.getAttribute('aria-label')==='Comparación'),'custom');
  const sa=[...doc.querySelectorAll('#app select')].find(s=>s.getAttribute('aria-label')==='Mes A'),sb=[...doc.querySelectorAll('#app select')].find(s=>s.getAttribute('aria-label')==='Mes B');ok(!!sa&&!!sb&&sa.options.length===24,'elegir dos meses: selectores de los últimos 24 meses');
  set(sa,'2026-10');set([...doc.querySelectorAll('#app select')].find(s=>s.getAttribute('aria-label')==='Mes B'),'2026-09');ok(T().includes('A: Octubre 2026 (18 días)')&&T().includes('El segundo periodo es anterior al inicio'),'dos meses elegidos; avisa si el otro es anterior al inicio');
  set([...doc.querySelectorAll('#app select')].find(s=>s.getAttribute('aria-label')==='Mes A'),'2024-12');ok(T().includes('no tiene días con seguimiento'),'un mes anterior al inicio lo explica');
  btn(doc,'Mensual').click();ok(T().includes('Informe de Noviembre 2026'),'el informe mensual sigue funcionando');btn(doc,'Semanal').click();ok(T().includes('Semana del'),'y el semanal también');
  ok(a.errors.length===0,'sin errores de JavaScript');a.close();
}};
