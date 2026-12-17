'use strict';
/* Publicación: npm run release
   1) ejecuta todas las pruebas (si alguna falla, no cambia nada)
   2) sube el número de versión de la caché sin conexión (sw.js), para que los móviles recojan los cambios
   3) crea el zip con los archivos de la app (sin pruebas ni herramientas) en dist/
   Opciones: --no-test (salta las pruebas) · --dry (no escribe nada) */
const fs=require('fs'),path=require('path'),cp=require('child_process');
function bumpSwVersion(text){
  const m=/const VERSION = 'mi-tracker-v(\d+)'/.exec(text);if(!m)throw new Error('No encuentro VERSION en sw.js');
  const n=+m[1]+1;return{text:text.replace(m[0],"const VERSION = 'mi-tracker-v"+n+"'"),from:+m[1],to:n};
}
const APP_FILES=['index.html','sw.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','README.md','css','js'];
function main(){
  const root=path.resolve(__dirname,'..'),args=process.argv.slice(2),dry=args.includes('--dry');
  if(!args.includes('--no-test')){console.log('▶ Ejecutando pruebas…');const r=cp.spawnSync(process.execPath,['tests/run.js'],{cwd:root,stdio:'inherit'});if(r.status!==0){console.error('✗ Hay pruebas que fallan: no se publica nada.');process.exit(1)}}
  const swp=path.join(root,'sw.js'),b=bumpSwVersion(fs.readFileSync(swp,'utf8'));
  console.log('▶ Versión de la caché: v'+b.from+' → v'+b.to);if(dry){console.log('(simulación: no se escribe nada)');return}
  fs.writeFileSync(swp,b.text);
  const dist=path.join(root,'dist');fs.mkdirSync(dist,{recursive:true});const zip=path.join(dist,'mi-tracker-v'+b.to+'.zip');if(fs.existsSync(zip))fs.unlinkSync(zip);
  const z=cp.spawnSync('zip',['-rq',zip,...APP_FILES],{cwd:root});
  if(z.status===0)console.log('✓ Creado '+path.relative(root,zip)+'. Sube su contenido al repositorio de GitHub Pages.');
  else console.log('✓ Versión subida. No he encontrado el programa «zip»: comprime a mano estos archivos y carpetas: '+APP_FILES.join(', '));
}
if(require.main===module)main();
module.exports={bumpSwVersion,APP_FILES};
