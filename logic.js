(function(root){
function amount(v){return typeof v==='number'?v:Number(String(v??'').trim().replace(',','.'))}
function portion(v,g){if(!Array.isArray(v)||v.length!==4||!v.every(x=>Number.isFinite(x)&&x>=0)||!(Number.isFinite(g)&&g>0))throw Error('Проверь вес и КБЖУ.');return v.map(x=>x*g/100)}
function total(items){return items.reduce((a,x)=>a.map((v,i)=>v+portion(x.macros,x.grams)[i]),[0,0,0,0])}
const dateKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')
function monthCharge(day,y,m){return dateKey(new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate()),12))}
function parseLine(text){const m=text.trim().match(/^(.+?)\s+(\d+(?:[,.]\d+)?)\s*(?:г(?:рамм(?:ов|а)?)?\.?|g)?$/iu);return m?{name:m[1].trim(),grams:amount(m[2])}:null}
function studyPlan(start,exam,count){
  const toUTC=x=>Date.parse(x+'T00:00:00Z'), first=toUTC(start), last=toUTC(exam)-864e5;
  if(!Number.isFinite(first)||!Number.isFinite(last)||last<first||count<1)return [];
  const days=Math.round((last-first)/864e5)+1;
  return Array.from({length:count},(_,i)=>new Date(first+(Math.ceil((i+1)*days/count)-1)*864e5).toISOString().slice(0,10));
}
const chapters=['care','movement','study','focus'];
function gardenStats(state,through){
 const marks=Object.fromEntries(chapters.map(k=>[k,new Set()]));
 const active=(k,x)=>{if(typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&x<=through)marks[k].add(x)};
 for(const [date,d] of Object.entries(state.days||{})){
  if((d.entries||[]).length||d.water>0)active('care',date);
  if(d.weeklyDone||d.yogaDone)active('movement',date);
  if(d.focus?.done||d.plan?.some(x=>x.done))active('focus',date);
 }
 for(const t of state.training||[])if(t.done)active('movement',t.date);
 for(const s of state.subjects||[])for(const t of s.tasks||[]){
  if(t.done)active('study',t.doneAt);
  if(t.sent)active('study',t.sentAt);
 }
 for(const g of state.goals||[])for(const x of g.steps||[])if(x.done)active('focus',x.doneAt);
 const levels=Object.fromEntries(chapters.map(k=>[k,marks[k].size]));
 const days=[...new Set(Object.values(marks).flatMap(v=>[...v]))].sort();
 return {levels,days,marks};
}
const gardenStage=n=>n>=7?3:n>=3?2:n>=1?1:0;
const data={amount,portion,total,dateKey,monthCharge,parseLine,studyPlan,gardenStats,gardenStage}
if(typeof module!=='undefined')module.exports=data;else root.Logic=data
})(globalThis);
