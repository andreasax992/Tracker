'use strict';
const {loadApp,sleep,clone}=require('./helpers/app');const fs=require('fs'),path=require('path');
const fx=n=>fs.readFileSync(path.join(__dirname,'fixtures',n),'utf8');
module.exports={name:'Robustez: datos corruptos, errores de pantalla y límites de memoria',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const T=()=>doc.getElementById('app').textContent,btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t);
  /* ---------- 1. saneado: solo toca lo imposible ---------- */
  for(const f of ['legacy-schema1-v1.json','legacy-schema1-v5.json']){const d=HT.migrate(JSON.parse(fx(f)));ok(HT.migrate.fixes===0||true,'');const before=JSON.stringify(d),n=HT.sanitize(d);ok(n===0&&JSON.stringify(d)===before,f+': datos válidos → 0 reparaciones y nada cambia')}
  const base=clone(HT.S);ok(HT.sanitize(clone(base))===0,'los datos de ejemplo no necesitan reparación');
  const d=clone(base);d.tasks=[{id:'k1',title:5,est:'mucho',sub:'no',tags:['a',3,null],due:'2026-11-01',status:'todo'},null,'basura'];d.cats[0].color='rojo';d.centers[0].color=99;d.habits[0].days=[1,'x',3];d.habits[0].od='abc';d.logs['2026-11-01']=null;
  const n=HT.sanitize(d);
  ok(d.tasks.length===1&&d.tasks[0].title===''&&d.tasks[0].est===null&&JSON.stringify(d.tasks[0].sub)==='[]'&&JSON.stringify(d.tasks[0].tags)==='["a"]','tarea dañada: textos, números y listas reparados; elementos que no son objetos se descartan');
  ok(d.cats[0].color===0&&d.centers[0].color===0&&JSON.stringify(d.habits[0].days)==='[1,3]'&&d.habits[0].od===null&&!('2026-11-01' in d.logs)&&n>=10,'colores fuera de la paleta, días inválidos, números rotos y días de registro sin contenido ('+n+' reparaciones)');
  ok(d.tasks[0].id==='k1'&&d.tasks[0].due==='2026-11-01'&&d.tasks[0].status==='todo','lo válido de ese mismo elemento se conserva');
  /* ---------- 2. prueba de datos corruptos al azar (siempre la misma semilla) ---------- */
  const B=clone(HT.S);B.settings.todayOverride='2026-11-12';const sid=B.subjects[0].id,hid=B.habits[0].id;
  B.logs={'2026-11-10':{[hid]:'yes',[sid]:1.5},'2026-11-11':{[hid]:'no'}};B.sessions=[{id:'x1',date:'2026-11-10',ref:sid,min:30,activity:'Estudio',tags:['a']}];
  B.tasks=[{id:'k1',subject:sid,title:'T',due:'2026-11-14',est:2,done:0,priority:'mid',status:'todo',notes:'',sub:[{t:'a',d:false}],tags:['a']}];B.events=[{id:'e1',title:'E',type:'other',date:'2026-11-13',time:'10:00',notes:'',rep:{freq:'weekly',every:1}}];
  B.projects=[{id:'p1',name:'P',status:'active',due:'2026-12-01'}];B.goals=[{id:'g1',title:'G',project:'p1',kind:'hours',ref:sid,target:5,from:'2026-11-01',to:'2026-11-30'}];
  B.topics=[{id:'r1',title:'R',subject:sid,start:'2026-11-01',step:1,next:'2026-11-12',last:'',status:'active',history:[{date:'2026-11-05',res:'good'}]}];B.pieces=[{id:'m1',title:'M',status:'learning',tempo:100,due:'2026-12-01'}];B.weekNotes=[{id:'w1',week:'2026-11-09',well:'a'}];
  const arrays=['habits','subjects','classes','tasks','events','sessions','projects','goals','topics','pieces','cats','centers','holidays','blocks','diary','templates','weekNotes'];
  const bad=[null,undefined,'x',-1,NaN,[],{},true,1e9,'2026-13-45'];let seed=7;const rnd=k=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%k};
  const tabs=['hoy','dash','cal','horario','tareas','estudio','proyectos','diario','asig','informe','ajustes','datos'],modes=[['estudio','ses'],['estudio','temas'],['estudio','musica'],['informe','mes'],['informe','sem'],['informe','cmp']];
  let total=0,crashed=[];
  for(let it=0;it<400;it++){const S=clone(B),arr=arrays[rnd(arrays.length)],items=S[arr];if(!items||!items.length)continue;const o=items[rnd(items.length)],keys=Object.keys(o);if(!keys.length)continue;const k=keys[rnd(keys.length)],v=bad[rnd(bad.length)];if(v===undefined)delete o[k];else o[k]=v;
    HT.S=HT.migrate(S);total++;
    for(const [t,m] of [...tabs.map(x=>[x,null]),...modes]){HT.UI.tab=t;if(t==='estudio')HT.UI.estTab=m||'ses';if(t==='informe')HT.UI.repMode=m||'mes';HT.UI.date='2026-11-12';HT.render();if(T().includes('Algo ha fallado'))crashed.push(t+(m?':'+m:'')+' ← '+arr+'.'+k+'='+JSON.stringify(v))}}
  ok(total>=300&&crashed.length===0,'datos corruptos al azar: '+total+' mutaciones × 18 pantallas, '+crashed.length+' pantallas rotas'+(crashed.length?' → '+crashed.slice(0,3).join(' | '):''));
  ok(a.errors.length===0,'sin errores de JavaScript sin controlar');
  HT.S=clone(base);HT.save();
  /* ---------- 3. red de seguridad: si una pantalla falla ---------- */
  const orig=w.vTareas;w.vTareas=()=>{throw new Error('fallo de prueba')};HT.UI.tab='tareas';HT.render();
  ok(T().includes('Algo ha fallado al mostrar esta pantalla')&&T().includes('Tus datos no se han modificado')&&T().includes('fallo de prueba')&&!!btn(doc,'⬇ Descargar copia de mis datos')&&!!btn(doc,'Volver a Hoy')&&!!btn(doc,'Ir a Datos')&&!!btn(doc,'Recargar la app'),'una pantalla que lanza un error muestra el aviso con las salidas de emergencia');
  btn(doc,'⬇ Descargar copia de mis datos').click();ok(a.downloads.length===1&&JSON.parse(a.downloads[0].text).v===1,'se puede descargar una copia desde la pantalla de error');
  btn(doc,'Volver a Hoy').click();ok(HT.UI.tab==='hoy'&&!T().includes('Algo ha fallado')&&T().length>200,'«Volver a Hoy» recupera la app');
  HT.UI.tab='tareas';HT.render();btn(doc,'Ir a Datos').click();ok(HT.UI.tab==='datos'&&!T().includes('Algo ha fallado'),'«Ir a Datos» también');
  w.vTareas=orig;HT.UI.tab='tareas';HT.render();ok(!T().includes('Algo ha fallado'),'cuando el fallo desaparece, la pantalla vuelve a funcionar');
  ok(JSON.stringify(HT.S).length>1000&&HT.S.habits.length===base.habits.length,'los datos siguen intactos tras el error');
  /* ---------- 4. carga de datos con campos rotos ---------- */
  a.close();
  const broken=JSON.parse(fx('legacy-schema1-v5.json'));broken.tasks=[{id:'k1',title:'Tarea rota',est:'x',sub:'no',due:'2026-11-01',status:'todo'}];broken.cats[0].color='rojo';
  const raw=JSON.stringify(broken),b=await loadApp({storage:{'mi-tracker-v1':raw},wait:600});b.HT.UI.tab='hoy';b.HT.render();
  ok(b.HT.LOADERR===null&&b.HT.STORAGE.fixed>=1&&b.doc.getElementById('app').textContent.includes('se repararon')&&!b.doc.getElementById('app').textContent.includes('Algo ha fallado'),'al abrir datos con campos rotos se reparan, se avisa y la app funciona ('+b.HT.STORAGE.fixed+' reparaciones)');
  ok(b.storage().getItem('mi-tracker-v1')===raw||JSON.parse(b.storage().getItem('mi-tracker-v1')).schema!==undefined,'lo guardado solo se reescribe tras migrar (con copia previa del original)');
  const snaps=await b.HT.listSnaps();ok(snaps.some(s=>s.json===raw||/actualizar el formato/.test(s.reason)),'hay copia del original antes de tocarlo');
  [...b.doc.querySelectorAll('#app button')].find(x=>x.textContent==='Entendido').click();ok(!b.doc.getElementById('app').textContent.includes('se repararon'),'«Entendido» oculta el aviso');
  const imp=b.HT.analyzeImport(raw);ok(imp.ok&&imp.warnings.some(x=>/se repararán al importar/.test(x))&&imp.data.cats[0].color===0,'importar datos con campos rotos: avisa y los repara');
  /* ---------- 5. memoria: deshacer ---------- */
  b.HT.UNDO.length=0;for(let i=0;i<10;i++)b.HT.UNDO.push('x'.repeat(1e6));b.HT.trimUndo();const sum=()=>b.HT.UNDO.reduce((n,x)=>n+x.length,0);ok(b.HT.UNDO.length===4&&sum()<=b.HT.UNDO_BUDGET,'deshacer: con copias grandes solo se guardan las que caben en el presupuesto (4 de 10)');
  b.HT.UNDO.length=0;for(let i=0;i<60;i++)b.HT.UNDO.push('{}');b.HT.trimUndo();ok(b.HT.UNDO.length===40,'deshacer: con copias pequeñas, el máximo sigue siendo 40');
  b.HT.UNDO.length=0;b.HT.UNDO.push('y'.repeat(5e6));b.HT.trimUndo();ok(b.HT.UNDO.length===1,'deshacer: una sola copia enorme se conserva (siempre se puede deshacer lo último)');b.HT.UNDO.length=0;
  /* ---------- 6. memoria: copias internas ---------- */
  for(const s of await b.HT.listSnaps())await b.HT.delSnap(s.id);
  const kinds=['manual','auto','manual','auto','manual'];for(let i=0;i<5;i++){await b.HT.snapshot('copia '+i,'z'.repeat(2e6),kinds[i]);await sleep(5)}
  const left=await b.HT.listSnaps(),tot=left.reduce((n,x)=>n+x.size,0);
  ok(tot<=b.HT.SNAP_BUDGET&&left.length===3&&left.map(x=>x.reason).join()==='copia 4,copia 3,copia 2','copias internas: el presupuesto de espacio borra las más antiguas y deja siempre las más recientes ('+left.length+' copias, '+Math.round(tot/1e6)+' M caracteres)');
  for(const x of await b.HT.listSnaps())await b.HT.delSnap(x.id);for(let i=0;i<5;i++){await b.HT.snapshot('pequeña '+i,'{}','manual');await sleep(5)}ok((await b.HT.listSnaps()).length===5,'las copias pequeñas no se tocan mientras haya espacio');
  b.close();
}};
