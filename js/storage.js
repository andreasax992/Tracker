'use strict';
/* =====================================================================
   ALMACENAMIENTO SEGURO — versión del formato, migraciones, copias
   internas recuperables, validación e importación.
   Reglas que no se rompen:
   · La clave de almacenamiento histórica NO cambia (KEY) ni el campo v:1,
     para que cualquier versión anterior siga leyendo los datos.
   · Una carga fallida NUNCA sobrescribe tus datos (modo recuperación).
   · Antes de importar, restaurar o borrar se crea una copia recuperable.
   ===================================================================== */
const KEY='mi-tracker-v1';
const SCHEMA=11;                     // versión interna del formato (v:1 se mantiene por compatibilidad)
const APP_VERSION='6.9';
const SNAP_KEEP={manual:12,auto:7};
let LAST=null,FRESH=false,NOSAVE=false,LOADERR=null,PREMIG=null;
const UNDO=[],REDO=[];
const STORAGE={error:null,idbError:null,lastOk:null,notified:0,fixed:0};
const UNDO_BUDGET=4e6,SNAP_BUDGET=6e6;           // en caracteres (≈ 8 MB y 12 MB en memoria / IndexedDB)

/* ---------- migraciones encadenadas (schema N → N+1) ---------- */
const EV_BUILTIN=[{id:'exam',name:'Examen',icon:'📝',builtin:true},{id:'concert',name:'Concierto',icon:'🎵',builtin:true},{id:'other',name:'Otro',icon:'📌',builtin:true}];
function fillDefaults(d){if(!Array.isArray(d.evTypes))d.evTypes=[];EV_BUILTIN.forEach(b=>{const t=d.evTypes.find(x=>x&&x.id===b.id);if(!t)d.evTypes.push(Object.assign({},b));else t.builtin=true});if(!d.mood||typeof d.mood!=='object'||Array.isArray(d.mood))d.mood={};['sessions','projects','goals','topics','pieces','evCats','weekNotes','templates','pauses','reminders'].forEach(k=>{if(!Array.isArray(d[k]))d[k]=[]});const st=d.settings,def=seed().settings;['events','holidays','overrides','diary','blocks'].forEach(k=>{if(!Array.isArray(d[k]))d[k]=[]});if(d.timer===undefined)d.timer=null;d.tasks.forEach(t=>{if(!Array.isArray(t.sub))t.sub=[]});d.subjects.forEach(x=>{if(x.minAtt===undefined)x.minAtt=null;if(x.maxAbs===undefined)x.maxAbs=null});for(const k in def)if(st[k]===undefined)st[k]=def[k];for(const k in def.hv)if(st.hv[k]===undefined)st.hv[k]=def.hv[k];for(const k in def.planner)if(st.planner[k]===undefined)st.planner[k]=def.planner[k];
  return d}
const MIGRATIONS={
  /* 1 → 2: datos de las versiones 1–5 (sin campo schema). Solo añade lo que falta; no cambia ni borra nada. */
  1:d=>{d.schema=2;d.meta=Object.assign({createdAt:new Date().toISOString()},d.meta||{});d.meta.migratedFrom=1;return d},
  /* 2 → 3: sesiones de estudio (lista vacía; no se convierte ningún dato existente) */
  2:d=>{d.schema=3;if(!Array.isArray(d.sessions))d.sessions=[];return d},
  /* 3 → 4: proyectos y objetivos (listas vacías; las tareas pueden enlazarse después con «proyecto») */
  3:d=>{d.schema=4;['projects','goals'].forEach(k=>{if(!Array.isArray(d[k]))d[k]=[]});return d},
  /* 4 → 5: temas con repasos y repertorio (listas vacías; las sesiones pueden llevar «pieza» y «bpm» opcionales) */
  4:d=>{d.schema=5;['topics','pieces'].forEach(k=>{if(!Array.isArray(d[k]))d[k]=[]});return d},
  /* 5 → 6: categorías de eventos (lista vacía; los eventos pueden llevar repetición «rep», «skip» y categoría «cat» opcionales) */
  5:d=>{d.schema=6;if(!Array.isArray(d.evCats))d.evCats=[];return d},
  /* 6 → 7: notas semanales (lista vacía) */
  6:d=>{d.schema=7;if(!Array.isArray(d.weekNotes))d.weekNotes=[];return d},
  /* 7 → 8: plantillas de tareas (lista vacía) */
  7:d=>{d.schema=8;if(!Array.isArray(d.templates))d.templates=[];return d},
  /* 8 → 9: pausas de varios días (lista vacía) */
  8:d=>{d.schema=9;if(!Array.isArray(d.pauses))d.pauses=[];return d},
  /* 9 → 10: recordatorios para el Calendario (lista vacía) */
  9:d=>{d.schema=10;if(!Array.isArray(d.reminders))d.reminders=[];return d},
  /* 10 → 11: tipos de evento editables (las antiguas «categorías» pasan a ser tipos) y check-in de ánimo y energía */
  10:d=>{d.schema=11;const types=EV_BUILTIN.map(b=>Object.assign({},b));
    (d.evCats||[]).forEach(c=>{if(c&&c.id&&!types.some(t=>t.id===c.id))types.push({id:c.id,name:String(c.name||'Tipo'),icon:c.icon||'📌'})});
    d.evTypes=types;(d.events||[]).forEach(e=>{if(e&&e.cat&&e.type==='other'&&types.some(t=>t.id===e.cat))e.type=e.cat;if(e)delete e.cat});d.evCats=[];if(!d.mood||typeof d.mood!=='object'||Array.isArray(d.mood))d.mood={};return d}
};
/* Repara (sin borrar nada válido) campos con un tipo imposible: textos que no son texto, números que no son números,
   listas que no son listas y colores fuera de la paleta. Devuelve cuántos campos reparó. */
const SAN={
  habits:{s:['name','cat','type','mode','sense','nature','unit','from','to','role'],n:['od','ow','om','freq','lowv'],a:['days']},
  cats:{s:['name'],c:['color']},centers:{s:['name'],c:['color']},
  subjects:{s:['name','center','term','start','end'],n:['wk','minAtt','maxAbs']},
  classes:{s:['subject','start','end','room','teacher','notes'],n:['day']},
  tasks:{s:['subject','project','title','assigned','due','notes','priority','status'],n:['est','done'],a:['sub','tags']},
  events:{s:['title','type','date','time','notes','subject','cat']},
  sessions:{s:['date','ref','activity','goal','notes','piece'],n:['min','bpm'],a:['tags']},
  projects:{s:['name','desc','subject','from','due','status']},
  goals:{s:['title','project','kind','ref','from','to','unit','notes'],n:['target','cur']},
  topics:{s:['title','subject','start','next','last','status','notes','examId'],n:['step'],a:['history']},
  pieces:{s:['title','composer','instrument','status','due','notes'],n:['tempo']},
  diary:{s:['date','item','text'],n:['min']},weekNotes:{s:['week','well','improve','focus']},
  templates:{s:['name','subject','priority'],n:['est'],a:['steps']},evCats:{s:['name','icon']},evTypes:{s:['name','icon'],n:['alarm']},
  pauses:{s:['label','from','to','cat']},reminders:{s:['title','time','habit','from','to'],a:['days']},holidays:{s:['label','from','to','center']},blocks:{s:['label','start','end']},overrides:{s:['cls','date','start','end','room']}
};
function sanitize(d){
  let fixes=0;
  for(const k in SAN){const list=d[k];if(!Array.isArray(list))continue;
    for(let i=list.length-1;i>=0;i--){const o=list[i];if(!o||typeof o!=='object'||Array.isArray(o)){list.splice(i,1);fixes++;continue}
      const r=SAN[k];
      (r.s||[]).forEach(f=>{if(f in o&&o[f]!==null&&typeof o[f]!=='string'){o[f]='';fixes++}});
      (r.n||[]).forEach(f=>{if(f in o&&o[f]!==null&&!(typeof o[f]==='number'&&isFinite(o[f]))){o[f]=null;fixes++}});
      (r.a||[]).forEach(f=>{if(f in o&&!Array.isArray(o[f])){o[f]=[];fixes++}});
      (r.c||[]).forEach(f=>{if(f in o&&!(Number.isInteger(o[f])&&o[f]>=0&&o[f]<PALETTE.length)){o[f]=0;fixes++}});
      if(k==='tasks'&&Array.isArray(o.sub)){const n=o.sub.length;o.sub=o.sub.filter(x=>x&&typeof x==='object'&&typeof x.t==='string');fixes+=n-o.sub.length}
      if(k==='habits'&&Array.isArray(o.days)){const n=o.days.length;o.days=o.days.filter(x=>Number.isInteger(x));fixes+=n-o.days.length}
      if(Array.isArray(o.tags)){const n=o.tags.length;o.tags=o.tags.filter(t=>typeof t==='string');fixes+=n-o.tags.length}
      if(k==='topics'&&Array.isArray(o.history)){const n=o.history.length;o.history=o.history.filter(x=>x&&typeof x==='object'&&typeof x.date==='string');fixes+=n-o.history.length}
    }}
  if(d.mood&&typeof d.mood==='object')for(const k of Object.keys(d.mood)){const v=d.mood[k],ok=n=>n===null||n===undefined||(Number.isInteger(n)&&n>=1&&n<=5);
    if(!DATE_RE.test(k)||!v||typeof v!=='object'||Array.isArray(v)){delete d.mood[k];fixes++;continue}
    if(!ok(v.m)){v.m=null;fixes++}if(!ok(v.e)){v.e=null;fixes++}if(v.n!==undefined&&typeof v.n!=='string'){v.n='';fixes++}
    if(!v.m&&!v.e&&!v.n){delete d.mood[k];fixes++}}
  if(d.logs&&typeof d.logs==='object')for(const date of Object.keys(d.logs)){const L=d.logs[date];if(!L||typeof L!=='object'||Array.isArray(L)){delete d.logs[date];fixes++}}
  return fixes;
}
function migrate(d){
  let v=d.schema||1;
  while(v<SCHEMA){const f=MIGRATIONS[v];if(!f)break;d=f(d);v=d.schema||v+1}
  const r=fillDefaults(d);migrate.fixes=sanitize(r);return r;
}

/* ---------- validación ---------- */
const DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
function validateData(d,opt){
  opt=opt||{};const E=[],W=[],addIdProblem=m=>(opt.lenient?W:E).push(m);
  if(!d||typeof d!=='object'||Array.isArray(d)){E.push('El contenido no son datos de Mi Tracker.');return{errors:E,warnings:W}}
  if(d.v!==1)E.push('Formato desconocido (v='+d.v+').');
  if(d.schema&&d.schema>SCHEMA)E.push('Los datos se crearon con una versión más nueva de la app (formato '+d.schema+', esta app entiende hasta el '+SCHEMA+'). Actualiza la app antes de usarlos.');
  const must={settings:'o',habits:'a',cats:'a',centers:'a',subjects:'a',classes:'a',tasks:'a',logs:'o'};
  for(const k in must){const t=d[k];if(must[k]==='a'?!Array.isArray(t):(!t||typeof t!=='object'||Array.isArray(t)))E.push('Falta o está dañado el bloque «'+k+'».')}
  if(E.length)return{errors:E,warnings:W};
  const ids=(arr,name)=>{const seen=new Set();let bad=0,dup=0;arr.forEach(x=>{if(!x||typeof x!=='object'||!x.id)bad++;else{if(seen.has(x.id))dup++;seen.add(x.id)}});
    if(bad)addIdProblem(name+': '+bad+' elementos sin identificador.');if(dup)addIdProblem(name+': '+dup+' identificadores repetidos.');return seen};
  const hs=ids(d.habits,'Hábitos'),cs=ids(d.cats,'Categorías'),ks=ids(d.centers,'Centros'),ss=ids(d.subjects,'Asignaturas'),ls=ids(d.classes,'Clases');
  ['tasks','events','holidays','overrides','diary','blocks','sessions','projects','goals','topics','pieces','evCats','weekNotes','templates','pauses','reminders','evTypes'].forEach(k=>{if(d[k]!==undefined){if(!Array.isArray(d[k]))E.push('El bloque «'+k+'» está dañado.');else ids(d[k],k)}});
  let badDates=0,orph=0,orphA=0;
  for(const date in d.logs){if(!DATE_RE.test(date)||isNaN(Date.parse(date))){badDates++;continue}const L=d.logs[date];if(!L||typeof L!=='object'){badDates++;continue}
    for(const k in L){if(k==='_s')continue;if(k.indexOf('a:')===0){if(!ls.has(k.slice(2)))orphA++}else if(!hs.has(k)&&!ss.has(k))orph++}}
  if(badDates)E.push('Registros con fecha no válida: '+badDates+'.');
  if(orph+orphA)W.push((orph+orphA)+' registros apuntan a hábitos, asignaturas o clases que no existen (se conservan, pero no se ven).');
  const pj=new Set((d.projects||[]).map(x=>x&&x.id)),og=(d.goals||[]).filter(g=>g&&g.project&&!pj.has(g.project)).length,ot=(d.tasks||[]).filter(t=>t&&t.project&&!pj.has(t.project)).length;
  if(og)W.push(og+' objetivos apuntan a un proyecto que no existe.');if(ot)W.push(ot+' tareas apuntan a un proyecto que no existe.');
  const pcs=new Set((d.pieces||[]).map(x=>x&&x.id)),sjs=ss,ots=(d.topics||[]).filter(t=>t&&t.subject&&!sjs.has(t.subject)).length,osp=(d.sessions||[]).filter(x=>x&&x.piece&&!pcs.has(x.piece)).length;
  if(ots)W.push(ots+' temas apuntan a una asignatura que no existe.');if(osp)W.push(osp+' sesiones apuntan a una pieza que no existe.');
  const ecs=new Set((d.evCats||[]).map(x=>x&&x.id)),badRep=(d.events||[]).filter(e=>e&&e.rep&&!['daily','weekly','monthly','yearly'].includes(e.rep.freq)).length,oec=(d.events||[]).filter(e=>e&&e.cat&&!ecs.has(e.cat)).length;
  if(badRep)W.push(badRep+' eventos con repetición no válida (se tratan como únicos).');if(oec)W.push(oec+' eventos con una categoría que no existe.');
  const badWk=(d.weekNotes||[]).filter(x=>x&&!DATE_RE.test(x.week||'')).length;if(badWk)W.push(badWk+' notas semanales con fecha no válida.');
  const badTg=[...(d.tasks||[]),...(d.sessions||[])].filter(x=>x&&x.tags!==undefined&&!(Array.isArray(x.tags)&&x.tags.every(t=>typeof t==='string'))).length;if(badTg)W.push(badTg+' elementos con etiquetas no válidas (se ignoran).');
  const cs2=new Set((d.cats||[]).map(x=>x&&x.id)),badP=(d.pauses||[]).filter(p=>p&&(!DATE_RE.test(p.from||'')||!DATE_RE.test(p.to||'')||p.to<p.from)).length,oP=(d.pauses||[]).filter(p=>p&&p.cat&&!cs2.has(p.cat)).length;
  if(badP)W.push(badP+' pausas con fechas no válidas (se ignoran).');if(oP)W.push(oP+' pausas apuntan a una categoría que no existe (se aplican a todos los hábitos).');
  const badR=(d.reminders||[]).filter(r=>r&&!/^\d{2}:\d{2}$/.test(r.time||'')).length;if(badR)W.push(badR+' recordatorios sin hora válida (no se exportan).');
  const tys=new Set((d.evTypes||[]).map(x=>x&&x.id));const badTy=d.evTypes?(d.events||[]).filter(e=>e&&e.type&&!tys.has(e.type)).length:0;if(badTy)W.push(badTy+' eventos con un tipo que no existe (se mostrarán como «Otro»).');
  const badMood=Object.keys(d.mood&&typeof d.mood==='object'?d.mood:{}).filter(k=>!DATE_RE.test(k)).length;if(badMood)W.push(badMood+' días de ánimo con fecha no válida (se ignoran).');
  const nh=d.habits.filter(x=>x&&!cs.has(x.cat)).length;if(nh)W.push(nh+' hábitos sin categoría válida.');
  const ns=d.subjects.filter(x=>x&&!ks.has(x.center)).length;if(ns)W.push(ns+' asignaturas sin centro válido.');
  const nc=d.classes.filter(x=>x&&!ss.has(x.subject)).length;if(nc)W.push(nc+' clases sin asignatura válida.');
  return{errors:E,warnings:W};
}
function countsOf(d){
  const dates=Object.keys(d.logs||{}).sort(),n=k=>Array.isArray(d[k])?d[k].length:0;
  return{habits:n('habits'),cats:n('cats'),subjects:n('subjects'),classes:n('classes'),tasks:n('tasks'),events:n('events'),holidays:n('holidays'),blocks:n('blocks'),diary:n('diary'),sessions:n('sessions'),projects:n('projects'),goals:n('goals'),topics:n('topics'),pieces:n('pieces'),evTypes:n('evTypes'),moodDays:Object.keys(d.mood||{}).length,weekNotes:n('weekNotes'),templates:n('templates'),pauses:n('pauses'),reminders:n('reminders'),logDays:dates.length,from:dates[0]||null,to:dates[dates.length-1]||null};
}
function dataHash(d){const c=Object.assign({},d);delete c.meta;const s=JSON.stringify(c);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16).padStart(8,'0')+'-'+s.length}
function exportData(){
  const d=JSON.parse(JSON.stringify(S));d.schema=SCHEMA;
  d.meta=Object.assign({},d.meta||{},{app:'mi-tracker',appVersion:APP_VERSION,exportedAt:new Date().toISOString(),counts:countsOf(d),hash:dataHash(d)});
  return JSON.stringify(d,null,1);
}

/* ---------- carga y guardado seguros ---------- */
function isQuota(e){return!!e&&(e.name==='QuotaExceededError'||e.code===22||e.code===1014||/quota/i.test(String(e.message||'')))}
function load(){
  let raw=null;
  try{raw=localStorage.getItem(KEY)}catch(e){STORAGE.error={op:'leer',msg:String(e&&e.message||e),quota:false}}
  if(raw===null||raw===undefined){S=migrate(seed());S.meta=Object.assign({createdAt:new Date().toISOString()},S.meta||{});FRESH=true;LAST=null;if(!STORAGE.error)save();return}
  let d=null,reason='';
  try{d=JSON.parse(raw)}catch(e){reason='El contenido guardado no se puede leer (está dañado o incompleto).'}
  if(d){const v=validateData(d,{lenient:true});if(v.errors.length)reason=v.errors.join(' ')}
  if(reason){LOADERR={raw,reason};NOSAVE=true;S=migrate(seed());LAST=null;return}
  const from=d.schema||1;if(from<SCHEMA)PREMIG={raw,from};
  S=migrate(d);STORAGE.fixed=migrate.fixes||0;LAST=JSON.stringify(S);
}
function persist(j){
  try{localStorage.setItem(KEY,j);STORAGE.error=null;STORAGE.lastOk=Date.now();return true}
  catch(e){STORAGE.error={op:'guardar',msg:String(e&&e.message||e),quota:isQuota(e)};if(typeof storageAlert==='function')storageAlert();return false}
}
function save(){
  SESS_IX=null;
  if(!S||!Array.isArray(S.habits)||!Array.isArray(S.subjects))return false;     // nunca guardar algo roto
  const j=JSON.stringify(S);
  if(LAST!==null&&j!==LAST){UNDO.push(LAST);trimUndo();REDO.length=0}
  LAST=j;
  if(NOSAVE)return false;                                                        // modo recuperación: no se escribe nada
  const ok=persist(j);if(ok)idbMirror(j);return ok;
}
function trimUndo(){let t=0;for(const x of UNDO)t+=x.length;while(UNDO.length>1&&(UNDO.length>40||t>UNDO_BUDGET))t-=UNDO.shift().length}
function undo(){if(!UNDO.length){toast('Nada que deshacer');return}SESS_IX=null;REDO.push(LAST);const j=UNDO.pop();S=migrate(JSON.parse(j));LAST=j;if(!NOSAVE)persist(j);render();toast('Deshecho')}
function redo(){if(!REDO.length){toast('Nada que rehacer');return}SESS_IX=null;UNDO.push(LAST);const j=REDO.pop();S=migrate(JSON.parse(j));LAST=j;if(!NOSAVE)persist(j);render();toast('Rehecho')}

/* ---------- IndexedDB: copia espejo (kv) y copias recuperables (snap) ---------- */
const IDB={
  open(){return new Promise((res,rej)=>{if(typeof indexedDB==='undefined'||!indexedDB)return rej(new Error('IndexedDB no disponible'));
    let r;try{r=indexedDB.open('mi-tracker',2)}catch(e){return rej(e)}
    r.onupgradeneeded=()=>{const db=r.result;['kv','snap'].forEach(s=>{if(!db.objectStoreNames.contains(s))db.createObjectStore(s)})};
    r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error||new Error('error al abrir IndexedDB'));r.onblocked=()=>rej(new Error('IndexedDB bloqueada'))})},
  async run(store,mode,fn){const db=await this.open();return new Promise((res,rej)=>{const tx=db.transaction(store,mode);let req;try{req=fn(tx.objectStore(store))}catch(e){return rej(e)}tx.oncomplete=()=>res(req&&req.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error||new Error('transacción cancelada'))})},
  set(k,v){return this.run('kv','readwrite',s=>s.put(v,k))},
  get(k){return this.run('kv','readonly',s=>s.get(k))},
  put(store,k,v){return this.run(store,'readwrite',s=>s.put(v,k))},
  all(store){return this.run(store,'readonly',s=>s.getAll())},
  del(store,k){return this.run(store,'readwrite',s=>s.delete(k))}
};
let idbTimer=null;function idbMirror(j){clearTimeout(idbTimer);idbTimer=setTimeout(()=>{IDB.set('data',j).then(()=>{STORAGE.idbError=null}).catch(e=>{STORAGE.idbError=String(e&&e.message||e)})},800)}

/* ---------- copias internas recuperables ---------- */
const SNAPFB='mi-tracker-snap-fallback';
async function snapshot(reason,raw,kind){
  const json=raw!==undefined?raw:JSON.stringify(S);let counts=null,corrupt=false;
  try{counts=countsOf(JSON.parse(json))}catch(e){corrupt=true}
  const ts=new Date().toISOString(),rec={id:ts+'-'+Math.random().toString(36).slice(2,6),ts,reason:reason||'copia',kind:kind||(corrupt?'damaged':'manual'),corrupt,counts,size:json.length,json};
  try{await IDB.put('snap',rec.id,rec);STORAGE.idbError=null;await pruneSnaps();return rec.id}
  catch(e){STORAGE.idbError=String(e&&e.message||e);
    try{localStorage.setItem(SNAPFB,JSON.stringify(rec));return rec.id}catch(e2){throw e}}
}
async function listSnaps(){
  let recs=[];try{recs=await IDB.all('snap')||[]}catch(e){STORAGE.idbError=String(e&&e.message||e)}
  try{const f=localStorage.getItem(SNAPFB);if(f){const r=JSON.parse(f);if(r&&!recs.some(x=>x.id===r.id))recs.push(r)}}catch(e){}
  return recs.sort((a,b)=>b.ts.localeCompare(a.ts));
}
async function getSnap(id){const all=await listSnaps();return all.find(x=>x.id===id)||null}
async function delSnap(id){try{await IDB.del('snap',id)}catch(e){}try{const f=JSON.parse(localStorage.getItem(SNAPFB)||'null');if(f&&f.id===id)localStorage.removeItem(SNAPFB)}catch(e){}}
async function pruneSnaps(){
  const all=await IDB.all('snap');all.sort((a,b)=>b.ts.localeCompare(a.ts));
  const man=all.filter(x=>x.kind!=='auto'),aut=all.filter(x=>x.kind==='auto');
  for(const x of man.slice(SNAP_KEEP.manual))await IDB.del('snap',x.id);
  for(const x of aut.slice(SNAP_KEEP.auto))await IDB.del('snap',x.id);
  /* presupuesto de espacio: si las copias pesan demasiado, se borran las más antiguas (primero las automáticas), dejando siempre las 3 más recientes */
  let left=(await IDB.all('snap')).sort((a,b)=>b.ts.localeCompare(a.ts)),tot=left.reduce((n,x)=>n+(x.size||0),0);
  const order=[...left.slice(3).filter(x=>x.kind==='auto'),...left.slice(3).filter(x=>x.kind!=='auto')].reverse().sort((a,b)=>(a.kind==='auto'?0:1)-(b.kind==='auto'?0:1)||a.ts.localeCompare(b.ts));
  for(const x of order){if(tot<=SNAP_BUDGET)break;await IDB.del('snap',x.id);tot-=x.size||0}
}
/* Crea una copia previa antes de una operación destructiva. Devuelve false si el usuario decide no seguir. */
async function protect(reason){
  try{await snapshot('Antes de: '+reason);return true}
  catch(e){return typeof confirm==='function'?confirm('No se pudo crear la copia de seguridad previa ('+String(e&&e.message||e)+'). ¿Continuar igualmente?'):false}
}
const hasData=()=>!!S&&(Object.keys(S.logs).length>0||S.tasks.length>0||S.diary.length>0||S.events.length>0||(S.sessions||[]).length>0||(S.projects||[]).length>0||(S.topics||[]).length>0||(S.pieces||[]).length>0||(S.weekNotes||[]).length>0);
async function autoSnapshot(){
  if(!S||!hasData()||NOSAVE)return false;let meta={};try{meta=JSON.parse(localStorage.getItem('mi-tracker-meta')||'{}')||{}}catch(e){}
  const d=realToday();if(meta.lastAuto===d)return false;
  await snapshot('Copia automática diaria',undefined,'auto');meta.lastAuto=d;try{localStorage.setItem('mi-tracker-meta',JSON.stringify(meta))}catch(e){}return true;
}
async function restoreSnapshot(id){
  const rec=await getSnap(id);if(!rec)throw new Error('La copia ya no existe');if(rec.corrupt)throw new Error('Esa copia contiene datos dañados: solo se puede descargar');
  const d=JSON.parse(rec.json),v=validateData(d,{lenient:true});if(v.errors.length)throw new Error(v.errors.join(' '));
  await snapshot('Antes de restaurar la copia del '+rec.ts.slice(0,10));
  S=migrate(d);LAST=null;NOSAVE=false;LOADERR=null;save();return true;
}

/* ---------- importación: análisis, vista previa y aplicación ---------- */
function analyzeImport(text){
  const out={ok:false,errors:[],warnings:[],data:null,counts:null,info:{}};let d;
  try{d=JSON.parse(text)}catch(e){out.errors.push('El archivo no es un JSON válido.');return out}
  const v=validateData(d);out.errors=v.errors;out.warnings=v.warnings.slice();if(out.errors.length)return out;
  if(d.meta&&d.meta.hash){if(dataHash(JSON.parse(JSON.stringify(d)))!==d.meta.hash)out.warnings.push('La huella de integridad no coincide: el archivo pudo modificarse o dañarse después de exportarlo.');else out.info.hashOk=true}
  else out.warnings.push('La copia no incluye huella de integridad (es de una versión anterior).');
  out.info.fromSchema=d.schema||1;out.info.exportedAt=(d.meta&&d.meta.exportedAt)||null;
  const m=migrate(JSON.parse(JSON.stringify(d)));if(migrate.fixes)out.warnings.push(migrate.fixes+' datos con formato inválido se repararán al importar.');out.data=m;out.counts=countsOf(m);out.ok=true;return out;
}
const IMPORT_SETS={
  habits:{label:'Hábitos, categorías y pausas (con sus registros diarios)',arrays:['cats','habits','pauses']},
  study:{label:'Asignaturas, centros y horario (con asistencia y horas de estudio)',arrays:['centers','subjects','classes','overrides']},
  tasks:{label:'Tareas y plantillas',arrays:['tasks','templates']},
  events:{label:'Eventos, tipos de evento, festivos, bloques y recordatorios',arrays:['evTypes','events','holidays','blocks','reminders']},
  mood:{label:'Ánimo y energía',arrays:[],obj:'mood'},
  diary:{label:'Diario',arrays:['diary']},
  sessions:{label:'Sesiones de estudio',arrays:['sessions']},
  projects:{label:'Proyectos y objetivos',arrays:['projects','goals']},
  topics:{label:'Temas y repasos',arrays:['topics']},
  pieces:{label:'Repertorio',arrays:['pieces']},
  weekNotes:{label:'Notas semanales',arrays:['weekNotes']},
  settings:{label:'Ajustes',arrays:[]}
};
function logBelongs(set,k,ids){return set==='habits'?(k==='_s'||ids.habits.has(k)):set==='study'?(ids.subjects.has(k)||k.indexOf('a:')===0):false}
/* plan: {mode:'all'} | {mode:'sel',sets:{habits:'replace'|'merge',...}} · no modifica cur ni imp */
function applyImport(cur,imp,plan){
  const clone=x=>JSON.parse(JSON.stringify(x));
  if(plan.mode==='all')return migrate(clone(imp));
  const out=clone(cur),ids={habits:new Set([...cur.habits,...imp.habits].map(x=>x.id)),subjects:new Set([...cur.subjects,...imp.subjects].map(x=>x.id))};
  for(const set of Object.keys(plan.sets||{})){const act=plan.sets[set];if(!act||!IMPORT_SETS[set])continue;
    if(set==='mood'){out.mood=act==='replace'?clone(imp.mood||{}):Object.assign({},clone(imp.mood||{}),out.mood||{});continue}
    if(set==='settings'){out.settings=act==='replace'?Object.assign({},imp.settings):Object.assign({},imp.settings,out.settings);continue}
    for(const a of IMPORT_SETS[set].arrays){const src=imp[a]||[];
      if(act==='replace')out[a]=clone(src);else{out[a]=out[a]||[];const have=new Set(out[a].map(x=>x.id));src.forEach(x=>{if(!have.has(x.id))out[a].push(clone(x))})}}
    if(set==='habits'||set==='study'){
      if(act==='replace')for(const d of Object.keys(out.logs)){for(const k of Object.keys(out.logs[d]))if(logBelongs(set,k,ids))delete out.logs[d][k];if(!Object.keys(out.logs[d]).length)delete out.logs[d]}
      for(const d of Object.keys(imp.logs)){for(const k of Object.keys(imp.logs[d])){if(!logBelongs(set,k,ids))continue;const L=out.logs[d]||(out.logs[d]={});if(act==='replace'||L[k]===undefined)L[k]=clone(imp.logs[d][k])}}}
  }
  return migrate(out);
}
/* ---------- estado del almacenamiento y recordatorio de copia ---------- */
async function storageHealth(){
  const h={bytes:LAST?LAST.length*2:0,limitLS:5*1024*1024,usage:null,quota:null,persisted:null,idb:true,snaps:0,lastSnap:null,error:STORAGE.error,idbError:STORAGE.idbError};
  try{if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();h.usage=e.usage;h.quota=e.quota}}catch(e){}
  try{if(navigator.storage&&navigator.storage.persisted)h.persisted=await navigator.storage.persisted()}catch(e){}
  try{const l=await listSnaps();h.snaps=l.length;h.lastSnap=l[0]?l[0].ts:null}catch(e){h.idb=false}
  if(STORAGE.idbError)h.idb=false;return h;
}
function backupInfo(){
  const days=S.settings.backupDays,last=S.settings.lastExport||'',ago=last?Math.floor((pd(realToday())-pd(last))/864e5):null;
  return{last,ago,days,due:days>0&&hasData()&&(ago==null||ago>=days)};
}
