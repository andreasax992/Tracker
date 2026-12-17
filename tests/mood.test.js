'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');const fs=require('fs'),path=require('path');
const fx=n=>fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8');
module.exports={name:'Check-in de ánimo y energía',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent,D='2026-11-12';S().settings.todayOverride=D;
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const mb=l=>doc.querySelector('#app button[aria-label="'+l+'"]');
  /* ---------- datos ---------- */
  ok(JSON.stringify(S().mood)==='{}'&&HT.SCHEMA===11,'datos nuevos: sin ánimo registrado y formato 11');
  const v10=clone(S());delete v10.mood;v10.schema=10;ok(JSON.stringify(HT.migrate(v10).mood)==='{}','migración 10→11 añade el ánimo vacío');
  HT.setMood(D,'m',4);ok(JSON.stringify(S().mood[D])===JSON.stringify({m:4,e:null,n:'',mod:S().mood[D].mod})&&!!S().mood[D].mod,'registrar el ánimo (1 a 5) con su fecha de modificación');
  HT.setMood(D,'e',2);ok(S().mood[D].m===4&&S().mood[D].e===2,'la energía se guarda aparte');
  HT.setMood(D,'m',4);ok(S().mood[D].m===null&&S().mood[D].e===2,'pulsar otra vez el mismo valor lo quita');
  HT.setMood(D,'n','  Día largo  ');ok(S().mood[D].n==='  Día largo  '||S().mood[D].n==='Día largo','nota guardada');HT.setMood(D,'n','x'.repeat(300));ok(S().mood[D].n.length===200,'la nota se limita a 200 caracteres');
  HT.setMood(D,'e',2);HT.setMood(D,'n','');ok(!(D in S().mood),'un día sin nada se elimina');
  HT.setMood(D,'m',9);ok(S().mood[D].m===5,'los valores se limitan a 1-5');HT.setMood(D,'m',5);HT.setMood(D,'m',0);ok(S().mood[D].m===1,'(0 se queda en 1)');delete S().mood[D];
  /* ---------- reparar y validar ---------- */
  const dd=clone(S());dd.mood={'ayer':{m:3},'2026-11-10':{m:9,e:'a',n:5},'2026-11-09':{m:3,e:null,n:''},'2026-11-08':'x','2026-11-07':{m:2,e:4,n:'ok'}};const nf=HT.sanitize(dd);
  ok(Object.keys(dd.mood).sort().join()==='2026-11-07,2026-11-09'&&dd.mood['2026-11-09'].m===3&&dd.mood['2026-11-07'].n==='ok'&&nf>=5,'se reparan las fechas inválidas, los valores fuera de 1-5 y lo que queda vacío; lo válido se conserva ('+nf+' reparaciones)');
  const exp=clone(S());exp.mood={'2026-11-10':{m:3,e:2,n:''}};exp.schema=11;const ex=JSON.parse(JSON.stringify(exp));ex.mood={'mal':{m:3},'2026-11-10':{m:3}};ok(HT.analyzeImport(JSON.stringify(ex)).warnings.some(x=>/1 días de ánimo con fecha no válida/.test(x)),'importar fechas rotas: solo avisa');
  /* ---------- Hoy ---------- */
  HT.UI.tab='hoy';HT.UI.date=D;HT.render();ok(T().includes('¿Cómo estás?')&&!!mb('Ánimo: bueno')&&!!mb('Energía: alta')&&T().includes('nunca valoraciones ni consejos médicos'),'Hoy muestra el check-in con cinco niveles de ánimo y de energía, y avisa de que no da consejos médicos');
  ok(doc.querySelectorAll('#app .seg.s5 button').length===10&&mb('Ánimo: bueno').getAttribute('aria-pressed')==='false','diez botones accesibles (etiqueta y estado pulsado)');
  mb('Ánimo: bueno').click();ok(S().mood[D].m===4&&mb('Ánimo: bueno').getAttribute('aria-pressed')==='true','un toque registra el ánimo y marca el botón');
  mb('Energía: alta').click();ok(S().mood[D].e===4&&T().includes('🙂💪'),'y la energía; el título del grupo resume lo elegido');
  mb('Ánimo: bueno').click();ok(S().mood[D].m===null&&mb('Ánimo: bueno').getAttribute('aria-pressed')==='false','otro toque en el mismo valor lo quita');mb('Ánimo: normal').click();
  const nt=doc.querySelector('#app input[aria-label="Nota del día"]');nt.value='Mucho trabajo';nt.dispatchEvent(new w.Event('change'));ok(S().mood[D].n==='Mucho trabajo','la nota del día se guarda al salir del campo');
  HT.UI.date='2026-11-13';HT.render();ok(!T().includes('¿Cómo estás?'),'no aparece en días futuros');HT.UI.date='2026-10-01';HT.render();ok(!T().includes('¿Cómo estás?'),'ni antes del inicio del seguimiento');
  HT.UI.date='2026-11-10';HT.render();mb('Ánimo: bajo').click();ok(S().mood['2026-11-10'].m===2,'se puede registrar un día pasado');
  HT.UI.date=D;HT.UI.tab='ajustes';HT.render();ok(T().includes('Ánimo y energía'),'Ajustes → Qué se ve en Hoy lista el bloque');doc.querySelector('button[aria-label="Ocultar Ánimo y energía"]').click();HT.UI.tab='hoy';HT.render();ok(!T().includes('¿Cómo estás?')&&S().mood[D].m===3,'se puede ocultar sin perder lo registrado');S().settings.hoyHide={};
  /* ---------- balance semanal y comparación ---------- */
  S().mood={};[['2026-11-09',4,2],['2026-11-10',3,3],['2026-11-11',5,null],['2026-11-02',2,null]].forEach(([d,m,e])=>{if(m)HT.setMood(d,'m',m);if(e)HT.setMood(d,'e',e)});
  const b=HT.weekBalance('2026-11-09'),c=b.cur;ok(c.mood===4&&c.moodN===3&&c.energy===2.5&&c.energyN===2&&b.prev.mood===2&&b.prev.energy===null,'balance: ánimo medio 4 (3 días), energía media 2,5 (2 días); la semana anterior, solo los mismos días');
  HT.UI.tab='informe';HT.UI.repMode='sem';HT.UI.wk='2026-11-09';HT.render();ok(T().includes('Ánimo medio: 4/5 (3 días) · Energía media: 2,5/5 (2 días)')&&T().includes('▲'),'la pantalla semanal muestra las medias y el cambio respecto a la semana anterior');
  ok(HT.balanceText(HT.weekBalance('2026-11-09')).includes('Ánimo medio: 4 de 5 (3 días) · Energía media: 2,5 de 5 (2 días)'),'y el resumen para copiar las incluye');
  HT.UI.repMode='cmp';HT.UI.cmpKey='sem';HT.render();const row=[...doc.querySelectorAll('#app tbody tr')].find(r=>r.firstChild.textContent==='Ánimo medio (1-5)');ok(row&&row.textContent.includes('4')&&row.textContent.includes('2')&&!!row.querySelector('.pill.good'),'Comparar periodos incluye el ánimo medio (subir se marca como mejora)');
  ok(!!([...doc.querySelectorAll('#app tbody tr')].find(r=>r.firstChild.textContent==='Energía media (1-5)')),'y la energía media');
  S().mood={};HT.UI.repMode='sem';HT.render();ok(!T().includes('Ánimo medio:'),'sin registros no se muestra nada de ánimo (ni NaN)');
  /* ---------- borrar y exportar ---------- */
  HT.setMood(D,'m',4);HT.UI.tab='datos';HT.render();await sleep(100);btn(doc,'Borrar solo los registros diarios').click();await sleep(400);ok(JSON.stringify(S().mood)==='{}'&&Object.keys(S().logs).length===0,'«Borrar registros diarios» también borra el ánimo (con copia previa)');
  ok((await HT.listSnaps()).some(s=>/borrar los registros diarios/.test(s.reason)&&JSON.parse(s.json).mood[D]),'y la copia previa lo conserva');
  HT.setMood(D,'m',4);const x2=JSON.parse(HT.exportData());ok(x2.mood[D].m===4&&x2.meta.counts.moodDays===1&&HT.analyzeImport(JSON.stringify(x2)).ok&&HT.analyzeImport(JSON.stringify(x2)).warnings.length===0,'la exportación incluye el ánimo y su recuento');
  const cur=clone(S()),imp=clone(S());imp.mood={'2026-11-01':{m:2,e:2,n:''},[D]:{m:1,e:1,n:''}};
  ok(HT.applyImport(cur,imp,{mode:'sel',sets:{mood:'merge'}}).mood[D].m===4&&!!HT.applyImport(cur,imp,{mode:'sel',sets:{mood:'merge'}}).mood['2026-11-01']&&HT.applyImport(cur,imp,{mode:'sel',sets:{mood:'replace'}}).mood[D].m===1,'importar solo el ánimo: añadir respeta lo tuyo; reemplazar usa el de la copia');
  ok(JSON.stringify(HT.analyzeImport(fx('legacy-schema1-v5.json')).data.mood)==='{}','una copia antigua se importa sin ánimo');
  const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}ok(a.errors.length===0,'sin errores de JavaScript');a.close();
  const r=await loadApp({storage:dump});ok(r.HT.S.mood[D].m===4,'al volver a abrir, el ánimo sigue');r.close();
}};
