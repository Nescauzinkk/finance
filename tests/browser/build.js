/* Monta o app REAL (com banco falso e dados de exemplo) numa pasta que um navegador de verdade consegue abrir.
   Uso: node tests/browser/build.js   (opcional: FAKE=2026-12-08T15:00:00 para fixar a data) */
const fs=require('fs'), path=require('path');
const TESTS=path.join(__dirname,'..'), ROOT=path.join(TESTS,'..'), OUT=path.join(__dirname,'.app');
const esbuild=require(path.join(TESTS,'node_modules/esbuild'));
(async()=>{
  fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(path.join(OUT,'fonts'),{recursive:true});
  await esbuild.build({entryPoints:[path.join(ROOT,'src/main.js')],bundle:true,format:'iife',outfile:path.join(OUT,'main.js'),logLevel:'error',
    plugins:[{name:'stubs',setup(b){ b.onResolve({filter:/supabaseClient\.js$/},()=>({path:path.join(TESTS,'stubs/supabaseClient.js')})); }}]});
  fs.copyFileSync(path.join(ROOT,'src/style.css'),path.join(OUT,'style.css'));
  const fam=[['bricolage-grotesque','Bricolage Grotesque',[500,600,700]],['ibm-plex-sans','IBM Plex Sans',[400,500,600,700]],['poppins','Poppins',[700]]]; let ff='';
  for(const [pkg,name,ws] of fam) for(const w of ws){ const f=`${pkg}-latin-${w}-normal.woff2`, src=path.join(TESTS,'node_modules/@fontsource',pkg,'files',f); fs.copyFileSync(src,path.join(OUT,'fonts',f)); ff+=`@font-face{font-family:'${name}';font-weight:${w};font-style:normal;font-display:swap;src:url(fonts/${f}) format('woff2');}\n`; }
  fs.writeFileSync(path.join(OUT,'fonts.css'),ff);
  let h=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
  h=h.replace(/<link rel="preconnect"[^>]*>\s*/g,'').replace(/<link href="https:\/\/fonts\.googleapis[^>]*>/,'<link rel="stylesheet" href="fonts.css">').replace('href="/src/style.css"','href="style.css"').replace('<script type="module" src="/src/main.js"></script>','<script src="main.js"></script>');
  fs.writeFileSync(path.join(OUT,'index.html'),h);
  const t=fs.readFileSync(path.join(TESTS,'smoke.test.js'),'utf8'); const a=t.indexOf('function buildState(variant){'); const b0=t.indexOf('{',t.indexOf(')',a)); let d=0,k=b0; for(;;k++){ if(t[k]==='{')d++; else if(t[k]==='}'){d--; if(d===0)break;} }
  const FAKE=process.env.FAKE; let state;
  if(FAKE){ const ms=new Date(FAKE).getTime(), RD=Date; class FD extends RD{ constructor(...x){ if(x.length===0) super(ms); else super(...x); } static now(){ return ms; } } state=new Function('Date',t.slice(a,k+1)+'; return buildState("normal");')(FD); }
  else state=new Function(t.slice(a,k+1)+'; return buildState("normal");')();
  fs.writeFileSync(path.join(OUT,'state.json'),JSON.stringify(state)); console.log('app montado em',OUT);
})();
