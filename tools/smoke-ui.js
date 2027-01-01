// Prueba de humo: ejecuta el script de index.html con un DOM falso y juega partidas completas (humano = primera carta legal).
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const engine=fs.readFileSync(__dirname+'/../engine.js','utf8');
let q=[];const el=()=>({innerHTML:'',value:'',dataset:{},onclick:null});const app=el();
const ctx={console,Math,Date,JSON,Set,Map,Array,Object,String,Number,Uint8Array,Float64Array,TextEncoder,TextDecoder,btoa,atob,Promise,
  setTimeout:(f)=>{q.push(f);return q.length;},clearTimeout:()=>{},setInterval:()=>0,clearInterval:()=>{},
  Image:function(){},localStorage:{getItem:()=>null,setItem:()=>{}},
  document:{querySelector:s=>s==='#app'?app:null,querySelectorAll:()=>[]},crypto:undefined};
ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(engine,ctx);vm.runInContext(scripts[0]+';globalThis.__t={get G(){return G},applyAct,startLocal,prefs,render,get screen(){return screen}};',ctx);
const T=ctx.__t,E=ctx.Guinote;
for(const [n,count] of [[4,'auto'],[2,'auto'],[4,'manual'],[2,'manual']]){
  T.prefs.n=n;T.prefs.count=count;T.prefs.level='normal';T.startLocal();let games=0,steps=0,vueltas=0;
  while(games<6&&steps++<20000){
    if(q.length){const f=q.shift();f();continue;}
    const G=T.G,H=G.M.H;
    if(G.stage==='handEnd'||G.stage==='gameEnd'){if(G.stage==='gameEnd')games++;else vueltas++;if(!app.innerHTML.includes('class="ov"'))throw new Error('falta panel final');T.applyAct(0,{k:'next'});continue;}
    if(H.phase==='window'&&G.wait.includes(0)){const o=E.canteOpts(H,0);T.applyAct(0,o.length?{k:'cante',s:o[0].s}:{k:'seguir'});continue;}
    if(H.phase==='play'&&H.turn===0){if(count==='manual'&&G.M.vueltas&&E.qualifies(G.M,0)){T.applyAct(0,{k:'partida'});continue;}T.applyAct(0,{k:'play',c:E.legal(H,0)[0]});continue;}
    throw new Error('atascado en fase '+H.phase+' etapa '+G.stage);
  }
  console.log(`n=${n} ${count}: ${games} partidas, ${vueltas} veces de vueltas, marcador partidas ${T.G.wins}, pasos ${steps}`);
}
