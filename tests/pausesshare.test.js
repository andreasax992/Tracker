'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');const fs=require('fs'),path=require('path');
const fx=n=>fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8');
module.exports={name:'Pausas de varios días y guardar la copia en Archivos / iCloud',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S,T=()=>doc.getElementById('app').textContent,D='2026-11-09';S().settings.todayOverride=D;
  const btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);const dlg=()=>doc.querySelector('dialog[open]');
  const set=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input'));el.dispatchEvent(new w.Event('change'))};
  const fld=(dl,label)=>[...dl.querySelectorAll('label.f')].find(l=>l.firstChild.textContent===label).querySelector('input,select,textarea');
  const mk=(id,name,cat,mode,extra)=>Object.assign({id,name,cat,type:'yn',mode,sense:'min',nature:'habit',unit:'',od:null,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[],active:true,role:''},extra||{});
  /* ---------- datos y migración ---------- */
  ok(Array.isArray(S().pauses)&&HT.SCHEMA===11,'datos nuevos: lista de pausas y formato 11');
  const v8=clone(S());delete v8.pauses;v8.schema=8;ok(HT.migrate(v8).schema===11&&HT.migrate(clone(v8)).pauses.length===0,'migración 8→9: lista vacía, nada más cambia');
  ok(HT.migrate(JSON.parse(fx('legacy-schema1-v1.json'))).schema===11,'una copia del formato 1 migra en cadena hasta el 11');
  /* ---------- efecto en rachas y frecuencias ---------- */
  const catA=S().cats[0].id,catB=S().cats[1].id;
  const hd=mk('hD','Diario A',catA,'daily'),hb=mk('hB','Diario B',catB,'daily'),hf=mk('hF','Semanal A',catA,'freqWeek',{freq:3});S().habits.push(hd,hb,hf);
  for(const d of ['2026-11-02','2026-11-03','2026-11-07','2026-11-08']){HT.setLog(d,'hD','yes');HT.setLog(d,'hB','yes')}
  HT.setLog('2026-11-02','hF','yes');HT.setLog('2026-11-03','hF','yes');
  const st=h=>HT.streak(S().habits.find(x=>x.id===h)).cur;
  ok(st('hD')===2&&st('hB')===2,'sin pausa, 3 días sin registrar (4 al 6) rompen la racha: solo cuentan 7 y 8');
  S().pauses.push({id:'p1',label:'Viaje',from:'2026-11-04',to:'2026-11-06',cat:''});HT.save();
  ok(st('hD')===4&&st('hB')===4,'con la pausa, la racha continúa: 2, 3, (pausa), 7, 8 = 4 días');
  const wk3=HT.evalHabit(S().habits.find(x=>x.id==='hF'),'2026-11-02','2026-11-08');ok(wk3.ev===1&&wk3.met===0,'frecuencia semanal 3 con 3 días de pausa: quedan 4 días disponibles, sigue pidiendo 3 (hubo 2: no cumplida)');
  S().pauses=[{id:'p0',label:'Larga',from:'2026-11-04',to:'2026-11-08',cat:''}];HT.save();const wk=HT.evalHabit(S().habits.find(x=>x.id==='hF'),'2026-11-02','2026-11-08');ok(wk.ev===1&&wk.met===1,'con 5 días de pausa solo quedan 2 disponibles: la meta baja a 2 y se cumple (no se penaliza lo imposible)');
  S().pauses=[];HT.save();const wk0=HT.evalHabit(S().habits.find(x=>x.id==='hF'),'2026-11-02','2026-11-08');ok(wk0.ev===1&&wk0.met===0,'sin pausa esa semana contaba como no cumplida (2 de 3)');
  S().pauses.push({id:'p1',label:'Viaje',from:'2026-11-04',to:'2026-11-06',cat:''});HT.save();
  /* alcance por categoría */
  S().pauses[0].cat=catA;HT.save();ok(st('hD')===4&&st('hB')===2,'una pausa solo de una categoría no toca los hábitos de otra');S().pauses[0].cat='';
  /* un registro durante la pausa cuenta */
  HT.setLog('2026-11-05','hD','no');ok(HT.score(S().habits.find(x=>x.id==='hD'),'2026-11-05')===0&&st('hD')===0===false||HT.score(S().habits.find(x=>x.id==='hD'),'2026-11-05')===0,'si apuntas algo en un día de pausa, ese día cuenta con normalidad (aquí un «No»)');HT.setLog('2026-11-05','hD',null);
  ok(HT.score(S().habits.find(x=>x.id==='hD'),'2026-11-04')==='-'&&HT.score(S().habits.find(x=>x.id==='hD'),'2026-11-03')===1&&HT.score(S().habits.find(x=>x.id==='hD'),'2026-11-07')===1,'límites inclusivos: el 4 y el 6 están en pausa; el 3 y el 7 no');
  ok(HT.pausedOn(S().habits.find(x=>x.id==='hD'),'2026-11-06')&&!HT.pausedOn(S().habits.find(x=>x.id==='hD'),'2026-11-07')&&HT.pausesOn('2026-11-05').length===1&&HT.pausesOn('2026-11-09').length===0,'pausedOn y pausesOn');
  /* ---------- Hoy ---------- */
  HT.UI.tab='hoy';HT.UI.date='2026-11-05';HT.render();ok(T().includes('⏸ En pausa: Viaje · hasta 06/11 · todos los hábitos'),'Hoy muestra la pausa activa con su motivo, fin y alcance');
  HT.UI.date=D;HT.render();ok(!T().includes('En pausa'),'y no aparece fuera de la pausa');
  S().pauses[0].to='2026-11-12';S().pauses[0].from='2026-11-07';S().pauses[0].cat=catA;HT.save();HT.render();ok(T().includes('hasta 12/11')&&T().includes('solo «'),'pausa de una categoría: lo indica');
  btn(doc,'Terminar la pausa hoy').click();ok(S().pauses[0].to==='2026-11-08'&&!T().includes('En pausa'),'«Terminar la pausa hoy» la acaba ayer');
  S().pauses=[{id:'p2',label:'',from:D,to:'2026-11-12',cat:''}];HT.save();HT.render();btn(doc,'Terminar la pausa hoy').click();ok(S().pauses.length===0,'si la pausa empezaba hoy, se elimina');
  /* ---------- formulario ---------- */
  btn(doc,'⏸ Pausar hábitos').click();let d=dlg();ok(fld(d,'Desde').value===D&&fld(d,'Hasta (incluido)').value==='2026-11-15'&&d.textContent.includes('no cuentan como fallo'),'«Pausar hábitos» abre el formulario con hoy y una semana por delante, y explica qué hace');
  set(fld(d,'Hasta (incluido)'),'2026-11-01');btn(d,'Guardar').click();ok(S().pauses.length===0&&!!dlg(),'una fecha final anterior no se acepta');
  set(fld(d,'Hasta (incluido)'),'2026-11-14');set(fld(d,'Motivo (opcional)'),'  Exámenes ');set(fld(d,'Qué hábitos se pausan'),catB);btn(d,'Guardar').click();
  const np=S().pauses[0];ok(S().pauses.length===1&&np.label==='Exámenes'&&np.from===D&&np.to==='2026-11-14'&&np.cat===catB&&!!np.mod,'pausa creada (motivo sin espacios, solo una categoría)');
  /* ---------- Ajustes ---------- */
  HT.UI.tab='ajustes';HT.render();ok(T().includes('Pausas')&&T().includes('Exámenes'),'Ajustes lista las pausas');
  [...doc.querySelectorAll('#app .item')].find(r=>r.textContent.includes('Exámenes')).click();d=dlg();set(fld(d,'Hasta (incluido)'),'2026-11-20');btn(d,'Guardar').click();ok(S().pauses.length===1&&S().pauses[0].to==='2026-11-20','editar una pausa');
  [...doc.querySelectorAll('#app .item')].find(r=>r.textContent.includes('Exámenes')).click();btn(dlg(),'Eliminar').click();ok(S().pauses.length===0,'borrar una pausa');
  /* ---------- exportar, importar, validar ---------- */
  S().pauses=[{id:'p9',label:'X',from:'2026-12-01',to:'2026-12-05',cat:catA}];HT.save();const exp=JSON.parse(HT.exportData());
  ok(exp.pauses.length===1&&exp.meta.counts.pauses===1&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.analyzeImport(JSON.stringify(exp)).warnings.length===0,'la exportación incluye las pausas');
  const bad=clone(exp);bad.pauses[0].to='2026-11-01';bad.pauses.push({id:'p8',from:'x',to:'y'});const ab=HT.analyzeImport(JSON.stringify(bad));ok(ab.ok&&ab.warnings.some(x=>/2 pausas con fechas no válidas/.test(x)),'pausas con fechas rotas o al revés: solo avisa');
  const o2=clone(exp);o2.pauses[0].cat='fantasma';ok(HT.analyzeImport(JSON.stringify(o2)).warnings.some(x=>/categoría que no existe/.test(x)),'categoría inexistente: avisa');
  const dup=clone(exp);dup.pauses.push(clone(dup.pauses[0]));ok(HT.analyzeImport(JSON.stringify(dup)).errors.some(x=>/repetidos/.test(x)),'identificadores repetidos: se rechaza');
  const cur=clone(S()),imp=clone(S());imp.pauses=[{id:'pZ',label:'Z',from:'2026-12-10',to:'2026-12-12',cat:''}];ok(HT.applyImport(cur,imp,{mode:'sel',sets:{habits:'merge'}}).pauses.length===2&&HT.applyImport(cur,imp,{mode:'sel',sets:{habits:'replace'}}).pauses.length===1,'importar solo «hábitos» trae también las pausas (añadir o reemplazar)');
  /* ---------- guardar la copia en Archivos / iCloud ---------- */
  HT.UI.tab='datos';HT.render();await sleep(100);ok(!btn(doc,'📤 Guardar en Archivos / iCloud')&&!!btn(doc,'⬇ Exportar copia (JSON)')&&HT.canShareFiles()===false,'sin menú de compartir (ordenador): solo se ofrece descargar');
  const RT=w.eval('realToday()');let shared=null,mode='ok';Object.defineProperty(w.navigator,'canShare',{value:o=>!!(o&&o.files&&o.files.length)&&mode!=='nofiles',configurable:true});
  Object.defineProperty(w.navigator,'share',{value:async o=>{shared=o;if(mode==='abort')throw Object.assign(new Error('cancelado'),{name:'AbortError'});if(mode==='fail')throw new Error('no se pudo');},configurable:true});
  HT.render();await sleep(100);ok(HT.canShareFiles()===true&&!!btn(doc,'📤 Guardar en Archivos / iCloud')&&T().includes('Guardar en Archivos'),'con menú de compartir (iPhone) aparece «Guardar en Archivos / iCloud»');
  S().settings.lastExport='2026-01-01';a.downloads.length=0;btn(doc,'📤 Guardar en Archivos / iCloud').click();await sleep(100);
  const f=shared&&shared.files[0];const txt=await new Promise(r=>{const fr=new w.FileReader();fr.onload=()=>r(fr.result);fr.readAsText(f)});
  ok(f&&f.name==='mi-tracker-'+RT+'.json'&&f.type==='application/json'&&JSON.parse(txt).schema===11&&JSON.parse(txt).v===1&&shared.title==='Copia de Mi Tracker','se comparte un archivo mi-tracker-AAAA-MM-DD.json con todos los datos (formato 11)');
  ok(a.downloads.length===0&&S().settings.lastExport===RT,'no se descarga nada y se anota la fecha de la última copia');
  mode='abort';shared=null;S().settings.lastExport='2026-01-01';HT.render();await sleep(50);btn(doc,'📤 Guardar en Archivos / iCloud').click();await sleep(100);ok(!!shared&&a.downloads.length===0&&S().settings.lastExport==='2026-01-01','si cancelas el menú no pasa nada (ni descarga ni se anota fecha)');
  mode='fail';btn(doc,'📤 Guardar en Archivos / iCloud').click();await sleep(100);ok(a.downloads.length===1&&JSON.parse(a.downloads[0].text).schema===11,'si compartir falla de verdad, se descarga el archivo como alternativa');
  mode='nofiles';a.downloads.length=0;HT.render();await sleep(100);ok(HT.canShareFiles()===false&&!btn(doc,'📤 Guardar en Archivos / iCloud'),'si el navegador no admite compartir archivos, no se ofrece');
  mode='ok';shared=null;a.downloads.length=0;S().settings.lastExport='2026-01-01';S().settings.backupDays=14;HT.UI.tab='hoy';HT.render();btn(doc,'Exportar ahora').click();await sleep(100);ok(!!shared&&a.downloads.length===0,'el aviso «Exportar ahora» también usa el menú de compartir cuando está disponible');
  /* ---------- persistir ---------- */
  HT.save();const np0=S().pauses.length,dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}a.close();
  const b=await loadApp({storage:dump});b.HT.S.settings.todayOverride=D;ok(b.HT.S.pauses.length===np0&&b.HT.pausedOn(b.HT.S.habits.find(x=>x.id==='hD'),'2026-12-02'),'al volver a abrir, las pausas siguen');b.close();
}};
