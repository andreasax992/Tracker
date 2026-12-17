'use strict';
/* =====================================================================
   MI TRACKER — todo editable. Los datos viven en tu navegador (localStorage).
   Haz copias de seguridad desde la pestaña «Datos».
   ===================================================================== */
const PALETTE=[['Turquesa','#0e9f94','#cff1ed'],['Morado','#6d3fc4','#e4daf6'],['Azul','#2f6fde','#dce8fb'],['Naranja','#d9731a','#fce5cc'],['Rosa','#d6336c','#fadce8'],['Verde','#2e9e4f','#d8f0df'],['Amarillo','#b58900','#fff3c4'],['Rojo','#c0392b','#f6d5d1'],['Marrón','#8d6e63','#e9dfda'],['Índigo','#3f51b5','#dadef3'],['Gris azulado','#546e7a','#dde5e9'],['Lima','#6b9a1e','#e6f2d3']];
const NAMES_ES={n:['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'],f:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'],m:['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']};
const NAMES_GL={n:['Lun','Mar','Mér','Xov','Ven','Sáb','Dom'],f:['Luns','Martes','Mércores','Xoves','Venres','Sábado','Domingo'],m:['Xaneiro','Febreiro','Marzo','Abril','Maio','Xuño','Xullo','Agosto','Setembro','Outubro','Novembro','Decembro']};
let DAYN=NAMES_ES.n.slice(),DAYF=NAMES_ES.f.slice(),MONN=NAMES_ES.m.slice();
function setNames(l){const N=l==='gl'?NAMES_GL:NAMES_ES;DAYN=N.n.slice();DAYF=N.f.slice();MONN=N.m.slice()}
let S=null; const UI={tab:'hoy',date:null,week:null,dash:{period:'all',cat:'',from:'',to:''},taskFilter:'pend'};

/* ---------- utilidades de fecha ---------- */
const pad=n=>String(n).padStart(2,'0');
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const fd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
/* suma de días y día de la semana por aritmética UTC (sin horarios de verano) y con memoria: se llaman decenas de miles de veces */
const ADDC=new Map(),WDC=new Map();
const addD=(s,n)=>{const k=s+'|'+n;let r=ADDC.get(k);if(r!==undefined)return r;const d=new Date(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))+n*864e5);r=d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());if(ADDC.size>40000)ADDC.clear();ADDC.set(k,r);return r};
const wd=s=>{let r=WDC.get(s);if(r!==undefined)return r;const g=new Date(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))).getUTCDay();r=g===0?7:g;if(WDC.size>20000)WDC.clear();WDC.set(s,r);return r};
const monday=s=>addD(s,-(wd(s)-1));
const realToday=()=>fd(new Date());
const today=()=>S&&S.settings.todayOverride||realToday();
const dim=(y,m)=>new Date(y,m,0).getDate();
const fmtD=s=>{if(!s)return'';const [y,m,d]=s.split('-');return d+'/'+m+'/'+y};
const fmtDS=s=>{if(!s)return'';const [y,m,d]=s.split('-');return d+'/'+m};
function range(a,b){const r=[];for(let d=a;d<=b;d=addD(d,1))r.push(d);return r}
const tmin=v=>{if(typeof v!=='string')return null;const m=/^(\d{1,2}):(\d{2})$/.exec(v);return m?(+m[1])*60+(+m[2]):null};
const mtxt=m=>pad(Math.floor(m/60))+':'+pad(m%60);
const rnd=x=>Math.round(x*1e9)/1e9;
const num=v=>typeof v==='number'&&isFinite(v);
const hrs=x=>(Math.round(x*100)/100).toString().replace('.',',');
const pct=x=>Math.round(x*100)+' %';
const uid=p=>p+Math.random().toString(36).slice(2,8);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- datos de ejemplo ---------- */
function seed(){
  const cats=[['Hábitos',0],['Planificación',2],['Rutina de mañana',3],['Rutina de noche',9],['Salud',5],['Sueño',10],['Medicación',4],['Práctica musical',1]].map((c,i)=>({id:'c'+(i+1),name:c[0],color:c[1]}));
  const C=n=>cats.find(c=>c.name===n).id;
  const hb=[];
  const add=(name,cat,type,o={})=>hb.push(Object.assign({id:'h'+(hb.length+1),name,cat:C(cat),type,mode:'daily',sense:'min',nature:'habit',unit:'',od:null,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[],active:true,role:'',study:false},o));
  add('Planificar el día','Planificación','yn');
  add('Revisión semanal','Planificación','yn',{mode:'freqWeek',freq:1});
  ['Gotas ojos (mañana)','Gel de la cara','Limpiador 1','Limpiador 2','Crema de pies','Crema de cara (mañana)','Crema de manos','Limar uñas'].forEach(n=>add(n,'Rutina de mañana','yn'));
  add('Cortar uñas (domingos)','Rutina de mañana','yn',{mode:'freqWeek',freq:1,days:[7]});
  add('Bálsamo (mañana)','Rutina de mañana','yn'); add('Lavarme los dientes (mañana)','Rutina de mañana','yn');
  ['Limpiar la cara (noche)','Crema (noche)','Bálsamo (noche)','Gotas ojos (noche)','Lavarme los dientes (noche)'].forEach(n=>add(n,'Rutina de noche','yn'));
  add('Hice caca','Salud','yn',{nature:'opt'});
  add('Agua','Salud','qty',{nature:'quant',unit:'L',od:2});
  add('Ejercicio','Salud','qty',{nature:'quant',unit:'min',mode:'freqWeek',od:30,freq:4});
  add('Lectura','Hábitos','qty',{nature:'quant',unit:'min',od:20});
  add('Saxo','Práctica musical','qty',{nature:'quant',unit:'min',mode:'freqWeek',od:60,freq:5});
  add('Piano','Práctica musical','qty',{nature:'quant',unit:'min',mode:'freqWeek',od:30,freq:4});
  add('Canto','Práctica musical','qty',{nature:'quant',unit:'min',mode:'freqWeek',od:20,freq:3});
  add('Técnica','Práctica musical','qty',{nature:'quant',unit:'min',mode:'freqWeek',od:20,freq:5});
  add('Lectura a vista','Práctica musical','qty',{nature:'quant',unit:'min',mode:'freqWeek',od:15,freq:4});
  add('Ensayo','Práctica musical','qty',{nature:'quant',unit:'min',mode:'totalWeek',ow:120});
  add('Hora de acostarse','Sueño','time',{sense:'max',from:'23:30',noct:true,role:'bed'});
  add('Hora de despertar','Sueño','time',{sense:'max',from:'07:30',role:'wake'});
  add('Concerta','Medicación','time',{sense:'between',from:'07:00',to:'09:30',role:'med'});
  add('Magnesio','Medicación','time',{sense:'between',from:'21:00',to:'23:00',role:'med'});
  const centers=[{id:'k1',name:'Conservatorio',color:6},{id:'k2',name:'Universidad',color:11},{id:'k3',name:'Curso de Administración',color:8},{id:'k4',name:'Otros',color:7}];
  const cons1=['Teoría de la educación I','Teoría y ritmo I','Coro Galego I','Técnica vocal I','Pedagogía musical','Didáctica del Lenguaje Musical I','Sociología de la Educación','Acústica general','Música de cámara','Conxunto I','Dirección I','Coro I','Piano Aplicado I','Improvisación y acompañamiento I','Coreografía y Danza I'];
  const sj=[];
  const sadd=(name,center,term,o={})=>sj.push(Object.assign({id:'s'+(sj.length+1),name,center,term,start:'',end:'',active:true,wk:null,minAtt:null,maxAbs:null},o));
  cons1.forEach(n=>sadd(n,'k1','1'));
  [1,2,3].forEach(i=>sadd('Universidad - Asignatura '+i,'k2','all'));
  sadd('Curso de Administración','k3','custom',{start:'2026-10-15'});
  for(let i=1;i<=3;i++)sadd('2º cuatr. - Conservatorio '+i,'k1','2');
  const S1=n=>sj.find(s=>s.name===n).id;
  const cl=[];
  const c=(day,a,b,n,room,teacher)=>cl.push({id:'l'+(cl.length+1),day,start:a,end:b,subject:S1(n),room,teacher,notes:''});
  c(1,'12:00','14:00','Teoría de la educación I','Aula 3.06','Janet Salinas');c(1,'14:00','15:00','Teoría y ritmo I','Aula 3.06','Janet Salinas');
  c(1,'16:00','18:00','Coro Galego I','Orquesta','Nuria Lorenzo');c(1,'18:00','19:00','Técnica vocal I','Aula 1.03','Nuria Lorenzo');
  c(1,'19:00','21:30','Pedagogía musical','Aula 3.06','Adriana García');
  c(2,'10:00','12:00','Didáctica del Lenguaje Musical I','Aula 3.06','Adriana García');
  c(3,'10:00','12:00','Didáctica del Lenguaje Musical I','Aula 3.06','Adriana García');c(3,'13:30','15:30','Sociología de la Educación','Aula 3.06','Janet Salinas');
  c(3,'15:00','16:00','Acústica general','Electroacústica','¿?');c(3,'17:00','18:30','Música de cámara','Aula 1.06','Pablo Coello');
  c(4,'10:00','11:30','Conxunto I','Aula 3.06','Adriana García');c(4,'11:30','13:30','Pedagogía musical','Aula 3.06','Adriana García');
  c(4,'12:00','13:30','Dirección I','Aula 2.00','Fernando Briones');c(4,'13:30','15:00','Coro I','Orquesta','Fernando Briones');
  c(4,'15:00','16:00','Piano Aplicado I','Aula 3.03','Katerina');c(4,'16:00','17:00','Improvisación y acompañamiento I','Aula 3.03','Katerina');
  c(5,'10:00','12:00','Coreografía y Danza I','Orquesta','Janet Salinas');
  return {v:1,settings:{start:'2026-10-14',red:.5,green:.9,minData:3,sleepGreen:7,sleepRed:6,t1s:'2026-09-01',t1e:'2027-01-31',t2s:'2027-02-01',t2e:'2027-06-30',lastExport:'',todayOverride:'',incArch:true,theme:'auto',font:100,lang:'es',pin:'',autoBackup:false,onboarded:false,compact:false,countClass:true,hv:{name:true,time:true,room:true,teacher:false,center:false,notes:false,att:false,blocks:false},clash:true,lunch:false,colw:140,rowh:56,backupDays:14,planner:{perDay:3,from:'16:00',to:'22:00',weekends:true,mode:'due'},notif:false},
    cats,habits:hb,centers,subjects:sj,classes:cl,tasks:[],logs:{},events:[],holidays:[],overrides:[],diary:[],blocks:[],sessions:[],projects:[],goals:[],topics:[],pieces:[],evCats:[],evTypes:[{id:'exam',name:'Examen',icon:'📝',builtin:true},{id:'concert',name:'Concierto',icon:'🎵',builtin:true},{id:'other',name:'Otro',icon:'📌',builtin:true}],mood:{},weekNotes:[],pauses:[],reminders:[],templates:[{id:'tp1',name:'Preparar un examen',subject:'',est:6,priority:'high',steps:['Repasar los apuntes','Hacer esquemas o resúmenes','Resolver ejercicios o exámenes anteriores','Repaso final el día antes']},{id:'tp2',name:'Entregar un trabajo',subject:'',est:8,priority:'mid',steps:['Elegir el tema y buscar fuentes','Hacer el esquema','Escribir el primer borrador','Revisar y corregir','Entregar']}],timer:null};
}
/* =====================================================================
   NÚCLEO DE CÁLCULO (mismas reglas que el Excel)
   ===================================================================== */
const catOf=id=>S.cats.find(c=>c.id===id);
const hab=id=>S.habits.find(h=>h.id===id);
const subj=id=>S.subjects.find(s=>s.id===id);
const center=id=>S.centers.find(c=>c.id===id)||{name:'—',color:10};
const colOf=i=>PALETTE[((i%12)+12)%12];
function applies(h,date){return !h.days||!h.days.length||h.days.includes(wd(date))}
function dayState(date){return (S.logs[date]||{})._s||''}
function raw(id,date){const v=(S.logs[date]||{})[id];return v===undefined?null:v}
const adj=(m,noct)=>noct&&m<720?m+1440:m;
/* 1 cumple, 0 no cumple, '-' no cuenta (descanso/no aplica/antes del inicio), null sin registrar */
function score(h,date){
  if(date<S.settings.start)return '-';
  if(!applies(h,date))return '-';
  if(dayState(date))return '-';
  const v=h.type==='qty'?rawTotal(h.id,date):raw(h.id,date);
  if(v===null||v==='')return pausedOn(h,date)?'-':null;
  if(v==='rest'||v==='na')return '-';
  if(h.type==='yn')return v==='yes'?1:v==='no'?0:null;
  if(h.type==='qty'){
    if(!num(v)||h.mode==='totalWeek'||h.mode==='totalMonth'||!num(h.od))return null;
    const need=h.sense!=='max'&&num(h.lowv)&&h.lowv>0&&h.lowv<h.od&&lowEnergy(date)?h.lowv:h.od;   // día de poca energía: basta la versión mínima
    return h.sense==='max'?(rnd(v)<=rnd(h.od)?1:0):(rnd(v)>=rnd(need*S.settings.green)?1:0);
  }
  if(h.type==='time'){
    if(v==='no')return 0;
    const m=tmin(v),a=tmin(h.from),b=tmin(h.to);if(m==null||a==null)return null;
    const x=adj(m,h.noct),A=adj(a,h.noct),B=b==null?A:adj(b,h.noct);
    if(h.sense==='between')return x>=A&&x<=B?1:0;
    return h.sense==='max'?(x<=A?1:0):(x>=A?1:0);
  }
  return null;
}
function rawNum(h,date){if(date<S.settings.start)return null;const v=h.type==='qty'?rawTotal(h.id,date):raw(h.id,date);return num(v)?v:null}
const isWeekMode=h=>h.mode==='freqWeek'||h.mode==='totalWeek';
function weeksIn(from,to){const r=[];for(let m=addD(monday(from),-7);m<=addD(to,7);m=addD(m,7)){const ref=addD(m,3);if(ref>=from&&ref<=to)r.push({start:m,end:addD(m,6),len:7})}return r}
function monthsIn(from,to){const r=[];let y=pd(from).getFullYear(),mo=pd(from).getMonth()+1;
  for(;;){const s=y+'-'+pad(mo)+'-01',e=y+'-'+pad(mo)+'-'+pad(dim(y,mo));if(s>to)break;if(e>=from)r.push({start:s,end:e,len:dim(y,mo)});mo++;if(mo>12){mo=1;y++}}return r}
/* devuelve {met,ev} del hábito en [from,to] (sin contar días futuros) */
/* evaluación de una unidad (semana o mes) de un hábito con frecuencia o total */
function evalUnit(h,u,freqMode,t){
  const days=range(u.start,u.end);let ex=0,rec=0,md=0,cnt=0,sm=0,ev=0,met=0;
  for(const d of days){const s=score(h,d);if(s==='-')ex++;else if(s===1){rec++;md++}else if(s===0)rec++;const n=rawNum(h,d);if(n!=null){cnt++;sm+=n}}
  const avail=u.len-ex,ended=u.end<=t;
  if(freqMode){const neff=Math.min(h.freq||0,avail);if(rec>0&&neff>0&&(ended||md>=neff)){ev=1;if(md>=neff)met=1}}
  else{const obj=h.mode==='totalWeek'?h.ow:h.om;if(!num(obj))return[0,0];const oe=obj*avail/u.len;
    const ok=h.sense==='max'?rnd(sm)<=rnd(oe):rnd(sm)>=rnd(oe*S.settings.green);
    if(cnt>0&&oe>0&&(ended||(h.sense!=='max'&&ok))){ev=1;if(ok)met=1}}
  return[ev,met];
}
/* acumulados por día de un hábito diario (solo durante el pintado de una pantalla): evaluar cualquier tramo es entonces instantáneo */
function dayIndex(h,t){
  const k='ix\u0002'+h.id;let ix=CALC.get(k);if(ix)return ix;
  const ds=S.settings.start<=t?range(S.settings.start,t):[],idx=new Map(),pm=[0],pe=[0];
  ds.forEach((d,i)=>{idx.set(d,i);const s=score(h,d);pm.push(pm[i]+(s===1?1:0));pe.push(pe[i]+(s===1||s===0?1:0))});
  ix={idx,pm,pe};CALC.set(k,ix);return ix;
}
function evalHabit(h,from,to){
  const t=today();let met=0,ev=0;
  if(h.mode==='daily'){
    if(CALC_ON){const ix=dayIndex(h,t),a=from<S.settings.start?S.settings.start:from,b=to>t?t:to,i=ix.idx.get(a),j=ix.idx.get(b);
      if(i===undefined||j===undefined||i>j)return{met:0,ev:0};return{met:ix.pm[j+1]-ix.pm[i],ev:ix.pe[j+1]-ix.pe[i]}}
    for(const d of range(from,to)){if(d>t)break;const s=score(h,d);if(s===1){met++;ev++}else if(s===0)ev++}return{met,ev}}
  const units=isWeekMode(h)?weeksIn(from,to):monthsIn(from,to),freqMode=h.mode==='freqWeek'||h.mode==='freqMonth';
  for(const u of units){
    let r;if(CALC_ON){const k='un\u0002'+h.id+'\u0002'+u.start+'\u0002'+u.end;r=CALC.get(k);if(!r){r=evalUnit(h,u,freqMode,t);CALC.set(k,r)}}else r=evalUnit(h,u,freqMode,t);
    ev+=r[0];met+=r[1];
  }
  return{met,ev};
}
const counts=h=>h.nature==='habit'||h.nature==='quant';
function aggregate(from,to,filter){let met=0,ev=0;for(const h of S.habits){if(!h.active&&!S.settings.incArch)continue;if(!counts(h))continue;if(filter&&!filter(h))continue;const r=evalHabit(h,from,to);met+=r.met;ev+=r.ev}return{met,ev}}
const ratio=r=>r.ev>=S.settings.minData?r.met/r.ev:null;
function pctCls(p){return p==null?'':p<S.settings.red?'bad':p<S.settings.green?'mid':'good'}
function streak(h){
  if(h.mode!=='daily')return null;const t=today();let s=0,best=0;
  for(const d of range(S.settings.start,t)){const x=score(h,d);
    if(x===1)s++;else if(x==='-'){}else if(x===0)s=0;else if(d<t)s=0;
    if(s>best)best=s}
  return{cur:s,best};
}
/* ---------- estudio ---------- */
function termRange(s){
  const st=S.settings;let a='',b='';
  if(s.term==='1'){a=st.t1s;b=st.t1e}else if(s.term==='2'){a=st.t2s;b=st.t2e}else if(s.term==='all'){a=st.t1s;b=st.t2e}
  if(s.start)a=s.start;if(s.end)b=s.end;return{a:a||'0000-01-01',b:b||'9999-12-31'};
}
function subjActive(s,date){if(!s.active)return false;const r=termRange(s);return date>=r.a&&date<=r.b}
function subjManual(s,from,to){const t=today();let x=0;for(const d of range(from>S.settings.start?from:S.settings.start,to<t?to:t)){const v=rawTotal(s.id,d);if(num(v))x+=v}return x}
function subjHours(s,from,to){return subjManual(s,from,to)+classHours(s,from,to)}
/* asistencia a clase: 'yes' asistí · 'no' no asistí · 'cancel' no hubo clase · 'just' falta justificada */
const durH=c=>(tmin(c.end)-tmin(c.start))/60;
const attOf=(c,date)=>raw('a:'+c.id,date);
const ATT=[['yes','Asistí','yes'],['no','No asistí','no'],['cancel','No hubo clase','na'],['just','Falta justificada','rest']];
const ATTI={yes:'✓',no:'✗',cancel:'∅',just:'J'};
function classHours(s,from,to){if(!S.settings.countClass)return 0;const t=today(),a=from>S.settings.start?from:S.settings.start,b=to<t?to:t;let x=0;
  for(const d of range(a,b))for(const c of classesOn(d))if(c.subject===s.id&&attOf(c,d)==='yes')x+=durH(c);return x}
function dayClassHours(date){if(!S.settings.countClass||date<S.settings.start)return 0;return classesOn(date).reduce((a,c)=>a+(attOf(c,date)==='yes'?durH(c):0),0)}
function attStats(from,to,sid){const t=today(),a=from>S.settings.start?from:S.settings.start,b=to<t?to:t,r={yes:0,no:0,cancel:0,just:0,hours:0};
  for(const d of range(a,b))for(const c of classesOn(d)){if(sid&&c.subject!==sid)continue;const v=attOf(c,d);if(r[v]!==undefined){r[v]++;if(v==='yes')r.hours+=durH(c)}}
  r.held=r.yes+r.no+r.just;r.rate=r.held?r.yes/r.held:null;return r}
function studyHours(from,to){return S.subjects.reduce((a,s)=>a+subjHours(s,from,to),0)}
function dayStudy(date){return date<S.settings.start?0:S.subjects.reduce((a,s)=>{const v=rawTotal(s.id,date);return a+(num(v)?v:0)},0)+dayClassHours(date)}
function sleepHours(date){
  const b=S.habits.find(h=>h.role==='bed'),w=S.habits.find(h=>h.role==='wake');if(!b||!w||date<S.settings.start)return null;
  const x=tmin(raw(b.id,date)),y=tmin(raw(w.id,date));if(x==null||y==null)return null;return(((y-x)%1440+1440)%1440)/60;
}
function sleepAvg(from,to){const t=today();const v=[];for(const d of range(from,to<t?to:t)){const h=sleepHours(d);if(h!=null)v.push(h)}return{avg:v.length?v.reduce((a,b)=>a+b,0)/v.length:null,n:v.length}}
function holidayOn(date,centerId){return S.holidays.find(x=>date>=x.from&&date<=(x.to||x.from)&&(!x.center||!centerId||x.center===centerId))||null}
function overrideOf(c,date){return S.overrides.find(o=>o.cls===c.id&&o.date===date)||null}
function classesOn(date){
  const out=[];
  for(const c of S.classes){if(c.day!==wd(date))continue;const sj=subj(c.subject);if(!sj||!subjActive(sj,date))continue;
    if(holidayOn(date,sj.center))continue;const ov=overrideOf(c,date);if(ov&&ov.cancel)continue;
    out.push(ov?Object.assign({},c,{start:ov.start||c.start,end:ov.end||c.end,room:ov.room!==undefined&&ov.room!==''?ov.room:c.room,_ov:ov.id}):c)}
  return out.sort((a,b)=>tmin(a.start)-tmin(b.start))}
function clashes(list){const out=new Set();for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const a=list[i],b=list[j];if(tmin(a.start)<tmin(b.end)&&tmin(b.start)<tmin(a.end)){out.add(a.id);out.add(b.id)}}return out}
function subProg(t){const n=(t.sub||[]).length,d=(t.sub||[]).filter(x=>x.d).length;return{n,d}}
function taskPending(t){if(t.status==='done')return 0;const p=subProg(t);if(p.n&&(+t.est||0))return(+t.est||0)*(p.n-p.d)/p.n;return Math.max(0,(+t.est||0)-(+t.done||0))}
function taskState(t){if(t.status==='done')return'done';if(!t.due)return'nodate';const d=(pd(t.due)-pd(today()))/864e5;return d<0?'late':d===0?'today':d<=2?'soon':'ok'}
function period(){
  const t=today(),p=UI.dash.period,st=S.settings.start;let a=st,b=t;
  const d=pd(t);
  if(p==='month')a=fd(new Date(d.getFullYear(),d.getMonth(),1));
  else if(p==='prev'){a=fd(new Date(d.getFullYear(),d.getMonth()-1,1));b=fd(new Date(d.getFullYear(),d.getMonth(),0))}
  else if(p==='7')a=addD(t,-6);else if(p==='30')a=addD(t,-29);else if(p==='90')a=addD(t,-89);
  else if(p==='custom'){a=UI.dash.from||st;b=UI.dash.to||t}
  if(a<st)a=st;if(b>t)b=t;return{a,b};
}

/* ---------- huecos, planificador, calendario, resumen, recordatorios ---------- */
function subtract(free,s,e){const nf=[];for(const[x,y]of free){if(e<=x||s>=y)nf.push([x,y]);else{if(s>x)nf.push([x,s]);if(e<y)nf.push([e,y])}}return nf}
function noLunch(date){const cs=classesOn(date);if(!cs.length)return false;let free=[[780,960]];for(const c of cs)free=subtract(free,tmin(c.start),tmin(c.end));return!free.some(f=>f[1]-f[0]>=45)}
function plan(){
  const P=S.settings.planner,t=today(),a=tmin(P.from)==null?960:tmin(P.from),b=tmin(P.to)==null?1320:tmin(P.to),pr={high:0,mid:1,low:2};
  const tasks=S.tasks.filter(x=>x.status!=='done'&&taskPending(x)>0).sort((p,q)=>P.mode==='priority'?(pr[p.priority]-pr[q.priority]||(p.due||'9999').localeCompare(q.due||'9999')):((p.due||'9999').localeCompare(q.due||'9999')||pr[p.priority]-pr[q.priority]));
  const days={},warn=[],free={},cap={},hor=range(t,addD(t,27));
  for(const d of hor){if(wd(d)>5&&!P.weekends)continue;let f=[[a,b]];for(const c of classesOn(d))f=subtract(f,tmin(c.start),tmin(c.end));for(const bk of S.blocks)if(!(bk.days&&bk.days.length)||bk.days.includes(wd(d)))f=subtract(f,tmin(bk.start),tmin(bk.end));free[d]=f.map(x=>[Math.ceil(x[0]/30)*30,Math.floor(x[1]/30)*30]).filter(x=>x[1]-x[0]>=30);cap[d]=Math.round(P.perDay*60)}
  for(const x of tasks){let rem=Math.max(30,Math.round(taskPending(x)*2)*30);const last=x.due&&x.due>=t?x.due:addD(t,13);
    for(const d of hor){if(d>last||rem<=0)break;if(!free[d])continue;
      while(rem>0&&cap[d]>=30&&free[d].length){const f=free[d][0],len=Math.min(rem,cap[d],f[1]-f[0],120);
        (days[d]=days[d]||[]).push({task:x,from:f[0],to:f[0]+len});f[0]+=len;if(f[1]-f[0]<30)free[d].shift();cap[d]-=len;rem-=len}}
    if(rem>0)warn.push({task:x,missing:rem/60})}
  return{days,warn};
}
/* ---------- exportar a .ics (horario, eventos, entregas) ----------
   Cada elemento lleva un identificador fijo (UID) y un número de versión (SEQUENCE) que sube en cada exportación,
   para que al volver a abrir el archivo el calendario actualice los eventos en lugar de duplicarlos. */
const ICS_HEAD=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mi Tracker//ES','CALSCALE:GREGORIAN','X-WR-CALNAME:Mi Tracker'];
const icsDt=x=>x.replace(/-/g,''),icsHm=m=>m.replace(':','')+'00',icsEsc=x=>String(x||'').replace(/[\\,;]/g,'\\$&').replace(/\n/g,'\\n');
const icsStamp=()=>realToday().replace(/-/g,'')+'T000000Z';
function icsFold(line){const ch=Array.from(line);if(ch.length<=70)return line;const out=[];let i=0;out.push(ch.slice(0,70).join(''));i=70;while(i<ch.length){out.push(' '+ch.slice(i,i+69).join(''));i+=69}return out.join('\r\n')}
const icsWrap=lines=>[...ICS_HEAD,...lines,'END:VCALENDAR'].map(icsFold).join('\r\n');
function icsOpts(o){o=o||{};const st=S.settings;return{seq:o.seq!==undefined?o.seq:0,alarm:o.alarm!==undefined?o.alarm:(+st.icsAlarm||0),tasks:o.tasks!==undefined?o.tasks:st.icsTasks!==false,reminders:o.reminders!==undefined?o.reminders:st.icsReminders!==false}}
const icsAlarm=(o,timed)=>o.alarm>0?['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Recordatorio','TRIGGER:'+(timed?'-PT'+o.alarm+'M':'-PT15H'),'END:VALARM']:[];
const icsMeta=o=>['SEQUENCE:'+o.seq,'LAST-MODIFIED:'+icsStamp()];
function icsClassLines(o){
  const L=[],stamp=icsStamp();
  for(const c of S.classes){const sj=subj(c.subject);if(!sj||!sj.active)continue;const r=termRange(sj);let a=r.a<S.settings.start?S.settings.start:r.a,b=r.b>'2100'?S.settings.t2e:r.b;
    let d=a;while(d<=b&&wd(d)!==c.day)d=addD(d,1);if(d>b)continue;
    const uid=c.id+'@mi-tracker',loc=c.room?['LOCATION:'+icsEsc(c.room)]:[],desc=c.teacher?['DESCRIPTION:'+icsEsc(c.teacher)]:[];
    L.push('BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+stamp,...icsMeta(o),'DTSTART:'+icsDt(d)+'T'+icsHm(c.start),'DTEND:'+icsDt(d)+'T'+icsHm(c.end),'RRULE:FREQ=WEEKLY;UNTIL='+icsDt(b)+'T235959','SUMMARY:'+icsEsc(sj.name));
    const ex=[],ovs=[];for(let x=d;x<=b;x=addD(x,7)){const ov=overrideOf(c,x);if(holidayOn(x,sj.center)||(ov&&ov.cancel))ex.push(icsDt(x)+'T'+icsHm(c.start));else if(ov&&(ov.start||ov.end||ov.room))ovs.push([x,ov])}
    if(ex.length)L.push('EXDATE:'+ex.join(','));L.push(...loc,...desc,...icsAlarm(o,true),'END:VEVENT');
    for(const[x,ov] of ovs){const s=ov.start||c.start,e=ov.end||c.end,room=ov.room||c.room;   // cambio de una sola clase: misma serie, esa ocurrencia modificada
      L.push('BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+stamp,...icsMeta(o),'RECURRENCE-ID:'+icsDt(x)+'T'+icsHm(c.start),'DTSTART:'+icsDt(x)+'T'+icsHm(s),'DTEND:'+icsDt(x)+'T'+icsHm(e),'SUMMARY:'+icsEsc(sj.name),...(room?['LOCATION:'+icsEsc(room)]:[]),...desc,...icsAlarm(o,true),'END:VEVENT')}
  }
  return L;
}
function icsTaskLines(o){
  const L=[],stamp=icsStamp();
  for(const t of S.tasks){if(t.status==='done'||!t.due||t.due<S.settings.start)continue;const sj=subj(t.subject);
    L.push('BEGIN:VEVENT','UID:task-'+t.id+'@mi-tracker','DTSTAMP:'+stamp,...icsMeta(o),'DTSTART;VALUE=DATE:'+icsDt(t.due),'DTEND;VALUE=DATE:'+icsDt(addD(t.due,1)),'SUMMARY:'+icsEsc('Entrega: '+t.title+(sj?' ('+sj.name+')':'')),...(t.notes?['DESCRIPTION:'+icsEsc(t.notes)]:[]),'TRANSP:TRANSPARENT',...icsAlarm(o,false),'END:VEVENT')}
  return L;
}
function icsEventLines(o){
  const L=[],stamp=icsStamp();
  for(const e of S.events){
    L.push('BEGIN:VEVENT','UID:'+(e.uid||e.id+'@mi-tracker'),'DTSTAMP:'+stamp,...icsMeta(o));
    if(e.time){L.push('DTSTART:'+icsDt(e.date)+'T'+icsHm(e.time));const[hh,mm]=e.time.split(':').map(Number),end=Math.min(23*60+59,hh*60+mm+60);L.push('DTEND:'+icsDt(e.date)+'T'+pad(Math.floor(end/60))+pad(end%60)+'00')}
    else{L.push('DTSTART;VALUE=DATE:'+icsDt(e.date),'DTEND;VALUE=DATE:'+icsDt(addD(e.date,1)))}
    L.push('SUMMARY:'+icsEsc(e.title));if(e.notes)L.push('DESCRIPTION:'+icsEsc(e.notes));
    if(e.rep&&REP_FREQ[e.rep.freq]){let r='RRULE:FREQ='+e.rep.freq.toUpperCase()+';INTERVAL='+(Math.max(1,+e.rep.every||1));if(e.rep.count)r+=';COUNT='+e.rep.count;if(e.rep.until)r+=';UNTIL='+icsDt(e.rep.until)+'T235959';L.push(r)}
    if((e.skip||[]).length)L.push((e.time?'EXDATE:':'EXDATE;VALUE=DATE:')+e.skip.map(d=>icsDt(d)+(e.time?'T'+icsHm(e.time):'')).join(','));
    const ty=evTypeOf(e.type),ov=ty.alarm!==null&&ty.alarm!==undefined&&ty.alarm!==''?{...o,alarm:+ty.alarm}:o;
    L.push('CATEGORIES:'+icsEsc(ty.name),...icsAlarm(ov,!!e.time),'END:VEVENT');
  }
  return L;
}
const makeICS=o=>icsWrap(icsClassLines(icsOpts(o)));
const makeEventsICS=o=>icsWrap(icsEventLines(icsOpts(o)));
/* recordatorios: eventos repetidos de 10 min con alarma a la hora exacta (el Calendario del iPhone es quien avisa) */
const REM_DAYS={1:'MO',2:'TU',3:'WE',4:'TH',5:'FR',6:'SA',7:'SU'};
function icsReminderLines(o){
  const L=[],stamp=icsStamp(),t=today();
  for(const r of(S.reminders||[])){if(!r||r.active===false||!r.title||!/^\d{2}:\d{2}$/.test(r.time||''))continue;
    const days=(r.days||[]).filter(d=>REM_DAYS[d]);let d0=r.from&&r.from>t?r.from:t;if(days.length)for(let i=0;i<7&&!days.includes(wd(d0));i++)d0=addD(d0,1);
    const[hh,mm]=r.time.split(':').map(Number),end=Math.min(23*60+59,hh*60+mm+10),until=icsDt(r.to&&r.to>=d0?r.to:addD(d0,365))+'T235959';
    L.push('BEGIN:VEVENT','UID:rem-'+r.id+'@mi-tracker','DTSTAMP:'+stamp,...icsMeta(o),'DTSTART:'+icsDt(d0)+'T'+icsHm(r.time),'DTEND:'+icsDt(d0)+'T'+pad(Math.floor(end/60))+pad(end%60)+'00',
      'RRULE:FREQ='+(days.length?'WEEKLY;BYDAY='+days.map(x=>REM_DAYS[x]).join(','):'DAILY')+';UNTIL='+until,'SUMMARY:'+icsEsc(r.title),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(r.title),'TRIGGER:PT0S','END:VALARM','END:VEVENT')}
  return L;
}
const makeRemindersICS=o=>icsWrap(icsReminderLines(icsOpts(o)));
function makeFullICS(o){o=icsOpts(o);return icsWrap([...icsClassLines(o),...icsEventLines(o),...(o.tasks?icsTaskLines(o):[]),...(o.reminders?icsReminderLines(o):[])])}
/* sube el número de versión cada vez que se exporta (para que el calendario sepa que es más reciente) */
function icsDownload(name,fn){S.settings.icsSeq=(+S.settings.icsSeq||0)+1;save();download(name,fn({seq:S.settings.icsSeq}),'text/calendar')}
function weekSummary(off){
  off=off||0;const t=today(),m=addD(monday(t),7*off),e=off<0?addD(m,6):(t<addD(m,6)?t:addD(m,6)),pm=addD(m,-7),pe=addD(pm,6);
  const f=x=>{const p=ratio(x);return p==null?'n/d':pct(p)},arrow=(a,b)=>a==null||b==null?'':(a>b+1e-9?' ▲':a<b-1e-9?' ▼':' =');
  const cur=aggregate(m,e),prev=aggregate(pm,pe),sh=studyHours(m,addD(m,6)),sp=studyHours(pm,pe),at=attStats(m,addD(m,6)),pend=S.tasks.filter(x=>x.status!=='done');
  const late=pend.filter(x=>taskState(x)==='late').length,soon=pend.filter(x=>x.due&&x.due>=t&&x.due<=addD(t,7)).length;
  return[(off<0?'Semana pasada: ':'Esta semana: ')+fmtDS(m)+' – '+fmtDS(addD(m,6)),'Cumplimiento: '+f(cur)+arrow(ratio(cur),ratio(prev))+' (semana anterior: '+f(prev)+')',
    'Horas de estudio y clase: '+hrs(sh)+' h'+arrow(sh,sp)+' (anterior: '+hrs(sp)+' h)',
    'Clases: '+at.yes+' asistidas, '+at.no+' no asistidas, '+at.just+' justificadas, '+at.cancel+' sin clase','Tareas: '+pend.length+' pendientes ('+hrs(pend.reduce((a,x)=>a+taskPending(x),0))+' h), '+late+' vencidas, '+soon+' con entrega en 7 días'];
}
function reminders(){
  const out=[],t=today(),pend=S.tasks.filter(x=>x.status!=='done');
  const late=pend.filter(x=>taskState(x)==='late').length,td=pend.filter(x=>taskState(x)==='today'),tm=pend.filter(x=>x.due===addD(t,1));
  if(late)out.push('⏰ Tienes '+late+' tarea'+(late>1?'s':'')+' vencida'+(late>1?'s':'')+'.');
  if(td.length)out.push('⏰ Hoy vence: '+td.map(x=>x.title).join(', '));if(tm.length)out.push('Mañana vence: '+tm.map(x=>x.title).join(', '));
  if(t===realToday()&&t>=S.settings.start){const n=new Date(),now=n.getHours()*60+n.getMinutes();
    for(const x of S.habits){if(x.role!=='med'||!x.active||x.type!=='time'||!applies(x,t)||dayState(t))continue;const a=tmin(x.from),b=tmin(x.to==null||x.to===''?x.from:x.to);if(a==null)continue;if(raw(x.id,t)!==null)continue;
      if(now>=a-30&&now<=b)out.push('💊 Toca '+x.name+' ('+x.from+(x.to?'–'+x.to:'')+').');else if(now>b)out.push('💊 No has registrado '+x.name+' (franja '+x.from+(x.to?'–'+x.to:'')+').')}}
  return out;
}
const NOTIFIED=new Set();
function notifyTick(){
  if(!S||!S.settings.notif||typeof Notification==='undefined'||Notification.permission!=='granted')return;
  const n=new Date(),now=n.getHours()*60+n.getMinutes(),t=realToday();
  const go=(k,title,body)=>{const key=t+k;if(NOTIFIED.has(key))return;NOTIFIED.add(key);try{new Notification(title,{body})}catch(e){}};
  for(const x of S.habits){if(x.role!=='med'||!x.active||!applies(x,t)||raw(x.id,t)!==null)continue;const a=tmin(x.from),b=tmin(x.to||x.from);if(a==null)continue;
    if(now>=a&&now<a+10)go(x.id+'s',x.name,'Empieza tu franja ('+x.from+(x.to?'–'+x.to:'')+')');if(x.to&&now>=b-15&&now<b)go(x.id+'e',x.name,'Quedan 15 min de la franja y no lo has registrado')}
  if(now>=540&&now<560){const d=S.tasks.filter(x=>x.status!=='done'&&x.due===t);if(d.length)go('tasks','Entregas de hoy',d.map(x=>x.title).join(', '))}
}
function search(q){
  const raw=String(q||'').trim();if(!raw)return;
  const nm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),toks=nm(raw).split(/\s+/).filter(Boolean);
  const has=(...a)=>{const t=nm(a.join(' '));return toks.every(k=>t.includes(k))};   // todas las palabras, sin importar tildes, mayúsculas ni el orden
  const byDate=(l,f)=>l.sort((x,y)=>String(f(y)).localeCompare(String(f(x))));
  const g=[];
  g.push(S.habits.filter(x=>has(x.name,(S.cats.find(c=>c.id===x.cat)||{}).name)).map(x=>['Hábito',x.name,()=>editHabit(x)]));
  g.push(S.subjects.filter(x=>has(x.name)).map(x=>['Asignatura',x.name,()=>editSubject(x)]));
  g.push(S.classes.filter(c=>{const s=subj(c.subject);return s&&has(s.name,c.room,c.teacher,c.notes)}).map(c=>['Clase',subj(c.subject).name+' · '+DAYF[c.day-1]+' '+c.start+' '+(c.room||'')+' '+(c.teacher||''),()=>editClass(c)]));
  g.push(S.tasks.filter(x=>has(x.title,x.notes,(subj(x.subject)||{}).name,tagsOf(x).join(' '),(x.sub||[]).map(s=>s.t).join(' '))).map(x=>['Tarea',x.title,()=>editTask(x)]));
  g.push(byDate(S.events.filter(x=>has(x.title,x.notes,evTypeOf(x.type).name)),x=>x.date).map(x=>[evTypeOf(x.type).name,x.title+' · '+fmtDS(x.date),()=>editEvent(x)]));
  g.push(byDate((S.sessions||[]).filter(x=>has(x.notes,x.goal,x.activity,refName(x.ref),pieceName(x.piece),tagsOf(x).join(' '))),x=>x.date).map(x=>['Sesión',fmtDS(x.date)+' · '+refName(x.ref)+' · '+x.min+' min'+(x.piece&&pieceName(x.piece)?' · 🎼 '+pieceName(x.piece):''),()=>editSession(x)]));
  g.push((S.topics||[]).filter(x=>has(x.title,x.notes,(subj(x.subject)||{}).name)).map(x=>['Tema',x.title,()=>editTopic(x)]));
  g.push((S.pieces||[]).filter(x=>has(x.title,x.composer,x.notes)).map(x=>['Pieza',x.title+(x.composer?' · '+x.composer:''),()=>editPiece(x)]));
  g.push((S.projects||[]).filter(x=>has(x.name,x.desc)).map(x=>['Proyecto',x.name,()=>editProject(x)]));
  g.push((S.goals||[]).filter(x=>has(x.title,x.notes)).map(x=>['Objetivo',x.title,()=>editGoal(x)]));
  g.push((S.reminders||[]).filter(x=>has(x.title)).map(x=>['Recordatorio',x.time+' · '+x.title,()=>editReminder(x)]));
  g.push((S.templates||[]).filter(x=>has(x.name,(x.steps||[]).join(' '))).map(x=>['Plantilla',x.name,()=>editTemplate(x)]));
  g.push(byDate(S.diary.filter(x=>has(x.text,x.item)),x=>x.date).map(x=>['Diario',fmtDS(x.date)+' · '+String(x.text).slice(0,60),()=>editDiary(x)]));
  g.push(byDate((S.weekNotes||[]).filter(x=>has(x.well,x.improve,x.focus)),x=>x.week).map(x=>['Semana','Semana del '+fmtDS(x.week)+' · '+[x.well,x.improve,x.focus].filter(Boolean).join(' / ').slice(0,60),()=>{UI.tab='informe';UI.repMode='sem';UI.wk=x.week;render()}]));
  g.push(byDate(Object.entries(S.mood||{}).filter(([d,o])=>o&&has(o.n)).map(([d,o])=>({d,n:o.n})),x=>x.d).map(x=>['Ánimo',fmtDS(x.d)+' · '+String(x.n).slice(0,60),()=>{UI.tab='hoy';UI.date=x.d;render()}]));
  const res=g.flat(),MAX=60;
  const body=h('div',{},res.length?[res.slice(0,MAX).map(r=>h('div',{class:'item'},h('span',{class:'pill na'},r[0]),h('span',{class:'name'},r[1]),h('button',{class:'btn sm',type:'button',onclick:function(){this.closest('dialog').close();r[2]()}},'Abrir'))),res.length>MAX?h('p',{class:'muted small'},'Mostrando '+MAX+' de '+res.length+'. Añade más palabras para afinar.'):null]:h('p',{class:'muted'},'Sin resultados. Prueba con menos palabras: se buscan todas, sin importar tildes ni mayúsculas.'));
  dlg('Resultados para «'+raw+'»'+(res.length?' ('+res.length+')':''),body,()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cerrar')]);
}


/* ---------- riesgo de asistencia, subtareas, reordenar, mover clases ---------- */
const has=v=>v!==null&&v!==undefined&&v!==''&&isFinite(+v);
function riskOf(sj){
  const hm=has(sj.minAtt),hx=has(sj.maxAbs);if(!hm&&!hx)return null;
  const r=termRange(sj),a=r.a<S.settings.start?S.settings.start:r.a,st=attStats(a,today(),sj.id);let lvl='good';const msg=[];
  if(hm&&st.rate!=null){const need=+sj.minAtt/100;if(st.rate<need)lvl='bad';else if(st.rate<need+.1)lvl='mid';msg.push('asistencia '+pct(st.rate)+' (mín. '+sj.minAtt+' %)')}
  if(hx){const left=+sj.maxAbs-st.no;if(left<0)lvl='bad';else if(left<=1&&lvl!=='bad')lvl='mid';msg.push(st.no+' faltas de '+sj.maxAbs+' ('+Math.max(0,left)+' restantes)')}
  return{lvl,msg:msg.join(' · ')||'sin clases registradas',st};
}
const subToText=t=>(t.sub||[]).map(x=>(x.d?'[x] ':'[ ] ')+x.t).join('\n');
const textToSub=tx=>String(tx||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const m=/^\[( |x|X)\]\s*(.*)$/.exec(l);return m?{t:m[2],d:m[1]!==' '}:{t:l,d:false}});
function moveTask(id,beforeId){const i=S.tasks.findIndex(x=>x.id===id);if(i<0)return false;const [t]=S.tasks.splice(i,1);const j=beforeId?S.tasks.findIndex(x=>x.id===beforeId):-1;if(j<0)S.tasks.push(t);else S.tasks.splice(j,0,t);save();return true}
function moveClass(id,day,startMin){const c=S.classes.find(x=>x.id===id);if(!c)return false;const dur=tmin(c.end)-tmin(c.start);startMin=Math.max(0,Math.min(1440-dur,Math.round(startMin/15)*15));c.day=day;c.start=mtxt(startMin);c.end=mtxt(startMin+dur);save();return true}
/* ---------- relaciones entre datos (descriptivo, sin conclusiones médicas) ---------- */
function relations(a,b){
  const t=today(),rows=[];
  for(const d of range(a,b<t?b:t)){const r=aggregate(d,d);if(r.ev<S.settings.minData)continue;const sl=sleepHours(d);rows.push({d,c:r.met/r.ev,sl,st:dayStudy(d)})}
  const avg=x=>x.length?x.reduce((p,q)=>p+q,0)/x.length:null,g=S.settings.sleepGreen,hi=rows.filter(r=>r.sl!=null&&r.sl>=g),lo=rows.filter(r=>r.sl!=null&&r.sl<g);
  const ok=hi.length>=5&&lo.length>=5;
  return{n:rows.length,ok,hi:{n:hi.length,c:avg(hi.map(r=>r.c)),st:avg(hi.map(r=>r.st))},lo:{n:lo.length,c:avg(lo.map(r=>r.c)),st:avg(lo.map(r=>r.st))}};
}
/* ---------- PIN ---------- */
async function hashPin(pin){const t='mi-tracker|'+pin;try{if(typeof crypto!=='undefined'&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}}catch(e){}let h1=2166136261;for(let i=0;i<t.length;i++){h1^=t.charCodeAt(i);h1=Math.imul(h1,16777619)}return'f'+(h1>>>0).toString(16)}

/* ---------- sesiones de estudio: fuente única de las horas de trabajo ----------
   Una sesión (fecha, minutos, asignatura u hábito de tiempo) suma a las horas de esa asignatura / a los minutos de ese hábito
   ese día, sin tener que apuntarlo dos veces. Las clases (asistencia) siguen siendo independientes. */
let SESS_IX=null;
function sessIndex(){if(SESS_IX)return SESS_IX;const ix={};for(const s of(S.sessions||[])){if(!s||!s.date||!s.ref)continue;const k=s.date+'|'+s.ref;(ix[k]=ix[k]||[]).push(s)}return SESS_IX=ix}
const sessionsFor=(ref,date)=>sessIndex()[date+'|'+ref]||[];
function sessFactor(ref){if(subj(ref))return 1/60;const hb=hab(ref);if(!hb||hb.type!=='qty')return null;return hb.unit==='min'?1:hb.unit==='h'?1/60:null}
function sessSum(ref,date){const l=sessionsFor(ref,date);if(!l.length)return null;const f=sessFactor(ref);return f==null?null:l.reduce((a,s)=>a+(+s.min||0),0)*f}
function rawTotal(id,date){const v=raw(id,date);if(v==='rest'||v==='na')return v;const s=sessSum(id,date),p=stepMin(id,date);return s==null&&p==null?v:(num(v)?v:0)+(s||0)+(p||0)}
const sessionsOn=date=>(S.sessions||[]).filter(x=>x.date===date);
const sessMinutes=(from,to,ref)=>(S.sessions||[]).filter(x=>x.date>=from&&x.date<=to&&(!ref||x.ref===ref)).reduce((a,x)=>a+(+x.min||0),0);
function addSession(s){S.sessions=S.sessions||[];const x=Object.assign({id:uid('x'),date:today(),ref:'',min:0,activity:'Estudio',goal:'',notes:''},s);S.sessions.push(x);save();return x}
function deleteSession(id){S.sessions=(S.sessions||[]).filter(x=>x.id!==id);save()}

/* ---------- objetivos y proyectos (bloque D) ----------
   Un objetivo mide su avance con datos que ya existen (horas de estudio y sesiones, tareas del proyecto) o a mano. */
const nowISO=()=>new Date().toISOString();
function goalProgress(g){
  const t=today();let cur=0,unit='',target=+g.target||0;
  if(g.kind==='tasks'){const l=S.tasks.filter(x=>x.project&&x.project===g.project);cur=l.filter(x=>x.status==='done').length;target=l.length;unit='tareas'}
  else if(g.kind==='hours'){const from=g.from||S.settings.start,to=g.to&&g.to<t?g.to:t;unit='h';
    const s=subj(g.ref);if(s)cur=subjManual(s,from,to);
    else{const hb=hab(g.ref),f=hb&&hb.type==='qty'?(hb.unit==='min'?1/60:hb.unit==='h'?1:null):null;if(f!=null&&from<=to)for(const d of range(from>S.settings.start?from:S.settings.start,to)){const v=rawTotal(hb.id,d);if(num(v))cur+=v*f}}}
  else{cur=+g.cur||0;unit=g.unit||''}
  const pct=target>0?cur/target:null;
  let exp=null;if(g.from&&g.to&&g.to>g.from){const a=Date.parse(g.from+'T12:00:00'),b=Date.parse(g.to+'T12:00:00'),n=Date.parse(t+'T12:00:00');exp=Math.max(0,Math.min(1,(n-a)/(b-a)))}
  const done=pct!=null&&pct>=1,late=!done&&!!g.to&&g.to<t;
  return{cur,target,unit,pct,exp,done,late,status:done?'done':late?'late':'on'};
}
function projectProgress(p){
  const gs=(S.goals||[]).filter(g=>g.project===p.id).map(goalProgress),vals=gs.filter(x=>x.pct!=null).map(x=>Math.min(1,x.pct));
  const ts=S.tasks.filter(x=>x.project===p.id);
  return{goals:gs.length,pct:vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null,tasks:ts.length,tasksDone:ts.filter(x=>x.status==='done').length,
    daysLeft:p.due?Math.round((Date.parse(p.due+'T12:00:00')-Date.parse(today()+'T12:00:00'))/864e5):null};
}
function deleteProject(id){S.goals=(S.goals||[]).filter(g=>g.project!==id);S.tasks.forEach(x=>{if(x.project===id)x.project=''});S.projects=(S.projects||[]).filter(p=>p.id!==id);save()}

/* ---------- temas con repasos espaciados y repertorio (bloque E) ---------- */
const REV_STEPS=[1,3,7,14,30,60,120];                    // días hasta el siguiente repaso según los repasos logrados
function newTopic(o){o=o||{};const start=o.start||today();return Object.assign({id:uid('r'),subject:'',title:'',notes:'',start,step:0,next:addD(start,REV_STEPS[0]),last:'',status:'active',history:[],mod:nowISO()},o)}
/* res: 'good' (lo sé) avanza; 'ok' (regular) repite con la mitad de espera; 'bad' (no lo recuerdo) vuelve al principio */
function reviewTopic(t,res,date){
  date=date||today();t.history=t.history||[];t.history.push({date,res});t.last=date;t.step=t.step||0;
  if(res==='good'){t.step=Math.min(t.step+1,REV_STEPS.length-1);t.next=addD(date,REV_STEPS[t.step])}
  else if(res==='ok')t.next=addD(date,Math.max(1,Math.round(REV_STEPS[t.step]/2)));
  else{t.step=0;t.next=addD(date,REV_STEPS[0])}
  const ex=examDateOfTopic(t);if(ex){if(date>=ex)delete t.examId;else if(date<addD(ex,-1)&&t.next>=ex)t.next=addD(ex,-1)}   // con un examen enlazado, el último repaso cae el día antes
  t.mod=nowISO();save();return t;
}
const topicsDue=date=>(S.topics||[]).filter(t=>t.status==='active'&&t.next&&t.next<=date).sort((a,b)=>a.next.localeCompare(b.next));
const daysBetween=(a,b)=>Math.round((Date.parse(b+'T12:00:00')-Date.parse(a+'T12:00:00'))/864e5);
function pieceStats(p){
  const l=(S.sessions||[]).filter(x=>x.piece===p.id).sort((a,b)=>a.date.localeCompare(b.date)),t=today();
  const series=l.filter(x=>+x.bpm>0).map(x=>({date:x.date,bpm:+x.bpm})),lastBpm=series.length?series[series.length-1].bpm:null;
  return{sessions:l.length,min:l.reduce((a,x)=>a+(+x.min||0),0),last:l.length?l[l.length-1].date:null,daysSince:l.length?daysBetween(l[l.length-1].date,t):null,
    series,lastBpm,bestBpm:series.length?Math.max(...series.map(x=>x.bpm)):null,tempoPct:p.tempo>0&&lastBpm?lastBpm/p.tempo:null,daysLeft:p.due?daysBetween(t,p.due):null};
}

/* ---------- calendario ampliado (bloque F): repeticiones, categorías, .ics ---------- */
const REP_FREQ={daily:'cada día',weekly:'cada semana',monthly:'cada mes',yearly:'cada año'};
const isoDow=d=>((new Date(d+'T12:00:00').getDay()+6)%7)+1;
function occursOn(e,date){
  if(!e||!e.date||date<e.date)return false;
  if((e.skip||[]).includes(date))return false;
  const r=e.rep;if(!r||!REP_FREQ[r.freq])return date===e.date;
  if(r.until&&date>r.until)return false;
  const n=Math.max(1,Math.round(+r.every||1)),ok=k=>!r.count||k<r.count;
  if(r.freq==='daily'){const d=daysBetween(e.date,date);return d%n===0&&ok(d/n)}
  if(r.freq==='weekly'){const d=daysBetween(e.date,date);return d%(7*n)===0&&ok(d/(7*n))}
  const[y0,m0,d0]=e.date.split('-').map(Number),[y,m,d]=date.split('-').map(Number);
  if(r.freq==='monthly'){const k=(y-y0)*12+(m-m0);return k>=0&&k%n===0&&ok(k/n)&&d===Math.min(d0,new Date(y,m,0).getDate())}
  const k=y-y0;return k>=0&&k%n===0&&ok(k/n)&&m===m0&&d===Math.min(d0,new Date(y,m0,0).getDate());
}
const evVisible=e=>!UI.evType||e.type===UI.evType;
function eventsOn(date,all){return S.events.filter(e=>occursOn(e,date)&&(all||evVisible(e))).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'))}
function eventsBetween(from,to,all){const out=[];let n=0;for(let d=from;d<=to&&n<3700;d=addD(d,1),n++)for(const e of eventsOn(d,all))out.push({e,date:d});return out}
const evTypeOf=id=>(S.evTypes||[]).find(t=>t.id===id)||(S.evTypes||[]).find(t=>t.id==='other')||{id:'other',name:'Otro',icon:'📌',builtin:true};
const evIconOf=e=>evTypeOf(e&&e.type).icon||'📌';

/* --- importar .ics --- */
const icsUnfold=t=>String(t).replace(/\r\n|\r/g,'\n').replace(/\n[ \t]/g,'');
const icsUnesc=s=>String(s||'').replace(/\\[nN]/g,'\n').replace(/\\([,;\\])/g,'$1');
function icsDate(v){
  const m=/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(String(v).trim());if(!m)return null;
  if(!m[4])return{date:m[1]+'-'+m[2]+'-'+m[3],time:'',allDay:true};
  if(m[7]){const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]));return{date:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),time:pad(d.getHours())+':'+pad(d.getMinutes()),allDay:false}}
  return{date:m[1]+'-'+m[2]+'-'+m[3],time:m[4]+':'+m[5],allDay:false};
}
const ICS_DAYS={MO:1,TU:2,WE:3,TH:4,FR:5,SA:6,SU:7};
function parseICS(text){
  const out={events:[],warnings:[],ignored:0,cancelled:0},lines=icsUnfold(text).split('\n');let cur=null;
  if(!/BEGIN:VCALENDAR/i.test(String(text)))return Object.assign(out,{error:'El archivo no parece un calendario .ics.'});
  const addW=m=>{if(out.warnings.length<20&&!out.warnings.includes(m))out.warnings.push(m)};
  for(const ln of lines){
    if(/^BEGIN:VEVENT/i.test(ln)){cur={};continue}
    if(/^END:VEVENT/i.test(ln)){if(cur){const r=icsEvent(cur,out,addW);if(r)out.events.push(...r)}cur=null;continue}
    if(!cur)continue;const i=ln.indexOf(':');if(i<0)continue;const head=ln.slice(0,i).split(';'),name=head[0].toUpperCase(),val=ln.slice(i+1);
    if(name==='EXDATE')(cur.EXDATE=cur.EXDATE||[]).push(...val.split(',')); else cur[name]=val;
  }
  return out;
}
function icsEvent(p,out,addW){
  if(/CANCELLED/i.test(p.STATUS||'')){out.cancelled++;return null}
  if(p['RECURRENCE-ID']){out.ignored++;addW('Se ignoran excepciones sueltas de eventos repetidos (cambios de una sola ocurrencia).');return null}
  const st=icsDate(p.DTSTART||'');if(!st){out.ignored++;addW('Eventos sin fecha de inicio válida: ignorados.');return null}
  const title=icsUnesc(p.SUMMARY||'').trim()||'(sin título)',desc=icsUnesc(p.DESCRIPTION||'').trim(),loc=icsUnesc(p.LOCATION||'').trim();
  const base={title,date:st.date,time:st.time,notes:[desc,loc?'Lugar: '+loc:''].filter(Boolean).join('\n'),uid:p.UID||''};
  const skip=(p.EXDATE||[]).map(v=>icsDate(v)).filter(Boolean).map(x=>x.date);if(skip.length)base.skip=skip;
  if(!p.RRULE)return[base];
  const R={};p.RRULE.split(';').forEach(x=>{const[k,v]=x.split('=');if(k)R[k.toUpperCase()]=v});
  const freq={DAILY:'daily',WEEKLY:'weekly',MONTHLY:'monthly',YEARLY:'yearly'}[R.FREQ],every=Math.max(1,+R.INTERVAL||1);
  const rep={freq,every};if(R.COUNT)rep.count=+R.COUNT;if(R.UNTIL){const u=icsDate(R.UNTIL.slice(0,8));if(u)rep.until=u.date}
  const bad=m=>{addW('Repetición no soportada en «'+title+'» ('+m+'): se importa solo la primera fecha.');return[Object.assign({},base,{skip:undefined})]};
  if(!freq)return bad('frecuencia '+R.FREQ);if(R.BYSETPOS||R.BYWEEKNO||R.BYYEARDAY)return bad('regla compleja');
  const d0=+st.date.slice(8);
  if(freq==='weekly'&&R.BYDAY){const days=R.BYDAY.split(',').map(x=>ICS_DAYS[x.replace(/[^A-Z]/g,'')]).filter(Boolean);
    if(days.length===1&&days[0]===isoDow(st.date))return[Object.assign({},base,{rep})];
    if(days.length>1&&!R.COUNT)return days.sort().map(k=>{let d=st.date;while(isoDow(d)!==k)d=addD(d,1);return Object.assign({},base,{date:d,uid:base.uid?base.uid+'#'+k:'',rep:Object.assign({},rep)})});
    return bad('días de la semana distintos');}
  if(freq==='daily'&&R.BYDAY)return bad('días concretos');
  if(freq==='monthly'&&(R.BYDAY||(R.BYMONTHDAY&&+R.BYMONTHDAY!==d0)))return bad('día del mes distinto');
  if(freq==='yearly'&&((R.BYMONTH&&+R.BYMONTH!==+st.date.slice(5,7))||R.BYDAY))return bad('regla anual compleja');
  return[Object.assign({},base,{rep})];
}

/* ---------- balance semanal (bloque G) ---------- */
const weekNoteOf=m=>(S.weekNotes||[]).find(x=>x.week===m)||null;
function weekCalc(ds){
  const r={days:ds.length,cls:0,study:0,habH:0,met:0,ev:0,pct:null,sleep:null,att:null,sessions:0,sessMin:0,reviews:0};
  if(!ds.length)return r;const a=ds[0],b=ds[ds.length-1];
  const tH=S.habits.filter(h=>h.type==='qty'&&(h.unit==='min'||h.unit==='h')&&h.active!==false);
  for(const d of ds){
    r.cls+=dayClassHours(d);
    for(const s of S.subjects){const v=rawTotal(s.id,d);if(num(v))r.study+=v}
    for(const h of tH){const v=rawTotal(h.id,d);if(num(v))r.habH+=v*(h.unit==='min'?1/60:1)}
  }
  for(const h of S.habits.filter(x=>x.active!==false)){const e=evalHabit(h,a,b);r.met+=e.met||0;r.ev+=e.ev||0}
  r.pct=r.ev>0?r.met/r.ev:null;
  const sl=ds.map(sleepHours).filter(num);r.sleep=sl.length?sl.reduce((x,y)=>x+y,0)/sl.length:null;
  const at=attStats(a,b);r.att=(at.yes+at.no+at.just)>0?at:null;
  let ms=0,mn=0,es=0,en=0;for(const d of ds){const o=(S.mood||{})[d];if(o&&o.m){ms+=o.m;mn++}if(o&&o.e){es+=o.e;en++}}r.mood=mn?ms/mn:null;r.moodN=mn;r.energy=en?es/en:null;r.energyN=en;
  const ss=(S.sessions||[]).filter(x=>x.date>=a&&x.date<=b);r.sessions=ss.length;r.sessMin=ss.reduce((x,y)=>x+(+y.min||0),0);
  r.reviews=(S.topics||[]).reduce((n,t)=>n+(t.history||[]).filter(x=>x.date>=a&&x.date<=b).length,0);
  return r;
}
/* m = lunes de la semana. Compara con la semana anterior en los mismos días. */
function weekBalance(m){
  const t=today(),end=addD(m,6),last=end<t?end:t,first=m<S.settings.start?S.settings.start:m;
  const ds=first<=last?range(first,last):[],pds=ds.map(d=>addD(d,-7)).filter(d=>d>=S.settings.start);
  const cur=weekCalc(ds),prev=pds.length?weekCalc(pds):null;
  const tk=S.tasks.filter(x=>x.due&&x.due>=m&&x.due<=end),nm=addD(m,7),ne=addD(m,13);
  const goals=(S.goals||[]).map(g=>({g,p:goalProgress(g)})),pr=(S.projects||[]).filter(p=>p.status==='active');
  const nextEv=eventsBetween(nm,ne,true);
  return{from:m,to:end,partial:last<end,cur,prev,
    tasks:{due:tk.length,done:tk.filter(x=>x.status==='done').length,overdue:S.tasks.filter(x=>x.due&&x.due<=end&&x.due<t&&x.status!=='done').length},
    goals:{late:goals.filter(x=>x.p.status==='late').map(x=>x.g),done:goals.filter(x=>x.p.done).length,total:goals.length},
    projects:pr.map(p=>({p,r:projectProgress(p)})),
    next:{from:nm,to:ne,events:nextEv,classes:range(nm,ne).reduce((n,d)=>n+classesOn(d).length,0),deliveries:S.tasks.filter(x=>x.status!=='done'&&x.due&&x.due>=nm&&x.due<=ne),
      reviews:(S.topics||[]).filter(x=>x.status==='active'&&x.next>=nm&&x.next<=ne).length},
    note:weekNoteOf(m)};
}
function balanceText(b){
  const f=x=>(Math.round(x*10)/10).toString().replace('.',','),c=b.cur,p=b.prev,L=[];
  const dl=(x,y,u)=>y==null?'':' ('+(x>y+1e-9?'+':x<y-1e-9?'−':'=')+(x===y?'':f(Math.abs(x-y))+u)+' vs semana anterior)';
  L.push('Balance semanal '+fmtDS(b.from)+' – '+fmtDS(b.to)+(b.partial?' (semana en curso, '+c.days+' días)':''));
  L.push('Horas de clase: '+f(c.cls)+' h'+(p?dl(c.cls,p.cls,' h'):''));
  L.push('Horas de estudio (asignaturas): '+f(c.study)+' h'+(p?dl(c.study,p.study,' h'):''));
  L.push('Horas de práctica y otros hábitos de tiempo: '+f(c.habH)+' h'+(p?dl(c.habH,p.habH,' h'):''));
  L.push('Sesiones registradas: '+c.sessions+' ('+f(c.sessMin/60)+' h)');
  L.push('Cumplimiento de hábitos: '+(c.pct==null?'sin datos suficientes':Math.round(c.pct*100)+' %'+(p&&p.pct!=null?dl(Math.round(c.pct*100),Math.round(p.pct*100),' puntos'):'')));
  if(c.sleep!=null)L.push('Sueño medio: '+f(c.sleep)+' h');
  if(c.mood!=null||c.energy!=null)L.push((c.mood!=null?'Ánimo medio: '+f(c.mood)+' de 5 ('+c.moodN+' días)':'')+(c.mood!=null&&c.energy!=null?' · ':'')+(c.energy!=null?'Energía media: '+f(c.energy)+' de 5 ('+c.energyN+' días)':''));
  if(c.att)L.push('Asistencia a clase: '+c.att.yes+' asistidas, '+c.att.no+' faltas'+(c.att.just?', '+c.att.just+' justificadas':''));
  L.push('Entregas de la semana: '+b.tasks.done+' de '+b.tasks.due+' hechas'+(b.tasks.overdue?'; '+b.tasks.overdue+' atrasadas':''));
  if(c.reviews)L.push('Repasos hechos: '+c.reviews);
  if(b.goals.late.length)L.push('Objetivos vencidos sin cumplir: '+b.goals.late.map(g=>g.title).join(', '));
  b.projects.forEach(x=>{if(x.r.pct!=null)L.push('Proyecto «'+x.p.name+'»: '+Math.round(x.r.pct*100)+' %'+(x.r.daysLeft!=null?' · '+(x.r.daysLeft>=0?x.r.daysLeft+' días para la entrega':'entrega vencida'):''))});
  L.push('Próxima semana: '+b.next.classes+' clases, '+b.next.events.length+' eventos, '+b.next.deliveries.length+' entregas'+(b.next.reviews?', '+b.next.reviews+' repasos':''));
  if(b.note){if(b.note.well)L.push('Ha ido bien: '+b.note.well);if(b.note.improve)L.push('A mejorar: '+b.note.improve);if(b.note.focus)L.push('Foco próxima semana: '+b.note.focus)}
  return L.join('\n');
}

/* ---------- plantillas de tareas (checklists reutilizables) ---------- */
function taskFromTemplate(tp){return{subject:tp.subject||'',project:'',title:tp.name,assigned:today(),due:'',est:tp.est||1,done:0,priority:tp.priority||'mid',status:'todo',notes:'',sub:(tp.steps||[]).map(t=>({t,d:false}))}}
function templateFromTask(t){return{name:t.title||'',subject:t.subject||'',est:t.est||1,priority:t.priority||'mid',steps:(t.sub||[]).map(x=>x.t).filter(Boolean)}}

/* ---------- etiquetas (tareas y sesiones de estudio) ---------- */
const tagsOf=x=>Array.isArray(x&&x.tags)?x.tags.filter(t=>typeof t==='string'&&t.trim()):[];
const hasTag=(x,tag)=>!tag||tagsOf(x).some(t=>t.toLowerCase()===String(tag).toLowerCase());
function parseTags(s){const seen=new Set(),out=[];String(s||'').split(/[,;\n]/).forEach(p=>{const t=p.trim().replace(/^#+\s*/,'').replace(/\s+/g,' ').trim().slice(0,40);if(t&&!seen.has(t.toLowerCase())&&out.length<10){seen.add(t.toLowerCase());out.push(t)}});return out}
const tagged=()=>[...S.tasks,...(S.sessions||[])];
function allTags(){const m=new Map();for(const x of tagged())for(const t of tagsOf(x)){const k=t.toLowerCase(),o=m.get(k)||{tag:t,n:0};o.n++;m.set(k,o)}return[...m.values()].sort((a,b)=>b.n-a.n||a.tag.localeCompare(b.tag))}
function renameTag(old,nw){const n=parseTags(nw)[0];if(!n)return 0;let c=0;const lo=old.toLowerCase();for(const x of tagged()){const t=tagsOf(x);if(!t.some(y=>y.toLowerCase()===lo))continue;const r=[];for(const y of t){const z=y.toLowerCase()===lo?n:y;if(!r.some(q=>q.toLowerCase()===z.toLowerCase()))r.push(z)}x.tags=r;c++}save();return c}
function deleteTag(tag){let c=0;const lo=tag.toLowerCase();for(const x of tagged()){const t=tagsOf(x);if(t.some(y=>y.toLowerCase()===lo)){x.tags=t.filter(y=>y.toLowerCase()!==lo);c++}}save();return c}

/* ---------- estadísticas comparativas: dos periodos ---------- */
const lastOfMonth=ym=>{const[y,m]=ym.split('-').map(Number);return ym+'-'+pad(new Date(y,m,0).getDate())};
const prevMonth=ym=>{const[y,m]=ym.split('-').map(Number);const d=new Date(y,m-2,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
function cmpPreset(key){
  const t=today();
  if(key==='sem'){const m=monday(t);return{A:{from:m,to:addD(m,6)},B:{from:addD(m,-7),to:addD(m,-1)}}}
  if(key==='30')return{A:{from:addD(t,-29),to:t},B:{from:addD(t,-59),to:addD(t,-30)}};
  if(key==='custom'){const a=UI.cmpA||t.slice(0,7),b=UI.cmpB||prevMonth(a);return{A:{from:a+'-01',to:lastOfMonth(a)},B:{from:b+'-01',to:lastOfMonth(b)}}}
  const ym=t.slice(0,7),pm=prevMonth(ym);return{A:{from:ym+'-01',to:lastOfMonth(ym)},B:{from:pm+'-01',to:lastOfMonth(pm)}};
}
function taskStatsIn(from,to){const l=S.tasks.filter(x=>x.due&&x.due>=from&&x.due<=to);return{due:l.length,done:l.filter(x=>x.status==='done').length}}
/* same=true: si A está a medias (mes o semana en curso), B se acorta a los mismos días para comparar en igualdad */
function comparePeriods(A,B,same){
  const t=today(),clamp=(f,to)=>{const a=f<S.settings.start?S.settings.start:f,b=to<t?to:t;return a<=b?range(a,b):[]};
  const da=clamp(A.from,A.to);let db=clamp(B.from,B.to);const partial=A.to>t;
  if(same&&partial&&da.length&&db.length>da.length)db=db.slice(0,da.length);
  const out={A,B,da,db,partial,same:!!(same&&partial),a:weekCalc(da),b:db.length?weekCalc(db):null};
  const span=d=>d.length?[d[0],d[d.length-1]]:null,sa=span(da),sb=span(db);
  out.tasksA=sa?taskStatsIn(sa[0],sa[1]):null;out.tasksB=sb?taskStatsIn(sb[0],sb[1]):null;
  out.habits=[];out.subjects=[];
  if(sa&&sb){
    for(const h of S.habits.filter(x=>x.active!==false)){const pa=ratio(evalHabit(h,sa[0],sa[1])),pb=ratio(evalHabit(h,sb[0],sb[1]));if(pa!=null&&pb!=null)out.habits.push({h,a:pa,b:pb,d:pa-pb})}
    for(const s of S.subjects){const ha=subjManual(s,sa[0],sa[1]),hb=subjManual(s,sb[0],sb[1]);if(ha>0||hb>0)out.subjects.push({s,a:ha,b:hb,d:ha-hb})}
  }
  return out;
}

/* ---------- sugerencias locales (reglas configurables; todo se calcula con tus datos, sin enviar nada) ---------- */
const SUG_RULES=[['exam','Exámenes que se acercan'],['due','Entregas que se acercan'],['late','Tareas atrasadas'],['rev','Repasos pendientes'],['piece','Piezas sin practicar'],['goal','Objetivos vencidos'],['low','Hábitos de la semana por debajo de tu mínimo']];
const sugCfg=()=>{const c=S.settings.sug||{};return{off:c.off||{},dueDays:+c.dueDays>0?+c.dueDays:3,pieceDays:+c.pieceDays>0?+c.pieceDays:5,lowPct:+c.lowPct>0?+c.lowPct:60}};
function suggestions(date){
  const cfg=sugCfg(),on=k=>!cfg.off[k],out=[],snooze=S.settings.sugSnooze||{};
  const add=(id,rule,level,icon,text,go)=>{if((snooze[id]||'')>date)return;out.push({id,rule,level,icon,text,go})};
  if(on('exam'))for(const x of examsUpcoming(date,14)){const weak=x.topics.length-x.ready;if(x.topics.length&&!weak)continue;
    add('exam:'+x.e.id+':'+x.date,'exam',x.daysLeft<=3?'bad':'mid','📝','«'+x.e.title+'» '+(x.daysLeft===0?'es hoy':x.daysLeft===1?'es mañana':'en '+x.daysLeft+' días')+(x.topics.length?' · '+weak+' de '+x.topics.length+' temas por reforzar':' · aún sin temas de repaso'),{tab:'estudio',est:'examenes'})}
  if(on('due'))for(const x of S.tasks){if(x.status==='done'||!x.due||x.due<date||x.due>addD(date,cfg.dueDays))continue;const n=daysBetween(date,x.due),p=taskPending(x);
    add('due:'+x.id,'due',n<=1?'bad':'mid','✅','«'+x.title+'» vence '+(n===0?'hoy':n===1?'mañana':'en '+n+' días')+(p>0?' · quedan '+(Math.round(p*10)/10).toString().replace('.',',')+' h':''),{tab:'tareas'})}
  if(on('late')){const n=S.tasks.filter(x=>x.status!=='done'&&x.due&&x.due<date).length;if(n)add('late','late','bad','⏰',n+(n===1?' tarea atrasada':' tareas atrasadas'),{tab:'tareas'})}
  if(on('rev')){const n=topicsDue(date).length;if(n)add('rev','rev','mid','🔁',n+(n===1?' repaso pendiente':' repasos pendientes'),{tab:'estudio',est:'temas'})}
  if(on('piece'))for(const p of(S.pieces||[])){if(p.status==='done')continue;const r=pieceStats(p);if(r.daysSince==null||r.daysSince<cfg.pieceDays)continue;
    add('piece:'+p.id,'piece',p.due&&daysBetween(date,p.due)>=0&&daysBetween(date,p.due)<=30?'bad':'mid','🎼','Llevas '+r.daysSince+' días sin practicar «'+p.title+'»'+(p.due&&daysBetween(date,p.due)>=0?' (actuación en '+daysBetween(date,p.due)+' días)':''),{tab:'estudio',est:'musica'})}
  if(on('goal'))for(const g of(S.goals||[])){if(goalProgress(g).status==='late')add('goal:'+g.id,'goal','bad','🎯','Objetivo vencido: «'+g.title+'»',{tab:'proyectos'})}
  if(on('low')){const m=monday(date),ds=m<S.settings.start?[]:range(m,date);if(ds.length>=3){const c=weekCalc(ds);if(c.ev>=5&&c.pct!=null&&c.pct*100<cfg.lowPct)add('low','low','mid','📉','Esta semana vas al '+Math.round(c.pct*100)+' % en hábitos (tu mínimo es '+cfg.lowPct+' %)',{tab:'informe',mode:'sem'})}}
  return out.sort((a,b)=>(a.level==='bad'?0:1)-(b.level==='bad'?0:1));
}

/* ---------- pasos → minutos de ejercicio ----------
   Referencia: caminar a ≥100 pasos/min equivale a intensidad moderada (≈3 MET) (Tudor-Locke y cols., Br J Sports Med 2018).
   Solo cuentan los pasos por encima de una base diaria (los de la vida cotidiana), porque el día a día no se camina a paso ligero. */
const fmtMiles=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
function stepsCfg(){
  const c=S.settings.steps||{},qty=S.habits.filter(h=>h.type==='qty'&&h.active!==false);
  const steps=c.steps!==undefined?c.steps:(qty.find(h=>String(h.unit).toLowerCase()==='pasos')||{}).id||'';
  const ex=c.ex!==undefined?c.ex:(qty.find(h=>/^ejercicio/i.test(h.name)&&(h.unit==='min'||h.unit==='h'))||{}).id||'';
  return{steps,ex,perMin:+c.perMin>0?+c.perMin:100,base:c.base!==undefined&&+c.base>=0?+c.base:5000,off:!!c.off};
}
const stepsToMin=(n,cfg)=>{cfg=cfg||stepsCfg();return Math.max(0,(+n||0)-cfg.base)/cfg.perMin};
/* minutos de ejercicio que aportan los pasos de ese día al hábito de ejercicio (en la unidad del hábito); null si no aplica */
function stepMin(id,date){
  const cfg=stepsCfg();if(cfg.off||!cfg.steps||!cfg.ex||id!==cfg.ex||cfg.steps===cfg.ex)return null;
  const hb=hab(id);if(!hb||(hb.unit!=='min'&&hb.unit!=='h'))return null;
  const st=raw(cfg.steps,date);if(!num(st))return null;const m=stepsToMin(st,cfg);return m>0?m*(hb.unit==='h'?1/60:1):null;
}


/* ---------- importar pasos desde texto (portapapeles, Atajos de iOS, Salud) ---------- */
function parseStepsNumber(s){
  let t=String(s).replace(/[\s\u00a0\u202f]/g,'');if(!/^\d[\d.,]*$/.test(t))return null;
  const dots=(t.match(/\./g)||[]).length,commas=(t.match(/,/g)||[]).length;
  if(dots&&commas){t=t.lastIndexOf(',')>t.lastIndexOf('.')?t.replace(/\./g,'').replace(',','.'):t.replace(/,/g,'')}
  else if(dots>1)t=t.replace(/\./g,'');else if(commas>1)t=t.replace(/,/g,'');
  else if(dots===1&&/\.\d{3}$/.test(t))t=t.replace('.','');else if(commas===1)t=/,\d{3}$/.test(t)?t.replace(',',''):t.replace(',','.');
  const n=Math.round(parseFloat(t));return isFinite(n)&&n>=0&&n<=200000?n:null;
}
/* Cada línea: «12/11/2026: 8.423», «2026-11-12 8423» o solo «8423» (sin fecha → se elige el día al importar). */
function parseSteps(text){
  const rows=[],bad=[];
  String(text||'').split(/[\n;]+/).map(x=>x.trim()).filter(Boolean).forEach(line=>{
    let date=null,rest=line,m=/(\d{4})-(\d{2})-(\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2})?)?/.exec(line);
    if(m){date=m[1]+'-'+m[2]+'-'+m[3];rest=line.replace(m[0],' ')}
    else if((m=/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/.exec(line))){date=m[3]+'-'+pad(+m[2])+'-'+pad(+m[1]);rest=line.replace(m[0],' ')}
    if(date&&isNaN(Date.parse(date+'T12:00:00'))){bad.push(line);return}
    const nums=(rest.match(/\d[\d.,\s\u00a0\u202f]*\d|\d/g)||[]).map(x=>parseStepsNumber(x)).filter(x=>x!==null);
    if(!nums.length){bad.push(line);return}
    rows.push({date,steps:nums[nums.length-1]});
  });
  return{rows,bad};
}


/* ---------- importar eventos del Calendario del iPhone pegando texto (Atajos) ----------
   Una línea por evento: «2026-11-12 18:00 | Título | Lugar» o «12/11/2026 18:00 | Título». Hora 00:00 = todo el día. */
function parseCalText(text){
  const rows=[],bad=[];let over=0;
  String(text||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).forEach(line=>{
    const parts=line.split(/\s*[|\t]\s*/),head=(parts[0]||'').trim(),title=(parts[1]||'').trim();
    let date=null,time='',m=/^(\d{4})-(\d{2})-(\d{2})(?:[T ]+(\d{1,2})[:.](\d{2})(?::\d{2})?)?$/.exec(head);
    if(m){date=m[1]+'-'+m[2]+'-'+m[3];if(m[4]!==undefined)time=pad(+m[4])+':'+m[5]}
    else if((m=/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[T ,]+(\d{1,2})[:.](\d{2})(?::\d{2})?)?$/.exec(head))){date=m[3]+'-'+pad(+m[2])+'-'+pad(+m[1]);if(m[4]!==undefined)time=pad(+m[4])+':'+m[5]}
    if(!date||isNaN(Date.parse(date+'T12:00:00'))||!title||(time&&(+time.slice(0,2)>23||+time.slice(3)>59))){bad.push(line);return}
    if(time==='00:00')time='';
    if(rows.length>=400){over++;return}
    rows.push({date,time,title:title.slice(0,120),notes:(parts[2]||'').trim()?'Lugar: '+parts.slice(2).join(' | ').trim().slice(0,200):''});
  });
  return{rows,bad,over};
}
const calKey=(d,t,title)=>d+'|'+(t||'')+'|'+String(title).trim().toLowerCase();
/* ¿ya existe en la app? (un evento, una ocurrencia de uno que se repite, una clase del horario o una entrega exportada) */
function calKnown(r){
  const tt=r.title.trim().toLowerCase();
  if(S.events.some(e=>occursOn(e,r.date)&&String(e.title).trim().toLowerCase()===tt&&(e.time||'')===(r.time||'')))return'evento';
  if(r.time&&classesOn(r.date).some(c=>{const sj=subj(c.subject);return sj&&String(sj.name).trim().toLowerCase()===tt&&c.start===r.time}))return'clase';
  if(!r.time&&tt.startsWith('entrega:')&&S.tasks.some(t=>t.due===r.date&&tt.startsWith(('entrega: '+t.title).trim().toLowerCase())))return'entrega';
  return null;
}

/* ---------- caché de cálculos mientras se pinta una pantalla ----------
   Pintar el Dashboard repite miles de veces los mismos cálculos (clases de un día, cumplimiento de un hábito…).
   Dentro de withCalcCache() esas funciones guardan su resultado; al terminar se descarta todo, así que nunca se
   usa un resultado antiguo después de cambiar los datos. Fuera de una pantalla, todo se calcula como siempre. */
let CALC_ON=false;const CALC=new Map();
function calcKey(a){let k='';for(let i=0;i<a.length;i++){const x=a[i];k+=(i?'\u0001':'')+(x&&typeof x==='object'?(x.id!==undefined?'#'+x.id:JSON.stringify(x)):x)}return k}
function calcMemo(name){
  const f=eval(name);if(typeof f!=='function')return;
  const g=function(...a){if(!CALC_ON)return f.apply(this,a);const k=name+'\u0002'+calcKey(a);if(CALC.has(k))return CALC.get(k);const r=f.apply(this,a);CALC.set(k,r);return r};
  g.raw=f;return g;
}
function withCalcCache(fn){if(CALC_ON)return fn();CALC_ON=true;CALC.clear();try{return fn()}finally{CALC_ON=false;CALC.clear()}}
classesOn=calcMemo('classesOn');evalHabit=calcMemo('evalHabit');score=calcMemo('score');rawTotal=calcMemo('rawTotal');sessSum=calcMemo('sessSum');
stepMin=calcMemo('stepMin');stepsCfg=calcMemo('stepsCfg');dayClassHours=calcMemo('dayClassHours');dayStudy=calcMemo('dayStudy');
subjManual=calcMemo('subjManual');attStats=calcMemo('attStats');sleepHours=calcMemo('sleepHours');
const cachedFn=f=>function(...a){return withCalcCache(()=>f.apply(this,a))};
weekBalance=cachedFn(weekBalance);comparePeriods=cachedFn(comparePeriods);suggestions=cachedFn(suggestions);weekCalc=cachedFn(weekCalc);

/* ---------- pausas de varios días ----------
   Durante una pausa, los días SIN registrar de los hábitos afectados no cuentan ni como fallo ni rompen la racha
   (igual que «Descanso»). Si apuntas algo en un día de pausa, ese día cuenta con normalidad. */
const pausesOn=date=>(S.pauses||[]).filter(p=>p&&p.from&&p.to&&date>=p.from&&date<=p.to);
const pausedOn=(h,date)=>(S.pauses||[]).some(p=>p&&p.from&&p.to&&date>=p.from&&date<=p.to&&(!p.cat||p.cat===h.cat));

/* ---------- plan de práctica del día (local, sin enviar nada) ----------
   Reparte los minutos disponibles entre las piezas que estás trabajando. Más peso a: actuación cercana, muchos días sin
   practicar (o nunca practicada), piezas en fase de aprendizaje y tempo lejos del objetivo. Bloques de 5 min, mínimo 10 por pieza. */
function pieceWeight(p,date){
  const r=pieceStats(p),why=[];let w=1;
  if(r.daysLeft!=null&&r.daysLeft>=0){const b=r.daysLeft<=14?3:r.daysLeft<=30?2:r.daysLeft<=60?1:0;if(b){w+=b;why.push('actuación en '+r.daysLeft+(r.daysLeft===1?' día':' días'))}}
  if(r.daysSince==null){w+=3;why.push('aún sin practicar')}else{w+=Math.min(r.daysSince,14)/3;if(r.daysSince>=3)why.push(r.daysSince+' días sin practicar')}
  w*=({learning:1.3,polishing:1,ready:.6})[p.status]||1;
  if(r.tempoPct!=null){const gap=Math.max(0,1-Math.min(r.tempoPct,1));w+=gap*2;if(gap>=.1)why.push('tempo al '+Math.round(r.tempoPct*100)+' %')}
  if(p.status==='ready'&&!why.length)why.push('mantenimiento');
  return{w:Math.round(w*1000)/1000,why};
}
function practicePlan(total,date){
  const t=Math.max(5,Math.round((+total||0)/5)*5),ps=(S.pieces||[]).filter(p=>p.status!=='done').map(p=>{const k=pieceWeight(p,date);return{piece:p,w:k.w,why:k.why}}).sort((a,b)=>b.w-a.w||String(a.piece.title).localeCompare(String(b.piece.title)));
  if(!ps.length)return{total:t,items:[],pieces:0};
  const n=Math.max(1,Math.min(4,Math.floor(t/10),ps.length)),top=ps.slice(0,n),units=t/5,base=n*2<=units?2:Math.floor(units/n),rest=units-base*n,sw=top.reduce((a,x)=>a+x.w,0);
  const raw=top.map(x=>x.w/sw*rest),fl=raw.map(Math.floor);let left=rest-fl.reduce((a,b)=>a+b,0);
  raw.map((r,i)=>[r-fl[i],i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).slice(0,left).forEach(([,i])=>fl[i]++);
  return{total:t,pieces:ps.length,items:top.map((x,i)=>({piece:x.piece,min:(base+fl[i])*5,why:x.why,weight:x.w}))};
}

/* ---------- modo examen: preparar los temas de un examen del calendario ---------- */
const examTopics=ex=>S.topics.filter(t=>t.status==='active'&&(t.examId===ex.id||(ex.subject&&t.subject===ex.subject)));
function examDateOfTopic(t){if(!t||!t.examId)return null;const e=S.events.find(x=>x.id===t.examId);return e?e.date:null}
/* exámenes (eventos de tipo «Examen») de los próximos días, con el estado de preparación de sus temas (preparado = 3 o más repasos seguidos bien) */
function examsUpcoming(date,days){
  return eventsBetween(date,addD(date,days||90),true).filter(o=>o.e.type==='exam').map(o=>{const topics=examTopics(o.e),ready=topics.filter(t=>(t.step||0)>=3).length;
    return{e:o.e,date:o.date,daysLeft:daysBetween(date,o.date),topics,ready,pct:topics.length?ready/topics.length:null,before:topics.filter(t=>t.next&&t.next<o.date).length}});
}
/* enlaza los temas con el examen y adelanta al día anterior los repasos que caían después (nunca toca los que ya vencen antes) */
function adjustTopicsToExam(ex,date){
  const last=addD(ex.date||ex.e&&ex.e.date,-1);let n=0;const e=ex.e||ex,d=ex.date||e.date;
  for(const t of examTopics(e)){t.examId=e.id;if(t.next&&t.next>=d&&last>=date){t.next=last;n++}t.mod=nowISO()}
  save();return n;
}

/* ---------- check-in de ánimo y energía (1 a 5, con nota opcional; solo descriptivo) ---------- */
const MOOD_FACES=['😞','🙁','😐','🙂','😄'],MOOD_NAMES=['muy bajo','bajo','normal','bueno','muy bueno'],ENERGY_ICONS=['😴','🥱','😌','💪','⚡'],ENERGY_NAMES=['muy baja','baja','normal','alta','muy alta'];
const moodOf=date=>(S.mood||{})[date]||null;
/* k: 'm' ánimo · 'e' energía · 'n' nota. Pulsar otra vez el mismo valor lo quita; un día sin nada se elimina. */
function setMood(date,k,v){
  S.mood=S.mood||{};const o=S.mood[date]||(S.mood[date]={m:null,e:null,n:''});
  if(k==='n')o.n=String(v||'').slice(0,200);else o[k]=o[k]===+v?null:Math.max(1,Math.min(5,Math.round(+v)));
  if(!o.m&&!o.e&&!o.n)delete S.mood[date];else o.mod=nowISO();
  save();
}

/* ---------- versión mínima de un hábito: en un día de poca energía (check-in con energía 1 o 2) basta una cantidad menor ---------- */
const lowEnergy=date=>{const o=(S.mood||{})[date];return !!o&&Number.isInteger(o.e)&&o.e<=2};
const lowHabits=()=>S.habits.filter(h=>h.active!==false&&h.type==='qty'&&h.sense!=='max'&&num(h.lowv)&&h.lowv>0&&h.lowv<h.od&&(h.mode==='daily'||h.mode==='freqWeek'||h.mode==='freqMonth'));
