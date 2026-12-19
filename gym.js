(function(root){
'use strict';
const slots=['1','3','5'];
const dayid=k=>String(new Date(k+'T12:00:00').getDay());
const key=s=>String(s||'').trim().toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/gu,' ').replace(/\b$/,'').replace(/^ягодичный мостик$/,'ягодичный мост');
const planText=s=>typeof s==='string'&&s.trim().length>0&&s.length<=120;
function readPlan(o){
 if(o?.type!=='moy-ritm-gym-plan'||o.version!==1||!o.days||typeof o.days!=='object'||!slots.every(d=>Object.hasOwn(o.days,d)))throw Error('Это не файл программы «Мой ритм».');
 return Object.fromEntries(slots.map(d=>{
  const arr=o.days[d];
  if(!Array.isArray(arr)||arr.length>30||!arr.every(x=>x&&planText(x.name)&&planText(x.scheme)))throw Error('Не удалось прочитать упражнения в файле.');
  return [d,arr.map(({name,scheme})=>({name:name.trim(),scheme:scheme.trim()}))];
 }));
}
function createSession(items){
 if(!items.length||items.length>30)throw Error('Сначала добавь упражнения.');
 return {workout:items.map(x=>({...x})),cursor:0,done:{},finished:false,drafts:{}};
}
function previous(sessions,k,name){
 const rx=key(name);
 for(const d of Object.keys(sessions).filter(d=>d<k).sort().reverse()){
  const a=sessions[d];if(!Array.isArray(a?.workout)||!a.done)continue;
  for(const x of a.workout)if(key(x.name)===rx&&Object.hasOwn(a.done,x.id)&&Number.isFinite(a.done[x.id]?.weight))return {weight:a.done[x.id].weight,date:d};
 }return null;
}
function weight(raw){
 const s=String(raw??'').trim();
 if(!s)return null;
 if(!/^\d{1,4}(?:[.,]\d{1,3})?$/.test(s)||Number(s.replace(',','.'))>2000)throw Error('Введи вес в кг, например 12,5, или оставь поле пустым.');
 return Number(s.replace(',','.'));
}
function next(a,from){
 for(let i=1;i<=a.workout.length;i++){const j=(from+i)%a.workout.length;if(!Object.hasOwn(a.done,a.workout[j].id))return j;}
 return a.workout.length;
}
const api={slots,dayid,key,readPlan,createSession,previous,weight,next};
if(typeof module!=='undefined')module.exports=api;else root.Gym=api;
})(globalThis);
