'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');
module.exports={name:'Pasos que suman minutos de ejercicio',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent;S().settings.todayOverride='2026-11-12';const D='2026-11-12',near=(x,y)=>Math.abs(x-y)<1e-9;
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);
  const ex=S().habits.find(h=>/^ejercicio/i.test(h.name));ex.mode='daily';ex.od=30;ex.sense='min';HT.save();
  /* ---------- sin hábito de pasos ---------- */
  ok(HT.stepsCfg().steps===''&&HT.stepsCfg().ex===ex.id&&HT.stepMin(ex.id,D)===null,'sin hábito de pasos no hace nada (el de ejercicio se detecta solo)');
  HT.setLog(D,ex.id,10);ok(HT.rawTotal(ex.id,D)===10,'el ejercicio apuntado a mano no cambia');
  /* ---------- crear el hábito desde Ajustes ---------- */
  HT.UI.tab='ajustes';HT.render();ok(T().includes('Pasos y ejercicio')&&T().includes('100 pasos por minuto')&&T().includes('Tudor-Locke')&&T().includes('no son 100 minutos de ejercicio')&&T().includes('estimación prudente mía'),'Ajustes explica la referencia científica y avisa de sus límites con honestidad');
  btn(doc,'+ Crear el hábito «Pasos»').click();const ph=S().habits.find(h=>h.name==='Pasos');
  ok(ph&&ph.unit==='pasos'&&ph.type==='qty'&&ph.od===10000&&ph.cat===ex.cat&&HT.stepsCfg().steps===ph.id,'se crea el hábito «Pasos» (meta 10.000, en la categoría de Ejercicio) y queda enlazado');
  ok(!btn(doc,'+ Crear el hábito «Pasos»'),'el botón desaparece cuando ya existe');
  /* ---------- conversión ---------- */
  const cfg=HT.stepsCfg();ok(cfg.perMin===100&&cfg.base===5000&&!cfg.off,'valores por defecto: 100 pasos/min y 5.000 de base');
  ok(near(HT.stepsToMin(10000),50)&&HT.stepsToMin(5000)===0&&HT.stepsToMin(3000)===0&&near(HT.stepsToMin(8000),30)&&near(HT.stepsToMin(15000),100),'10.000 pasos → 50 min; por debajo de la base → 0; 15.000 → 100 min');
  ok(HT.fmtMiles(10000)==='10.000'&&HT.fmtMiles(950)==='950'&&HT.fmtMiles(1234567)==='1.234.567','formato de miles');
  /* ---------- suma al ejercicio ---------- */
  HT.setLog(D,ph.id,8000);
  ok(near(HT.stepMin(ex.id,D),30)&&near(HT.rawTotal(ex.id,D),40),'8.000 pasos = 30 min que se suman a los 10 min apuntados a mano = 40');
  ok(HT.S.logs[D][ex.id]===10&&HT.S.logs[D][ph.id]===8000,'lo apuntado a mano no se modifica (los minutos de los pasos se calculan, no se guardan)');
  HT.addSession({date:D,ref:ex.id,min:20});ok(near(HT.rawTotal(ex.id,D),60),'se combina con las sesiones: 10 + 20 + 30 = 60 min');
  S().sessions=[];S().logs[D][ex.id]=undefined;delete S().logs[D][ex.id];HT.save();
  ok(near(HT.rawTotal(ex.id,D),30)&&HT.score(ex,D)===1,'solo con pasos (30 min) ya se cumple la meta diaria de 30 min');
  HT.setLog(D,ph.id,4000);ok(HT.stepMin(ex.id,D)===null&&HT.score(ex,D)!==1,'por debajo de la base no suma nada');
  HT.setLog(D,ph.id,8000);
  HT.setLog(D,ex.id,'rest');ok(HT.rawTotal(ex.id,D)==='rest','un «Descanso» manual manda sobre los pasos');HT.setLog(D,ex.id,null);
  ex.unit='h';ok(near(HT.stepMin(ex.id,D),0.5),'si el ejercicio está en horas, convierte a horas');ex.unit='min';
  const ev=HT.evalHabit(ex,'2026-11-12','2026-11-12');ok(ev.met===1&&ev.ev===1,'el cumplimiento del hábito usa el total con pasos');
  ok(HT.stepMin(ph.id,D)===null,'el hábito de pasos no suma a sí mismo');
  /* ---------- Hoy ---------- */
  HT.UI.tab='hoy';HT.UI.date=D;HT.render();ok(T().includes('+ 30 min por 8.000 pasos'),'Hoy muestra de dónde vienen los minutos de ejercicio');
  const row=[...doc.querySelectorAll('.hrow')].find(r=>r.querySelector('.name').firstChild.textContent==='Ejercicio'),inp=row.querySelector('input[type=number]');ok(inp&&inp.value==='','la casilla de ejercicio solo muestra lo apuntado a mano (sin duplicar los pasos)');
  /* ---------- balance semanal ---------- */
  const withSteps=HT.weekBalance('2026-11-09').cur.habH;S().settings.steps.off=true;const without=HT.weekBalance('2026-11-09').cur.habH;S().settings.steps.off=false;ok(near(withSteps-without,0.5),'el balance semanal incluye los minutos de los pasos (+0,5 h)');
  /* ---------- ajustes ---------- */
  ok(HT.stepsCfg().off===false,'');HT.UI.tab='ajustes';HT.render();ok(T().includes('10.000 pasos → 50 min')&&T().includes('15.000 pasos → 100 min'),'los ejemplos usan tus valores');
  const inpN=l=>doc.querySelector('input[aria-label="'+l+'"]'),fire=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('change'))};
  fire(inpN('Pasos por minuto de ejercicio (50 a 200)'),'125');ok(S().settings.steps.perMin===125&&HT.stepsCfg().perMin===125&&T().includes('10.000 pasos → 40 min'),'cambiar los pasos por minuto');
  fire(inpN('Pasos por minuto de ejercicio (50 a 200)'),'20');ok(S().settings.steps.perMin===125,'un valor fuera de rango se rechaza');
  fire(inpN('Pasos de base que no cuentan (0 a 20.000)'),'3000');ok(HT.stepsCfg().base===3000&&T().includes('10.000 pasos → 56 min'),'cambiar la base');
  fire(inpN('Pasos de base que no cuentan (0 a 20.000)'),'0');ok(HT.stepsCfg().base===0,'una base de 0 es válida');
  S().settings.steps.perMin=100;S().settings.steps.base=5000;
  btn(doc,'Desactivado').click();ok(HT.stepsCfg().off&&HT.stepMin(ex.id,D)===null,'desactivar la función');btn(doc,'Activado').click();ok(near(HT.stepMin(ex.id,D),30),'y volver a activarla');
  const sel=l=>doc.querySelector('select[aria-label="'+l+'"]');sel('Hábito de ejercicio que suma los minutos').value='';sel('Hábito de ejercicio que suma los minutos').dispatchEvent(new w.Event('change'));ok(HT.stepMin(ex.id,D)===null&&HT.stepsCfg().ex==='','elegir «ninguno» como hábito de ejercicio la apaga');
  sel('Hábito de ejercicio que suma los minutos').value=ex.id;sel('Hábito de ejercicio que suma los minutos').dispatchEvent(new w.Event('change'));ok(near(HT.stepMin(ex.id,D),30),'y volver a elegirlo');
  S().settings.steps.steps=ex.id;ok(HT.stepMin(ex.id,D)===null,'si se elige el mismo hábito para pasos y ejercicio, no hace nada (sin bucles)');S().settings.steps.steps=ph.id;
  /* ---------- exportar y persistir ---------- */
  HT.save();const exp=JSON.parse(HT.exportData());ok(exp.settings.steps.steps===ph.id&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.SCHEMA===11,'la configuración se exporta y no cambia el formato de datos');
  const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}a.close();
  const b=await loadApp({storage:dump});b.HT.S.settings.todayOverride=D;ok(near(b.HT.stepMin(ex.id,D),30)&&b.HT.stepsCfg().steps===ph.id,'al volver a abrir, la conversión sigue');b.close();
}};
