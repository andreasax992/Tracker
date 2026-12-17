'use strict';
const {loadApp,sleep,read}=require('./helpers/app');
const lum=h=>{h=h.replace('#','');const f=c=>{c/=255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)};const[r,g,b]=[0,2,4].map(i=>f(parseInt(h.slice(i,i+2),16)));return .2126*r+.7152*g+.0722*b};
const cr=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const vars=blk=>{const o={};(blk.match(/--[a-z0-9-]+:#[0-9a-fA-F]{6}/g)||[]).forEach(s=>{const[k,v]=s.split(':');o[k.slice(2)]=v});return o};
module.exports={name:'Aspecto acogedor: contrastes, estilos y ajustes',run:async({ok})=>{
  const css=read('css/styles.css');
  const grab=sel=>{const i=css.indexOf(sel+'{');if(i<0)return null;return css.slice(i+sel.length+1,css.indexOf('}',i))};
  /* ---------- contrastes (WCAG AA, 4,5:1 para texto normal) ---------- */
  const L=vars(grab('html[data-look=acogedor]')),LL=vars(grab('html[data-look=acogedor][data-theme=light]'));
  const D=vars(grab('html[data-look=acogedor][data-theme=dark]'));
  ok(L.bg&&L.card&&L.text&&D.bg&&D.card&&D.text,'el CSS define la paleta clara y la oscura');
  ok(Object.keys(LL).every(k=>LL[k]===L[k]),'el modo «claro» forzado usa la misma paleta cálida (no la antigua)');
  const base=(P,n)=>{
    ok(cr(P.text,P.bg)>=4.5&&cr(P.text,P.card)>=4.5,n+': texto sobre fondo y tarjetas ('+cr(P.text,P.card).toFixed(1)+':1)');
    ok(cr(P.muted,P.card)>=4.5&&cr(P.muted,P.bg)>=4.5,n+': texto secundario legible ('+Math.min(cr(P.muted,P.card),cr(P.muted,P.bg)).toFixed(1)+':1)');
  };
  base(L,'claro');base(D,'oscuro');
  for(const k of ['good','mid','bad','rest','na'])ok(cr(L[k],L[k+'bg'])>=4.5,'estado «'+k+'»: texto sobre su fondo ('+cr(L[k],L[k+'bg']).toFixed(1)+':1)');
  const pal=[['terracota',null],['salvia','html[data-look=acogedor][data-warm=salvia]'],['lavanda','html[data-look=acogedor][data-warm=lavanda]'],['miel','html[data-look=acogedor][data-warm=miel]']];
  for(const [n,sel] of pal){
    const l=sel?vars(grab(sel)):L,d=vars(grab(n==='terracota'?'html[data-look=acogedor][data-theme=dark]':'html[data-look=acogedor][data-theme=dark][data-warm='+n+']'));
    const a=l.accent,s=l['accent-soft'],ink=l['accent-ink'],ad=d.accent,sd=d['accent-soft'],inkd=d['accent-ink'];
    ok(a&&s&&ink&&ad&&sd&&inkd,n+': define acento, fondo suave y tinta en claro y oscuro');
    ok(cr(ink,a)>=4.5&&cr(a,L.card)>=4.5&&cr(a,L.bg)>=4.5&&cr(a,s)>=4.5,n+' (claro): botón, texto de acento y pestaña activa legibles (mín. '+Math.min(cr(ink,a),cr(a,L.card),cr(a,L.bg),cr(a,s)).toFixed(1)+':1)');
    ok(cr(inkd,ad)>=4.5&&cr(ad,D.card)>=4.5&&cr(ad,D.bg)>=4.5&&cr(ad,sd)>=4.5,n+' (oscuro): lo mismo (mín. '+Math.min(cr(inkd,ad),cr(ad,D.card),cr(ad,D.bg),cr(ad,sd)).toFixed(1)+':1)');
  }
  ok(/@media \(prefers-color-scheme:dark\)\{\s*html\[data-look=acogedor\]:not\(\[data-theme=light\]\)/.test(css),'el modo oscuro automático también tiene paleta cálida');
  ok(/prefers-contrast:more/.test(css)&&/@media print\{html\[data-look=acogedor\] body\{background:#fff\}/.test(css),'respeta «aumentar contraste» y se imprime sobre blanco');
  ok(!/animation:/.test(css.slice(css.indexOf('Estilo «Acogedor»'))),'sin animaciones que se repitan en cada cambio de pantalla');
  ok(/\.btn\.pri\{background:var\(--accent\);border-color:var\(--accent\);color:var\(--accent-ink\)\}/.test(css)&&/nav#nav button\.on\{background:var\(--accent\);color:var\(--accent-ink\)/.test(css),'los botones y el menú usan la tinta del acento (no blanco fijo)');
  /* ---------- comportamiento ---------- */
  const a=await loadApp(),HT=a.HT,doc=a.doc,w=a.window;doc.querySelectorAll('dialog').forEach(d=>d.remove());
  const R=doc.documentElement,T=()=>doc.getElementById('app').textContent,btn=(root,t)=>[...root.querySelectorAll('button')].find(b=>b.textContent===t||b.textContent.trim()===t);
  HT.S.settings.todayOverride='2026-11-12';
  ok(R.dataset.look==='acogedor'&&R.dataset.warm==='terracota','por defecto: estilo Acogedor, paleta Terracota');
  ok(doc.querySelector('meta[name=theme-color][media*=light]').content==='#fbf3e8'&&doc.querySelector('meta[name=theme-color][media*=dark]').content==='#1d1612','la barra de estado del iPhone toma el color cálido');
  ok(HT.greetText(5,'')==='🌙 Buenas noches'&&HT.greetText(9,'')==='☀️ Buenos días'&&HT.greetText(15,'Andrea')==='🌤️ Buenas tardes, Andrea'&&HT.greetText(21,'  Andrea ')==='🌙 Buenas noches, Andrea','saludo según la hora, con tu nombre si lo pones');
  HT.UI.tab='hoy';HT.UI.date='2026-11-12';HT.render();ok(!!doc.querySelector('.greet')&&doc.querySelector('.greet small').textContent.length>5,'Hoy muestra el saludo con una frase amable');
  HT.UI.date='2026-11-10';HT.render();ok(!doc.querySelector('.greet'),'el saludo solo aparece en el día de hoy');HT.UI.date='2026-11-12';
  /* ---------- Ajustes ---------- */
  HT.UI.tab='ajustes';HT.render();ok(T().includes('Aspecto')&&T().includes('Acogedor')&&T().includes('Clásico')&&!!doc.querySelector('button[aria-label="Color Salvia"]'),'Ajustes ofrece el estilo y los cuatro colores');
  doc.querySelector('button[aria-label="Color Salvia"]').click();ok(R.dataset.warm==='salvia'&&HT.S.settings.warm==='salvia'&&doc.querySelector('button[aria-label="Color Salvia"]').getAttribute('aria-pressed')==='true','cambiar el color principal se aplica y se guarda');
  doc.querySelector('button[aria-label="Color Miel"]').click();ok(R.dataset.warm==='miel','otro color');
  const nm=doc.querySelector('input[aria-label="Tu nombre"]');nm.value='  Andrea  ';nm.dispatchEvent(new w.Event('change'));ok(HT.S.settings.name==='Andrea'&&HT.lookCfg().name==='Andrea','el nombre se guarda sin espacios sobrantes');
  nm.value='x'.repeat(80);nm.dispatchEvent(new w.Event('change'));ok(HT.S.settings.name.length===30,'y se limita a 30 caracteres');HT.S.settings.name='Andrea';
  HT.UI.tab='hoy';HT.render();ok(doc.querySelector('.greet').textContent.includes('Andrea'),'el saludo usa tu nombre');
  HT.UI.tab='ajustes';HT.render();btn(doc,'Sin saludo').click();HT.UI.tab='hoy';HT.render();ok(!doc.querySelector('.greet'),'se puede quitar el saludo');HT.UI.tab='ajustes';HT.render();btn(doc,'Saludo en Hoy').click();
  btn(doc,'Clásico').click();ok(R.dataset.look==='clasico'&&doc.querySelector('meta[name=theme-color][media*=light]').content==='#f4f6f8'&&!doc.querySelector('button[aria-label="Color Salvia"]'),'«Clásico» vuelve al aspecto anterior (color de barra incluido) y oculta los colores');
  HT.UI.tab='hoy';HT.render();ok(!doc.querySelector('.greet'),'en Clásico no hay saludo');
  HT.UI.tab='ajustes';HT.render();btn(doc,'Acogedor').click();ok(R.dataset.look==='acogedor'&&R.dataset.warm==='miel','y se puede volver a Acogedor sin perder el color elegido');
  HT.S.settings.warm='raro';HT.S.settings.look='otro';HT.render();ok(R.dataset.look==='acogedor'&&R.dataset.warm==='terracota','valores guardados no válidos vuelven a los de fábrica');HT.S.settings.warm='lavanda';HT.S.settings.look='acogedor';
  /* ---------- convive con el tema y la exportación ---------- */
  HT.S.settings.theme='dark';HT.render();ok(R.dataset.theme==='dark'&&R.dataset.look==='acogedor','claro/oscuro/automático sigue funcionando con el estilo');HT.S.settings.theme='auto';
  HT.save();const exp=JSON.parse(HT.exportData());ok(exp.settings.warm==='lavanda'&&exp.settings.name==='Andrea'&&HT.analyzeImport(JSON.stringify(exp)).ok&&HT.SCHEMA===11,'el aspecto se exporta y no cambia el formato de datos');
  const dump={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);dump[k]=w.localStorage.getItem(k)}a.close();
  const b=await loadApp({storage:dump});ok(b.doc.documentElement.dataset.warm==='lavanda'&&b.doc.documentElement.dataset.look==='acogedor','al volver a abrir, el aspecto sigue');b.close();
}};
