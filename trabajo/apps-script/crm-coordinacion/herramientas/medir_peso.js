/*
 * Mide cuánto pesa la interfaz y el servidor del CRM, antes y después de
 * minificar. De aquí salen los 494 KB -> 354 KB del plan.
 *
 * Uso:  npm i terser csso   (una vez, en esta carpeta)
 *       node medir_peso.js <carpeta del paquete v93>
 */
const fs=require('fs'),path=require('path');
const {minify}=require('terser'); const csso=require('csso');
const dir=process.argv[2];
(async()=>{
  let tot={raw:0,min:0};
  for(const f of ['Index.html','Asistencia_js.html']){
    const s=fs.readFileSync(path.join(dir,f),'utf8');
    const js=[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n;\n');
    const css=[...s.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
    const rest=s.length-js.length-css.length;
    let jm; try{ jm=(await minify(js,{compress:true,mangle:false})).code }catch(e){ console.log(f,'terser error',e.message); jm=js }
    const cm=css?csso.minify(css).css:'';
    console.log(f, 'total',(s.length/1024).toFixed(0)+'KB','js',(js.length/1024).toFixed(0),'->',(jm.length/1024).toFixed(0),'css',(css.length/1024).toFixed(0),'->',(cm.length/1024).toFixed(0),'html',(rest/1024).toFixed(0));
    tot.raw+=s.length; tot.min+=jm.length+cm.length+rest;
  }
  console.log('TOTAL',(tot.raw/1024).toFixed(0)+'KB ->',(tot.min/1024).toFixed(0)+'KB');
  // server side
  let gs=0,gsm=0;
  for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.gs'))){
    const s=fs.readFileSync(path.join(dir,f),'utf8'); gs+=s.length;
    try{ gsm+=(await minify(s,{compress:false,mangle:false})).code.length }catch(e){gsm+=s.length}
  }
  console.log('GS', (gs/1024).toFixed(0)+'KB ->',(gsm/1024).toFixed(0)+'KB sin comentarios');
})();
