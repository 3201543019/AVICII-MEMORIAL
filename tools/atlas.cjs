// Optional regeneration of the runtime GPU atlas. Requires Sharp only for this script.
const path = require("node:path");
const fs = require("node:fs");
const sharp = require("sharp");
const site = path.resolve(__dirname,"../site");
const s = fs.readFileSync(path.join(site,"catalog.js"),"utf8");
const albums = JSON.parse(s.slice(s.indexOf("[")));
(async()=>{
 const cell=128;
 const tiles = await Promise.all(albums.map(async ({cover},i)=>({
  input:await sharp(path.join(site,cover)).resize(cell,cell).png().toBuffer(),
  top:Math.floor(i/5)*cell,left:i%5*cell
 })));
 await sharp({create:{width:5*cell,height:5*cell,channels:3,background:'#000'}}).composite(tiles)
  .jpeg({quality:92,chromaSubsampling:'4:4:4'}).toFile(path.join(site,'gallery-atlas.jpg'));
})();