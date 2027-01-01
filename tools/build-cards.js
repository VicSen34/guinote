// Convierte las cartas Fournier 1878 (Wikimedia Commons, dominio público) a webp, id = palo*10 + índice
const sharp=require('sharp'),path=require('path');
const [src,out]=process.argv.slice(2);
const N=['bateko','biko','hiruko','lauko','bosteko','seiko','zazpiko','txota','zaldi','errege'];
const S=['urrea','kopa','ezpata','bastoia'];
(async()=>{for(let s=0;s<4;s++)for(let n=0;n<10;n++){
  const f=path.join(src,N[n]+'_'+S[s]+'.png');const m=await sharp(f).metadata();
  const dx=Math.round(m.width*0.025),dy=Math.round(m.height*0.02);
  await sharp(f).extract({left:dx,top:dy,width:m.width-2*dx,height:m.height-2*dy}).flatten({background:'#f3ead2'})
   .resize(240,380,{fit:'fill'}).webp({quality:80}).toFile(path.join(out,(s*10+n)+'.webp'));}})();
