'use strict';
const {loadApp,sleep}=require('./helpers/app');
module.exports={name:'Rendimiento: la caché de cálculos da exactamente los mismos resultados',run:async({ok})=>{
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const S=()=>HT.S;S().settings.todayOverride='2027-12-31';
  /* ---------- 15 meses de datos intensivos ---------- */
  const days=[];for(let d='2026-10-14';d<='2027-12-31';d=HT.addD(d,1))days.push(d);S().logs={};
  days.forEach((d,i)=>{const L={};S().habits.forEach((h,j)=>{if((i+j)%7===0)return;L[h.id]=h.type==='yn'?((i+j)%5?'yes':((i+j)%11?'no':'rest')):h.type==='qty'?20+((i*3+j)%60):'07:'+String(10+(i%40)).padStart(2,'0')});
    S().subjects.slice(0,6).forEach((s,j)=>{if((i+j)%3===0)L[s.id]=[0.5,1,1.5,2][(i+j)%4]});S().classes.slice(0,8).forEach((c,j)=>{if((i+j)%4===1)L['a:'+c.id]=['yes','no','just','cancel'][(i+j)%4]});if(i%13===5)L._s='rest';S().logs[d]=L});
  for(let i=0;i<150;i++)S().sessions.push({id:'x'+i,date:days[(i*7)%days.length],ref:i%2?S().subjects[i%6].id:S().habits.find(h=>h.type==='qty'&&h.unit==='min').id,min:20+i%50,activity:'Estudio',goal:'',notes:''});
  S().holidays=[{id:'f1',label:'Fest',from:'2026-12-24',to:'2027-01-06',center:''}];HT.save();
  /* ---------- utilidades de fechas ---------- */
  const fd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const refAdd=(s,n)=>{const[y,m,d]=s.split('-').map(Number);const dt=new Date(y,m-1,d);dt.setDate(dt.getDate()+n);return fd(dt)};
  const refWd=s=>{const[y,m,d]=s.split('-').map(Number);const g=new Date(y,m-1,d).getDay();return g===0?7:g};
  let seed=11;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n};let bad=0,badW=0;
  const special=['2026-03-29','2026-10-25','2027-03-28','2027-10-31','2028-02-29','2028-03-01','2026-12-31','2027-01-01','2024-02-28','2100-02-28','2026-01-31'];
  for(const s of special)for(const n of [-400,-31,-7,-1,0,1,2,7,28,29,30,31,365,366,1000])if(HT.addD(s,n)!==refAdd(s,n))bad++;
  for(let i=0;i<4000;i++){const y=2020+rnd(15),m=1+rnd(12),d=1+rnd(28),s=y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'),n=rnd(2000)-1000;if(HT.addD(s,n)!==refAdd(s,n))bad++;if(w.eval('wd')(s)!==refWd(s))badW++}
  ok(bad===0,'addD da lo mismo que la suma de días con Date local en 4.000 casos al azar y en fechas especiales (cambios de hora, bisiestos, fin de año): '+bad+' diferencias');
  ok(badW===0,'el día de la semana coincide en 4.000 fechas ('+badW+' diferencias)');
  ok(HT.addD('2026-01-31',1)==='2026-02-01'&&HT.addD('2026-03-01',-1)==='2026-02-28'&&HT.addD('2028-02-28',1)==='2028-02-29'&&HT.addD('2026-12-31',1)==='2027-01-01','casos conocidos');
  ok(HT.addD('2026-10-25',0)==='2026-10-25'&&HT.addD('2026-10-24',1)==='2026-10-25'&&HT.addD('2026-10-25',1)==='2026-10-26'&&HT.addD('2026-03-28',2)==='2026-03-30','no se pierden ni se duplican días en el cambio de hora');
  /* ---------- cálculos con y sin caché ---------- */
  const withC=f=>HT.withCalcCache(f);let diffs=[];
  const ranges=[];for(let i=0;i<120;i++){const a0=days[rnd(days.length)],b0=HT.addD(a0,rnd(120));ranges.push([a0,b0])}ranges.push(['2026-10-01','2027-12-31'],['2027-12-31','2026-10-14'],['2028-01-01','2028-02-01'],['2026-10-14','2026-10-14']);
  for(const h of S().habits){for(const [f,t] of ranges){const d1=JSON.stringify(HT.evalHabit?HT.evalHabit.raw?HT.evalHabit.raw(h,f,t):HT.evalHabit(h,f,t):0),d2=JSON.stringify(withC(()=>HT.evalHabit(h,f,t)));if(d1!==d2)diffs.push(h.name+' '+f+'→'+t+' '+d1+' vs '+d2)}}
  ok(diffs.length===0,'evalHabit con caché = sin caché en '+S().habits.length+' hábitos × '+ranges.length+' tramos'+(diffs.length?' → '+diffs.slice(0,3).join(' | '):''));
  const modes=[...new Set(S().habits.map(h=>h.mode))];ok(modes.length>=2,'se probaron varios modos de hábito ('+modes.join(', ')+')');
  let dd=0;for(const d of days.filter((_,i)=>i%9===0)){const raw={cls:HT.dayClassHours.raw?HT.dayClassHours.raw(d):0,st:HT.dayStudy.raw?HT.dayStudy.raw(d):0},c=withC(()=>({cls:HT.dayClassHours(d),st:HT.dayStudy(d)}));if(Math.abs(raw.cls-c.cls)>1e-9||Math.abs(raw.st-c.st)>1e-9)dd++}
  ok(dd===0,'horas de clase y de estudio por día: iguales con y sin caché');
  const a1=HT.weekBalance('2027-12-27'),a2=withC(()=>HT.weekBalance('2027-12-27'));ok(JSON.stringify(a1.cur)===JSON.stringify(a2.cur)&&JSON.stringify(a1.next.classes)===JSON.stringify(a2.next.classes),'balance semanal igual dentro y fuera de otra caché (anidar no rompe nada)');
  /* ---------- pantallas: mismo texto con y sin caché ---------- */
  const T=()=>doc.getElementById('app').textContent,screens=[['dash',null],['asig',null],['hoy',null],['informe','mes'],['informe','sem'],['informe','cmp'],['estudio','ses'],['tareas',null]];
  const real=w.eval('withCalcCache');let sd=[];
  for(const [t,m] of screens){HT.UI.tab=t;if(t==='informe')HT.UI.repMode=m;if(t==='estudio')HT.UI.estTab=m;HT.UI.date='2027-12-31';
    w.eval('withCalcCache=fn=>fn()');HT.render();const plain=T();w.eval('withCalcCache='+real.toString());HT.render();const cached=T();if(plain!==cached)sd.push(t+(m?':'+m:''))}
  ok(sd.length===0,'las pantallas muestran exactamente lo mismo con y sin caché ('+screens.length+' pantallas)'+(sd.length?' → '+sd.join(','):''));
  /* ---------- higiene de la caché ---------- */
  HT.UI.tab='dash';HT.render();ok(w.eval('CALC.size')===0&&w.eval('CALC_ON')===false,'tras pintar una pantalla la caché queda vacía y apagada');
  const h0=S().habits.find(h=>h.mode==='daily'&&h.type==='yn'),d0='2027-12-20';const before=HT.score(h0,d0);HT.setLog(d0,h0.id,before===1?'no':'yes');ok(HT.score(h0,d0)!==before,'fuera de una pantalla, un cambio se ve al momento (nada de resultados antiguos)');
  HT.UI.tab='dash';HT.render();const ix1=T();HT.setLog(d0,h0.id,before===1?'yes':'no');HT.render();ok(w.eval('CALC.size')===0,'cambiar un dato y volver a pintar usa datos nuevos y no deja restos');
  let threw=false;try{HT.withCalcCache(()=>{throw new Error('x')})}catch(e){threw=true}ok(threw&&w.eval('CALC_ON')===false&&w.eval('CALC.size')===0,'si un cálculo falla, la caché se apaga igualmente');
  let nested=0;HT.withCalcCache(()=>{HT.withCalcCache(()=>{nested+=w.eval('CALC_ON')?1:0});nested+=w.eval('CALC_ON')?1:0});ok(nested===2&&w.eval('CALC_ON')===false,'anidar no apaga la caché de fuera');
  /* ---------- tiempos (margen muy amplio, solo para detectar regresiones graves) ---------- */
  const ms=f=>{const t0=w.performance.now();f();return w.performance.now()-t0};
  HT.UI.tab='dash';HT.render();const tdash=Math.min(ms(()=>HT.render()),ms(()=>HT.render()));ok(tdash<1500,'Dashboard con 15 meses de datos: '+Math.round(tdash)+' ms (límite de la prueba 1.500 ms; antes de optimizar tardaba unos 870 ms en el mismo equipo)');
  ok(a.errors.length===0,'sin errores de JavaScript');a.close();
}};
