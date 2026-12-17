'use strict';
/* =====================================================================
   FUNCIONES AÑADIDAS: calendario, eventos, diario, informe,
   festivos, bloques fijos, apariencia, seguridad y primer uso.
   ===================================================================== */
const evIcon=t=>({exam:'📝',concert:'🎵',other:'📌'})[t]||'📌';
const daysLeft=d=>Math.round((pd(d)-pd(today()))/864e5);
const leftTxt=n=>n<0?'hace '+(-n)+' d':n===0?'hoy':n===1?'mañana':'en '+n+' días';
function itemsOn(date){
  const it=[];
  eventsOn(date).forEach(e=>it.push({e,txt:evIconOf(e)+' '+(e.time?e.time+' ':'')+e.title+(e.rep&&REP_FREQ[e.rep.freq]?' 🔁':''),cls:'ev'}));
  S.tasks.filter(t=>t.status!=='done'&&t.due===date).forEach(t=>it.push({t,txt:'✅ '+t.title,cls:'tk'}));
  return it;
}
function upcoming(n){
  const t=today(),r=[];
  eventsBetween(t,addD(t,365)).forEach(o=>r.push({d:o.date,txt:evIconOf(o.e)+' '+o.e.title+(o.e.time?' ('+o.e.time+')':''),e:o.e}));
  S.tasks.filter(x=>x.status!=='done'&&x.due&&x.due>=t).forEach(x=>r.push({d:x.due,txt:'✅ Entrega: '+x.title,t:x}));
  return r.sort((a,b)=>a.d.localeCompare(b.d)).slice(0,n);
}
function editEvent(e,occ){
  const isNew=!e.id,r=e.rep||{};
  const v0=Object.assign({},e,{repFreq:REP_FREQ[r.freq]?r.freq:'none',repEvery:r.every||1,repEnd:r.until?'until':r.count?'count':'never',repUntil:r.until||'',repCount:r.count||null,type:evTypeOf(e.type).id,newType:'',newIcon:'📌'});
  form(isNew?'Nuevo evento':'Editar evento',[
    {k:'title',label:'Título'},{k:'type',label:'Tipo',t:'select',opts:(S.evTypes||[]).map(t=>[t.id,t.icon+' '+t.name])},
    {k:'newType',label:'¿Otro tipo? Escribe su nombre para crearlo',hint:'Se guarda solo y queda disponible para los próximos eventos.'},{k:'newIcon',label:'Icono del tipo nuevo',t:'select',opts:EV_ICONS.map(x=>[x,x]),hint:'Solo se usa si escribes un nombre arriba.'},
    {k:'date',label:'Fecha',t:'date'},{k:'time',label:'Hora (opcional)',t:'time'},
    {k:'repFreq',label:'Repetir',t:'select',opts:[['none','No se repite'],['daily','Cada día'],['weekly','Cada semana'],['monthly','Cada mes'],['yearly','Cada año']]},
    {k:'repEvery',label:'Cada cuántos (1 = siempre)',t:'number',show:v=>v.repFreq!=='none'},
    {k:'repEnd',label:'Termina',t:'select',opts:[['never','Nunca'],['until','En una fecha'],['count','Tras un número de veces']],show:v=>v.repFreq!=='none'},
    {k:'repUntil',label:'Última fecha',t:'date',show:v=>v.repFreq!=='none'&&v.repEnd==='until'},
    {k:'repCount',label:'Número de veces',t:'number',show:v=>v.repFreq!=='none'&&v.repEnd==='count'},
    {k:'subject',label:'Asignatura (opcional)',t:'select',opts:[['','—'],...S.subjects.map(s=>[s.id,s.name])]},{k:'notes',label:'Notas',t:'textarea'}],
    v0,v=>{if(!String(v.title||'').trim())return'Escribe un título';if(!v.date)return'Elige la fecha';
      let rep=null;if(v.repFreq!=='none'){rep={freq:v.repFreq,every:Math.max(1,Math.round(+v.repEvery||1))};
        if(v.repEnd==='until'){if(!v.repUntil||v.repUntil<v.date)return'La última fecha debe ser posterior al inicio';rep.until=v.repUntil}
        if(v.repEnd==='count'){if(!(+v.repCount>=1))return'Indica cuántas veces';rep.count=Math.round(+v.repCount)}}
      let type=v.type;const nn=String(v.newType||'').trim();
      if(nn){let t=S.evTypes.find(x=>String(x.name).toLowerCase()===nn.toLowerCase());if(!t){t={id:uid('ty'),name:nn.slice(0,40),icon:v.newIcon||'📌'};S.evTypes.push(t)}type=t.id}
      const o={title:v.title,type,date:v.date,time:v.time||'',subject:v.subject||'',notes:v.notes||'',mod:nowISO()};
      if(rep)o.rep=rep;
      if(isNew)S.events.push(Object.assign({id:uid('e')},o));else{const t=S.events.find(q=>q.id===e.id);Object.assign(t,o);if(!rep)delete t.rep}
      save();render()},
    isNew?null:()=>{S.events=S.events.filter(q=>q.id!==e.id);save();render()},
    (!isNew&&e.rep&&occ&&occ>e.date?[{label:'Quitar solo el '+fmtDS(occ),fn:()=>{const t=S.events.find(q=>q.id===e.id);t.skip=[...(t.skip||[]),occ];t.mod=nowISO();save();render()}}]:null));
}
function editHoliday(x){
  const isNew=!x.id;
  form(isNew?'Nuevo festivo / periodo sin clase':'Editar festivo / periodo sin clase',[
    {k:'label',label:'Nombre (festivo, vacaciones, huelga…)'},{k:'from',label:'Desde',t:'date'},{k:'to',label:'Hasta (vacío = un solo día)',t:'date'},
    {k:'center',label:'Afecta a',t:'select',opts:[['','Todos los centros'],...S.centers.map(c=>[c.id,c.name])]}],
    x,v=>{if(!v.from)return'Elige la fecha de inicio';if(v.to&&v.to<v.from)return'La fecha final es anterior a la inicial';
      if(isNew)S.holidays.push(Object.assign({id:uid('f')},v));else Object.assign(S.holidays.find(q=>q.id===x.id),v);save();render()},
    isNew?null:()=>{S.holidays=S.holidays.filter(q=>q.id!==x.id);save();render()});
}
function editBlock(b){
  const isNew=!b.id;
  form(isNew?'Nuevo bloque fijo':'Editar bloque fijo',[
    {k:'label',label:'Nombre (comida, transporte, trabajo…)'},{k:'start',label:'Inicio',t:'time'},{k:'end',label:'Fin',t:'time'},{k:'days',label:'Días (vacío = todos)',t:'days'}],
    b,v=>{if(tmin(v.start)==null||tmin(v.end)==null||tmin(v.end)<=tmin(v.start))return'Revisa las horas';
      if(isNew)S.blocks.push(Object.assign({id:uid('b')},v));else Object.assign(S.blocks.find(q=>q.id===b.id),v);save();render()},
    isNew?null:()=>{S.blocks=S.blocks.filter(q=>q.id!==b.id);save();render()});
}
function editOverride(c,date){
  const ex=overrideOf(c,date),base=ex||{cancel:false,start:c.start,end:c.end,room:c.room};
  form('Cambiar solo el '+DAYF[wd(date)-1].toLowerCase()+' '+fmtD(date),[
    {k:'cancel',label:'Ese día no hay clase',t:'check'},{k:'start',label:'Inicio',t:'time',show:v=>!v.cancel},{k:'end',label:'Fin',t:'time',show:v=>!v.cancel},{k:'room',label:'Aula / lugar',show:v=>!v.cancel}],
    base,v=>{if(!v.cancel&&(tmin(v.start)==null||tmin(v.end)==null||tmin(v.end)<=tmin(v.start)))return'Revisa las horas';
      if(ex)Object.assign(ex,{cancel:!!v.cancel,start:v.start,end:v.end,room:v.room});else S.overrides.push({id:uid('o'),cls:c.id,date,cancel:!!v.cancel,start:v.start,end:v.end,room:v.room});save();render()},
    ex?()=>{S.overrides=S.overrides.filter(o=>o.id!==ex.id);save();render()}:null);
}
function dayDialog(date){
  const cl=classesOn(date),hol=holidayOn(date),its=itemsOn(date);
  const body=h('div',{},
    hol?h('div',{class:'banner'},'🏖 '+hol.label+' (sin clases)'):null,
    h('h3',{},'Clases'),cl.length?cl.map(c=>{const s=subj(c.subject);return h('div',{class:'item'},h('span',{class:'chip',style:'background:'+colOf(center(s.center).color)[2]},c.start+'–'+c.end),h('span',{class:'name'},s.name),h('span',{class:'muted small'},c.room||''))}):h('p',{class:'muted'},'Sin clases.'),
    h('h3',{style:'margin-top:10px'},'Eventos y entregas'),its.length?its.map(i=>h('div',{class:'item'},h('span',{class:'name'},i.txt),i.e?h('button',{class:'btn sm',type:'button',onclick:function(){this.closest('dialog').close();editEvent(i.e,date)}},'Editar'):h('button',{class:'btn sm',type:'button',onclick:function(){this.closest('dialog').close();editTask(i.t)}},'Abrir'))):h('p',{class:'muted'},'Nada este día.'));
  dlg(DAYF[wd(date)-1]+' '+fmtD(date),body,()=>[
    h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close();editHoliday({label:'Festivo',from:date,to:'',center:''})}},'Marcar sin clases'),
    h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close();editEvent({title:'',type:'exam',date,time:'',subject:'',notes:''})}},'+ Evento'),
    h('button',{class:'btn pri',type:'button',onclick:function(){this.closest('dialog').close();UI.date=date;UI.tab='hoy';render()}},'Ir a este día')]);
}
function vCalBase(app){
  const t=today();if(!UI.cal)UI.cal=t.slice(0,7);
  const [y,m]=UI.cal.split('-').map(Number),first=y+'-'+pad(m)+'-01',start=monday(first),nd=dim(y,m);
  const go=n=>{const d=new Date(y,m-1+n,1);UI.cal=d.getFullYear()+'-'+pad(d.getMonth()+1);render()};
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},
    h('div',{class:'row'},h('button',{class:'btn','aria-label':'Mes anterior',onclick:()=>go(-1)},'‹'),h('b',{style:'min-width:150px;text-align:center;font-size:17px'},MONN[m-1]+' '+y),h('button',{class:'btn','aria-label':'Mes siguiente',onclick:()=>go(1)},'›'),h('button',{class:'btn',onclick:()=>{UI.cal=today().slice(0,7);render()}},'Hoy')),
    h('div',{class:'row'},h('button',{class:'btn pri',onclick:()=>editEvent({title:'',type:'exam',date:t,time:'',subject:'',notes:''})},'+ Evento'),h('button',{class:'btn',onclick:()=>editHoliday({label:'Festivo',from:t,to:'',center:''})},'+ Festivo / vacaciones')))));
  const grid=h('div',{class:'mg'});
  DAYN.forEach(n=>grid.append(h('div',{class:'mh'},n)));
  for(let i=0;i<42;i++){
    const d=addD(start,i),inm=d.slice(0,7)===UI.cal,hol=holidayOn(d),its=itemsOn(d),nc=classesOn(d).length;
    grid.append(h('div',{class:'mc'+(inm?'':' out')+(d===t?' today':'')+(hol?' hol':''),tabindex:'0',role:'button','aria-label':fmtD(d),onclick:()=>dayDialog(d),onkeydown:e=>{if(e.key==='Enter')dayDialog(d)}},
      h('div',{class:'dn'},+d.slice(8),nc&&inm?h('span',{class:'dot',title:nc+' clases'},nc):null),hol&&inm?h('div',{class:'hl'},hol.label):null,
      its.slice(0,3).map(x=>h('div',{class:'it '+x.cls},x.txt)),its.length>3?h('div',{class:'muted small'},'+'+(its.length-3)+' más'):null));
  }
  app.append(h('div',{class:'card calcard'},grid));
  const up=upcoming(10);
  app.append(h('div',{class:'card'},h('h3',{},'Próximos eventos y entregas'),up.length?up.map(u=>h('div',{class:'item',style:'cursor:pointer',onclick:()=>u.e?editEvent(u.e,u.d):editTask(u.t)},h('span',{class:'pill '+(daysLeft(u.d)<=2?'mid':'good')},leftTxt(daysLeft(u.d))),h('span',{class:'name'},u.txt),h('span',{class:'muted small'},fmtDS(u.d)))):h('p',{class:'muted'},'Nada próximo. Añade exámenes y conciertos con «+ Evento».')));
}
/* ---------- diario ---------- */
function diaryItems(){return[['','General'],...S.subjects.map(s=>['s:'+s.id,s.name]),...S.habits.filter(x=>x.type==='qty').map(x=>['h:'+x.id,x.name])]}
function diaryName(e){if(!e.item)return'General';const id=e.item.replace(/^[sh]:/,'');return(subj(id)||hab(id)||{name:'(borrado)'}).name}
function editDiary(e){
  const isNew=!e.id;
  form(isNew?'Nueva entrada del diario':'Editar entrada',[
    {k:'date',label:'Fecha',t:'date'},{k:'item',label:'Asignatura o actividad',t:'select',opts:diaryItems()},{k:'min',label:'Minutos dedicados (opcional)',t:'number'},{k:'text',label:'¿Qué trabajaste? (repertorio, tempo, pasajes, dudas…)',t:'textarea'}],
    e,v=>{if(!v.date)return'Elige la fecha';if(!String(v.text||'').trim()&&!has(v.min))return'Escribe algo o los minutos';
      if(isNew)S.diary.push(Object.assign({id:uid('d')},v));else Object.assign(S.diary.find(q=>q.id===e.id),v);save();render()},
    isNew?null:()=>{S.diary=S.diary.filter(q=>q.id!==e.id);save();render()});
}
function diaryLine(e){return h('div',{class:'item',style:'align-items:flex-start;cursor:pointer',onclick:()=>editDiary(e)},h('span',{class:'pill na'},fmtDS(e.date)),h('div',{class:'name'},h('b',{},diaryName(e)),has(e.min)?h('span',{class:'muted small'},' · '+hrs(+e.min)+' min'):null,h('div',{style:'font-weight:400;white-space:pre-wrap'},e.text||'')))}
function vDiario(app){
  const q=(UI.diaryQ||'').toLowerCase();
  const list=S.diary.filter(e=>!q||(e.text||'').toLowerCase().includes(q)||diaryName(e).toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date));
  const tot=list.reduce((a,e)=>a+(has(e.min)?+e.min:0),0);
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('div',{},h('h2',{style:'margin:0'},'Diario de estudio y práctica'),h('div',{class:'muted small'},list.length+' entradas · '+hrs(tot/60)+' h anotadas')),
    h('div',{class:'row'},h('input',{type:'search',placeholder:'Buscar en el diario…','aria-label':'Buscar en el diario',value:UI.diaryQ||'',onchange:e=>{UI.diaryQ=e.target.value;render()}}),h('button',{class:'btn pri',onclick:()=>editDiary({date:today(),item:'',min:null,text:''})},'+ Entrada')))));
  app.append(h('div',{class:'card'},list.length?list.map(diaryLine):h('p',{class:'muted'},'Aún no hay entradas. Anota qué trabajaste cada día (o registra una sesión en «Estudio»).')));
}
/* ---------- informe mensual ---------- */
function vInformeMes(app){
  const t=today();if(!UI.rep)UI.rep=t.slice(0,7);
  const [y,m]=UI.rep.split('-').map(Number);let a=y+'-'+pad(m)+'-01',b=y+'-'+pad(m)+'-'+pad(dim(y,m));if(a<S.settings.start)a=S.settings.start;if(b>t)b=t;
  app.append(h('div',{class:'card noprint'},h('div',{class:'row spread'},h('div',{class:'row'},h('b',{},'Mes del informe'),dateBtn(UI.rep,v=>{UI.rep=v;render()},{kind:'month',label:'Mes del informe',fmt:monthTxt})),
    h('button',{class:'btn pri',onclick:()=>window.print()},'🖨 Imprimir / guardar como PDF'))));
  if(a>b){app.append(h('div',{class:'card'},h('p',{class:'muted'},'Ese mes está fuera del periodo de seguimiento (empieza el '+fmtD(S.settings.start)+') o aún no ha llegado.')));return}
  const g=aggregate(a,b),gp=ratio(g),sl=sleepAvg(a,b),st=studyHours(a,b),at=attStats(a,b),meds=S.habits.filter(x=>x.role==='med'&&x.active);let mm=0,me=0;meds.forEach(x=>{const r=evalHabit(x,a,b);mm+=r.met;me+=r.ev});
  app.append(h('div',{class:'card'},h('h2',{style:'margin:0 0 4px'},'Informe de '+MONN[m-1]+' '+y),h('div',{class:'muted small'},fmtD(a)+' → '+fmtD(b))));
  app.append(h('div',{class:'grid g4',style:'margin-bottom:14px'},
    h('div',{class:'kpi '+pctCls(gp)},h('div',{class:'l'},'Cumplimiento'),h('div',{class:'v'},gp==null?'n/d':pct(gp)),h('div',{class:'small'},g.met+' de '+g.ev)),
    h('div',{class:'kpi'},h('div',{class:'l'},'Horas de estudio y clase'),h('div',{class:'v'},hrs(st)+' h')),
    h('div',{class:'kpi '+pctCls(at.rate)},h('div',{class:'l'},'Asistencia'),h('div',{class:'v'},at.rate==null?'n/d':pct(at.rate)),h('div',{class:'small'},at.yes+' de '+at.held+' clases')),
    h('div',{class:'kpi'},h('div',{class:'l'},'Sueño medio'),h('div',{class:'v'},sl.n>=S.settings.minData?hrs(sl.avg)+' h':'n/d')),
    h('div',{class:'kpi '+pctCls(me>=S.settings.minData?mm/me:null)},h('div',{class:'l'},'Medicación en franja'),h('div',{class:'v'},me>=S.settings.minData?pct(mm/me):'n/d'))));
  const catRows=S.cats.map(c=>{const r=aggregate(a,b,x=>x.cat===c.id),p=ratio(r);return{l:c.name,v:p,t:p==null?'n/d':pct(p),c:p==null?'var(--line)':p<S.settings.red?'#d9534f':p<S.settings.green?'#e0a800':'#2e9e4f',ev:r.ev}}).filter(r=>r.ev>0);
  const per=S.habits.filter(x=>counts(x)&&x.active).map(x=>{const r=evalHabit(x,a,b);return{x,r,p:ratio(r)}}).filter(o=>o.p!=null).sort((p,q)=>q.p-p.p);
  const li=o=>h('div',{class:'item'},h('span',{class:'name'},o.x.name),h('span',{class:'pill '+pctCls(o.p)},pct(o.p)),h('span',{class:'muted small'},o.r.met+'/'+o.r.ev));
  app.append(h('div',{class:'grid g2'},h('div',{class:'card'},h('h3',{},'Cumplimiento por categoría'),catRows.length?bars(catRows,{max:1}):h('p',{class:'muted'},'Sin datos suficientes.')),
    h('div',{class:'card'},h('h3',{},'Más y menos constantes'),per.slice(0,3).map(li),per.length>3?h('div',{class:'muted small',style:'margin:6px 0'},'…'):null,per.slice(-3).reverse().map(li),per.length?null:h('p',{class:'muted'},'n/d'))));
  const rows=S.subjects.map(s=>({s,tot:subjHours(s,a,b),cl:classHours(s,a,b),att:attStats(a,b,s.id)})).filter(o=>o.tot>0||o.att.held+o.att.cancel>0).sort((p,q)=>q.tot-p.tot);
  app.append(h('div',{class:'card scroll'},h('h3',{},'Asignaturas del mes'),rows.length?h('table',{},h('thead',{},h('tr',{},['Asignatura','Horas totales','De clase','Asistí','No asistí','Justif.','Sin clase','Asistencia'].map(x=>h('th',{},x)))),
    h('tbody',{},rows.map(o=>h('tr',{},h('td',{},h('b',{},o.s.name)),h('td',{},hrs(o.tot)),h('td',{},hrs(o.cl)),h('td',{},o.att.yes),h('td',{},o.att.no),h('td',{},o.att.just),h('td',{},o.att.cancel),h('td',{},o.att.rate==null?'—':pct(o.att.rate)))))):h('p',{class:'muted'},'Sin horas ni clases este mes.')));
  const ev=eventsBetween(a.slice(0,8)+'01',y+'-'+pad(m)+'-31').map(o=>Object.assign({},o.e,{date:o.date})),dn=S.tasks.filter(x=>x.due&&x.due.slice(0,7)===UI.rep);
  app.append(h('div',{class:'grid g2'},h('div',{class:'card'},h('h3',{},'Eventos del mes'),ev.length?ev.map(e=>h('div',{class:'item'},h('span',{class:'name'},evIconOf(e)+' '+e.title),h('span',{class:'muted small'},fmtDS(e.date)))):h('p',{class:'muted'},'Ninguno.')),
    h('div',{class:'card'},h('h3',{},'Entregas del mes'),dn.length?dn.map(x=>h('div',{class:'item'},h('span',{class:'name'},x.title),h('span',{class:'pill '+(x.status==='done'?'good':'mid')},x.status==='done'?'hecha':'pendiente'),h('span',{class:'muted small'},fmtDS(x.due)))):h('p',{class:'muted'},'Ninguna.'))));
  const dr=S.diary.filter(e=>e.date.slice(0,7)===UI.rep).sort((p,q)=>p.date.localeCompare(q.date));
  if(dr.length)app.append(h('div',{class:'card'},h('h3',{},'Diario del mes'),dr.map(diaryLine)));
}
/* ---------- ajustes añadidos ---------- */
const HOY_GRUPOS=[['sug','Sugerencias para hoy'],['mood','Ánimo y energía'],['att','Asistencia a clase'],['rev','Repasos de hoy'],['sess','Sesiones de estudio y práctica'],['study','Estudio por tu cuenta (horas)'],['diary','Diario de estudio y práctica']];
function hoyCard(app){
  const st=S.settings,hid=()=>st.hoyHide||(st.hoyHide={}),rows=[...HOY_GRUPOS,...S.cats.map(c=>['c:'+c.id,c.name+' (hábitos)'])];
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('h2',{style:'margin:0'},'Qué se ve en Hoy'),h('button',{class:'btn sm',onclick:()=>{st.hoyHide={};save();render()}},'Mostrar todo')),
    h('p',{class:'muted small'},'Oculta los bloques que no uses. Lo que ocultes sigue guardado y contando en los cálculos; solo deja de aparecer en Hoy.'),
    rows.map(([id,l])=>h('div',{class:'item'},h('span',{class:'name'},l),h('div',{class:'seg s2',style:'min-width:150px'},[[false,'Mostrar'],[true,'Ocultar']].map(([v,t])=>h('button',{type:'button',class:(!!hid()[id])===v?'on yes':'','aria-pressed':String((!!hid()[id])===v),'aria-label':t+' '+l,onclick:()=>{if(v)hid()[id]=true;else delete hid()[id];save();render()}},t)))))));
}
function extraSettings(app){
  const st=S.settings;lookCard(app);pausesCard(app);remindersCard(app);hoyCard(app);stepsCard(app);sugCard(app);tagsCard(app);
  app.append(h('div',{class:'card'},h('h2',{},'Apariencia e idioma'),h('div',{class:'row'},
    h('label',{class:'row',style:'gap:6px'},'Tema',h('select',{onchange:e=>{st.theme=e.target.value;save();render()}},[['auto','Automático'],['light','Claro'],['dark','Oscuro']].map(o=>h('option',{value:o[0],selected:st.theme===o[0]},o[1])))),
    h('label',{class:'row',style:'gap:6px'},'Tamaño de letra',h('input',{type:'range',min:85,max:140,step:5,value:st.font,'aria-label':'Tamaño de letra',onchange:e=>{st.font=+e.target.value;save();render()}}),h('span',{class:'small'},st.font+' %')),
    h('label',{class:'row',style:'gap:6px'},'Idioma',h('select',{onchange:e=>{st.lang=e.target.value;save();render()}},[['es','Castellano'],['gl','Galego']].map(o=>h('option',{value:o[0],selected:st.lang===o[0]},o[1])))),
    h('label',{class:'row',style:'gap:6px'},h('input',{type:'checkbox',checked:st.compact,onchange:e=>{st.compact=e.target.checked;save();render()}}),'Modo compacto')),
    h('p',{class:'muted small'},'La traducción al gallego cubre la interfaz principal; algunos textos dinámicos (mensajes con números o nombres) pueden seguir en castellano.')));
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('h2',{style:'margin:0'},'Festivos, vacaciones y días sin clase'),h('button',{class:'btn pri',onclick:()=>editHoliday({label:'Festivo',from:today(),to:'',center:''})},'+ Añadir')),
    h('p',{class:'muted small'},'En esos días no hay clases en el horario, no se piden asistencias y no cuentan. Para cambiar solo una clase de un día concreto, tócala en el Horario → «Solo este día».'),
    S.holidays.slice().sort((a,b)=>a.from.localeCompare(b.from)).map(x=>h('div',{class:'item'},h('span',{class:'pill rest'},fmtDS(x.from)+(x.to&&x.to!==x.from?' → '+fmtDS(x.to):'')),h('span',{class:'name'},x.label,x.center?h('span',{class:'muted small'},' · '+center(x.center).name):null),h('button',{class:'btn sm',onclick:()=>editHoliday(x)},'Editar'))),
    S.holidays.length?null:h('p',{class:'muted'},'Aún no hay ninguno.')));
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('h2',{style:'margin:0'},'Bloques fijos (comida, transporte, trabajo…)'),h('button',{class:'btn pri',onclick:()=>editBlock({label:'',start:'14:00',end:'15:00',days:[]})},'+ Añadir')),
    h('p',{class:'muted small'},'El planificador de tareas no te propondrá estudiar en estas franjas.'),
    S.blocks.map(b=>h('div',{class:'item'},h('span',{class:'pill na'},b.start+'–'+b.end),h('span',{class:'name'},b.label,h('span',{class:'muted small'},' · '+((b.days&&b.days.length)?b.days.map(d=>DAYN[d-1]).join(' '):'todos los días'))),h('button',{class:'btn sm',onclick:()=>editBlock(b)},'Editar'))),
    S.blocks.length?null:h('p',{class:'muted'},'Aún no hay ninguno.')));
}
/* ---------- seguridad, copia y primer uso ---------- */
function setPinDialog(){
  const v={a:'',b:''};
  const body=h('div',{},h('label',{class:'f'},h('span',{},'Nuevo PIN (4 a 8 cifras)'),h('input',{type:'password',inputmode:'numeric',autocomplete:'off',onchange:e=>v.a=e.target.value})),h('label',{class:'f'},h('span',{},'Repite el PIN'),h('input',{type:'password',inputmode:'numeric',autocomplete:'off',onchange:e=>v.b=e.target.value})),
    h('p',{class:'muted small'},'El PIN impide que otra persona abra la app en este dispositivo. No cifra tus datos: las copias de seguridad (JSON) no están protegidas.'));
  dlg('Poner un PIN',body,()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cancelar'),
    h('button',{class:'btn pri',type:'button',onclick:async function(){if(!/^\d{4,8}$/.test(v.a)){toast('El PIN debe tener de 4 a 8 cifras');return}if(v.a!==v.b){toast('Los PIN no coinciden');return}S.settings.pin=await hashPin(v.a);save();SESSION_UNLOCKED=true;this.closest('dialog').close();render();toast('PIN activado')}},'Guardar')]);
}
function removePinDialog(){
  const v={a:''};
  dlg('Quitar el PIN',h('label',{class:'f'},h('span',{},'Escribe tu PIN actual'),h('input',{type:'password',inputmode:'numeric',onchange:e=>v.a=e.target.value})),()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cancelar'),
    h('button',{class:'btn dan',type:'button',onclick:async function(){if(await hashPin(v.a)!==S.settings.pin){toast('PIN incorrecto');return}S.settings.pin='';save();this.closest('dialog').close();render();toast('PIN quitado')}},'Quitar')]);
}
let SESSION_UNLOCKED=false;
function showLock(done){
  const box=h('div',{class:'lock',role:'dialog','aria-label':'Aplicación bloqueada'});
  const inp=h('input',{type:'password',inputmode:'numeric',placeholder:'PIN','aria-label':'PIN',autocomplete:'off'}),msg=h('div',{class:'small',style:'color:#ffc7ce;min-height:20px'});
  const go=async()=>{if(await hashPin(inp.value)===S.settings.pin){SESSION_UNLOCKED=true;box.remove();done()}else{msg.textContent='PIN incorrecto';inp.value=''}};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')go()});
  box.append(h('div',{class:'lockbox'},h('div',{style:'font-size:34px'},'🔒'),h('h2',{style:'color:#fff;margin:6px 0'},'Mi Tracker'),inp,h('button',{class:'btn pri',onclick:go,style:'margin-top:8px'},'Entrar'),msg));
  document.body.append(box);setTimeout(()=>inp.focus(),50);
}
function wizardReset(){
  const v={habits:true,subjects:true,tasks:false,events:false,holidays:false};
  form('Empezar de cero: ¿qué quieres conservar?',[
    {k:'habits',label:'Mis hábitos y categorías',t:'check'},{k:'subjects',label:'Mis asignaturas, centros y horario',t:'check'},{k:'tasks',label:'Mis tareas',t:'check'},{k:'events',label:'Mis eventos',t:'check'},{k:'holidays',label:'Mis festivos y bloques fijos',t:'check'}],
    v,o=>{if(!confirm('Se borrarán TODOS los registros diarios, el diario y lo que no marques. Antes se guarda una copia interna recuperable. ¿Seguro?'))return'Cancelado';
      (async()=>{if(!await protect('empezar de cero'))return;
      S.logs={};S.mood={};S.diary=[];S.timer=null;S.overrides=[];if(!o.tasks)S.tasks=[];if(!o.events)S.events=[];if(!o.holidays){S.holidays=[];S.blocks=[]}
      if(!o.habits){S.habits=[];S.cats=[]}if(!o.subjects){S.subjects=[];S.classes=[]}S.settings.onboarded=true;save();render();toast('Listo: empiezas de cero (copia previa guardada)')})()});
}
function onboarding(){
  const body=h('div',{},h('p',{},'Bienvenida. En 30 segundos:'),h('ol',{},
    h('li',{},h('b',{},'Hoy'),': marca tus hábitos, tu asistencia a clase y las horas de estudio. Vacío = sin registrar (no cuenta).'),
    h('li',{},h('b',{},'Horario'),' y ',h('b',{},'Asignaturas'),': edita clases, cuatrimestres y festivos. Todo se puede cambiar.'),
    h('li',{},h('b',{},'Tareas'),' y ',h('b',{},'Calendario'),': apunta deberes, exámenes y conciertos con su fecha.'),
    h('li',{},h('b',{},'Datos'),': tus datos viven solo en este navegador; haz copias de seguridad.')),
    h('p',{class:'muted small'},'Puedes empezar con los datos de ejemplo (tu horario ya está) o vaciar lo que no quieras.'));
  dlg('Mi Tracker',body,()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close();S.settings.onboarded=true;save();wizardReset()}},'Empezar de cero…'),
    h('button',{class:'btn pri',type:'button',onclick:function(){S.settings.onboarded=true;save();this.closest('dialog').close()}},'Empezar')]);
}
function securityCard(app){
  const st=S.settings;
  app.append(h('div',{class:'card'},h('h2',{},'Seguridad y copias'),
    h('div',{class:'row'},st.pin?[h('button',{class:'btn',onclick:()=>{SESSION_UNLOCKED=false;showLock(()=>render())}},'🔒 Bloquear ahora'),h('button',{class:'btn dan',onclick:removePinDialog},'Quitar PIN')]:h('button',{class:'btn',onclick:setPinDialog},'🔒 Poner un PIN')),
    h('label',{class:'row',style:'margin-top:8px'},h('input',{type:'checkbox',checked:st.autoBackup,onchange:e=>{st.autoBackup=e.target.checked;save();render()}}),'Descargar una copia automática al abrir la app si han pasado 7 días'),
    h('div',{class:'row'},h('button',{class:'btn',onclick:wizardReset},'Empezar de cero (elegir qué conservar)'))));
}

/* =====================================================================
   SESIONES DE ESTUDIO (bloque C): se apuntan una vez y suman a la asignatura o al hábito (instrumento)
   ===================================================================== */
const ACTIVIDADES=['Estudio','Práctica','Repaso','Teoría','Ejercicios','Escucha','Otra'];
const pieceName=id=>{const p=(S.pieces||[]).find(q=>q.id===id);return p?p.title:null};
const refName=id=>{const s=subj(id);if(s)return s.name;const x=hab(id);return x?x.name:'(eliminado)'};
function sessRefs(){return[['','— elige —'],...S.subjects.map(s=>[s.id,'📚 '+s.name]),...S.habits.filter(x=>x.type==='qty'&&(x.unit==='min'||x.unit==='h')&&x.active!==false).map(x=>[x.id,'🎵 '+x.name])]}
function editSession(x){
  const isNew=!x.id;
  form(isNew?'Nueva sesión':'Editar sesión',[
    {k:'date',label:'Fecha',t:'date'},
    {k:'ref',label:'Asignatura o hábito (instrumento)',t:'select',opts:sessRefs(),hint:'Los instrumentos son tus hábitos de práctica con unidad en minutos u horas.'},
    {k:'piece',label:'Pieza o repertorio (opcional)',t:'select',opts:[['','—'],...(S.pieces||[]).filter(p=>p.status!=='done').map(p=>[p.id,'🎼 '+p.title])]},
    {k:'bpm',label:'Tempo alcanzado (bpm, opcional)',t:'number'},
    {k:'tagsTxt',label:'Etiquetas (separadas por comas)',hint:tagHint()},
    {k:'min',label:'Minutos',t:'number'},
    {k:'activity',label:'Tipo de trabajo',t:'select',opts:ACTIVIDADES.map(a=>[a,a])},
    {k:'goal',label:'Objetivo de la sesión (opcional)'},
    {k:'notes',label:'Notas (repertorio, tempo, pasajes, dudas…)',t:'textarea'}],
    Object.assign({},x,{tagsTxt:tagsOf(x).join(', ')}),v=>{if(!v.date)return'Elige la fecha';if(!v.ref)return'Elige asignatura o hábito';if(!(+v.min>0))return'Indica los minutos';
      v.tags=parseTags(v.tagsTxt);delete v.tagsTxt;v.min=+v.min;v.bpm=+v.bpm>0?+v.bpm:null;v.piece=v.piece||'';S.sessions=S.sessions||[];if(isNew)S.sessions.push(Object.assign({id:uid('x')},v));else Object.assign(S.sessions.find(q=>q.id===x.id),v);save();render()},
    isNew?null:()=>{S.sessions=S.sessions.filter(q=>q.id!==x.id);save();render()},
    [{label:'+ Crear hábito de práctica',fn:()=>editHabit({name:'',cat:(S.cats.find(c=>/pr[aá]ctica|m[uú]sic/i.test(c.name))||S.cats[0]||{}).id,type:'qty',mode:'daily',sense:'min',nature:'habit',unit:'min',od:null,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[],active:true,role:''})}]);
}
function sessLine(x){return h('div',{class:'item',style:'align-items:flex-start;cursor:pointer',onclick:()=>editSession(x)},h('span',{class:'pill na'},fmtDS(x.date)),h('div',{class:'name'},h('b',{},refName(x.ref)),h('span',{class:'muted small'},' · '+x.min+' min · '+(x.activity||'')+(x.piece&&pieceName(x.piece)?' · 🎼 '+pieceName(x.piece):'')+(x.bpm?' · ♩='+x.bpm:'')),x.goal?h('div',{class:'small'},'🎯 '+x.goal):null,x.notes?h('div',{style:'font-weight:400;white-space:pre-wrap'},x.notes):null,tagsOf(x).length?tagChips(x):null))}
function sessionsGroup(app,date,before){
  const l=sessionsOn(date),tot=l.reduce((a,s)=>a+(+s.min||0),0);
  app.append(group('sess',h('span',{class:'gtitle'},'Sesiones de estudio y práctica'),l.length?hrs(tot/60)+' h':'',[
    l.length?l.map(sessLine):h('p',{class:'muted small'},'Sin sesiones este día. Cada sesión suma a las horas de la asignatura o a los minutos del hábito, sin apuntarlo dos veces.'),
    before?null:h('button',{class:'btn',onclick:()=>editSession({date,ref:'',min:null,activity:'Estudio',goal:'',notes:''})},'+ Sesión')],'var(--accent)'));
}
function vSesiones(app){
  const P=UI.sessP==null?30:UI.sessP,ref=UI.sessRef||'',t=today(),from=P?addD(t,-P+1):'0000-01-01';
  const list=(S.sessions||[]).filter(x=>x.date>=from&&x.date<=t&&(!ref||x.ref===ref)&&hasTag(x,UI.sessTag)).sort((a,b)=>b.date.localeCompare(a.date));
  const mins=list.reduce((a,x)=>a+(+x.min||0),0);
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('div',{},h('h2',{style:'margin:0'},'Sesiones de estudio y práctica'),h('div',{class:'muted small'},list.length+' sesiones · '+hrs(mins/60)+' h en el periodo')),
    h('button',{class:'btn pri',onclick:()=>editSession({date:t,ref,min:null,activity:'Estudio',goal:'',notes:''})},'+ Sesión')),
    h('div',{class:'row',style:'margin-top:10px'},
      h('select',{'aria-label':'Periodo',onchange:e=>{UI.sessP=+e.target.value;render()}},[[7,'Últimos 7 días'],[30,'Últimos 30 días'],[90,'Últimos 90 días'],[0,'Todo']].map(o=>h('option',{value:o[0],selected:P===o[0]},o[1]))),
      tagFilterSelect('sessTag'),h('select',{'aria-label':'Asignatura o hábito',onchange:e=>{UI.sessRef=e.target.value;render()}},[['','Todas las asignaturas y hábitos'],...sessRefs().slice(1)].map(o=>h('option',{value:o[0],selected:ref===o[0]},o[1]))))));
  const mon=d=>addD(d,-((new Date(d+'T12:00:00').getDay()+6)%7)),rows=[];
  for(let i=7;i>=0;i--){const a=addD(mon(t),-7*i),m=sessMinutes(a,addD(a,6),ref);rows.push({l:fmtDS(a).slice(0,5),v:m/60,t:hrs(m/60)})}
  app.append(h('div',{class:'card'},h('h3',{},'Horas por semana (últimas 8)'),cols(rows)));
  const by={};list.forEach(x=>by[x.ref]=(by[x.ref]||0)+(+x.min||0));
  if(Object.keys(by).length)app.append(h('div',{class:'card'},h('h3',{},'Reparto en el periodo'),bars(Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([id,m])=>({l:refName(id),v:m,t:hrs(m/60)+' h'})))));
  const bt={};list.forEach(x=>tagsOf(x).forEach(tg=>{const k=tg.toLowerCase();(bt[k]=bt[k]||{tag:tg,m:0}).m+=+x.min||0}));
  if(Object.keys(bt).length)app.append(h('div',{class:'card'},h('h3',{},'Por etiqueta'),bars(Object.values(bt).sort((a,b)=>b.m-a.m).map(o=>({l:'#'+o.tag,v:o.m,t:hrs(o.m/60)+' h'})))));
  app.append(h('div',{class:'card'},list.length?list.slice(0,100).map(sessLine):h('p',{class:'muted'},'Aún no hay sesiones en este periodo.')));
}

/* =====================================================================
   PROYECTOS Y OBJETIVOS (bloque D)
   ===================================================================== */
const GOAL_KINDS=[['hours','Horas de trabajo (asignatura o hábito)'],['tasks','Tareas del proyecto hechas'],['manual','Manual (tú pones el avance)']];
function editProject(x){
  const isNew=!x.id;
  form(isNew?'Nuevo proyecto':'Editar proyecto',[
    {k:'name',label:'Nombre'},{k:'desc',label:'Descripción (opcional)',t:'textarea'},
    {k:'subject',label:'Asignatura (opcional)',t:'select',opts:[['','—'],...S.subjects.map(s=>[s.id,s.name])]},
    {k:'from',label:'Inicio',t:'date'},{k:'due',label:'Fecha límite',t:'date'},
    {k:'status',label:'Estado',t:'select',opts:[['active','Activo'],['paused','En pausa'],['done','Terminado']]}],
    x,v=>{if(!String(v.name||'').trim())return'Escribe el nombre';v.mod=nowISO();S.projects=S.projects||[];if(isNew)S.projects.push(Object.assign({id:uid('p')},v));else Object.assign(S.projects.find(q=>q.id===x.id),v);save();render()},
    isNew?null:async()=>{if(!await protect('borrar el proyecto «'+x.name+'»'))return;deleteProject(x.id);render()});
}
function editGoal(x){
  const isNew=!x.id;
  form(isNew?'Nuevo objetivo':'Editar objetivo',[
    {k:'title',label:'Objetivo'},
    {k:'project',label:'Proyecto',t:'select',opts:[['','Sin proyecto'],...(S.projects||[]).map(p=>[p.id,p.name])]},
    {k:'kind',label:'Cómo se mide',t:'select',opts:GOAL_KINDS},
    {k:'ref',label:'Asignatura o hábito',t:'select',opts:sessRefs(),show:v=>v.kind==='hours',hint:'Cuenta las horas que ya apuntas (a mano y en sesiones) dentro del periodo.'},
    {k:'target',label:'Meta (horas)',t:'number',show:v=>v.kind==='hours'},
    {k:'target',label:'Meta (número)',t:'number',show:v=>v.kind==='manual'},
    {k:'cur',label:'Llevas',t:'number',show:v=>v.kind==='manual'},
    {k:'unit',label:'Unidad (opcional)',show:v=>v.kind==='manual'},
    {k:'from',label:'Desde',t:'date'},{k:'to',label:'Hasta',t:'date'},{k:'notes',label:'Notas',t:'textarea'}],
    x,v=>{if(!String(v.title||'').trim())return'Escribe el objetivo';if(v.kind==='tasks'&&!v.project)return'Elige el proyecto cuyas tareas se cuentan';
      if(v.kind==='hours'&&!v.ref)return'Elige asignatura o hábito';if(v.kind!=='tasks'&&!(+v.target>0))return'Indica una meta mayor que 0';
      v.mod=nowISO();S.goals=S.goals||[];if(isNew)S.goals.push(Object.assign({id:uid('g')},v));else Object.assign(S.goals.find(q=>q.id===x.id),v);save();render()},
    isNew?null:()=>{S.goals=S.goals.filter(q=>q.id!==x.id);save();render()});
}
const newGoal=p=>({title:'',project:p||'',kind:'hours',ref:'',target:null,cur:0,unit:'',from:'',to:'',notes:''});
function goalLine(g){
  const r=goalProgress(g),pc=r.pct==null?null:Math.round(r.pct*100);
  const txt=g.kind==='tasks'?r.cur+' de '+r.target+' tareas':(g.kind==='hours'?hrs(r.cur)+' de '+hrs(r.target)+' h':hrs(r.cur)+' de '+hrs(r.target)+(r.unit?' '+r.unit:''));
  return h('div',{class:'item',style:'align-items:flex-start;cursor:pointer;flex-direction:column;gap:4px',onclick:()=>editGoal(g)},
    h('div',{class:'row spread',style:'width:100%'},h('b',{},g.title),h('span',{class:'pill '+(r.done?'good':r.late?'bad':'na')},r.done?'✓ Cumplido':r.late?'Vencido':(pc==null?'—':pc+' %'))),
    h('div',{class:'muted small'},txt+(g.to?' · hasta '+fmtDS(g.to):'')),
    pc==null?null:bars([{l:'',v:Math.min(100,pc),mark:r.exp!=null?r.exp*100:null,t:'',c:r.done?'var(--accent2)':null}],{max:100}));
}
function vProyectos(app){
  const ps=(S.projects||[]).slice().sort((a,b)=>(a.status==='done')-(b.status==='done')||(a.due||'9').localeCompare(b.due||'9'));
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('div',{},h('h2',{style:'margin:0'},'Proyectos y objetivos'),h('div',{class:'muted small'},ps.length+' proyectos · '+(S.goals||[]).length+' objetivos')),
    h('div',{class:'row'},h('button',{class:'btn',onclick:()=>editGoal(newGoal())},'+ Objetivo'),h('button',{class:'btn pri',onclick:()=>editProject({name:'',desc:'',subject:'',from:today(),due:'',status:'active'})},'+ Proyecto')))));
  if(!ps.length&&!(S.goals||[]).length)app.append(h('div',{class:'card'},h('p',{class:'muted'},'Crea un proyecto (un trabajo, un repertorio, una entrega…) y añade objetivos medibles. El avance se calcula con tus horas, sesiones y tareas.')));
  ps.forEach(p=>{const r=projectProgress(p),pc=r.pct==null?null:Math.round(r.pct*100),gs=(S.goals||[]).filter(g=>g.project===p.id);
    app.append(h('div',{class:'card'},h('div',{class:'row spread',style:'cursor:pointer',onclick:()=>editProject(p)},h('div',{},h('h3',{style:'margin:0'},p.name+(p.status==='done'?' ✓':p.status==='paused'?' (en pausa)':'')),
      h('div',{class:'muted small'},[p.subject&&subj(p.subject)?subj(p.subject).name:null,p.due?'límite '+fmtDS(p.due)+(r.daysLeft!=null&&p.status!=='done'?(r.daysLeft>=0?' ('+r.daysLeft+' días)':' (vencido)'):''):null,r.tasks?r.tasksDone+'/'+r.tasks+' tareas':null].filter(Boolean).join(' · '))),
      h('span',{class:'pill '+(pc>=100?'good':'na')},pc==null?'sin objetivos':pc+' %')),
      p.desc?h('div',{class:'small',style:'margin-top:6px;white-space:pre-wrap'},p.desc):null,
      gs.length?gs.map(goalLine):h('p',{class:'muted small'},'Sin objetivos todavía.'),
      h('button',{class:'btn sm',onclick:()=>editGoal(newGoal(p.id))},'+ Objetivo en este proyecto')))});
  const free=(S.goals||[]).filter(g=>!g.project||!(S.projects||[]).some(p=>p.id===g.project));
  if(free.length)app.append(h('div',{class:'card'},h('h3',{},'Objetivos sin proyecto'),free.map(goalLine)));
}

/* =====================================================================
   TEMAS CON REPASOS ESPACIADOS Y REPERTORIO (bloque E)
   ===================================================================== */
const RES_TXT={good:'Bien',ok:'Regular',bad:'Mal'};
const when=(d,t)=>{const n=daysBetween(t,d);return n<0?'vencido hace '+(-n)+(n===-1?' día':' días'):n===0?'hoy':n===1?'mañana':'en '+n+' días'};
function editTopic(x){
  const isNew=!x.id;
  form(isNew?'Nuevo tema':'Editar tema',[
    {k:'title',label:'Tema (qué quieres repasar)'},
    {k:'subject',label:'Asignatura (opcional)',t:'select',opts:[['','—'],...S.subjects.map(s=>[s.id,s.name])]},
    {k:'start',label:'Fecha en que lo estudiaste',t:'date',show:()=>isNew},
    {k:'next',label:'Próximo repaso',t:'date',show:()=>!isNew,hint:'Puedes moverlo. Cada repaso lo recalcula solo.'},
    {k:'status',label:'Estado',t:'select',opts:[['active','Activo (se repasa)'],['done','Dominado (sin repasos)']]},
    {k:'notes',label:'Notas',t:'textarea'}],
    x,v=>{if(!String(v.title||'').trim())return'Escribe el tema';S.topics=S.topics||[];
      if(isNew){S.topics.push(newTopic({title:v.title,subject:v.subject||'',start:v.start||today(),notes:v.notes||'',status:v.status||'active'}))}
      else{if(!v.next)return'Indica el próximo repaso';Object.assign(S.topics.find(q=>q.id===x.id),{title:v.title,subject:v.subject||'',next:v.next,status:v.status,notes:v.notes||'',mod:nowISO()})}
      save();render()},
    isNew?null:()=>{S.topics=S.topics.filter(q=>q.id!==x.id);save();render()});
}
function reviewBtns(t){return h('div',{class:'row'},[['bad','✗ Mal'],['ok','~ Regular'],['good','✓ Bien']].map(([r,l])=>h('button',{class:'btn sm',type:'button',onclick:()=>{reviewTopic(t,r);render()}},l)))}
function reviewsGroup(app,date){
  if(date!==today())return;const due=topicsDue(date);if(!due.length)return;
  app.append(group('rev',h('span',{class:'gtitle'},'Repasos de hoy'),due.length+'',[
    h('div',{class:'muted small'},'Pulsa cómo te ha ido: «Bien» espacia más el próximo repaso, «Mal» lo acerca.'),
    due.map(t=>h('div',{class:'item',style:'flex-direction:column;align-items:flex-start;gap:6px'},h('div',{class:'row spread',style:'width:100%;cursor:pointer',onclick:()=>editTopic(t)},h('b',{},t.title),h('span',{class:'muted small'},(t.subject&&subj(t.subject)?subj(t.subject).name+' · ':'')+when(t.next,date))),reviewBtns(t)))],'var(--accent2)'));
}
function vTemas(app){
  const t=today(),act=(S.topics||[]).filter(x=>x.status==='active').sort((a,b)=>a.next.localeCompare(b.next)),done=(S.topics||[]).filter(x=>x.status!=='active');
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('div',{},h('h2',{style:'margin:0'},'Temas y repasos espaciados'),h('div',{class:'muted small'},act.length+' activos · '+topicsDue(t).length+' para repasar hoy')),
    h('button',{class:'btn pri',onclick:()=>editTopic({title:'',subject:'',start:t,notes:'',status:'active'})},'+ Tema')),
    h('p',{class:'muted small'},'Apunta lo que estudias y la app te dice cuándo repasarlo: 1, 3, 7, 14, 30, 60 y 120 días si lo recuerdas bien.')));
  if(!(S.topics||[]).length)app.append(h('div',{class:'card'},h('p',{class:'muted'},'Aún no hay temas. Añade uno después de estudiarlo.')));
  if(act.length)app.append(h('div',{class:'card'},act.map(x=>h('div',{class:'item',style:'flex-direction:column;align-items:flex-start;gap:6px'},
    h('div',{class:'row spread',style:'width:100%;cursor:pointer',onclick:()=>editTopic(x)},h('div',{},h('b',{},x.title),h('div',{class:'muted small'},(x.subject&&subj(x.subject)?subj(x.subject).name+' · ':'')+'repaso '+((x.history||[]).length+1)+' · paso '+(x.step+1)+'/'+REV_STEPS.length)),h('span',{class:'pill '+(x.next<=t?'bad':'na')},when(x.next,t))),
    x.next<=t?reviewBtns(x):null))));
  if(done.length)app.append(h('div',{class:'card'},h('h3',{},'Dominados'),done.map(x=>h('div',{class:'item',style:'cursor:pointer',onclick:()=>editTopic(x)},h('span',{class:'name'},x.title),h('span',{class:'muted small'},(x.history||[]).length+' repasos')))));
}
const PIECE_ST=[['learning','Aprendiendo'],['polishing','Puliendo'],['ready','Lista para tocar'],['done','Terminada']];
function editPiece(x){
  const isNew=!x.id;
  form(isNew?'Nueva pieza':'Editar pieza',[
    {k:'title',label:'Título'},{k:'composer',label:'Compositor/a o autor/a (opcional)'},
    {k:'instrument',label:'Instrumento (hábito de práctica)',t:'select',opts:[['','—'],...S.habits.filter(h=>h.type==='qty'&&(h.unit==='min'||h.unit==='h')).map(h=>[h.id,'🎵 '+h.name])]},
    {k:'status',label:'Estado',t:'select',opts:PIECE_ST},{k:'tempo',label:'Tempo objetivo (bpm, opcional)',t:'number'},
    {k:'due',label:'Fecha de la actuación o entrega (opcional)',t:'date'},{k:'notes',label:'Notas (pasajes difíciles, digitaciones…)',t:'textarea'}],
    x,v=>{if(!String(v.title||'').trim())return'Escribe el título';v.tempo=+v.tempo>0?+v.tempo:null;v.mod=nowISO();S.pieces=S.pieces||[];
      if(isNew)S.pieces.push(Object.assign({id:uid('m')},v));else Object.assign(S.pieces.find(q=>q.id===x.id),v);save();render()},
    isNew?null:async()=>{if(!await protect('borrar la pieza «'+x.title+'»'))return;S.pieces=S.pieces.filter(q=>q.id!==x.id);S.sessions.forEach(s=>{if(s.piece===x.id)s.piece=''});save();render()});
}
function vMusica(app){
  planCard(app);
  metroCard(app);
  const ps=(S.pieces||[]).slice().sort((a,b)=>(a.status==='done')-(b.status==='done')||(a.due||'9').localeCompare(b.due||'9'));
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('div',{},h('h2',{style:'margin:0'},'Seguimiento musical'),h('div',{class:'muted small'},ps.length+' piezas')),
    h('button',{class:'btn pri',onclick:()=>editPiece({title:'',composer:'',instrument:'',status:'learning',tempo:null,due:'',notes:''})},'+ Pieza')),
    h('p',{class:'muted small'},'Al registrar una sesión elige la pieza y, si quieres, el tempo alcanzado: aquí verás el tiempo dedicado y cómo sube el tempo.')));
  if(!ps.length)app.append(h('div',{class:'card'},h('p',{class:'muted'},'Aún no hay piezas. Añade el repertorio que estás trabajando.')));
  ps.forEach(p=>{const r=pieceStats(p),stl=(PIECE_ST.find(o=>o[0]===p.status)||[])[1];
    const tail=r.series.slice(-8);
    app.append(h('div',{class:'card'},h('div',{class:'row spread',style:'cursor:pointer',onclick:()=>editPiece(p)},h('div',{},h('h3',{style:'margin:0'},p.title),
      h('div',{class:'muted small'},[p.composer||null,p.instrument&&hab(p.instrument)?hab(p.instrument).name:null,p.due?'actuación '+fmtDS(p.due)+(r.daysLeft!=null&&p.status!=='done'?(r.daysLeft>=0?' ('+r.daysLeft+' días)':' (pasada)'):''):null].filter(Boolean).join(' · '))),h('span',{class:'pill '+(p.status==='done'||p.status==='ready'?'good':'na')},stl)),
      h('div',{class:'small',style:'margin-top:6px'},r.sessions?r.sessions+' sesiones · '+hrs(r.min/60)+' h · última '+(r.daysSince===0?'hoy':'hace '+r.daysSince+' días'):'Sin sesiones todavía'),
      p.tempo?h('div',{class:'small'},'Tempo: '+(r.lastBpm?'♩='+r.lastBpm:'sin datos')+' de ♩='+p.tempo+(r.bestBpm&&r.bestBpm!==r.lastBpm?' (máximo '+r.bestBpm+')':'')):null,
      p.tempo&&r.lastBpm?bars([{l:'',v:Math.min(100,Math.round(r.tempoPct*100)),t:Math.round(r.tempoPct*100)+' %'}],{max:100}):null,
      tail.length>1?cols(tail.map(x=>({l:fmtDS(x.date).slice(0,5),v:x.bpm,t:''+x.bpm})),p.tempo?{max:Math.max(p.tempo,...tail.map(x=>x.bpm))}:{}):null,
      p.notes?h('div',{class:'small muted',style:'white-space:pre-wrap'},p.notes):null))});
}
function vEstudio(app){
  const tab=UI.estTab||'ses';
  app.append(h('div',{class:'seg s4',style:'margin-bottom:10px'},[['ses','Sesiones'],['temas','Repasos'],['examenes','Exámenes'],['musica','Repertorio']].map(([k,l])=>h('button',{type:'button',class:tab===k?'on yes':'','aria-pressed':String(tab===k),onclick:()=>{UI.estTab=k;render()}},l))));
  ({ses:vSesiones,temas:vTemas,examenes:vExamenes,musica:vMusica})[tab](app);
}

/* =====================================================================
   CALENDARIO AMPLIADO (bloque F): categorías, importar y exportar .ics
   ===================================================================== */
const EV_ICONS=['🎓','🎵','📝','🏥','🎉','✈️','💼','📌','⭐','📚','🏃','🍽️'];
function editEvType(x){
  const isNew=!x.id,ty=x.id?evTypeOf(x.id):x;
  form(isNew?'Nuevo tipo de evento':'Editar tipo de evento',[
    {k:'name',label:'Nombre'},{k:'icon',label:'Icono',t:'select',opts:[...new Set([...EV_ICONS,ty.icon].filter(Boolean))].map(i=>[i,i])},
    {k:'alarm',label:'Aviso al exportar al Calendario',t:'select',opts:[['','Como el ajuste general'],['0','Sin aviso'],['5','5 minutos antes'],['10','10 minutos antes'],['15','15 minutos antes'],['30','30 minutos antes'],['60','1 hora antes']],hint:'Solo para los eventos de este tipo.'}],
    Object.assign({},ty,{alarm:ty.alarm===null||ty.alarm===undefined||ty.alarm===''?'':String(ty.alarm)}),
    v=>{const nm=String(v.name||'').trim();if(!nm)return'Escribe el nombre';if(S.evTypes.some(t=>t.id!==x.id&&String(t.name).toLowerCase()===nm.toLowerCase()))return'Ya existe un tipo con ese nombre';
      const o={name:nm.slice(0,40),icon:v.icon||'📌',alarm:v.alarm===''||v.alarm===undefined?null:+v.alarm};
      if(isNew)S.evTypes.push(Object.assign({id:uid('ty')},o));else Object.assign(S.evTypes.find(q=>q.id===x.id),o);save();render()},
    isNew||ty.builtin?null:async()=>{const n=S.events.filter(q=>q.type===x.id).length;if(!confirm('Se borrará el tipo «'+ty.name+'»'+(n?' y sus '+n+(n===1?' evento pasará':' eventos pasarán')+' a «Otro»':'')+'. ¿Seguir?'))return;if(!await protect('borrar el tipo de evento «'+ty.name+'»'))return;
      S.events.forEach(q=>{if(q.type===x.id)q.type='other'});S.evTypes=S.evTypes.filter(q=>q.id!==x.id);if(UI.evType===x.id)UI.evType='';save();render()});
}
function icsImportFlow(file){const r=new FileReader();r.onload=()=>icsPreview(String(r.result),file.name);r.onerror=()=>toast('No se pudo leer el archivo');r.readAsText(file)}
function icsPreview(text,name){
  const close=h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cerrar'),p=parseICS(text);
  if(p.error||!p.events.length){dlg('No se puede importar',h('div',{},h('p',{},'«'+name+'»'),h('div',{class:'banner err'},p.error||'No hay eventos que importar en este archivo.'),h('p',{class:'muted small'},'No se ha cambiado nada.')),()=>[close],'sheet');return}
  const own=u=>{if(!/@mi-tracker$/.test(u||''))return false;const id=u.slice(0,-11).replace(/^(task|rem)-/,'');return S.events.some(e=>e.uid===u||e.id===id)||S.classes.some(c=>c.id===id)||S.tasks.some(t=>t.id===id)||(S.reminders||[]).some(r=>r.id===id)},dups=p.events.filter(x=>x.uid&&(S.events.some(e=>e.uid===x.uid)||own(x.uid))),fresh=p.events.filter(x=>!dups.includes(x)),rec=fresh.filter(x=>x.rep).length,plan={type:'other'};
  const body=h('div',{},h('p',{},'Archivo «'+name+'»: ',h('b',{},fresh.length+' eventos nuevos'),rec?' ('+rec+' con repetición)':'',dups.length?' · '+dups.length+' ya existen y se omiten':'',p.cancelled?' · '+p.cancelled+' cancelados omitidos':'','.'),
    p.warnings.map(w=>h('div',{class:'banner'},w)),
    h('div',{},fresh.slice(0,8).map(x=>h('div',{class:'item'},h('span',{class:'pill na'},fmtDS(x.date)+(x.time?' '+x.time:'')),h('span',{class:'name'},x.title+(x.rep?' 🔁':''))))),fresh.length>8?h('p',{class:'muted small'},'… y '+(fresh.length-8)+' más'):null,
    h('label',{class:'f'},h('span',{},'Tipo para los eventos importados'),h('select',{'aria-label':'Tipo',onchange:e=>{plan.type=e.target.value}},(S.evTypes||[]).map(t=>[t.id,t.icon+' '+t.name]).map(o=>h('option',{value:o[0],selected:o[0]==='other'},o[1])))));
  dlg('Importar calendario: vista previa',body,()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cancelar'),
    fresh.length?h('button',{class:'btn pri',type:'button',onclick:async function(){const d=this.closest('dialog');if(!await protect('importar el calendario «'+name+'»'))return;
      fresh.forEach(x=>{const o=Object.assign({id:uid('e'),type:plan.type||'other',subject:''},x,{mod:nowISO()});if(o.skip===undefined)delete o.skip;S.events.push(o)});save();d.close();render();toast(fresh.length+' eventos importados')}},'Importar '+fresh.length):null],'sheet');
}
function calExtras(app){
  const tys=S.evTypes||[],cnt=id=>S.events.filter(q=>q.type===id).length;
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('h3',{style:'margin:0'},'Tipos de evento'),h('button',{class:'btn sm',onclick:()=>editEvType({name:'',icon:'📌',alarm:null})},'+ Tipo')),
    h('p',{class:'muted small'},'Crea los tipos que uses (clases particulares, médico, viajes…), cámbiales el nombre o el icono y filtra el calendario por ellos. También puedes crear uno nuevo directamente al añadir un evento: se guarda solo.'),
    h('div',{class:'row',style:'margin-top:8px;flex-wrap:wrap'},tys.map(c=>h('span',{class:'row'},h('button',{class:'btn sm'+(UI.evType===c.id?' pri':''),'aria-pressed':String(UI.evType===c.id),onclick:()=>{UI.evType=UI.evType===c.id?'':c.id;render()}},c.icon+' '+c.name+' ('+cnt(c.id)+')'),h('button',{class:'btn sm','aria-label':'Editar tipo '+c.name,onclick:()=>editEvType(c)},'✎')))),
    UI.evType?h('p',{class:'small'},'Mostrando solo un tipo. ',h('button',{class:'btn sm',onclick:()=>{UI.evType='';render()}},'Quitar filtro')):null));
  app.append(h('div',{class:'card'},h('h3',{},'Calendario externo (.ics)'),h('p',{class:'muted small'},'Importa eventos de Google Calendar, Apple Calendar o Outlook, o exporta los tuyos. Se admiten repeticiones diarias, semanales, mensuales y anuales.'),
    h('div',{class:'row'},h('label',{class:'btn'},'⬆ Importar calendario (.ics)',h('input',{type:'file',accept:'.ics,text/calendar',style:'display:none',onchange:e=>{const f=e.target.files[0];e.target.value='';if(f)icsImportFlow(f)}})),
      h('button',{class:'btn',onclick:()=>icsDownload('eventos.ics',makeEventsICS)},'⬇ Solo eventos (.ics)'),h('button',{class:'btn pri',onclick:()=>icsDownload('mi-tracker.ics',makeFullICS)},'⬇ Todo: horario, eventos y entregas (.ics)')),
    h('div',{class:'row',style:'margin-top:10px'},h('label',{class:'f',style:'flex:1;min-width:180px'},h('span',{},'Aviso antes de cada evento al exportar'),h('select',{'aria-label':'Aviso al exportar',onchange:e=>{S.settings.icsAlarm=+e.target.value;save();render()}},[[0,'Sin aviso'],[5,'5 minutos antes'],[10,'10 minutos antes'],[15,'15 minutos antes'],[30,'30 minutos antes'],[60,'1 hora antes']].map(o=>h('option',{value:o[0],selected:(+S.settings.icsAlarm||0)===o[0]},o[1])))),
      h('div',{class:'seg s2','aria-label':'Entregas'},[[true,'Con entregas'],[false,'Sin entregas']].map(([v,t])=>h('button',{type:'button',class:(S.settings.icsTasks!==false)===v?'on yes':'','aria-pressed':String((S.settings.icsTasks!==false)===v),onclick:()=>{S.settings.icsTasks=v;save();render()}},t)))),
    h('div',{class:'row',style:'margin-top:10px'},h('button',{class:'btn',onclick:calPasteFlow},'📋 Pegar eventos del Calendario (Atajos)')),
    h('details',{style:'margin:6px 0'},h('summary',{style:'cursor:pointer;font-weight:600'},'Cómo traer eventos del Calendario del iPhone'),h('ol',{class:'small'},
      h('li',{},'En la app Atajos crea un atajo nuevo: «Eventos para Mi Tracker».'),h('li',{},'Añade «Buscar eventos del calendario» con fecha de inicio «es en los próximos 30 días».'),h('li',{},'Añade «Repetir con cada elemento» y dentro un «Texto» con: fecha de inicio (formato personalizado aaaa-MM-dd HH:mm) + « | » + título + « | » + lugar.'),h('li',{},'Fuera del bucle, «Combinar texto» con saltos de línea y «Copiar al portapapeles».'),h('li',{},'Ejecútalo y pulsa aquí «Pegar eventos del Calendario». Los eventos de todo el día salen a las 00:00 y se importan como de todo el día.'),
      h('li',{},'Solo se añaden eventos nuevos: lo que ya tienes (eventos, clases del horario y entregas exportadas) se reconoce y se omite. Si cambias la hora o el título de un evento en el Calendario, volverá a aparecer como nuevo; los cambios y borrados no se reflejan en la app. Los nombres exactos de las acciones pueden variar según tu versión de iOS.'))),
    h('p',{class:'muted small'},'En el iPhone, abre el archivo .ics y elige el calendario de destino. Cada elemento lleva un identificador fijo y un número de versión que sube en cada exportación, así que al volver a abrir el archivo el calendario debería actualizar los eventos en lugar de duplicarlos. Eso depende de cómo lo trate tu iOS y no he podido probarlo en un iPhone: haz la primera prueba con un calendario nuevo.')));
}
function vCal(app){vCalBase(app);calExtras(app)}

/* =====================================================================
   BALANCE SEMANAL (bloque G): dentro de «Informe» (Mensual | Semanal)
   ===================================================================== */
function editWeekNote(m){
  const cur=weekNoteOf(m)||{well:'',improve:'',focus:''};
  form('Notas de la semana del '+fmtDS(m),[{k:'well',label:'Qué ha ido bien',t:'textarea'},{k:'improve',label:'Qué mejorar',t:'textarea'},{k:'focus',label:'Foco de la próxima semana',t:'textarea'}],cur,
    v=>{S.weekNotes=S.weekNotes||[];const o={well:v.well||'',improve:v.improve||'',focus:v.focus||'',mod:nowISO()},x=weekNoteOf(m);
      if(!o.well&&!o.improve&&!o.focus){S.weekNotes=S.weekNotes.filter(q=>q.week!==m)}else if(x)Object.assign(x,o);else S.weekNotes.push(Object.assign({id:uid('w'),week:m},o));save();render()},
    weekNoteOf(m)?()=>{S.weekNotes=S.weekNotes.filter(q=>q.week!==m);save();render()}:null);
}
const dlt=(c,p,f,u)=>p==null?null:h('span',{class:'muted small'},' '+(c>p+1e-9?'▲ +':c<p-1e-9?'▼ −':'= ')+(Math.abs(c-p)<1e-9?'':f(Math.abs(c-p)))+(u||'')+' vs anterior');
function vBalance(app){
  const t=today();if(!UI.wk)UI.wk=monday(t);const m=UI.wk,b=weekBalance(m),c=b.cur,p=b.prev,f1=x=>(Math.round(x*10)/10).toString().replace('.',',');
  app.append(h('div',{class:'card noprint'},h('div',{class:'row spread'},
    h('div',{class:'row'},h('button',{class:'btn sm','aria-label':'Semana anterior',onclick:()=>{UI.wk=addD(m,-7);render()}},'‹'),h('b',{},'Semana del '+fmtDS(m)+' al '+fmtDS(b.to)+(b.partial?' (en curso)':'')),h('button',{class:'btn sm','aria-label':'Semana siguiente',onclick:()=>{UI.wk=addD(m,7);render()}},'›'),m!==monday(t)?h('button',{class:'btn sm',onclick:()=>{UI.wk=monday(t);render()}},'Esta semana'):null),
    h('div',{class:'row'},h('button',{class:'btn',onclick:()=>{const tx=balanceText(weekBalance(m));const done=ok=>toast(ok?'Resumen copiado':'No se pudo copiar');
        if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(tx).then(()=>done(true),()=>{dlg('Resumen de la semana',h('textarea',{readonly:true,style:'width:100%;min-height:220px'},tx),()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cerrar')],'sheet')});
        else dlg('Resumen de la semana',h('textarea',{readonly:true,style:'width:100%;min-height:220px'},tx),()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cerrar')],'sheet')}},'📋 Copiar resumen'),
      h('button',{class:'btn pri',onclick:()=>window.print()},'🖨 Imprimir')))));
  if(!c.days){app.append(h('div',{class:'card'},h('p',{class:'muted'},'Esta semana es anterior al inicio del seguimiento o aún no ha empezado.')));return}
  const mx=Math.max(c.cls,c.study,c.habH,1);
  app.append(h('div',{class:'card'},h('h3',{},'Horas de la semana'),
    bars([{l:'Clase',v:c.cls,t:f1(c.cls)+' h'},{l:'Estudio',v:c.study,t:f1(c.study)+' h'},{l:'Práctica y otros hábitos de tiempo',v:c.habH,t:f1(c.habH)+' h'}],{max:mx}),
    h('div',{class:'small'},'Clase',dlt(c.cls,p&&p.cls,f1,' h'),h('br'),'Estudio',dlt(c.study,p&&p.study,f1,' h'),h('br'),'Práctica',dlt(c.habH,p&&p.habH,f1,' h')),
    h('p',{class:'muted small'},c.sessions+' sesiones registradas ('+f1(c.sessMin/60)+' h). Las horas incluyen lo apuntado a mano y las sesiones.')));
  app.append(h('div',{class:'grid g2'},
    h('div',{class:'card'},h('h3',{},'Hábitos y descanso'),h('div',{class:'big'},c.pct==null?'—':Math.round(c.pct*100)+' %'),h('div',{class:'small'},'Cumplimiento de hábitos',p&&p.pct!=null&&c.pct!=null?dlt(Math.round(c.pct*100),Math.round(p.pct*100),x=>x,' pts'):null),
      h('div',{class:'small',style:'margin-top:6px'},c.sleep==null?'Sueño: sin datos':'Sueño medio: '+f1(c.sleep)+' h',c.sleep!=null&&p&&p.sleep!=null?dlt(c.sleep,p.sleep,f1,' h'):null),
      c.mood!=null||c.energy!=null?h('div',{class:'small',style:'margin-top:4px'},(c.mood!=null?'Ánimo medio: '+f1(c.mood)+'/5 ('+c.moodN+' días)':'')+(c.mood!=null&&c.energy!=null?' · ':'')+(c.energy!=null?'Energía media: '+f1(c.energy)+'/5 ('+c.energyN+' días)':''),c.mood!=null&&p&&p.mood!=null?dlt(c.mood,p.mood,f1,''):null):null),
    h('div',{class:'card'},h('h3',{},'Clases y entregas'),h('div',{class:'small'},c.att?'Asistencia: '+c.att.yes+' asistidas · '+c.att.no+' faltas'+(c.att.just?' · '+c.att.just+' justificadas':''):'Asistencia: sin clases registradas'),
      h('div',{class:'small'},'Entregas de la semana: '+b.tasks.done+' de '+b.tasks.due+' hechas'),b.tasks.overdue?h('div',{class:'small'},b.tasks.overdue+' tareas atrasadas'):null,
      c.reviews?h('div',{class:'small'},c.reviews+' repasos hechos'):null)));
  if(b.goals.late.length||b.projects.length)app.append(h('div',{class:'card'},h('h3',{},'Proyectos y objetivos'),
    b.goals.late.map(g=>h('div',{class:'item'},h('span',{class:'name'},'⚠ '+g.title),h('span',{class:'pill bad'},'Vencido'))),
    b.projects.filter(x=>x.r.pct!=null).map(x=>h('div',{class:'item'},h('span',{class:'name'},x.p.name),h('span',{class:'pill na'},Math.round(x.r.pct*100)+' %'+(x.r.daysLeft!=null&&x.r.daysLeft>=0?' · '+x.r.daysLeft+' d':''))))));
  app.append(h('div',{class:'card'},h('h3',{},'Próxima semana ('+fmtDS(b.next.from)+' – '+fmtDS(b.next.to)+')'),
    h('div',{class:'small'},b.next.classes+' clases · '+b.next.events.length+' eventos · '+b.next.deliveries.length+' entregas'+(b.next.reviews?' · '+b.next.reviews+' repasos':'')),
    b.next.events.slice(0,6).map(o=>h('div',{class:'item'},h('span',{class:'pill na'},fmtDS(o.date)),h('span',{class:'name'},evIconOf(o.e)+' '+o.e.title))),
    b.next.deliveries.slice(0,6).map(x=>h('div',{class:'item'},h('span',{class:'pill mid'},fmtDS(x.due)),h('span',{class:'name'},'✅ '+x.title)))));
  const n=b.note;
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('h3',{style:'margin:0'},'Notas de la semana'),h('button',{class:'btn sm',onclick:()=>editWeekNote(m)},n?'Editar':'+ Añadir')),
    n?[n.well?h('p',{class:'small'},h('b',{},'Ha ido bien: '),n.well):null,n.improve?h('p',{class:'small'},h('b',{},'A mejorar: '),n.improve):null,n.focus?h('p',{class:'small'},h('b',{},'Foco de la próxima semana: '),n.focus):null]:h('p',{class:'muted small'},'Anota qué ha ido bien, qué mejorar y en qué te centras la próxima semana.')));
}
function vInforme(app){
  const mode=UI.repMode||'mes';
  app.append(h('div',{class:'seg s3 noprint',style:'margin-bottom:10px'},[['mes','Mensual'],['sem','Semanal'],['cmp','Comparar']].map(([k,l])=>h('button',{type:'button',class:mode===k?'on yes':'','aria-pressed':String(mode===k),onclick:()=>{UI.repMode=k;render()}},l))));
  (mode==='sem'?vBalance:mode==='cmp'?vComparar:vInformeMes)(app);
}

/* =====================================================================
   PLANTILLAS DE TAREAS: listas de pasos reutilizables
   ===================================================================== */
function editTemplate(x){
  const isNew=!x.id;
  form(isNew?'Nueva plantilla':'Editar plantilla',[
    {k:'name',label:'Nombre (será el título de la tarea)'},{k:'subject',label:'Asignatura (opcional)',t:'select',opts:[['','—'],...S.subjects.map(s=>[s.id,s.name])]},
    {k:'est',label:'Tiempo estimado (h)',t:'number'},{k:'priority',label:'Prioridad',t:'select',opts:[['low','Baja'],['mid','Media'],['high','Alta']]},
    {k:'stepsTxt',label:'Pasos (uno por línea)',t:'textarea'}],
    Object.assign({},x,{stepsTxt:(x.steps||[]).join('\n')}),
    v=>{if(!String(v.name||'').trim())return'Escribe el nombre';const o={name:v.name.trim(),subject:v.subject||'',est:+v.est>0?+v.est:1,priority:v.priority||'mid',steps:String(v.stepsTxt||'').split('\n').map(s=>s.trim()).filter(Boolean),mod:nowISO()};
      S.templates=S.templates||[];if(isNew)S.templates.push(Object.assign({id:uid('tp')},o));else Object.assign(S.templates.find(q=>q.id===x.id),o);save();render()},
    isNew?null:()=>{S.templates=S.templates.filter(q=>q.id!==x.id);save();render()});
}
function pickTemplate(){
  const l=S.templates||[],close=function(){this.closest('dialog').close()};
  dlg('Nueva tarea desde plantilla',h('div',{},l.length?l.map(tp=>h('div',{class:'item',style:'cursor:pointer',onclick:function(){this.closest('dialog').close();editTask(taskFromTemplate(tp))}},h('div',{class:'name'},tp.name,h('div',{class:'tgt'},(tp.steps||[]).length+' pasos · '+tp.est+' h'))))
    :h('p',{class:'muted'},'Aún no hay plantillas. Créalas en la parte de abajo de Tareas.')),()=>[h('button',{class:'btn',type:'button',onclick:close},'Cancelar')],'sheet');
}
function templatesCard(app){
  const l=S.templates||[];
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('h3',{style:'margin:0'},'Plantillas de tareas'),h('button',{class:'btn sm',onclick:()=>editTemplate({name:'',subject:'',est:1,priority:'mid',steps:[]})},'+ Plantilla')),
    h('p',{class:'muted small'},'Listas de pasos que reutilizas: «+ Desde plantilla» crea una tarea con sus subtareas. También puedes guardar una tarea existente como plantilla desde su formulario.'),
    l.length?l.map(tp=>h('div',{class:'item',style:'cursor:pointer',onclick:()=>editTemplate(tp)},h('span',{class:'name'},tp.name),h('span',{class:'muted small'},(tp.steps||[]).length+' pasos'))):h('p',{class:'muted small'},'Sin plantillas.')));
}
function vTareas(app){vTareasBase(app);templatesCard(app)}


/* =====================================================================
   ETIQUETAS: chips, filtros y gestión (renombrar / quitar)
   ===================================================================== */
const tagChips=x=>h('span',{class:'row small',style:'gap:4px;flex-wrap:wrap'},tagsOf(x).map(t=>h('span',{class:'pill na'},'#'+t)));
const tagHint=()=>{const a=allTags().slice(0,12).map(o=>o.tag);return a.length?'Existentes: '+a.join(', '):'Ejemplo: examen, repertorio, urgente'};
function tagFilterSelect(key){const l=allTags();if(!l.length&&!UI[key])return null;return h('select',{'aria-label':'Etiqueta',onchange:e=>{UI[key]=e.target.value;render()}},[['','Todas las etiquetas'],...l.map(o=>[o.tag,'#'+o.tag+' ('+o.n+')'])].map(o=>h('option',{value:o[0],selected:(UI[key]||'')===o[0]},o[1])))}
function tagsCard(app){
  const l=allTags();
  app.append(h('div',{class:'card'},h('h2',{},'Etiquetas'),h('p',{class:'muted small'},'Las etiquetas se ponen al editar una tarea o una sesión y sirven para filtrar. Aquí puedes renombrarlas (si el nuevo nombre ya existe, se unen) o quitarlas.'),
    l.length?l.map(o=>h('div',{class:'item'},h('span',{class:'name'},'#'+o.tag),h('span',{class:'muted small'},o.n+(o.n===1?' elemento':' elementos')),
      h('button',{class:'btn sm','aria-label':'Renombrar etiqueta '+o.tag,onclick:()=>form('Renombrar etiqueta',[{k:'name',label:'Nuevo nombre (si ya existe, se unen)'}],{name:o.tag},v=>{const n=parseTags(v.name)[0];if(!n)return'Escribe un nombre';(async()=>{if(!await protect('renombrar la etiqueta «'+o.tag+'»'))return;renameTag(o.tag,n);if(UI.taskTag&&UI.taskTag.toLowerCase()===o.tag.toLowerCase())UI.taskTag=n;if(UI.sessTag&&UI.sessTag.toLowerCase()===o.tag.toLowerCase())UI.sessTag=n;render()})()})},'Renombrar'),
      h('button',{class:'btn sm dan','aria-label':'Quitar etiqueta '+o.tag,onclick:async()=>{if(!confirm('Se quitará la etiqueta «'+o.tag+'» de '+o.n+' elementos (no se borra nada más). ¿Seguir?'))return;if(!await protect('quitar la etiqueta «'+o.tag+'»'))return;deleteTag(o.tag);if(UI.taskTag&&UI.taskTag.toLowerCase()===o.tag.toLowerCase())UI.taskTag='';if(UI.sessTag&&UI.sessTag.toLowerCase()===o.tag.toLowerCase())UI.sessTag='';render()}},'Quitar'))):h('p',{class:'muted small'},'Aún no hay etiquetas.')));
}

/* =====================================================================
   ESTADÍSTICAS COMPARATIVAS: dentro de «Informe» (Mensual | Semanal | Comparar)
   ===================================================================== */
const CMP_PRESETS=[['mes','Este mes frente al anterior'],['sem','Esta semana frente a la anterior'],['30','Últimos 30 días frente a los 30 anteriores'],['custom','Elegir dos meses']];
function cmpRows(r){
  const a=r.a,b=r.b,f1=x=>(Math.round(x*10)/10).toString().replace('.',','),pc=x=>x==null?null:Math.round(x*100);
  const attPct=x=>x&&x.att&&(x.att.yes+x.att.no)>0?x.att.yes/(x.att.yes+x.att.no):null;
  const tk=x=>x&&x.due>0?x.done/x.due:null;
  return[
    ['Horas de clase',a.cls,b&&b.cls,f1,' h',0],['Horas de estudio',a.study,b&&b.study,f1,' h',1],['Horas de hábitos de tiempo',a.habH,b&&b.habH,f1,' h',1],
    ['Sesiones registradas',a.sessions,b&&b.sessions,x=>''+x,'',1],['Cumplimiento de hábitos',pc(a.pct),b&&pc(b.pct),x=>x+' %',' pts',1],
    ['Sueño medio',a.sleep,b&&b.sleep,f1,' h',0],['Ánimo medio (1-5)',a.mood,b&&b.mood,f1,'',1],['Energía media (1-5)',a.energy,b&&b.energy,f1,'',1],['Asistencia a clase',pc(attPct(a)),b&&pc(attPct(b)),x=>x+' %',' pts',1],
    ['Entregas hechas',pc(tk(r.tasksA)),r.tasksB&&pc(tk(r.tasksB)),x=>x+' %',' pts',1],['Repasos hechos',a.reviews,b&&b.reviews,x=>''+x,'',1]];
}
function vComparar(app){
  const key=UI.cmpKey||'mes',{A,B}=cmpPreset(key),same=UI.cmpSame!==false,r=comparePeriods(A,B,same),months=[];
  for(let i=0,m=today().slice(0,7);i<24;i++,m=prevMonth(m))months.push(m);
  const lab=P=>P.from.slice(0,7)===P.to.slice(0,7)&&P.from.endsWith('-01')?MONN[+P.from.slice(5,7)-1]+' '+P.from.slice(0,4):fmtDS(P.from)+' – '+fmtDS(P.to);
  app.append(h('div',{class:'card noprint'},h('h2',{},'Comparar periodos'),
    h('div',{class:'row'},h('select',{'aria-label':'Comparación',onchange:e=>{UI.cmpKey=e.target.value;render()}},CMP_PRESETS.map(o=>h('option',{value:o[0],selected:key===o[0]},o[1]))),
      key==='custom'?[h('select',{'aria-label':'Mes A',onchange:e=>{UI.cmpA=e.target.value;render()}},months.map(m=>h('option',{value:m,selected:(UI.cmpA||months[0])===m},MONN[+m.slice(5)-1]+' '+m.slice(0,4)))),h('span',{class:'muted'},'frente a'),
        h('select',{'aria-label':'Mes B',onchange:e=>{UI.cmpB=e.target.value;render()}},months.map(m=>h('option',{value:m,selected:(UI.cmpB||prevMonth(UI.cmpA||months[0]))===m},MONN[+m.slice(5)-1]+' '+m.slice(0,4))))]:null),
    h('label',{class:'row small',style:'gap:8px;margin-top:8px'},h('input',{type:'checkbox',checked:same,onchange:e=>{UI.cmpSame=e.target.checked;render()}}),'Si el periodo actual está a medias, comparar con los mismos días del otro')));
  if(!r.da.length){app.append(h('div',{class:'card'},h('p',{class:'muted'},'El primer periodo no tiene días con seguimiento (es anterior al inicio o aún no ha empezado).')));return}
  if(!r.db.length){app.append(h('div',{class:'card'},h('p',{class:'muted'},'El segundo periodo es anterior al inicio del seguimiento: no hay con qué comparar.')))}
  const pill=(c,d,dir,u,f)=>{if(c==null||d==null)return h('span',{class:'muted small'},'—');const x=c-d;if(Math.abs(x)<1e-9)return h('span',{class:'pill na'},'=');return h('span',{class:'pill '+(dir?(x*dir>0?'good':'bad'):'na')},(x>0?'+':'−')+f(Math.abs(x))+(u||''))};
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('b',{},'A: '+lab(A)+' ('+r.da.length+' días)'),h('b',{},'B: '+lab(B)+' ('+r.db.length+' días'+(r.same?', mismos días':'')+')')),
    h('table',{class:'rt'},h('thead',{},h('tr',{},['','A','B','Cambio'].map(x=>h('th',{},x)))),h('tbody',{},cmpRows(r).map(([l,ca,cb,f,u,dir])=>h('tr',{},h('td',{'data-l':''},l),h('td',{'data-l':'A'},ca==null?'—':f(ca)+(u===' h'?' h':'')),h('td',{'data-l':'B'},cb==null?'—':f(cb)+(u===' h'?' h':'')),h('td',{'data-l':'Cambio'},pill(ca,cb,dir,u,f))))))));
  const up=r.habits.filter(x=>x.d>=0.05).sort((p,q)=>q.d-p.d).slice(0,5),down=r.habits.filter(x=>x.d<=-0.05).sort((p,q)=>p.d-q.d).slice(0,5);
  if(r.habits.length)app.append(h('div',{class:'grid g2'},
    h('div',{class:'card'},h('h3',{},'Hábitos que han mejorado'),up.length?up.map(x=>h('div',{class:'item'},h('span',{class:'name'},x.h.name),h('span',{class:'muted small'},Math.round(x.b*100)+' % → '+Math.round(x.a*100)+' %'),h('span',{class:'pill good'},'+'+Math.round(x.d*100)+' pts'))):h('p',{class:'muted small'},'Ninguno con un cambio apreciable.')),
    h('div',{class:'card'},h('h3',{},'Hábitos que han bajado'),down.length?down.map(x=>h('div',{class:'item'},h('span',{class:'name'},x.h.name),h('span',{class:'muted small'},Math.round(x.b*100)+' % → '+Math.round(x.a*100)+' %'),h('span',{class:'pill bad'},'−'+Math.round(-x.d*100)+' pts'))):h('p',{class:'muted small'},'Ninguno con un cambio apreciable.'))));
  else if(r.db.length)app.append(h('div',{class:'card'},h('p',{class:'muted small'},'Aún no hay datos suficientes de hábitos en los dos periodos para compararlos.')));
  if(r.subjects.length)app.append(h('div',{class:'card'},h('h3',{},'Horas de estudio por asignatura'),
    r.subjects.sort((p,q)=>q.a-p.a).map(x=>h('div',{class:'item'},h('span',{class:'name'},x.s.name),h('span',{class:'muted small'},(Math.round(x.b*10)/10).toString().replace('.',',')+' h → '+(Math.round(x.a*10)/10).toString().replace('.',',')+' h'),
      h('span',{class:'pill '+(Math.abs(x.d)<0.05?'na':x.d>0?'good':'bad')},(Math.abs(x.d)<0.05?'=':(x.d>0?'+':'−')+(Math.round(Math.abs(x.d)*10)/10).toString().replace('.',',')+' h'))))));
}

/* =====================================================================
   SUGERENCIAS PARA HOY (asistente local) y sus reglas
   ===================================================================== */
function suggestionsGroup(app,date){
  if(date!==today())return;const l=suggestions(date);if(!l.length)return;
  app.append(group('sug',h('span',{class:'gtitle'},'Sugerencias para hoy'),l.length+'',[
    l.slice(0,5).map(s=>h('div',{class:'item',style:'align-items:center;gap:8px'},h('span',{class:'pill '+(s.level==='bad'?'bad':'mid')},s.icon),h('span',{class:'name',style:'cursor:pointer',onclick:()=>{UI.tab=s.go.tab;if(s.go.est)UI.estTab=s.go.est;if(s.go.mode)UI.repMode=s.go.mode;render()}},s.text),
      h('button',{class:'btn sm','aria-label':'Posponer: '+s.text,onclick:()=>{S.settings.sugSnooze=S.settings.sugSnooze||{};S.settings.sugSnooze[s.id]=addD(date,1);save();render()}},'Posponer'))),
    l.length>5?h('p',{class:'muted small'},'… y '+(l.length-5)+' más.'):null],'var(--accent)'));
}
function sugCard(app){
  const st=S.settings,cfg=sugCfg(),c=()=>st.sug||(st.sug={});
  const num=(k,label,min,max)=>h('label',{class:'f'},h('span',{},label),h('input',{type:'number',min,max,value:cfg[k],'aria-label':label,onchange:e=>{const v=Math.round(+e.target.value);if(v>=min&&v<=max){c()[k]=v;save();render()}else{toast('Valor entre '+min+' y '+max);e.target.value=cfg[k]}}}));
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('h2',{style:'margin:0'},'Sugerencias y avisos'),h('button',{class:'btn sm',onclick:()=>{st.sug={};st.sugSnooze={};save();render()}},'Restablecer')),
    h('p',{class:'muted small'},'Reglas que se calculan solo con tus datos en este dispositivo (no se envía nada). Aparecen en Hoy como «Sugerencias para hoy»; «Posponer» las oculta hasta mañana.'),
    SUG_RULES.map(([k,l])=>h('div',{class:'item'},h('span',{class:'name'},l),h('div',{class:'seg s2',style:'min-width:150px'},[[false,'Activa'],[true,'Apagada']].map(([v,t])=>h('button',{type:'button',class:(!!cfg.off[k])===v?'on yes':'','aria-pressed':String((!!cfg.off[k])===v),'aria-label':t+': '+l,onclick:()=>{const o=c().off=c().off||{};if(v)o[k]=true;else delete o[k];save();render()}},t))))),
    num('dueDays','Avisar de entregas que vencen en los próximos (días)',1,30),num('pieceDays','Avisar de piezas sin practicar desde hace (días)',1,60),num('lowPct','Mínimo de cumplimiento semanal de hábitos (%)',10,100)));
}


/* =====================================================================
   PASOS → EJERCICIO (Ajustes)
   ===================================================================== */
function stepsCard(app){
  const st=S.settings,cfg=stepsCfg(),c=()=>st.steps||(st.steps={}),qty=S.habits.filter(h=>h.type==='qty');
  const exOpts=[['','— ninguno —'],...qty.filter(h=>h.unit==='min'||h.unit==='h').map(h=>[h.id,h.name+' ('+h.unit+')'])],stOpts=[['','— ninguno —'],...qty.map(h=>[h.id,h.name+(h.unit?' ('+h.unit+')':'')])];
  const sel=(label,key,opts,val)=>h('label',{class:'f'},h('span',{},label),h('select',{'aria-label':label,onchange:e=>{c()[key]=e.target.value;save();render()}},opts.map(o=>h('option',{value:o[0],selected:val===o[0]},o[1]))));
  const num=(key,label,min,max,val,step)=>h('label',{class:'f'},h('span',{},label),h('input',{type:'number',min,max,step:step||1,value:val,'aria-label':label,onchange:e=>{const v=+e.target.value;if(isFinite(v)&&v>=min&&v<=max){c()[key]=v;save();render()}else{toast('Valor entre '+fmtMiles(min)+' y '+fmtMiles(max));e.target.value=val}}}));
  const ex=(n)=>fmtMiles(n)+' pasos → '+(Math.round(stepsToMin(n,cfg)))+' min';
  app.append(h('div',{class:'card'},h('h2',{},'Pasos y ejercicio'),
    h('p',{class:'muted small'},'Los pasos de un día suman minutos al hábito de ejercicio sin apuntarlo dos veces. Referencia científica: caminar a unos 100 pasos por minuto o más equivale a intensidad moderada (≈3 MET; Tudor-Locke y cols., British Journal of Sports Medicine, 2018).'),
    h('div',{class:'banner'},'Ojo: los pasos del día a día no se dan a paso ligero, así que 10.000 pasos no son 100 minutos de ejercicio. Por eso solo cuentan los pasos por encima de una base diaria. La base de 5.000 es una estimación prudente mía, no una regla validada: ajústala a tu vida.'),
    h('div',{class:'seg s2',style:'margin-bottom:8px'},[[false,'Activado'],[true,'Desactivado']].map(([v,t])=>h('button',{type:'button',class:(!!cfg.off)===v?'on yes':'','aria-pressed':String((!!cfg.off)===v),onclick:()=>{c().off=v;save();render()}},t))),
    sel('Hábito donde apuntas los pasos','steps',stOpts,cfg.steps),sel('Hábito de ejercicio que suma los minutos','ex',exOpts,cfg.ex),
    num('perMin','Pasos por minuto de ejercicio (50 a 200)',50,200,cfg.perMin),num('base','Pasos de base que no cuentan (0 a 20.000)',0,20000,cfg.base,500),
    h('p',{class:'small'},'Ejemplos con tus valores: ',[5000,8000,10000,15000].map(n=>ex(n)).join(' · ')),
    h('div',{class:'row',style:'margin:8px 0'},cfg.steps?h('button',{class:'btn',onclick:stepsPasteFlow},'📋 Pegar pasos (Atajos / Salud)'):null),
    h('details',{style:'margin:6px 0'},h('summary',{style:'cursor:pointer;font-weight:600'},'Cómo traer los pasos de la app Salud (iPhone)'),h('ol',{class:'small'},
      h('li',{},'En la app Atajos crea un atajo nuevo y llámalo «Pasos para Mi Tracker».'),h('li',{},'Añade la acción «Buscar muestras de Salud»: tipo Pasos, fecha de inicio «es hoy».'),h('li',{},'Añade «Calcular estadísticas» con la operación Suma.'),h('li',{},'Añade «Copiar al portapapeles».'),h('li',{},'Ejecuta el atajo (puedes automatizarlo cada noche en Atajos → Automatización → Hora del día) y pulsa aquí «Pegar pasos».'),
      h('li',{},'Los nombres exactos de las acciones pueden variar según tu versión de iOS. También puedes pegar varias líneas con fecha, por ejemplo «12/11/2026: 8423».'))),
    !qty.some(h=>String(h.unit).toLowerCase()==='pasos')?h('button',{class:'btn',onclick:()=>{const e0=S.habits.find(x=>x.id===cfg.ex)||S.habits.find(x=>/^ejercicio/i.test(x.name));const nh={id:uid('h'),name:'Pasos',cat:(e0||S.cats[0]||{}).cat||(S.cats[0]||{}).id,type:'qty',mode:'daily',sense:'min',nature:'habit',unit:'pasos',od:10000,ow:null,om:null,freq:null,from:'',to:'',noct:false,days:[],active:true,role:''};S.habits.push(nh);c().steps=nh.id;save();render();toast('Hábito «Pasos» creado')}},'+ Crear el hábito «Pasos»'):null));
}


/* =====================================================================
   ASPECTO: estilo Acogedor / Clásico, paleta, saludo
   ===================================================================== */
const WARM_NAMES=[['terracota','Terracota','#a8461f'],['salvia','Salvia','#3d6a4f'],['lavanda','Lavanda','#68489e'],['miel','Miel','#855404']];
const FRASES=['Con calma y constancia.','Un paso cada vez.','Hoy cuenta, y lo estás haciendo bien.','Lo importante primero, sin prisa.','Cada pequeño avance suma.','Cuídate también hoy.','Respira: puedes con esto.'];
function greetText(hr,name){const g=hr<6?'Buenas noches':hr<13?'Buenos días':hr<20?'Buenas tardes':'Buenas noches',e=hr<6?'🌙':hr<13?'☀️':hr<20?'🌤️':'🌙';return e+' '+g+(String(name||'').trim()?', '+String(name).trim():'')}
function greeting(app,date){
  const c=lookCfg();if(c.look!=='acogedor'||!c.greet||date!==today())return;const d=new Date();
  app.append(h('div',{class:'greet'},greetText(d.getHours(),c.name),h('small',{},FRASES[d.getDay()])));
}
function lookCard(app){
  const st=S.settings,c=lookCfg(),seg=(opts,cur,fn,label)=>h('div',{class:'seg s2',style:'margin-bottom:8px','aria-label':label},opts.map(([v,t])=>h('button',{type:'button',class:cur===v?'on yes':'','aria-pressed':String(cur===v),onclick:()=>fn(v)},t)));
  app.append(h('div',{class:'card'},h('h2',{},'Aspecto'),
    h('p',{class:'muted small'},'«Acogedor» usa tonos cálidos y esquinas suaves. «Clásico» es el aspecto anterior. El modo claro u oscuro se elige más abajo.'),
    seg([['acogedor','Acogedor'],['clasico','Clásico']],c.look,v=>{st.look=v;save();render()},'Estilo'),
    seg([[true,'Botón «+» visible'],[false,'Sin botón «+»']],st.fab!==false,v=>{st.fab=v;save();render()},'Botón rápido'),
    c.look==='acogedor'?[h('div',{class:'small muted',style:'margin:6px 0'},'Color principal'),
      h('div',{class:'row',style:'margin-bottom:8px'},WARM_NAMES.map(([k,l,col])=>h('button',{type:'button',class:'btn sm'+(c.warm===k?' pri':''),'aria-pressed':String(c.warm===k),'aria-label':'Color '+l,onclick:()=>{st.warm=k;save();render()}},h('span',{'aria-hidden':'true',style:'display:inline-block;width:12px;height:12px;border-radius:50%;background:'+col+';border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.25)'}),l))),
      seg([[true,'Saludo en Hoy'],[false,'Sin saludo']],c.greet,v=>{st.greet=v;save();render()},'Saludo'),
      h('label',{class:'f'},h('span',{},'Tu nombre para el saludo (opcional, solo se guarda en este dispositivo)'),h('input',{type:'text',maxlength:30,value:c.name,'aria-label':'Tu nombre',onchange:e=>{st.name=e.target.value.trim().slice(0,30);save();render()}}))]:null));
}


/* ---------- importar pasos: pegar desde el portapapeles ---------- */
function stepsPasteFlow(){
  const manual=()=>{const ta=h('textarea',{'aria-label':'Pasos pegados',placeholder:'8423\n\no varias líneas: 12/11/2026: 8423',style:'width:100%;min-height:140px'});
    dlg('Pegar pasos',h('div',{},h('p',{class:'muted small'},'Pega aquí el texto que copió tu atajo de Salud (solo el número de pasos, o una línea por día con su fecha).'),ta),
      ()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cancelar'),h('button',{class:'btn pri',type:'button',onclick:function(){const t=ta.value;this.closest('dialog').close();stepsPreview(t)}},'Revisar')],'sheet')};
  if(navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(t=>{if(parseSteps(t).rows.length)stepsPreview(t);else manual()},()=>manual());else manual();
}
function stepsPreview(text){
  const p=parseSteps(text),cfg=stepsCfg(),t=today(),close=h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cerrar');
  if(!p.rows.length){dlg('No se pueden importar los pasos',h('div',{},h('div',{class:'banner err'},'No he encontrado ningún número de pasos en el texto.'),h('p',{class:'muted small'},'No se ha cambiado nada.')),()=>[close],'sheet');return}
  const st={day:'hoy',mode:'replace'},body=h('div',{});
  const draw=()=>{body.innerHTML='';
    const rows=p.rows.map(r=>Object.assign({},r,{date:r.date||(st.day==='ayer'?addD(t,-1):t)})).map(r=>{const old=raw(cfg.steps,r.date),why=r.date>t?'futuro':r.date<S.settings.start?'anterior al inicio':'';return Object.assign(r,{old:num(old)?old:null,why,ok:!why&&r.steps>=0})});
    st.rows=rows;
    if(!cfg.steps)body.append(h('div',{class:'banner err'},'Primero crea el hábito «Pasos» en Ajustes → Pasos y ejercicio.'));
    if(p.rows.some(r=>!r.date))body.append(h('label',{class:'f'},h('span',{},'Día al que se apuntan'),h('select',{'aria-label':'Día',onchange:e=>{st.day=e.target.value;draw()}},[['hoy','Hoy ('+fmtDS(t)+')'],['ayer','Ayer ('+fmtDS(addD(t,-1))+')']].map(o=>h('option',{value:o[0],selected:st.day===o[0]},o[1])))));
    body.append(h('table',{},h('thead',{},h('tr',{},['Día','Ahora','Nuevo','Suma al ejercicio'].map(x=>h('th',{},x)))),h('tbody',{},rows.map(r=>h('tr',{},h('td',{},fmtDS(r.date)+(r.why?' ('+r.why+': se omite)':'')),h('td',{},r.old==null?'—':fmtMiles(r.old)),h('td',{},fmtMiles(r.steps)),h('td',{},stepsToMin(r.steps,cfg)>0?'+'+Math.round(stepsToMin(r.steps,cfg))+' min':'—'))))));
    if(p.bad.length)body.append(h('p',{class:'muted small'},p.bad.length+' líneas sin números válidos se han ignorado.'));
    if(rows.some(r=>r.ok&&r.old!=null&&r.old!==r.steps))body.append(h('label',{class:'f'},h('span',{},'Si el día ya tiene pasos'),h('select',{'aria-label':'Si ya hay pasos',onchange:e=>{st.mode=e.target.value}},[['replace','Sustituir por el nuevo valor'],['keep','Conservar el que ya había']].map(o=>h('option',{value:o[0],selected:st.mode===o[0]},o[1])))))};
  draw();
  dlg('Importar pasos: vista previa',body,()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cancelar'),
    h('button',{class:'btn pri',type:'button',onclick:async function(){const d=this.closest('dialog');if(!cfg.steps){toast('Falta el hábito «Pasos»');return}
      const todo=st.rows.filter(r=>r.ok&&(st.mode==='replace'||r.old==null));if(!todo.length){toast('No hay nada que importar');return}
      if(!await protect('importar pasos'))return;todo.forEach(r=>setLog(r.date,cfg.steps,r.steps));save();d.close();render();toast(todo.length+(todo.length===1?' día de pasos importado':' días de pasos importados'))}},'Importar')],'sheet');
}


/* ---------- pegar eventos del Calendario ---------- */
function calPasteFlow(){
  const manual=()=>{const ta=h('textarea',{'aria-label':'Eventos pegados',placeholder:'2026-11-12 18:00 | Ensayo | Aula 3',style:'width:100%;min-height:160px'});
    dlg('Pegar eventos del Calendario',h('div',{},h('p',{class:'muted small'},'Pega aquí el texto que copió tu atajo: una línea por evento («2026-11-12 18:00 | Título | Lugar»).'),ta),
      ()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cancelar'),h('button',{class:'btn pri',type:'button',onclick:function(){const t=ta.value;this.closest('dialog').close();calPreview(t)}},'Revisar')],'sheet')};
  if(navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(t=>{if(parseCalText(t).rows.length)calPreview(t);else manual()},()=>manual());else manual();
}
function calPreview(text){
  const p=parseCalText(text),close=h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cerrar');
  if(!p.rows.length){dlg('No se pueden importar los eventos',h('div',{},h('div',{class:'banner err'},'No he encontrado eventos válidos en el texto. Cada línea debe ser «fecha hora | título».'),p.bad.length?h('p',{class:'muted small'},'Primera línea no válida: '+p.bad[0].slice(0,80)):null,h('p',{class:'muted small'},'No se ha cambiado nada.')),()=>[close],'sheet');return}
  const seen=new Set(),fresh=[],known={};p.rows.forEach(r=>{const k=calKey(r.date,r.time,r.title),w=calKnown(r);if(w){known[w]=(known[w]||0)+1}else if(!seen.has(k)){seen.add(k);fresh.push(r)}});
  const nk=Object.values(known).reduce((a,b)=>a+b,0),plan={type:'other'};
  const body=h('div',{},h('p',{},h('b',{},fresh.length+' eventos nuevos'),nk?' · '+nk+' ya existen y se omiten ('+Object.entries(known).map(([k,v])=>v+' '+(k==='evento'?'eventos':k==='clase'?'clases del horario':'entregas')).join(', ')+')':'','.'),
    p.bad.length?h('div',{class:'banner'},p.bad.length+' líneas no válidas se han ignorado.'):null,p.over?h('div',{class:'banner'},'Solo se leen las primeras 400 líneas ('+p.over+' más se ignoran).'):null,
    h('div',{},fresh.slice(0,8).map(x=>h('div',{class:'item'},h('span',{class:'pill na'},fmtDS(x.date)+(x.time?' '+x.time:'')),h('span',{class:'name'},x.title)))),fresh.length>8?h('p',{class:'muted small'},'… y '+(fresh.length-8)+' más'):null,
    h('label',{class:'f'},h('span',{},'Tipo para los eventos importados'),h('select',{'aria-label':'Tipo',onchange:e=>{plan.type=e.target.value}},(S.evTypes||[]).map(t=>[t.id,t.icon+' '+t.name]).map(o=>h('option',{value:o[0],selected:o[0]==='other'},o[1])))));
  dlg('Importar eventos del Calendario: vista previa',body,()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cancelar'),
    fresh.length?h('button',{class:'btn pri',type:'button',onclick:async function(){const d=this.closest('dialog');if(!await protect('importar eventos del Calendario'))return;
      fresh.forEach(x=>S.events.push({id:uid('e'),title:x.title,type:plan.type||'other',date:x.date,time:x.time,subject:'',notes:x.notes,mod:nowISO()}));save();d.close();render();toast(fresh.length+(fresh.length===1?' evento importado':' eventos importados'))}},'Importar '+fresh.length):null],'sheet');
}


/* =====================================================================
   PAUSAS DE VARIOS DÍAS (viaje, enfermedad, exámenes…)
   ===================================================================== */
const catName=id=>{const c=S.cats.find(x=>x.id===id);return c?c.name:null};
function editPause(x){
  const isNew=!x.id;
  form(isNew?'Nueva pausa':'Editar pausa',[
    {k:'label',label:'Motivo (opcional)'},{k:'from',label:'Desde',t:'date'},{k:'to',label:'Hasta (incluido)',t:'date'},
    {k:'cat',label:'Qué hábitos se pausan',t:'select',opts:[['','Todos los hábitos'],...S.cats.map(c=>[c.id,'Solo: '+c.name])],hint:'Los días sin registrar no cuentan como fallo ni rompen la racha. Si apuntas algo en esos días, cuenta con normalidad.'}],
    x,v=>{if(!v.from||!v.to)return'Elige las fechas';if(v.to<v.from)return'La fecha final debe ser igual o posterior a la inicial';S.pauses=S.pauses||[];const o={label:String(v.label||'').trim(),from:v.from,to:v.to,cat:v.cat||'',mod:nowISO()};
      if(isNew)S.pauses.push(Object.assign({id:uid('pz')},o));else Object.assign(S.pauses.find(q=>q.id===x.id),o);save();render()},
    isNew?null:()=>{S.pauses=S.pauses.filter(q=>q.id!==x.id);save();render()});
}
function pauseBanner(app,date){
  const l=pausesOn(date);if(!l.length)return;
  l.forEach(p=>app.append(h('div',{class:'banner'},'⏸ En pausa'+(p.label?': '+p.label:'')+' · hasta '+fmtDS(p.to)+(p.cat&&catName(p.cat)?' · solo «'+catName(p.cat)+'»':' · todos los hábitos')+'. ',
    h('button',{class:'btn sm',onclick:()=>{if(p.from>=date)S.pauses=S.pauses.filter(q=>q.id!==p.id);else p.to=addD(date,-1);save();render()}},'Terminar la pausa hoy'),h('button',{class:'btn sm',onclick:()=>editPause(p)},'Editar'))));
}
function pausesCard(app){
  const t=today(),l=(S.pauses||[]).slice().sort((a,b)=>b.from.localeCompare(a.from));
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('h2',{style:'margin:0'},'Pausas'),h('button',{class:'btn sm',onclick:()=>editPause({label:'',from:t,to:addD(t,6),cat:''})},'+ Pausa')),
    h('p',{class:'muted small'},'Para viajes, enfermedad o semanas de exámenes: durante una pausa, los días sin registrar no cuentan como fallo ni rompen la racha. También puedes pausarlos desde Hoy.'),
    l.length?l.map(p=>h('div',{class:'item',style:'cursor:pointer',onclick:()=>editPause(p)},h('span',{class:'name'},(p.label||'Pausa')+' · '+(p.cat&&catName(p.cat)?catName(p.cat):'todos los hábitos')),h('span',{class:'pill '+(p.from<=t&&t<=p.to?'mid':'na')},fmtDS(p.from)+' – '+fmtDS(p.to)))):h('p',{class:'muted small'},'Sin pausas.')));
}


/* =====================================================================
   CAPTURA RÁPIDA: botón «+» siempre visible
   ===================================================================== */
const quickDate=()=>UI.tab==='hoy'&&UI.date?UI.date:today();
function quickAdd(){
  const d=quickDate(),cfg=stepsCfg();
  const opts=[['✅','Tarea',()=>editTask({subject:'',title:'',assigned:today(),due:'',est:1,done:0,priority:'mid',status:'todo',notes:'',sub:[]})],
    ['📖','Sesión de estudio',()=>editSession({date:d,ref:'',min:null,activity:'Estudio',goal:'',notes:''})],
    ['📅','Evento',()=>editEvent({title:'',type:'other',date:d,time:'',subject:'',notes:''})],
    ['🔁','Tema para repasar',()=>editTopic({title:'',subject:'',start:d<=today()?d:today(),notes:'',status:'active'})],
    ...(cfg.steps?[['👟','Pegar pasos de Salud',stepsPasteFlow]]:[]),
    ['🥁','Metrónomo',metroDialog],
    ['⏸','Pausar hábitos',()=>editPause({label:'',from:d,to:addD(d,6),cat:''})]];
  dlg('Añadir',h('div',{class:'quick'},opts.map(([i,l,fn])=>h('button',{type:'button',onclick:function(){this.closest('dialog').close();fn()}},h('span',{'aria-hidden':'true'},i),l))),
    ()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cancelar')],'sheet');
}
function renderFab(){
  let b=document.getElementById('fab');const on=S.settings.fab!==false&&!document.querySelector('.lock');
  if(!b){b=h('button',{id:'fab',class:'fab',type:'button','aria-label':'Añadir rápido','aria-haspopup':'dialog',onclick:quickAdd},'+');document.body.append(b)}
  b.hidden=!on;
}


/* ---------- tarjeta «Plan de práctica de hoy» (Repertorio) ---------- */
function planCard(app){
  const st=S.settings,t=today(),total=+(st.plan&&st.plan.min)||45,plan=practicePlan(total,t);
  const instr=p=>(p.instrument&&hab(p.instrument))?p.instrument:'';
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('h2',{style:'margin:0'},'Plan de práctica de hoy'),
    h('label',{class:'row small',style:'gap:6px'},'Tengo',h('select',{'aria-label':'Minutos disponibles',onchange:e=>{st.plan=Object.assign({},st.plan,{min:+e.target.value});save();render()}},[15,20,30,45,60,90,120,150].map(m=>h('option',{value:m,selected:total===m},m+' min'))))),
    h('p',{class:'muted small'},'Reparto sugerido según la fecha de actuación, los días sin practicar, el estado de la pieza y el tempo. Se calcula en tu dispositivo; es una propuesta, no una norma.'),
    plan.items.length?[plan.items.map(it=>h('div',{class:'item',style:'align-items:center;gap:8px'},h('span',{class:'pill mid',style:'min-width:56px;text-align:center'},it.min+' min'),
        h('div',{class:'name'},it.piece.title,h('div',{class:'tgt'},it.why.length?it.why.join(' · '):'al día')),
        h('button',{class:'btn sm','aria-label':'Registrar sesión de '+it.piece.title,onclick:()=>editSession({date:t,ref:instr(it.piece),min:it.min,activity:'Práctica',goal:'',notes:'',piece:it.piece.id})},'Registrar'))),
      h('div',{class:'row',style:'margin-top:8px'},h('button',{class:'btn pri',onclick:()=>{const ok=plan.items.filter(it=>instr(it.piece)),skip=plan.items.length-ok.length;
        if(!ok.length){toast('Elige un instrumento en cada pieza para registrar el plan entero');return}
        if(!confirm('Se registrarán '+ok.length+' sesiones de hoy ('+ok.reduce((a,it)=>a+it.min,0)+' min)'+(skip?'; '+skip+' sin instrumento se omiten':'')+'. ¿Seguir?'))return;
        ok.forEach(it=>addSession({date:t,ref:instr(it.piece),min:it.min,activity:'Práctica',goal:'',notes:'',piece:it.piece.id}));render();toast(ok.length+' sesiones registradas')}},'Registrar todo el plan')),
      plan.pieces>plan.items.length?h('p',{class:'muted small'},(plan.pieces-plan.items.length===1?'Otra pieza queda':'Otras '+(plan.pieces-plan.items.length)+' piezas quedan')+' para otro día.'):null]
    :h('p',{class:'muted'},'No hay piezas en curso. Añade tu repertorio abajo para recibir un plan.')));
}


/* ---------- Estudio → Exámenes ---------- */
function vExamenes(app){
  const t=today(),l=examsUpcoming(t,90);
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('div',{},h('h2',{style:'margin:0'},'Modo examen'),h('div',{class:'muted small'},l.length+(l.length===1?' examen próximo':' exámenes próximos')+' (90 días)')),
    h('button',{class:'btn pri',onclick:()=>editEvent({title:'',type:'exam',date:t,time:'',subject:'',notes:''})},'+ Examen')),
    h('p',{class:'muted small'},'Usa los eventos de tipo «Examen» del calendario y los temas de su asignatura. Un tema cuenta como «preparado» con 3 o más repasos seguidos bien; es una referencia sencilla, no una predicción de tu nota.')));
  if(!l.length)app.append(h('div',{class:'card'},h('p',{class:'muted'},'No hay exámenes en los próximos 90 días. Añade un evento de tipo «Examen» y aquí verás cuánto te falta y cómo llevas los temas.')));
  l.forEach(x=>{const sj=x.e.subject&&subj(x.e.subject),pc=x.pct==null?null:Math.round(x.pct*100),after=x.topics.filter(q=>q.next&&q.next>=x.date).length;
    app.append(h('div',{class:'card'},h('div',{class:'row spread',style:'cursor:pointer',onclick:()=>editEvent(x.e,x.date)},h('div',{},h('h3',{style:'margin:0'},'📝 '+x.e.title),h('div',{class:'muted small'},(sj?sj.name+' · ':'')+fmtDS(x.date)+(x.e.time?' '+x.e.time:''))),
        h('span',{class:'pill '+(x.daysLeft<=3?'bad':x.daysLeft<=14?'mid':'na')},x.daysLeft===0?'hoy':x.daysLeft===1?'mañana':'faltan '+x.daysLeft+' días')),
      x.topics.length?[bars([{l:'Preparados',v:pc,t:x.ready+' de '+x.topics.length+' ('+pc+' %)'}],{max:100}),
        x.topics.slice().sort((a,b)=>(a.next||'9').localeCompare(b.next||'9')).map(q=>h('div',{class:'item',style:'cursor:pointer',onclick:()=>editTopic(q)},h('span',{class:'name'},q.title),
          h('span',{class:'muted small'},q.next?(q.next>=x.date?'repaso después del examen':'repaso '+when(q.next,t)):''),h('span',{class:'pill '+((q.step||0)>=3?'good':'mid')},(q.step||0)>=3?'Preparado':'Por reforzar'))),
        h('div',{class:'row',style:'margin-top:8px'},after&&x.daysLeft>=2?h('button',{class:'btn',onclick:async()=>{if(!confirm('Se adelantarán al día antes del examen '+after+(after===1?' repaso que caía':' repasos que caían')+' después. ¿Seguir?'))return;if(!await protect('ajustar los repasos al examen «'+x.e.title+'»'))return;const n=adjustTopicsToExam(x,t);render();toast(n+(n===1?' repaso ajustado':' repasos ajustados'))}},'Ajustar repasos al examen'):null,
          h('button',{class:'btn',onclick:()=>editTopic({title:'',subject:x.e.subject||'',start:t,notes:'',status:'active'})},'+ Tema')),
        after&&x.daysLeft>=2?h('p',{class:'muted small'},after+(after===1?' repaso está programado':' repasos están programados')+' después del examen: «Ajustar repasos al examen» los adelanta al día anterior, y los siguientes repasos de esos temas tampoco pasarán de ahí.'):null]
      :[h('p',{class:'muted small'},sj?'Aún no hay temas de «'+sj.name+'» para repasar. Añádelos para ver tu preparación.':'Este examen no tiene asignatura: elígela en el evento para enlazar sus temas.'),
        h('div',{class:'row'},h('button',{class:'btn',onclick:()=>editTopic({title:'',subject:x.e.subject||'',start:t,notes:'',status:'active'})},'+ Tema'))]))});
}


/* =====================================================================
   RECORDATORIOS PARA EL CALENDARIO (Ajustes)
   ===================================================================== */
const REM_PRESETS=[['all','Todos los días',[]],['weekdays','De lunes a viernes',[1,2,3,4,5]],['weekend','Fines de semana',[6,7]],['d1','Solo los lunes',[1]],['d2','Solo los martes',[2]],['d3','Solo los miércoles',[3]],['d4','Solo los jueves',[4]],['d5','Solo los viernes',[5]],['d6','Solo los sábados',[6]],['d7','Solo los domingos',[7]]];
const remDaysKey=days=>{const k=JSON.stringify((days||[]).slice().sort());return(REM_PRESETS.find(p=>JSON.stringify(p[2])===k)||REM_PRESETS[0])[0]};
const remDaysText=days=>(REM_PRESETS.find(p=>p[0]===remDaysKey(days))||REM_PRESETS[0])[1];
function editReminder(x){
  const isNew=!x.id;
  form(isNew?'Nuevo recordatorio':'Editar recordatorio',[
    {k:'title',label:'Qué quieres recordar'},{k:'time',label:'Hora',t:'time'},
    {k:'daysSel',label:'Qué días',t:'select',opts:REM_PRESETS.map(p=>[p[0],p[1]])},
    {k:'habit',label:'Hábito relacionado (opcional)',t:'select',opts:[['','—'],...S.habits.filter(h=>h.active!==false).map(h=>[h.id,h.name])]},
    {k:'from',label:'Desde (opcional)',t:'date'},{k:'to',label:'Hasta (opcional)',t:'date'},
    {k:'active',label:'Estado',t:'select',opts:[['yes','Activo'],['no','Pausado (no se exporta)']]}],
    Object.assign({},x,{daysSel:remDaysKey(x.days),active:x.active===false?'no':'yes'}),
    v=>{let title=String(v.title||'').trim();if(!title&&v.habit){const h=S.habits.find(q=>q.id===v.habit);if(h)title=h.name}
      if(!title)return'Escribe qué quieres recordar';if(!/^\d{2}:\d{2}$/.test(v.time||''))return'Elige la hora';if(v.from&&v.to&&v.to<v.from)return'La fecha final debe ser igual o posterior a la inicial';
      const o={title,time:v.time,days:(REM_PRESETS.find(p=>p[0]===v.daysSel)||REM_PRESETS[0])[2].slice(),habit:v.habit||'',from:v.from||'',to:v.to||'',active:v.active!=='no',mod:nowISO()};
      S.reminders=S.reminders||[];if(isNew)S.reminders.push(Object.assign({id:uid('rm')},o));else Object.assign(S.reminders.find(q=>q.id===x.id),o);save();render()},
    isNew?null:()=>{S.reminders=S.reminders.filter(q=>q.id!==x.id);save();render()});
}
function remindersCard(app){
  const l=(S.reminders||[]).slice().sort((a,b)=>(a.time||'').localeCompare(b.time||'')),st=S.settings;
  app.append(h('div',{class:'card'},h('div',{class:'row spread'},h('h2',{style:'margin:0'},'Recordatorios'),h('button',{class:'btn sm',onclick:()=>editReminder({title:'',time:'',days:[],habit:'',from:'',to:'',active:true})},'+ Recordatorio')),
    h('p',{class:'muted small'},'Una web instalada no puede lanzar avisos fiables en iOS. Lo que sí puedes hacer: exportar estos recordatorios al Calendario del iPhone, que avisa a la hora exacta con una alarma. Cada recordatorio es un evento repetido de 10 minutos.'),
    l.length?l.map(r=>h('div',{class:'item',style:'cursor:pointer;opacity:'+(r.active===false?.55:1),onclick:()=>editReminder(r)},h('span',{class:'pill na'},r.time||'--:--'),h('span',{class:'name'},r.title,h('div',{class:'tgt'},remDaysText(r.days)+(r.habit&&hab(r.habit)?' · '+hab(r.habit).name:'')+(r.active===false?' · pausado':''))))):h('p',{class:'muted small'},'Sin recordatorios.'),
    l.length?h('div',{class:'row',style:'margin-top:8px'},h('button',{class:'btn pri',onclick:()=>icsDownload('recordatorios.ics',makeRemindersICS)},'⬇ Solo recordatorios (.ics)'),
      h('div',{class:'seg s2','aria-label':'Recordatorios en el archivo completo'},[[true,'Incluir en «Todo»'],[false,'No incluir']].map(([v,t])=>h('button',{type:'button',class:(st.icsReminders!==false)===v?'on yes':'','aria-pressed':String((st.icsReminders!==false)===v),onclick:()=>{st.icsReminders=v;save();render()}},t)))):null,
    l.length?h('p',{class:'muted small'},'Abre el archivo .ics en el iPhone y elige un calendario (mejor uno propio para recordatorios). Si cambias algo, vuelve a exportar y abrir: llevan identificador y versión para que se actualicen en vez de duplicarse, pero eso depende de tu iOS y no lo he podido probar en un iPhone.'):null));
}


/* ---------- Hoy: «¿Cómo estás?» ---------- */
function moodGroup(app,date){
  if(date<S.settings.start||date>today())return;const o=moodOf(date)||{};
  const row=(k,label,icons,names)=>h('div',{class:'row',style:'gap:6px;flex-wrap:nowrap;align-items:center'},h('span',{class:'small',style:'min-width:64px'},label),
    h('div',{class:'seg s5',role:'group','aria-label':label},icons.map((ic,i)=>h('button',{type:'button',class:o[k]===i+1?'on yes':'','aria-pressed':String(o[k]===i+1),'aria-label':label+': '+names[i],title:names[i],onclick:()=>{setMood(date,k,i+1);render()}},ic))));
  app.append(group('mood',h('span',{class:'gtitle'},'¿Cómo estás?'),(o.m?MOOD_FACES[o.m-1]:'')+(o.e?ENERGY_ICONS[o.e-1]:''),[
    row('m','Ánimo',MOOD_FACES,MOOD_NAMES),row('e','Energía',ENERGY_ICONS,ENERGY_NAMES),
    h('input',{type:'text',maxlength:200,placeholder:'Nota corta (opcional)',value:o.n||'','aria-label':'Nota del día',style:'width:100%;margin-top:6px',onchange:e=>{setMood(date,'n',e.target.value.trim());render()}}),
    h('p',{class:'muted small'},'Solo para ti: se guarda en tu dispositivo y en el balance semanal verás medias, nunca valoraciones ni consejos médicos. Toca otra vez el mismo valor para quitarlo.')],'var(--accent2)'));
}

/* =====================================================================
   RUTINA PASO A PASO: un hábito cada vez, con botones grandes
   ===================================================================== */
function routineFlow(catId,date){
  const cat=S.cats.find(c=>c.id===catId)||{name:'Rutina'};
  const list=S.habits.filter(x=>x.cat===catId&&x.active!==false&&x.type==='yn'&&applies(x,date)&&(v=>v==null||v==='')(raw(x.id,date)));
  if(!list.length){toast('No queda nada por apuntar en esta rutina');return}
  let i=0;const ans={},body=h('div',{class:'routine'});
  const go=v=>{const x=list[i];if(v!=='skip')setLog(date,x.id,v);ans[x.id]=v;i++;draw()};
  const draw=()=>{
    body.innerHTML='';const n=list.length;
    if(i>=n){const c=k=>Object.values(ans).filter(v=>v===k).length;
      body.append(h('div',{class:'rname'},'¡Rutina terminada! '+(c('yes')===n?'🎉':'✅')),h('p',{class:'muted',style:'text-align:center'},c('yes')+' hechos · '+c('no')+' no hoy · '+c('skip')+' sin apuntar'),
        h('div',{class:'row',style:'justify-content:center'},h('button',{class:'btn',type:'button',onclick:()=>{i=n-1;draw()}},'↩ Volver al último'),h('button',{class:'btn pri rbtn',type:'button',onclick:function(){this.closest('dialog').close()}},'Terminar')));return}
    const x=list[i],cur=ans[x.id];
    body.append(h('div',{class:'small muted',style:'text-align:center'},'Paso '+(i+1)+' de '+n+' · '+cat.name),h('div',{class:'rprog','aria-hidden':'true'},h('i',{style:'width:'+Math.round(i/n*100)+'%'})),
      h('div',{class:'rname'},x.name),cur?h('p',{class:'muted',style:'text-align:center'},'Respondiste: '+(cur==='yes'?'Sí':cur==='no'?'No hoy':'saltado')):null,
      h('div',{class:'grid g2'},h('button',{class:'btn pri rbtn',type:'button',onclick:()=>go('yes')},'✓ Hecho'),h('button',{class:'btn rbtn',type:'button',onclick:()=>go('no')},'✗ Hoy no')),
      h('div',{class:'row',style:'justify-content:center;margin-top:10px'},h('button',{class:'btn',type:'button',disabled:i===0,onclick:()=>{i--;draw()}},'↩ Atrás'),h('button',{class:'btn',type:'button',onclick:()=>go('skip')},'Saltar →')));
  };
  draw();
  const dg=dlg('Rutina paso a paso',body,()=>[h('button',{class:'btn',type:'button',onclick:function(){this.closest('dialog').close()}},'Cerrar')],'sheet');
  dg.addEventListener('close',()=>render());
}
