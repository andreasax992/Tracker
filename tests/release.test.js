'use strict';
const fs=require('fs'),path=require('path');const {ROOT,read}=require('./helpers/app');const {bumpSwVersion,APP_FILES}=require('../scripts/release');
module.exports={name:'Publicación: script que sube la versión de la caché',run:async({ok})=>{
  const sw=read('sw.js'),m=/const VERSION = 'mi-tracker-v(\d+)'/.exec(sw);ok(!!m,'sw.js tiene una versión con el formato esperado');
  const b=bumpSwVersion(sw);ok(b.to===b.from+1&&b.from===+m[1]&&b.text.includes("'mi-tracker-v"+b.to+"'")&&!b.text.includes("'mi-tracker-v"+b.from+"'"),'sube la versión en 1 (v'+b.from+' → v'+b.to+')');
  ok(b.text.replace("v"+b.to,"v"+b.from)===sw,'no toca nada más del archivo');
  ok(bumpSwVersion(bumpSwVersion("const VERSION = 'mi-tracker-v9';").text).text==="const VERSION = 'mi-tracker-v11';",'pasa de 9 a 11 en dos subidas (sin confundir cifras)');
  let err=null;try{bumpSwVersion('sin versión')}catch(e){err=e}ok(err&&/VERSION/.test(err.message),'si no encuentra la versión, falla con un mensaje claro');
  ok(APP_FILES.every(f=>fs.existsSync(path.join(ROOT,f)))&&!APP_FILES.includes('tests')&&!APP_FILES.includes('node_modules')&&!APP_FILES.includes('package.json'),'el zip incluye solo archivos de la app que existen (sin pruebas ni herramientas)');
  ok(JSON.parse(read('package.json')).scripts.release==='node scripts/release.js','«npm run release» está definido');
  const before=read('sw.js');const r=require('child_process').spawnSync(process.execPath,['scripts/release.js','--no-test','--dry'],{cwd:ROOT,encoding:'utf8'});
  ok(r.status===0&&/Versión de la caché: v\d+ → v\d+/.test(r.stdout)&&/simulación/.test(r.stdout)&&read('sw.js')===before&&!fs.existsSync(path.join(ROOT,'dist')),'--dry muestra el cambio sin escribir nada ni crear carpetas');
}};
