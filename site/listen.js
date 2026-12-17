// Session-only ids for successfully started, explicitly selected previews.
// URLs, elapsed time, names and identifiers never go into storage.
import {exhibits,LEVELS_EXHIBIT} from './layout.js';
export const MEMORY_KEY='museum:heard-v1';
export {LEVELS_EXHIBIT};
const levelsZ=exhibits[LEVELS_EXHIBIT].z;
export const LEVEL_ROWS=Array.from({length:7},(_,i)=>levelsZ-.34+(3-i)*2.13);
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
export function levelRow(t,row,still=false){
 if(!Number.isFinite(t)||t<0)return 0;
 if(still)return .66*ease(t/.45)*ease((3.8-t)/.85);
 const dt=t-Math.abs(row-3)*.32;
 return ease(dt/.45)*ease((2.65-dt)/1.5);
}
export function listenHistory(albums,storage){
 const sources=[],titles=[],ids=new Map(),lookup=albums.map((album,a)=>album.songs.map(song=>{
  if(!ids.has(song.url)){ids.set(song.url,sources.length);sources.push(new Set());titles.push(new Map())}
  const id=ids.get(song.url);sources[id].add(a);titles[id].set(a,song.title);return id;
 }));
 const heard=new Map();
 function insert(id,album){
  if(!Number.isInteger(id)||!Number.isInteger(album)||!sources[id]?.has(album)||heard.has(id))return false;
  heard.set(id,album);return true;
 }
 try{
  const raw=JSON.parse(storage?.getItem(MEMORY_KEY)??'[]');
  if(Array.isArray(raw))for(const row of raw.slice(0,sources.length))if(Array.isArray(row))insert(row[0],row[1]);
 }catch{}
 const entries=()=>Array.from(heard,([id,album])=>({id,album,title:titles[id].get(album)}));
 return {entries,record(album,track){
  const id=lookup[album]?.[track];if(!insert(id,album))return false;
  try{storage?.setItem(MEMORY_KEY,JSON.stringify([...heard]))}catch{}
  return true;
 }};
}
