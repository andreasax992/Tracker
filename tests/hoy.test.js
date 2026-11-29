'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');
module.exports={name:'Personalización de Hoy: mostrar u ocultar bloques',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S;S().settings.todayOverride='2026-10-21';const T=()=>doc.getElementById('app').textContent,btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);
  S().topics.push({id:'r1',title:'Tema pendiente',subject:'',start:'2026-10-18',step:0,next:'2026-10-20',last:'',status:'active',history:[]});
  const h1=S().habits.find(h=>h.type==='yn'&&h.active!==false&&(!h.days||!h.days.length)&&(!h.from)&&(!h.to)),cat=S().cats.find(c=>c.id===h1.cat);HT.save();
  HT.UI.tab='hoy';HT.UI.date='2026-10-21';HT.render();
  ok(T().includes('Repasos de hoy')&&T().includes('Sesiones de estudio y práctica')&&T().includes('Estudio por tu cuenta')&&T().includes(h1.name),'por defecto Hoy muestra todos los bloques');
  const score0=HT.score(h1,'2026-10-21');
  /* ---------- pantalla de Ajustes ---------- */
  HT.UI.tab='ajustes';HT.render();const ajt=T();
  ok(ajt.includes('Qué se ve en Hoy')&&ajt.includes('Repasos de hoy')&&ajt.includes('Asistencia a clase')&&ajt.includes(cat.name+' (hábitos)'),'Ajustes lista los bloques y las categorías de hábitos');
  doc.querySelector('button[aria-label="Ocultar Repasos de hoy"]').click();
  ok(S().settings.hoyHide['rev']===true&&doc.querySelector('button[aria-label="Ocultar Repasos de hoy"]').getAttribute('aria-pressed')==='true','ocultar un bloque se guarda y se marca');
  doc.querySelector('button[aria-label="Ocultar Sesiones de estudio y práctica"]').click();doc.querySelector('button[aria-label="Ocultar '+cat.name+' (hábitos)"]').click();
  HT.UI.tab='hoy';HT.render();
  ok(!T().includes('Repasos de hoy')&&!T().includes('Sesiones de estudio y práctica')&&T().includes('Estudio por tu cuenta')&&!T().includes(h1.name),'Hoy deja de mostrar los bloques ocultos y mantiene el resto');
  ok(HT.score(h1,'2026-10-21')===score0&&HT.topicsDue('2026-10-21').length===1,'lo oculto sigue contando en los cálculos y sigue existiendo');
  btn(doc,'Abrir todo')&&btn(doc,'Abrir todo').click();btn(doc,'Cerrar todo')&&btn(doc,'Cerrar todo').click();ok(a.errors.length===0,'abrir y cerrar todo funciona con bloques ocultos (sin errores)');
  /* ---------- persistencia, exportación e importación ---------- */
  HT.save();const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}
  const exp=JSON.parse(HT.exportData());ok(exp.settings.hoyHide.rev===true&&exp.settings.hoyHide['c:'+cat.id]===true&&HT.analyzeImport(JSON.stringify(exp)).ok,'la exportación conserva lo oculto y se valida');
  const cur=clone(S());cur.settings.hoyHide={};const rp=HT.applyImport(cur,clone(S()),{mode:'sel',sets:{settings:'replace'}});ok(rp.settings.hoyHide&&rp.settings.hoyHide.rev===true,'importar los ajustes (reemplazar) trae la selección');
  a.close();const b=await loadApp({storage:dump});b.HT.S.settings.todayOverride='2026-10-21';b.HT.UI.tab='hoy';b.HT.UI.date='2026-10-21';b.HT.render();
  ok(!b.doc.getElementById('app').textContent.includes('Sesiones de estudio y práctica')&&b.doc.getElementById('app').textContent.includes('Estudio por tu cuenta'),'al volver a abrir, la selección sigue');
  /* ---------- mostrar todo ---------- */
  b.HT.UI.tab='ajustes';b.HT.render();[...b.doc.querySelectorAll('button')].find(x=>x.textContent==='Mostrar todo').click();b.HT.UI.tab='hoy';b.HT.render();
  const t2=b.doc.getElementById('app').textContent;ok(Object.keys(b.HT.S.settings.hoyHide).length===0&&t2.includes('Sesiones de estudio y práctica')&&t2.includes(h1.name),'«Mostrar todo» lo restaura');b.close();
}};
