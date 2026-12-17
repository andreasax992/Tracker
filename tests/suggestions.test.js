'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');
module.exports={name:'Sugerencias para hoy (asistente local) y reglas',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent;const D='2026-11-12';S().settings.todayOverride=D;
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);
  const sg=(d)=>HT.suggestions(d||D),byId=id=>sg().find(x=>x.id===id);
  const yn=S().habits.filter(h=>h.type==='yn'&&h.mode==='daily'&&h.active!==false&&(!h.days||!h.days.length)&&!h.from&&!h.to).slice(0,2);
  /* ---------- sin datos que avisar ---------- */
  S().tasks=[];S().topics=[];S().pieces=[];S().goals=[];HT.save();ok(sg().length===0,'sin tareas, repasos, piezas ni objetivos no hay sugerencias');
  /* ---------- preparar datos ---------- */
  const mk=(id,title,due,status,est)=>({id,subject:'',title,due,est:est||2,done:0,priority:'mid',status:status||'todo',notes:'',sub:[]});
  S().tasks=[mk('t1','Entrega mañana','2026-11-13'),mk('t2','Entrega en tres días','2026-11-15'),mk('t3','Lejana','2026-11-20'),mk('t4','Ya hecha','2026-11-13','done'),mk('t5','Atrasada','2026-11-10')];
  S().topics=[{id:'r1',title:'Tema',subject:'',start:'2026-11-01',step:0,next:'2026-11-12',last:'',status:'active',history:[]}];
  S().pieces=[{id:'m1',title:'Sonata',status:'learning',due:'2026-11-30'},{id:'m2',title:'Terminada',status:'done'},{id:'m3',title:'Al día',status:'learning'}];
  const hb=S().habits.find(h=>h.type==='qty'&&h.unit==='min')||(()=>{const x={id:'hMin',name:'Saxo',cat:S().cats[0].id,type:'qty',mode:'daily',sense:'min',nature:'habit',unit:'min',od:60,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[],active:true,role:''};S().habits.push(x);return x})();
  HT.addSession({date:'2026-11-05',ref:hb.id,min:30,piece:'m1'});HT.addSession({date:'2026-11-11',ref:hb.id,min:30,piece:'m3'});
  S().goals=[{id:'g1',title:'Meta vencida',project:'',kind:'manual',cur:1,target:5,to:'2026-11-01'}];
  for(const h of yn)for(const [d,v] of [['2026-11-09','no'],['2026-11-10','no'],['2026-11-11','yes'],['2026-11-12','no']])HT.setLog(d,h.id,v);HT.save();
  const before=JSON.stringify(S());
  /* ---------- reglas ---------- */
  const l=sg();ok(JSON.stringify(S())===before,'calcular sugerencias no modifica tus datos');
  ok(byId('due:t1')&&byId('due:t1').level==='bad'&&byId('due:t1').text.includes('vence mañana')&&byId('due:t1').text.includes('quedan 2 h'),'entrega de mañana: urgente, con las horas que quedan');
  ok(byId('due:t2')&&byId('due:t2').level==='mid'&&byId('due:t2').text.includes('en 3 días'),'entrega en 3 días: aviso normal');
  ok(!byId('due:t3')&&!byId('due:t4')&&!byId('due:t5'),'no avisa de entregas lejanas, ya hechas ni atrasadas (esas van aparte)');
  ok(byId('late')&&byId('late').text==='1 tarea atrasada'&&byId('late').level==='bad','tareas atrasadas, contadas juntas');
  ok(byId('rev')&&byId('rev').text==='1 repaso pendiente','repasos pendientes');
  ok(byId('piece:m1')&&byId('piece:m1').text.includes('7 días sin practicar «Sonata»')&&byId('piece:m1').text.includes('actuación en 18 días')&&byId('piece:m1').level==='bad','pieza sin practicar con actuación cerca: urgente');
  ok(!byId('piece:m2')&&!byId('piece:m3'),'ni las piezas terminadas ni las practicadas hace poco');
  ok(byId('goal:g1')&&byId('goal:g1').level==='bad','objetivo vencido');
  ok(byId('low')&&byId('low').text.includes('25 %')&&byId('low').text.includes('60 %'),'cumplimiento semanal por debajo del mínimo (1 de 4 en dos hábitos = 25 %)');
  ok(l.length===7&&l.slice(0,5).every(x=>x.level==='bad')===false&&l.findIndex(x=>x.level==='mid')>l.map(x=>x.level).lastIndexOf('bad'),'las urgentes van primero');
  ok(['due:t1','late','piece:m1','goal:g1'].every(id=>l.findIndex(x=>x.id===id)<4),'las cuatro urgentes ocupan los primeros puestos');
  /* ---------- umbrales y reglas apagadas ---------- */
  S().settings.sug={dueDays:1};ok(byId('due:t1')&&!byId('due:t2'),'avisar solo de entregas a 1 día');
  S().settings.sug={pieceDays:10};ok(!byId('piece:m1'),'umbral de 10 días: la pieza de hace 7 ya no avisa');
  S().settings.sug={lowPct:20};ok(!byId('low'),'mínimo del 20 %: 25 % ya no avisa');
  S().settings.sug={off:{due:true,late:true}};ok(!l.some(x=>false)&&!sg().some(x=>x.rule==='due'||x.rule==='late')&&sg().some(x=>x.rule==='rev'),'apagar reglas oculta solo esas');
  S().settings.sug={dueDays:-4,pieceDays:'x'};ok(HT.sugCfg().dueDays===3&&HT.sugCfg().pieceDays===5&&HT.sugCfg().lowPct===60,'valores no válidos vuelven a los de fábrica');
  S().settings.sug={};
  /* ---------- Hoy ---------- */
  HT.UI.tab='hoy';HT.UI.date=D;HT.render();
  ok(T().includes('Sugerencias para hoy')&&T().includes('Entrega mañana')&&T().includes('1 tarea atrasada')&&T().includes('… y 2 más.'),'Hoy muestra las 5 primeras y cuántas más hay');
  ok(!/solape|riesgo/i.test(T()),'Hoy sigue sin mostrar avisos de solape ni de riesgo');
  HT.UI.date='2026-11-11';HT.render();ok(!T().includes('Sugerencias para hoy'),'solo aparece al ver el día de hoy');HT.UI.date=D;HT.render();
  const item=t=>[...doc.querySelectorAll('#app .item .name')].find(n=>n.textContent.includes(t));
  item('tarea atrasada').click();ok(HT.UI.tab==='tareas','tocar una sugerencia lleva a la pantalla correspondiente (tareas)');HT.UI.tab='hoy';HT.render();
  S().settings.sug={off:{due:true,late:true,piece:true,goal:true}};HT.render();item('repaso pendiente').click();ok(HT.UI.tab==='estudio'&&HT.UI.estTab==='temas','repasos → Estudio · Temas');HT.UI.tab='hoy';HT.render();
  item('Esta semana vas al').click();ok(HT.UI.tab==='informe'&&HT.UI.repMode==='sem','hábitos bajos → Informe semanal');S().settings.sug={};HT.UI.tab='hoy';HT.render();
  /* ---------- posponer ---------- */
  const pos=[...doc.querySelectorAll('#app button')].find(b=>(b.getAttribute('aria-label')||'').startsWith('Posponer: Entrega mañana')||(b.getAttribute('aria-label')||'').includes('vence mañana'));ok(!!pos,'cada sugerencia tiene «Posponer»');pos.click();
  ok(S().settings.sugSnooze['due:t1']==='2026-11-13'&&!byId('due:t1')&&!T().includes('vence mañana'),'posponer la oculta hoy');
  ok(HT.suggestions('2026-11-13').some(x=>x.id==='due:t1'),'y reaparece mañana');
  /* ---------- Ajustes ---------- */
  HT.UI.tab='ajustes';HT.render();ok(T().includes('Sugerencias y avisos')&&HT.SUG_RULES.every(r=>T().includes(r[1])),'Ajustes lista las reglas');
  doc.querySelector('button[aria-label="Apagada: Repasos pendientes"]').click();ok(S().settings.sug.off.rev===true&&!sg().some(x=>x.rule==='rev'),'apagar una regla desde Ajustes');
  doc.querySelector('button[aria-label="Activa: Repasos pendientes"]').click();ok(!S().settings.sug.off.rev&&sg().some(x=>x.rule==='rev'),'volver a activarla');
  const inp=l=>doc.querySelector('input[aria-label="'+l+'"]');
  let i1=inp('Avisar de entregas que vencen en los próximos (días)');i1.value='5';i1.dispatchEvent(new w.Event('change'));ok(S().settings.sug.dueDays===5&&sg().some(x=>x.id==='due:t2'),'cambiar el umbral de entregas');
  i1=inp('Avisar de entregas que vencen en los próximos (días)');i1.value='0';i1.dispatchEvent(new w.Event('change'));ok(S().settings.sug.dueDays===5,'un valor fuera de rango se rechaza y no cambia nada');
  [...doc.querySelectorAll('button')].find(b=>b.textContent==='Restablecer').click();ok(JSON.stringify(S().settings.sug)==='{}'&&JSON.stringify(S().settings.sugSnooze)==='{}','«Restablecer» vuelve a los valores de fábrica y quita lo pospuesto');
  /* ---------- ocultar el bloque desde «Qué se ve en Hoy» ---------- */
  doc.querySelector('button[aria-label="Ocultar Sugerencias para hoy"]').click();HT.UI.tab='hoy';HT.render();ok(!T().includes('Sugerencias para hoy')&&sg().length>0,'se puede ocultar el bloque entero sin perder las reglas');
  S().settings.hoyHide={};
  /* ---------- exportar y persistir ---------- */
  S().settings.sug={dueDays:4,off:{low:true}};S().settings.sugSnooze={'late':'2026-11-13'};HT.save();const exp=JSON.parse(HT.exportData());ok(exp.settings.sug.dueDays===4&&exp.settings.sugSnooze.late==='2026-11-13'&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.SCHEMA===11,'la configuración se exporta y no cambia el formato de datos');
  const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}a.close();
  const b=await loadApp({storage:dump});b.HT.S.settings.todayOverride=D;ok(b.HT.sugCfg().dueDays===4&&b.HT.sugCfg().off.low===true&&!b.HT.suggestions(D).some(x=>x.id==='late'),'al volver a abrir, reglas y lo pospuesto siguen');b.close();
}};
