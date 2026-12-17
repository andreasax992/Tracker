'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');
module.exports={name:'Modo examen',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent,D='2026-11-12';S().settings.todayOverride=D;
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  const s0=S().subjects[0],s1=S().subjects[1];
  const ev=(id,title,date,type,subject)=>({id,title,type:type||'exam',date,time:'',notes:'',subject:subject===undefined?s0.id:subject});
  const tp=(id,title,subject,step,next,extra)=>Object.assign({id,title,subject,start:'2026-10-20',step,next,last:'',status:'active',history:[]},extra||{});
  /* ---------- sin exámenes ---------- */
  S().events=[];ok(HT.examsUpcoming(D,90).length===0,'sin exámenes no hay nada');
  HT.UI.tab='estudio';HT.UI.estTab='examenes';HT.render();ok(T().includes('Modo examen')&&T().includes('No hay exámenes en los próximos 90 días')&&!!btn(doc,'+ Examen'),'la pantalla lo explica y ofrece añadir un examen');
  btn(doc,'+ Examen').click();ok(dlg().textContent.includes('Nuevo evento')&&fld(dlg(),'Tipo').value==='exam'&&fld(dlg(),'Fecha').value===D,'«+ Examen» abre un evento de tipo Examen');btn(dlg(),'Cancelar').click();
  /* ---------- datos ---------- */
  S().events=[ev('E1','Examen de armonía','2026-11-24'),ev('E2','Examen de historia','2026-12-20',null,s1.id),ev('E3','Concierto','2026-11-20','concert'),ev('E4','Examen pasado','2026-11-01'),ev('E5','Examen lejano','2027-03-01')];
  S().topics=[tp('t1','Cadencias',s0.id,0,'2026-11-13'),tp('t2','Modulaciones',s0.id,3,'2026-11-30'),tp('t3','Armonía modal',s0.id,5,'2027-02-01'),tp('t4','Otra asignatura',s1.id,1,'2026-11-15'),tp('t5','Dominado',s0.id,6,'2027-03-01',{status:'done'})];HT.save();
  const ex=HT.examsUpcoming(D,90);
  ok(ex.map(x=>x.e.id).join()==='E1,E2'&&ex[0].daysLeft===12&&ex[1].daysLeft===38,'solo exámenes próximos (no conciertos, pasados ni a más de 90 días), por orden de fecha');
  ok(ex[0].topics.map(t=>t.id).join()==='t1,t2,t3'&&ex[0].ready===2&&Math.abs(ex[0].pct-2/3)<1e-9&&ex[0].before===1,'examen de armonía: 3 temas activos de su asignatura, 2 preparados (3+ repasos seguidos), 1 con repaso antes del examen');
  ok(ex[1].topics.map(t=>t.id).join()==='t4'&&ex[1].ready===0&&ex[1].pct===0,'el otro examen solo ve los temas de su asignatura');
  S().events.push(ev('E6','Sin asignatura','2026-11-30','exam',''));ok(HT.examsUpcoming(D,90).find(x=>x.e.id==='E6').topics.length===0&&HT.examsUpcoming(D,90).find(x=>x.e.id==='E6').pct===null,'un examen sin asignatura no tiene temas ni porcentaje');S().events.pop();
  /* ---------- pantalla ---------- */
  HT.UI.tab='estudio';HT.UI.estTab='examenes';HT.render();
  ok(T().includes('Examen de armonía')&&T().includes('faltan 12 días')&&T().includes('2 de 3 (67 %)')&&T().includes('Preparado')&&T().includes('Por reforzar')&&T().includes('Examen de historia')&&T().includes('faltan 38 días'),'tarjetas con cuenta atrás, preparados y estado de cada tema');
  ok(!T().includes('Concierto')&&!T().includes('Examen pasado')&&!T().includes('Examen lejano'),'no aparecen conciertos, exámenes pasados ni lejanos');
  ok(T().includes('repaso después del examen')&&T().includes('2 repasos están programados después del examen'),'avisa de los repasos que caen después del examen');
  ok(['Sesiones','Repasos','Exámenes','Repertorio'].every(x=>!!btn(doc,x)),'Estudio tiene la subpestaña Exámenes junto a las otras');
  /* ---------- ajustar repasos ---------- */
  const n0=(await HT.listSnaps()).length;btn(doc,'Ajustar repasos al examen').click();await sleep(400);
  const T1=S().topics.find(t=>t.id==='t1'),T2=S().topics.find(t=>t.id==='t2'),T3=S().topics.find(t=>t.id==='t3'),T4=S().topics.find(t=>t.id==='t4'),T5=S().topics.find(t=>t.id==='t5');
  ok(T2.next==='2026-11-23'&&T3.next==='2026-11-23'&&T1.next==='2026-11-13'&&T4.next==='2026-11-15'&&T5.next==='2027-03-01','los repasos posteriores pasan al día antes (23/11); los que ya vencían antes y los de otras asignaturas no se tocan');
  ok(T1.examId==='E1'&&T2.examId==='E1'&&T3.examId==='E1'&&!T4.examId&&!T5.examId&&!!T2.mod,'los temas del examen quedan enlazados (no los de otra asignatura ni los dominados)');
  ok((await HT.listSnaps()).length>n0&&(await HT.listSnaps()).some(s=>/ajustar los repasos al examen/.test(s.reason)),'antes de ajustar se guardó una copia recuperable');
  ok(!btn(doc,'Ajustar repasos al examen')&&!T().includes('programados después del examen'),'después ya no se ofrece ajustar');
  ok(HT.adjustTopicsToExam(ex[0],D)===0,'ajustar de nuevo no cambia nada');
  /* ---------- los repasos siguientes respetan el examen ---------- */
  HT.reviewTopic(T1,'good','2026-11-13');ok(T1.step===1&&T1.next==='2026-11-16','un repaso que cae antes del examen se programa como siempre (3 días)');
  T2.step=3;T2.next='2026-11-15';HT.reviewTopic(T2,'good','2026-11-15');ok(T2.step===4&&T2.next==='2026-11-23','un repaso «bien» que caería después del examen se queda en el día antes (23/11)');
  T3.step=5;T3.next='2026-11-23';HT.reviewTopic(T3,'good','2026-11-23');ok(T3.next==='2027-03-23'.slice(0,0)+T3.next&&T3.next>='2026-11-24'&&T3.examId==='E1','repasar el día antes del examen: lo siguiente ya cae después, sin forzar nada');
  const T6=tp('t6','Con examen hoy',s0.id,2,'2026-11-24',{examId:'E1'});S().topics.push(T6);HT.reviewTopic(T6,'good','2026-11-24');ok(!('examId' in T6)&&T6.next>'2026-11-24','pasado el examen, el tema se desvincula y vuelve al ritmo normal');
  const T7=tp('t7','Sin evento',s0.id,2,'2026-11-20',{examId:'NOEXISTE'});S().topics.push(T7);HT.reviewTopic(T7,'good','2026-11-13');ok(T7.next>='2026-11-27','si el examen se borró, no limita nada');
  const T8=tp('t8','Mal',s0.id,4,'2026-11-14',{examId:'E1'});S().topics.push(T8);HT.reviewTopic(T8,'bad','2026-11-14');ok(T8.step===0&&T8.next==='2026-11-15','un repaso «mal» vuelve a empezar como siempre');
  S().topics=S().topics.filter(t=>!['t6','t7','t8'].includes(t.id));
  /* ---------- examen sin temas / sin asignatura ---------- */
  HT.UI.tab='estudio';HT.UI.estTab='examenes';S().topics=[];HT.render();ok(T().includes('Aún no hay temas de «'+s0.name+'»')&&T().includes('Aún no hay temas de «'+s1.name+'»'),'sin temas, lo explica por asignatura');
  [...doc.querySelectorAll('#app button')].find(b=>b.textContent==='+ Tema').click();ok(dlg().textContent.includes('Nuevo tema')&&fld(dlg(),'Asignatura (opcional)').value===s0.id,'«+ Tema» abre el formulario con la asignatura del examen');btn(dlg(),'Cancelar').click();
  S().events.push(ev('E7','Examen libre','2026-11-26','exam',''));HT.render();ok(T().includes('no tiene asignatura'),'un examen sin asignatura pide elegirla');S().events.pop();
  /* ---------- sugerencias ---------- */
  S().topics=[tp('t1','Cadencias',s0.id,0,'2026-11-13'),tp('t2','Modulaciones',s0.id,3,'2026-11-30')];S().events=[ev('E1','Examen de armonía','2026-11-24'),ev('E8','Examen cercano','2026-11-14'),ev('E9','Sin temas','2026-11-20','exam',s1.id)];HT.save();
  const g=id=>HT.suggestions(D).find(x=>x.id.startsWith('exam:'+id));
  ok(g('E1').text==='«Examen de armonía» en 12 días · 1 de 2 temas por reforzar'&&g('E1').level==='mid'&&g('E1').go.est==='examenes','sugerencia: examen en 12 días con 1 de 2 temas por reforzar');
  ok(g('E8').level==='bad'&&g('E8').text.includes('en 2 días'),'con 3 días o menos es urgente');
  ok(g('E9').text.includes('aún sin temas de repaso'),'examen sin temas: lo dice');
  S().topics.forEach(t=>t.step=4);ok(!g('E1'),'con todos los temas preparados no avisa');
  S().settings.sug={off:{exam:true}};ok(!HT.suggestions(D).some(x=>x.rule==='exam'),'la regla se puede apagar');S().settings.sug={};
  ok(HT.SUG_RULES.some(r=>r[0]==='exam'&&r[1]==='Exámenes que se acercan'),'aparece en Ajustes → Sugerencias y avisos');
  /* ---------- exportar, importar, persistir ---------- */
  S().topics[0].examId='E1';HT.save();const exp=JSON.parse(HT.exportData());ok(exp.topics[0].examId==='E1'&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.SCHEMA===11,'el enlace se exporta y no cambia el formato de datos');
  const bad=clone(exp);bad.topics[0].examId=5;ok(HT.analyzeImport(JSON.stringify(bad)).data.topics[0].examId==='','un enlace con formato roto se repara al importar');
  const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}ok(a.errors.length===0,'sin errores de JavaScript');a.close();
  const b=await loadApp({storage:dump});b.HT.S.settings.todayOverride=D;const t0=b.HT.S.topics[0];t0.step=4;t0.next='2026-11-13';b.HT.reviewTopic(t0,'good','2026-11-13');ok(t0.next==='2026-11-23','al volver a abrir, el límite del examen sigue funcionando');b.close();
}};
