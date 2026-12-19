'use strict';
const {amount:num,portion,total,dateKey,monthCharge,parseLine,studyPlan,gardenStats,gardenStage}=Logic;
const $=s=>document.querySelector(s), uid=()=>crypto.randomUUID(), esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const f=(v,d=1)=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:d}).format(v);
const money=v=>f(v,2)+' ₽', today=()=>dateKey(new Date()), meals={breakfast:'Завтрак',lunch:'Обед',dinner:'Ужин',snack:'Перекусы'};
const pages={today:['⌂','Сегодня','Всё важное на одном экране.'],food:['◉','Еда',''],training:['↗','Тренировки','Запланируй тренировку и отметь, когда сходила.'],budget:['▤','Бюджет','Ежемесячные подписки и ближайшие списания.'],study:['▣','Учёба','Предметы, лабораторные, курсовые и дедлайны.'],goals:['◎','Цели',''],calendar:['▦','Календарь','']};
const foods=[
 ['ch_r','Куриная грудка, сырая',[120,22.5,2.62,0],'171077'],
 ['ch_c','Куриная грудка, запечённая без кожи',[165,31.02,3.57,0],'171477'],
 ['rice_r','Белый длиннозёрный рис, сухой',[365,7.13,0.66,79.95],'168877'],
 ['rice_c','Белый длиннозёрный рис, варёный',[130,2.69,0.28,28.17],'168878'],
 ['egg','Яйцо, варёное вкрутую',[155,12.58,10.61,1.12],'173424'],
 ['banana','Банан, мякоть',[89,1.09,0.33,22.84],'173944'],
 ['apple','Яблоко с кожурой',[52,0.26,0.17,13.81],'171688'],
 ['oil','Оливковое масло',[884,0,100,0],'171413'],
 ...Kitchen.foods
];
const blank=()=>({days:{},foods:[],vitamins:[],training:[],subscriptions:[],subjects:[],goals:[]});
const KEY='moy-ritm.v1';
let state=blank(), storageOK=true;
try {const v=localStorage.getItem(KEY);if(v)state=JSON.parse(v);} catch{storageOK=false;}
state.dishes??=[];
state.settings??={};
const waterGoal=2000;
const weekdays={1:'Ягодицы и ноги',3:'Руки и спина',5:'Ягодицы и ноги'};
const weeklyName=k=>weekdays[new Date(k+'T12:00:00').getDay()]||'';
let date=today(), wallDay=date, followToday=true, monthDate=date.slice(0,7), meal='breakfast', editFood=null, editSub=null, timer, selectedPlant='care', bloom='', bloomTimer;
function day(){return state.days[date]??={entries:[],water:0,taken:[],meals:{}}}
const hiddenLegacy=new Set(['ch_r','ch_c','rice_r','rice_c','egg','banana','apple','quinoa-c','quinoa-r','shrimp-r','salmon-s','cheese-cr']);
const stockFoods=[...FoodCatalog.foods,...foods.filter(x=>!hiddenLegacy.has(x[0]))].map(([id,name,macros,fdc,category,label,url])=>({id,name,macros,fdc,category:category||'Базовые продукты',url}));
const allFoods=()=>state.foods.map(({id,name,macros,lastGrams})=>({id,name,macros,lastGrams,category:'Мои продукты'})).concat(stockFoods);
const href=(page)=>'#'+page;
const tab=()=>Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'today';
function flash(t){const q=$('#toast');q.textContent=t;q.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>q.classList.remove('show'),3100)}
const gardenMeta={
 care:{name:'Клевер заботы',label:'Забота',tone:'mint',color:'#b0ecd6',leaf:'#61ba99',tip:'Запиши воду или приём пищи. Размер порции и калории на рост не влияют.',link:'Еда и дневник',route:'food'},
 movement:{name:'Лунная орхидея',label:'Движение',tone:'lilac',color:'#d7b6ff',leaf:'#a78ee9',tip:'Отметь йогу или тренировку. В день отдыха растение ничего не теряет.',link:'Открыть тренировки',route:'training'},
 study:{name:'Звёздный ирис',label:'Учёба',tone:'sky',color:'#b6dfff',leaf:'#779de4',tip:'Поставь «Сделала» или «Сдала» у любой работы. В один день засчитывается один шаг.',link:'Открыть учёбу',route:'study'},
 focus:{name:'Роза намерений',label:'Мой шаг',tone:'peach',color:'#ffc8bc',leaf:'#d986af',tip:'Отметь дело на день или шаг в большой цели.',link:'Открыть цели',route:'goals'}
};
const stageNames=['Семечко','Росток','Бутон','Цветёт'];
const stages=[1,3,7];
function flowerShape(k,n){
 const s=gardenStage(n),m=gardenMeta[k], id='bot-'+k;
 const blossom={
  care:'<g transform="translate(104 66)"><path d="M0 4C-28-4-36-26-19-31-10-34-4-25 0-19 4-25 10-34 19-31 36-26 28-4 0 4Z" transform="rotate(0)"/><path d="M0 4C-28-4-36-26-19-31-10-34-4-25 0-19 4-25 10-34 19-31 36-26 28-4 0 4Z" transform="rotate(120)"/><path d="M0 4C-28-4-36-26-19-31-10-34-4-25 0-19 4-25 10-34 19-31 36-26 28-4 0 4Z" transform="rotate(240)"/><path d="M0 1V-19M0 1 17 11M0 1-17 11" fill="none" stroke="#286a5d" stroke-width="1.5" opacity=".65"/></g>',
  movement:'<g transform="translate(104 67)"><path d="M0 8C-16-4-38-9-33-25-27-38-6-27 0-15 6-27 27-38 33-25 38-9 16-4 0 8Z"/><path d="M0 4C-16-12-17-40-1-43 15-41 19-15 0 4ZM0 5C-21-3-33 10-28 22-18 29-8 22 0 10 8 22 18 29 28 22 33 10 21-3 0 5Z" opacity=".88"/><path d="M-13 9C-8-6 7-6 13 9 10 20 4 22 0 26-4 22-10 20-13 9Z" fill="#9c5eaf" stroke="#fdd4fa"/></g>',
  study:'<g transform="translate(104 65)"><path d="M0 17C-6 10-22 8-24-11-27-28-16-34-10-24-4-20-4-10 0-4 4-10 4-20 10-24 16-34 27-28 24-11 22 8 6 10 0 17Z"/><path d="M0 1C-11-11-11-40 0-44 11-40 11-11 0 1Z"/><path d="M0 11C-6 29-22 32-32 19-47-5-18-11 0 8 18-11 47-5 32 19 22 32 6 29 0 11Z" opacity=".86"/><path d="M0 13C-6 16-15 21-23 16M0 13C6 16 15 21 23 16" fill="none" stroke="#ffe0a2" stroke-width="3"/></g>',
  focus:'<g transform="translate(104 66)"><path d="M-31 4C-40-8-37-22-25-26-23-40-3-43 8-34 23-39 40-22 34-8 45 4 33 19 22 20 18 34 1 38-11 29-27 31-37 18-31 4Z"/><path d="M-25 4C-31-6-23-26-10-24 0-36 17-28 22-18 35-5 23 15 10 19-9 27-23 13-25 4ZM-13 4C-21-9-6-21 7-14 19-10 20 4 6 10-7 17-17 8-11 0-5-7 8-5 7 2" fill="none" stroke="#ad507f" stroke-width="2.7" opacity=".86"/></g>'
 }[k];
 const seed='<g transform="translate(104 127) rotate(-17)"><ellipse cx="0" cy="5" rx="33" ry="17" fill="#2f143c" opacity=".65"/><path d="M-27 2C-29-12-10-22 12-15 22-12 26-6 27 3 19 17-15 20-27 2Z" fill="url(#'+id+'-seed)" stroke="#ffdfb6" stroke-width="1.5"/><path d="M-18 5C-8 13 12 9 21 2" fill="none" stroke="#532d4e" stroke-width="2"/><path d="M-18-3Q-6-12 8-7" fill="none" stroke="#fff4cc" stroke-linecap="round" stroke-width="2.2" opacity=".8"/></g>';
 const leaf='<path d="M103 130C84 128 66 117 64 104 83 101 100 110 103 130ZM104 113C108 94 124 90 143 91 142 106 124 116 104 113Z" fill="url(#'+id+'-leaf)" stroke="'+m.color+'" stroke-opacity=".5"/><path d="M73 109 100 127M132 96 107 111" stroke="#fffeeb" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/>';
 const extra='<path d="M101 101C79 98 72 88 73 75 90 75 103 85 101 101ZM105 91C107 75 122 67 135 70 132 83 121 90 105 91Z" fill="'+m.leaf+'" stroke="'+m.color+'" stroke-opacity=".51"/><path d="M81 82 100 98M128 75 106 90" stroke="#fffbe9" stroke-opacity=".46" stroke-linecap="round"/>';
 const bud='<g transform="translate(104 66)"><path d="M0 16C-17 11-24-3-18-13-14-20-5-25 0-37 5-28 14-23 18-15 26-1 16 12 0 16Z" fill="url(#'+id+'-bloom)" stroke="#fff5ed" stroke-opacity=".62"/><path d="M0 15C-10 6-12-6-6-17M0 15C10 6 12-6 6-17" stroke="#6c3e80" stroke-opacity=".54" stroke-width="1.6" fill="none"/><path d="M0 18C-15 15-23 10-23 1-12 4-4 8 0 14 4 8 12 4 23 1 23 10 15 15 0 18Z" fill="'+m.leaf+'"/></g>';
 return '<svg class="plant-art botanic stage-'+s+'" aria-hidden="true" viewBox="0 0 208 190" fill="none"><defs><radialGradient id="'+id+'-mist"><stop stop-color="'+m.color+'" stop-opacity=".36"/><stop offset="1" stop-color="'+m.color+'" stop-opacity="0"/></radialGradient><linearGradient id="'+id+'-bloom" x2=".28" y2="1"><stop stop-color="#fff5f5"/><stop offset=".44" stop-color="'+m.color+'"/><stop offset="1" stop-color="'+m.leaf+'"/></linearGradient><linearGradient id="'+id+'-leaf" x2=".6" y2="1"><stop stop-color="'+m.color+'"/><stop offset="1" stop-color="'+m.leaf+'"/></linearGradient><linearGradient id="'+id+'-seed" x2=".6" y2="1"><stop stop-color="#ffe4ae"/><stop offset="1" stop-color="'+m.leaf+'"/></linearGradient><linearGradient id="'+id+'-pot" x2=".35" y2="1"><stop stop-color="#66506b"/><stop offset=".45" stop-color="#4a3458"/><stop offset="1" stop-color="#261d38"/></linearGradient></defs>'+
 '<circle cx="104" cy="90" r="75" fill="url(#'+id+'-mist)" stroke="'+m.color+'" stroke-opacity=".25"/><circle cx="104" cy="90" r="63" stroke="#eee1ff" stroke-opacity=".09"/><path d="M53 59Q60 46 72 39M139 34Q150 42 157 52" stroke="#fcf1ff" stroke-opacity=".55" stroke-linecap="round"/>'+
 '<g fill="'+m.color+'"><path d="M48 77l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM154 69l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" opacity=".8"/><circle cx="56" cy="109" r="1.6"/><circle cx="145" cy="104" r="2"/><circle cx="79" cy="27" r="1.5"/><circle cx="134" cy="30" r="1.8"/></g>'+
 '<ellipse cx="104" cy="170" rx="54" ry="8" fill="#150e24" opacity=".6"/><path d="M59 139Q64 157 71 166 104 180 137 166 144 157 149 139Z" fill="url(#'+id+'-pot)" stroke="'+m.color+'" stroke-opacity=".31"/><path d="M73 159Q104 169 135 159" stroke="'+m.color+'" stroke-opacity=".25" stroke-linecap="round"/><ellipse cx="104" cy="139" rx="45" ry="13" fill="#281b37" stroke="'+m.color+'" stroke-opacity=".48"/><ellipse cx="104" cy="138" rx="34" ry="7" fill="'+m.color+'" fill-opacity=".09"/><path d="M66 138Q75 132 86 132M130 132l10 4" stroke="#fff2ff" stroke-opacity=".25" stroke-linecap="round"/>'+
 (s===0?seed:'<path d="M104 139Q99 119 104 '+(s===1?101:75)+'" stroke="'+m.leaf+'" stroke-width="5" stroke-linecap="round"/>'+leaf+(s>=2?extra:'')+(s===2?bud:s===3?'<g class="petals" fill="url(#'+id+'-bloom)" stroke="#fff8f2" stroke-opacity=".6" stroke-linejoin="round">'+blossom+'<circle cx="104" cy="66" r="4.3" fill="#fff0b0"/><circle cx="102" cy="64" r="1.6" fill="#fff"/></g>':''))+'</svg>';
}
function gardenScene(){
 const g=gardenStats(state,today()), m=gardenMeta[selectedPlant], count=g.levels[selectedPlant], next=stages.find(x=>x>count);
 const chain=Object.keys(gardenMeta).map(k=>{const plant=gardenMeta[k],n=g.levels[k],on=k===selectedPlant;return '<button class="garden-plot '+plant.tone+(on?' selected':'')+(bloom===k?' blooming':'')+'" type="button" aria-pressed="'+on+'" data-action="inspectPlant" data-val="'+k+'">'+flowerShape(k,n)+'<span class="plot-title">'+esc(plant.name)+'</span><span class="plot-state">'+stageNames[gardenStage(n)]+'</span></button>';}).join('');
 const totalBlooms=Object.values(g.levels).filter(v=>v>=7).length;
 return '<section id="garden" class="garden-card" aria-label="Интерактивный сад"><div class="garden-sky" aria-hidden="true"><div class="moon"></div><div class="orb one"></div><div class="orb two"></div><div class="nebula"></div></div><div class="garden-top"><div><span class="garden-kicker">Твой живой органайзер</span><h1>Сад маленьких<br>побед<span>.</span></h1><p>Нажми на растение, чтобы увидеть его прогресс.</p></div><div class="garden-count"><b>'+g.days.length+'</b><span>дней с шагами</span><small>'+totalBlooms+' из 4 цветут</small></div></div>'+
 '<div class="garden-plots" aria-label="Растения">'+chain+'</div><div class="plant-detail" id="plant-detail"><div><div class="detail-chips"><span class="detail-name">'+esc(m.name)+'</span><span class="detail-stage">'+stageNames[gardenStage(count)]+'</span></div><p>'+esc(m.tip)+'</p></div><div class="plant-next"><span>'+(next?'До следующей стадии: '+(next-count):'Все стадии открыты')+'</span><div class="garden-progress" role="progressbar" aria-label="Рост растения" aria-valuemin="0" aria-valuemax="7" aria-valuenow="'+Math.min(7,count)+'"><i style="--v:'+Math.min(100,count/7*100)+'%"></i></div>'+link(m.link,href(m.route),'garden-link')+'</div></div>'+
 '</section><section class="garden-awards">'+
 '<details class="garden-collection"><summary>Коллекция открытий <span>'+Object.values(g.levels).flatMap(n=>stages.filter(s=>n>=s)).length+' / 12</span></summary><div class="collection-grid">'+Object.keys(gardenMeta).flatMap(k=>stages.map((s,i)=>'<div class="badge '+(g.levels[k]>=s?'unlocked':'locked')+'"><i aria-hidden="true">'+(g.levels[k]>=s?['◒','◉','❀'][i]:'○')+'</i><b>'+esc(gardenMeta[k].label)+'</b><small>'+stageNames[i+1]+' · '+s+' '+(s===1?'день':'дней')+'</small></div>')).join('')+'</div><p class="muted">Достаточно одной записи за день в каждой ветке. Дни не обязаны быть подряд.</p></details></section>';
}
let previousLevels=gardenStats(state,today()).levels;
function save(msg){
 const nowLevels=gardenStats(state,today()).levels;
 const fresh=Object.keys(gardenMeta).find(k=>gardenStage(nowLevels[k])>gardenStage(previousLevels[k]));
 previousLevels=nowLevels;
 if(fresh){selectedPlant=fresh;bloom=fresh;clearTimeout(bloomTimer);bloomTimer=setTimeout(()=>{bloom='';document.querySelector('.garden-plot.blooming')?.classList.remove('blooming');},1000);msg=gardenMeta[fresh].name+': '+stageNames[gardenStage(nowLevels[fresh])]+'!';}
 try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true}catch{storageOK=false}render();if(!storageOK)flash('Не удалось сохранить данные. Сделай резервную копию.');else if(msg)flash(msg)}
function button(text,action,value='',cls='soft'){return '<button type="button" class="'+cls+'" data-action="'+action+'" data-val="'+esc(value)+'">'+esc(text)+'</button>'}
const form=(name,body,submit)=>'<form class="stack" data-form="'+name+'">'+body+'<button class="fit" type="submit">'+esc(submit)+'</button></form>';
const input=(label,name,opts='')=>'<label class="field">'+esc(label)+'<input name="'+esc(name)+'" '+opts+'></label>';
const card=(title,body,cls='')=>'<section class="card '+cls+'"><h2>'+esc(title)+'</h2>'+body+'</section>';
const empty=t=>'<div class="empty">'+esc(t)+'</div>';
const link=(text,to,cls='btn soft')=>'<a class="'+cls+'" href="'+to+'">'+esc(text)+'</a>';
const entry=(body,buttons='')=>'<div class="entry"><div class="brief">'+body+'</div><div class="row">'+buttons+'</div></div>';
const tag=(s,ok=false)=>'<span class="pill '+(ok?'ok':'')+'">'+esc(s)+'</span>';
const dateStr=s=>s?new Date(s+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'}):'Без срока';
const macroText=m=>f(m[0])+' ккал · Б '+f(m[1])+' · Ж '+f(m[2])+' · У '+f(m[3])+' г';
const fieldDate=()=>input('Дата','when','type="date" value="'+date+'" required');
const safeNum=(fd,key,max,min=0)=>{const v=fd.get(key);let n=num(v);if(v===null||String(v).trim()===''||!Number.isFinite(n)||n<min||n>max)throw Error('Проверь поле с числом.');return n};
const txt=(fd,key)=>{const v=String(fd.get(key)??'').trim();if(!v)throw Error('Введи название.');return v.slice(0,200)};
const goodDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v+'T12:00:00').getDate()===+v.slice(-2);
function upcoming(){const t=today();return state.subjects.flatMap(s=>s.tasks.filter(x=>x.due&&!x.sent).map(x=>({...x,subject:s.name}))).sort((a,b)=>a.due.localeCompare(b.due)).map(x=>({...x,late:x.due<t}))}
function nextCharges(){
 const now=new Date(), t=today();
 return state.subscriptions.filter(x=>Number.isInteger(x.day)).map(x=>{let due=monthCharge(x.day,now.getFullYear(),now.getMonth());if(due<t)due=monthCharge(x.day,now.getFullYear(),now.getMonth()+1);return {...x,due}}).sort((a,b)=>a.due.localeCompare(b.due))
}
function summary(){
 const d=day(),m=total(d.entries),count=state.training.filter(t=>t.date===date&&t.done).length+(weeklyName(date)&&d.weeklyDone?1:0);
 const macros=Array.isArray(state.settings.macroTargets)&&state.settings.macroTargets[0]>0?state.settings.macroTargets:starterMacros;
 const stats=[
  {title:'Еда',tone:'berry',icon:'<path d="M3 11h18c-.7 5-3.6 8-9 8s-8.3-3-9-8Z"/><path d="M8 6c1 1 1 2 0 3m4-5c1 1 1 3 0 4m4-2c1 1 1 2 0 3M9 21h6"/>',value:f(m[0]),unit:'ккал',caption:'Б '+f(m[1])+' · Ж '+f(m[2])+' · У '+f(m[3]),pct:m[0]/macros[0],href:'#food'},
  {title:'Вода',tone:'teal',icon:'<path d="M12 3c3.5 4.7 6.5 8.3 6.5 12a6.5 6.5 0 1 1-13 0c0-3.7 3-7.3 6.5-12Z"/><path d="M9 16a3 3 0 0 0 2 2"/>',value:f(d.water,0),unit:'мл',caption:'из '+f(waterGoal,0)+' мл',pct:d.water/waterGoal},
  {title:'Тренировки',tone:'lavender',icon:'<path d="M7 10v4m10-4v4M2 12h3m14 0h3m-12 0h4"/><rect x="5" y="7" width="4" height="10" rx="1"/><rect x="15" y="7" width="4" height="10" rx="1"/>',value:String(count),unit:'',caption:d.yogaDone?'Йога отмечена':(weeklyName(date)?'Силовая по плану':'Силовых за день'),pct:count?1:0,href:'#training'}
 ];
 return '<section class="daily-glance" aria-label="Итоги за день">'+stats.map(x=>{
  const inner='<span class="glance-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">'+x.icon+'</svg></span><span class="glance-label">'+x.title+'</span><span class="glance-number">'+x.value+(x.unit?' <small>'+x.unit+'</small>':'')+'</span><span class="glance-caption">'+esc(x.caption)+'</span><span class="glance-meter" aria-hidden="true"><i style="width:'+Math.min(100,x.pct*100)+'%"></i></span>';
  return x.href?'<a class="glance '+x.tone+'" href="'+x.href+'">'+inner+'</a>':'<button type="button" class="glance '+x.tone+'" data-action="gardenJump" data-val="water-jump">'+inner+'</button>';
 }).join('')+'</section>';
}
let goalView='daily', editingPlan='';
function planItems(d){return (d.plan||[]).concat(d.focus?.name?[{...d.focus,id:'legacy-focus'}]:[]);}
function planForUI(){
 const d=day(), all=planItems(d).sort((a,b)=>Number(a.done)-Number(b.done)||(a.time||'99:99').localeCompare(b.time||'99:99')), closed=all.filter(x=>x.done).length;
 const when=new Date(), now=String(when.getHours()).padStart(2,'0')+':'+String(when.getMinutes()).padStart(2,'0');
 const edit=all.find(x=>x.id===editingPlan), next=all.find(x=>!x.done&&x.time&&date>=today()&&(date!==today()||x.time>=now));
 const fields='<label class="sr-only" for="plan-name">Дело</label><input id="plan-name" name="name" required maxlength="120" placeholder="Что нужно сделать?" value="'+esc(edit?.name||'')+'">'+
 '<button type="submit">'+(edit?'Сохранить':'Добавить')+'</button>'+
 '<label class="plan-time-field"><span>Время (необязательно)</span><input aria-label="Время дела" type="time" name="when" value="'+esc(edit?.time||'')+'"></label>'+
 (edit?button('Отмена','planEdit','','ghost'):'');
 const progress=all.length?'<div class="plan-track" role="progressbar" aria-label="Готовые дела" aria-valuemin="0" aria-valuemax="'+all.length+'" aria-valuenow="'+closed+'"><i style="width:'+100*closed/all.length+'%"></i></div>':'';
 return '<section class="card section day-plan jump-focus"><div class="between"><div><div class="eyebrow">'+esc(date===today()?'Сегодня':dateStr(date))+'</div><h2>План на день</h2></div>'+(all.length?tag(closed+' из '+all.length+' готово',closed===all.length):'')+'</div>'+progress+
 (next&&date===today()?'<p class="plan-next">Дальше в '+esc(next.time)+': <b>'+esc(next.name)+'</b></p>':'')+
 '<form class="plan-form" data-form="dayPlan">'+fields+'</form>'+
 '<div class="plan-items">'+(all.map(x=>{
  const id=esc(x.id), late=!!(x.time&&!x.done&&(date<today()||date===today()&&x.time<now));
  return '<article class="neat-row plan-item'+(x.done?' checked':'')+'"><button class="plan-check" type="button" aria-pressed="'+!!x.done+'" aria-label="'+esc((x.done?'Снять отметку: ':'Выполнено: ')+x.name)+'" data-action="planToggle" data-val="'+id+'"><span aria-hidden="true">'+(x.done?'✓':'')+'</span></button><div class="neat-info"><b>'+esc(x.name)+'</b>'+(x.time?'<div class="neat-small'+(late?' plan-overdue':'')+'">'+esc(x.time)+(late?' · время прошло':'')+'</div>':'')+'</div><div class="neat-actions">'+iconAction('edit','planEdit',x.id,'Изменить: '+x.name)+iconAction('remove','planDelete',x.id,'Убрать: '+x.name)+'</div></article>';
 }).join('')||'<p class="muted plan-empty">Добавь первое дело.</p>')+'</div>'+
 (all.some(x=>x.time&&!x.done)?'<details class="plan-calendar"><summary>Напоминания в календаре</summary><p class="muted">Скачай и импортируй файл: напоминания появятся за 15 минут до дел со временем.</p>'+button('Скачать для календаря','planCal','','soft')+'</details>':'')+'</section>';
}

function showToday(){
 const d=day(), task=upcoming(), charges=nextCharges(), tr=state.training.filter(x=>x.date===date), wk=weeklyName(date), left=Math.max(0,waterGoal-d.water), dueNow=task.filter(x=>x.due<=date);
 return planForUI()+summary()+'<div class="grid">'+
 card('Вода','<div class="water"><div class="water-orbit" style="--pct:'+Math.min(100,d.water/waterGoal*100)+'%"><div><b>'+f(d.water,0)+'</b><small>из 2 000 мл</small></div></div><div><h3>'+(left?'Осталось '+f(left,0)+' мл':'Цель на день выполнена')+'</h3><p class="muted">Записывай тот объём, который действительно выпила.</p></div></div>'+form('water',input('Сколько выпила, мл','volume','type="number" min="1" max="5000" placeholder="Например, 360" required'),'Добавить воду')+(d.water?'<div class="spaced">'+button('Отменить последнее','undoWater','','ghost')+'</div>':''),'water-card jump-water')+
 card('Витамины','<p class="muted">Отмечай приём по своему списку.</p>' +(state.vitamins.map(x=>entry('<b>'+esc(x.name)+'</b>'+(x.note?'<p class="muted">'+esc(x.note)+'</p>':''),button(d.taken.includes(x.id)?'✓ Принято':'Отметить','take',x.id,d.taken.includes(x.id)?'done':'soft')+button('Убрать','removeVitamin',x.id,'ghost'))).join('')||empty('Добавь название, чтобы отмечать приём.'))+'<div class="spaced">'+form('vitamin','<div class="fields">'+input('Название','name','maxlength="80" placeholder="Название" required')+input('Моя пометка','note','maxlength="80" placeholder="По желанию"')+'</div>','Добавить в список')+'</div><details><summary>Загрузить мой список</summary><p class="muted">Этот файл добавит привычки в браузер, не удаляя текущие записи.</p><label class="field">Личный файл настроек<input type="file" id="preset" accept=".json,application/json"></label></details>')+
 card('Приёмы пищи',Object.entries(meals).map(([k,n])=>entry('<b>'+n+'</b> '+(d.meals[k]?tag('Отмечен',true):''),button('Открыть','mealLink',k,'ghost'))).join(''))+
 card('Тренировки на дату',nextWorkoutCard()+yogaRow(d)+(wk?entry('<b>'+esc(wk)+'</b><p class="muted">По недельному плану</p>',button(d.weeklyDone?'✓ Сходила':'Сходила','weeklyMark','',d.weeklyDone?'done':'soft')):'')+(tr.map(x=>entry('<b>'+esc(x.name)+'</b><p class="muted">'+esc(x.time||'Без времени')+'</p>',button(x.done?'Сходила':'Отметить','trainingDone',x.id,x.done?'done':'soft'))).join('')||(wk?'':empty('На эту дату тренировок пока нет.')))+'<div class="row">'+link('Запланировать',href('training'))+'</div>')+
 card('Ближайшие дедлайны',(dueNow.length?'<p>'+tag('Сегодня или просрочено: '+dueNow.length)+'</p>':'')+(task.slice(0,4).map(x=>entry('<b>'+esc(x.subject)+': '+esc(x.name)+'</b><p class="muted">'+dateStr(x.due)+'</p>',x.late?tag('Просрочено'):tag(x.done?'Осталось сдать':'Нужно сделать'))).join('')||empty('Добавь даты лабораторных и курсовых.'))+'<div class="row">'+link('Открыть учёбу',href('study'))+'</div>')+
 card('Ближайшие списания',(charges.slice(0,4).map(x=>entry('<b>'+esc(x.name)+'</b><p class="muted">'+dateStr(x.due)+'</p>',tag(money(x.amount)))).join('')||empty('Добавь регулярные подписки.'))+'<div class="row">'+link('Открыть бюджет',href('budget'))+'</div>')+
 '</div>';
}
const starterMacros=[1900,100,60,240];
function dailyTargets(){
 const m=total(day().entries), custom=state.settings.macroTargets, set=Array.isArray(custom)&&custom.length===4&&custom.every(x=>Number.isFinite(x)&&x>0)?custom:starterMacros;
 const labels=['Энергия','Белки','Жиры','Углеводы'];
 const tracks=set.map((v,i)=>'<div class="target-item"><span>'+labels[i]+'</span><b>'+f(m[i])+' <small>/ '+f(v,0)+' '+(i?'г':'ккал')+'</small></b><div class="target-track" role="progressbar" aria-label="'+labels[i]+'" aria-valuemin="0" aria-valuemax="'+v+'" aria-valuenow="'+Math.min(v,m[i])+'"><i style="--pct:'+Math.min(100,m[i]/v*100)+'%"></i></div></div>').join('');
 return '<section class="card section daily-targets"><div class="between"><div><div class="eyebrow">Дневник питания</div><h2>Ориентир на день</h2></div>'+tag('Поддержание · силовые')+'</div><div class="target-grid">'+tracks+'</div><details class="spaced"><summary>Изменить ориентир</summary>'+form('targets','<div class="fields four">'+labels.map((l,i)=>input(l+(i?', г':', ккал'),'t'+i,'type="number" step="1" min="1" value="'+set[i]+'" required')).join('')+'</div>','Сохранить ориентир')+'</details></section>';
}
const mealTo={breakfast:'завтрак',lunch:'обед',dinner:'ужин',snack:'перекусы'};
let dishPicker=false, dishQuery='', openedDish='', renameDish='', removeFood=null;
const shortRecipe=(name,entries=[])=>{
 const s=String(name||'').trim();
 if(s.includes(':')&&s.split(':')[0].length<=55)return s.split(':')[0].trim();
 if(s.length<=65&&!/\d\s*(?:г\b|г[.,;\s]|г$|g\b|шт)/iu.test(s))return s||entries[0]?.name||'Блюдо';
 if(/^боул/iu.test(s))return 'Боул';
 if(/^(?:бутерброд|сэндвич|салат)/iu.test(s))return s.split(/\s/)[0];
 return entries.slice(0,2).map(y=>y.name.split(',')[0]).join(' + ').slice(0,65)||s.slice(0,65);
};
const signature=entries=>JSON.stringify(entries.map(y=>JSON.stringify([Kitchen.norm(y.name),y.grams,y.macros])).sort());
function storeRecipe(name,entries){
 const sig=signature(entries), matching=state.dishes.find(x=>signature(x.entries)===sig&&Kitchen.norm(shortRecipe(x.name,x.entries))===Kitchen.norm(name));
 if(matching)return matching;
 const x={id:uid(),name,meal,entries};state.dishes.unshift(x);return x;
}
function addDishTo(d,x){
 const dishGroup=uid(),dishName=shortRecipe(x.name,x.entries);
 d.entries.push(...x.entries.map(z=>({...z,id:uid(),meal,dishGroup,dishName})));d.meals[meal]=true;
}
function groupEntries(per){
 const groups=[],seen=new Map();
 for(const x of per){
  if(!x.dishGroup){groups.push({item:x});continue;}
  if(!seen.has(x.dishGroup)){const g={id:x.dishGroup,name:x.dishName||'Блюдо',items:[]};seen.set(g.id,g);groups.push(g);}
  seen.get(x.dishGroup).items.push(x);
 }
 return groups;
}
const itemSummary=items=>items.map(x=>esc(x.name.replace(/,.+$/u,''))+' '+f(x.grams)+' г').join(' · ');
function iconAction(kind,action,id,label){
 const svg=kind==='edit'?'<path d="M3 17.25V21h3.75L18.6 9.15l-3.75-3.75L3 17.25zM13.8 6.45l3.75 3.75M16 4.25l1.5-1.5a1 1 0 0 1 1.4 0l2.35 2.35a1 1 0 0 1 0 1.4L19.75 8"/>':kind==='list'?'<path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1"/>':'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>';
 return '<button class="ui-icon '+(kind==='remove'?'ui-remove':'')+'" type="button" aria-label="'+esc(label)+'" title="'+esc(label)+'" data-action="'+action+'" data-val="'+esc(id)+'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+svg+'</svg></button>';
}
const foodRow=x=>'<article class="neat-row"><div class="neat-info"><b>'+esc(x.name)+' · '+f(x.grams)+' г</b><div class="neat-small">'+macroText(portion(x.macros,x.grams))+'</div></div><div class="neat-actions">'+iconAction('edit','foodEdit',x.id,'Изменить: '+x.name)+iconAction('remove','foodDelete',x.id,'Убрать: '+x.name)+'</div></article>';
function diaryRows(per){
 return groupEntries(per).map(g=>g.item?foodRow(g.item):
 '<article class="neat-row recipe-row"><div class="neat-info"><b>'+esc(g.name)+'</b><div class="neat-small">'+itemSummary(g.items)+'</div><div class="neat-macro">'+macroText(total(g.items))+'</div>'+nutrientUI(g.items,false)+'</div><div class="neat-actions">'+iconAction('list','dishOpenLog',g.id,'Состав и правки: '+g.name)+iconAction('remove','dishRemoveLog',g.id,'Убрать блюдо: '+g.name)+'</div></article>'+
 (openedDish===g.id?'<div class="inner-recipe">'+g.items.map(foodRow).join('')+'</div>':'')).join('');
}
function recipeList(){
 const q=Kitchen.norm(dishQuery.trim());
 const items=state.dishes.filter(x=>!q||Kitchen.norm(x.name+' '+x.entries.map(y=>y.name).join(' ')).includes(q));
 return items.map(x=>{
  const n=shortRecipe(x.name,x.entries);
  return '<article class="neat-row recipe-row"><div class="neat-info">'+(renameDish===x.id?
   form('dishRename','<input type="hidden" name="dishId" value="'+esc(x.id)+'">'+input('Название','name','maxlength="65" required value="'+esc(n)+'"'),'Сохранить'):
   '<b>'+esc(n)+'</b>')+'<div class="neat-small">'+itemSummary(x.entries)+'</div><div class="neat-macro">'+macroText(total(x.entries))+'</div>'+nutrientUI(x.entries,false)+'</div><div class="neat-actions">'+button('Добавить','dishAdd',x.id,'soft neat-add')+iconAction('edit','dishRenameOpen',x.id,'Переименовать: '+n)+iconAction('remove','dishDelete',x.id,'Убрать из списка: '+n)+'</div></article>';
 }).join('')||empty(q?'Ничего не нашлось.':'Здесь появятся блюда из конструктора.');
}
function recipePicker(){
 if(!dishPicker)return '';
 return '<div class="dish-picker" id="dish-picker"><label class="field">Мои блюда<input id="dish-query" type="search" value="'+esc(dishQuery)+'" placeholder="Найти блюдо"></label><div id="recipe-list">'+recipeList()+'</div></div>';
}

let kitchenDraft={text:'',name:'',rows:[]}, kitchenSaved=false;
const kitchenManual='__manual__';
function yogaRow(d){
 return entry('<b>Йога</b><div class="neat-small">Отдельно от силовых</div>',date>today()?tag('В плане'):button(d.yogaDone?'✓ Йога сделана':'Отметить йогу','yogaMark',date,d.yogaDone?'done':'soft'));
}
let yogaDate='', yogaBloom=false;
function yogaWeek(){
 const monday=offsetDay(date,-((new Date(date+'T12:00:00').getDay()+6)%7));
 return Array.from({length:7},(_,i)=>offsetDay(monday,i));
}
function yogaCard(){
 const days=yogaWeek(), selected=days.includes(yogaDate)?yogaDate:date, done=!!state.days[selected]?.yogaDone;
 const points=days.filter(k=>state.days[k]?.yogaDone).length;
 const petals=[[-66,29],[-45,42],[-24,50],[0,56],[24,50],[45,42],[66,29]];
 const art='<svg class="lotus-art'+(yogaBloom?' lotus-bloom':'')+'" viewBox="0 0 170 140" aria-hidden="true"><defs><linearGradient id="yoga-petal" x2="0.8" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#ffe2f2"/><stop offset="1" stop-color="#b478ce"/></linearGradient><radialGradient id="yoga-pool"><stop stop-color="#edc7fb" stop-opacity=".85"/><stop offset="1" stop-color="#edc7fb" stop-opacity="0"/></radialGradient></defs><circle cx="85" cy="69" r="65" fill="url(#yoga-pool)"/><circle cx="85" cy="71" r="56" fill="none" stroke="#f3dffc" stroke-width="1"/><ellipse cx="85" cy="115" rx="57" ry="12" fill="none" stroke="#d6b7ed"/><ellipse cx="85" cy="115" rx="43" ry="7" fill="none" stroke="#d6b7ed"/>'+petals.map(([angle,height],i)=>{
  const filled=[3,2,4,1,5,0,6].indexOf(i)<points;
  return '<path class="lotus-petal'+(filled?' lotus-petal-lit':'')+'" style="--lift:'+Math.abs(3-i)*45+'ms" transform="rotate('+angle+' 85 104)" d="M85 105 Q61 92 85 '+(104-height)+' Q108 90 85 105Z"/>';
 }).join('')+'<circle cx="85" cy="104" r="4" fill="#fff1d2"/></svg>';
 const buttons=days.map((k,i)=>{
  const on=!!state.days[k]?.yogaDone, chosen=k===selected, label=longDate(k)+(k===today()?', сегодня':'')+(on?', йога сделана':'');
  return '<button class="yoga-day'+(on?' yoga-day-done':'')+(chosen?' yoga-day-chosen':'')+'" type="button" aria-label="'+esc(label)+'" aria-pressed="'+chosen+'" data-action="yogaPick" data-val="'+k+'"><span>'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]+'</span><b>'+Number(k.slice(-2))+'</b><i aria-hidden="true">'+(on?'✓':'·')+'</i></button>';
 }).join('');
 const caption=points===7?'Лотос распустился':points?'Лотос раскрывается':'Первый лепесток ждёт отметку';
 return '<section id="yoga-practice" class="yoga-ritual"><div class="yoga-hero">'+art+'<div><div class="eyebrow">Отдельно от силовых</div><h2>Йога на каждый день</h2><p>'+caption+'</p><div class="yoga-progress" role="progressbar" aria-label="Дни с йогой за неделю" aria-valuenow="'+points+'" aria-valuemax="7"><span style="width:'+points/7*100+'%"></span></div><small>'+points+' из 7 дней с йогой</small></div></div><div class="yoga-days" role="group" aria-label="Дни недели">'+buttons+'</div><div class="yoga-footer"><div><b>'+esc(selected===today()?'Сегодня':longDate(selected))+'</b><span>'+ (done?'Занятие отмечено':selected>today()?'День ещё не наступил':'Можно отметить в любое время')+'</span></div>'+(selected>today()?tag('В плане'):button(done?'✓ Отмечено':'Отметить йогу','yogaMark',selected,done?'done':'fit'))+'</div></section>';
}
function rememberProduct(name,macros,grams){
 const key=Kitchen.norm(name.trim());
 const old=state.foods.find(x=>Kitchen.norm(x.name.trim())===key);
 if(old){Object.assign(old,{name,macros:[...macros],lastGrams:grams});return old;}
 const item={id:uid(),name,macros:[...macros],lastGrams:grams};state.foods.unshift(item);return item;
}
function manualPreview(fm){
 const box=$('#manual-portion');
 if(!box||!fm)return;
 const read=(name,max,min=0)=>{const s=String(fm.elements[name]?.value??'').trim(), n=num(s);return s&&Number.isFinite(n)&&n>=min&&n<=max?n:null};
 const g=read('grams',20000,.01), b=fm.elements.basis?read('basis',1000,.01):100;
 const m=[0,1,2,3].map(i=>read('m'+i,b===null?0:(i?1:10)*b));
 box.textContent=g!==null&&b!==null&&m.every(x=>x!==null)?f(g)+' г → '+macroText(portion(m.map(x=>x*100/b),g)):'Введи вес порции и все четыре значения с этикетки.';
}
function kitchenRead(x){
 const weight=String(x.grams).trim(), grams=num(weight), found=allFoods().find(v=>v.id===x.selected);
 if(!weight||!Number.isFinite(grams)||grams<.01||grams>20000)return null;
 if(found)return {name:found.name,grams,macros:found.macros,source:found.fdc?'USDA FoodData Central':found.url?'Карточка товара / сверь этикетку':'Мои продукты',catalogId:found.id};
 if(x.selected!==kitchenManual||!x.label.trim()||!x.macros.every((s,i)=>s.trim()&&Number.isFinite(num(s))&&num(s)>=0&&num(s)<=(i?100:1000)))return null;
 return {name:x.label.trim().slice(0,120),grams,macros:x.macros.map(num),source:'Ручной ввод / этикетка'};
}
const draftRow=o=>({...o,label:o.name||'',macros:['','','','']});
function parseKitchen(value){
 const result=Kitchen.parse(value,state.foods);dishPicker=false;renameDish='';
 if(result.truncated){flash('В одном блюде может быть до 24 ингредиентов. Раздели запись.');return;}
 kitchenDraft={text:value,name:result.title,rows:result.parts.map(draftRow)};
 kitchenSaved=false;
 replaceKitchen();
 if(!result.parts.length){flash('Добавь ингредиент вручную или опиши состав блюда.');return;}
 $('#kitchen-title')?.focus({preventScroll:true});
}
const sourceLink=x=>x?.fdc?'<a class="inline" href="https://fdc.nal.usda.gov/food-details/'+esc(x.fdc)+'/nutrients" target="_blank" rel="noopener noreferrer">USDA</a>':x?.url?'<a class="inline" href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">Карточка товара</a>':'';
function kitchenCard(x,i){
 const catalog=allFoods(), checked=kitchenRead(x), options=x.ids.map(id=>catalog.find(y=>y.id===id)).filter(Boolean);
 const extra=catalog.filter(y=>!x.ids.includes(y.id)).sort((a,b)=>a.name.localeCompare(b.name,'ru'));
 const option=y=>'<option value="'+esc(y.id)+'"'+(y.id===x.selected?' selected':'')+'>'+esc(y.name)+'</option>';
 const source=catalog.find(y=>y.id===x.selected);
 return '<article class="ing-card'+(checked?' filled':'')+'" data-ing="'+i+'"><div class="ing-title"><span class="ing-icon" aria-hidden="true">'+x.icon+'</span><h3>'+esc(x.name)+'</h3><span data-ready title="Ингредиент посчитан">'+(checked?'✓':'')+'</span><button class="ghost ing-remove" aria-label="Убрать: '+esc(x.name)+'" type="button" data-action="kitRemove" data-val="'+i+'">×</button></div>'+
 (x.manualOnly?'':'<label class="field">Какой именно?<select data-kit="selected" aria-label="Вариант: '+esc(x.name)+'"><option value="">Выбери вариант</option>'+
 (options.length?'<optgroup label="Подходит по описанию">'+options.map(option).join('')+'</optgroup>':'')+
 '<option value="'+kitchenManual+'"'+(x.selected===kitchenManual?' selected':'')+'>Ввести по этикетке на 100 г</option><optgroup label="Остальной справочник">'+extra.map(option).join('')+'</optgroup></select></label>')+
 (x.selected===kitchenManual?'<div class="ing-label"><label class="field">Название<input value="'+esc(x.label)+'" maxlength="120" data-kit="label"></label><div class="fields four">'+['Ккал','Б, г','Ж, г','У, г'].map((l,n)=>'<label class="field">'+l+'<input inputmode="decimal" value="'+esc(x.macros[n])+'" placeholder="0" data-kit="m'+n+'"></label>').join('')+'</div><small>Значения на 100 г, не на порцию.</small><label class="muted row"><input class="manual-check" type="checkbox" data-kit="remember"'+(x.remember?' checked':'')+'> Сохранить в моих продуктах</label></div>':'')+
 '<div class="ing-portion"><label class="field">Вес, г<input data-kit="grams" aria-label="Вес: '+esc(x.name)+'" inputmode="decimal" maxlength="9" value="'+esc(x.grams)+'" placeholder="г"></label><div class="ing-bumps"><button type="button" class="soft" data-action="kitBump" data-val="'+i+':10" aria-label="Добавить 10 граммов: '+esc(x.name)+'">+10</button><button type="button" class="soft" data-action="kitBump" data-val="'+i+':25" aria-label="Добавить 25 граммов: '+esc(x.name)+'">+25</button></div></div>'+
 (x.hint?'<small class="portion-hint">Уточни вес: '+esc(x.hint)+'</small>':'')+
 (source&&/аналог|оценка|ориентир/.test(source.name)?'<small class="portion-hint">Справочная оценка. Добавленное масло вноси отдельно, если его нет в названии.</small>':'')+
 '<div class="ing-note"><span data-part-macros>'+(checked?macroText(portion(checked.macros,checked.grams)):'')+'</span>'+sourceLink(source)+'</div></article>';
}
function kitchenHTML(){
 const rows=kitchenDraft.rows;
 return '<section class="kitchen section" id="kitchen" aria-labelledby="kitchen-title"><div class="kitchen-head"><div class="kitchen-mark" aria-hidden="true">🥣</div><h2 id="kitchen-title" tabindex="-1">Собери свою тарелку</h2></div>'+
 '<form class="kitchen-entry" data-form="kitchenParse"><label class="field">Блюдо и состав<textarea id="kitchen-text" name="kitchenText" rows="1" maxlength="320" required>'+esc(kitchenDraft.text)+'</textarea></label><button type="submit">Рассчитать</button></form>'+
 '<div class="kit-tools">'+button(dishPicker?'Скрыть блюда':'Выбрать блюдо','dishPicker','','soft')+(rows.length?button('Добавить ингредиент','kitAdd','','ghost'):'')+'</div>'+recipePicker()+
 (kitchenSaved?'<div class="kit-success" role="status"><i aria-hidden="true">✓</i> Блюдо в дневнике</div>':'')+
 (rows.length?'<div class="kit-compose"><div class="between"><strong class="draft-title">'+esc(kitchenDraft.name)+'</strong><div class="kit-progress"><span id="kit-count"></span><div class="kit-segments" aria-hidden="true">'+rows.map(()=>'<i></i>').join('')+'</div></div></div>'+
 '<div class="ing-grid">'+rows.map(kitchenCard).join('')+'</div>'+
 '<div class="kit-check"><div aria-live="polite" aria-atomic="true"><div class="eyebrow" id="kit-total-label">Итого по блюду</div><strong id="kit-total"></strong></div>'+button('Записать в '+mealTo[meal],'kitSave','','kit-save')+'</div><div id="kit-nutrients" class="nutrient-tags"></div></div>':'')+'</section>';
}
function replaceKitchen(){
 const panel=$('#kitchen');if(!panel)return;
 const t=document.createElement('template');t.innerHTML=kitchenHTML();panel.replaceWith(t.content.firstElementChild);kitchenPreview();
}
function replaceIngredient(i){
 const el=$('[data-ing="'+i+'"]');if(!el)return;
 const t=document.createElement('template');t.innerHTML=kitchenCard(kitchenDraft.rows[i],i);el.replaceWith(t.content.firstElementChild);kitchenPreview();
}
function kitchenPreview(){
 if(!$('#kit-total'))return;
 const rows=kitchenDraft.rows, ready=rows.map(kitchenRead), valid=ready.filter(Boolean), complete=valid.length===rows.length;
 $('#kit-count').textContent=valid.length+' из '+rows.length+' готово';
 document.querySelectorAll('.kit-segments i').forEach((el,i)=>el.classList.toggle('filled',i<valid.length));
 document.querySelectorAll('[data-ing]').forEach((el,i)=>{
  const x=ready[i];el.classList.toggle('filled',!!x);el.querySelector('[data-ready]').textContent=x?'✓':'';
  el.querySelector('[data-part-macros]').textContent=x?macroText(portion(x.macros,x.grams)):'';
 });
 $('#kit-total-label').textContent=complete?'Итого по блюду':'Посчитано пока';
 $('#kit-total').textContent=valid.length?macroText(total(valid)):'Пока ничего не посчитано';
 const info=$('#kit-nutrients');if(info)info.innerHTML=nutrientUI(valid,complete);
 $('[data-action="kitSave"]').disabled=!complete;
}
function kitchenAction(a,v,d){
 if(a==='kitAdd'){
  if(kitchenDraft.rows.length>=24){flash('До 24 ингредиентов за раз.');return;}
  kitchenDraft.rows.push(draftRow({name:'Новый ингредиент',icon:'✦',ids:[],selected:kitchenManual,grams:'',manualOnly:true}));
  kitchenDraft.rows.at(-1).label='';kitchenSaved=false;replaceKitchen();$('[data-ing="'+(kitchenDraft.rows.length-1)+'"] [data-kit="label"]')?.focus();return;
 }
 if(a==='kitRemove'){kitchenDraft.rows.splice(+v,1);replaceKitchen();return;}
 if(a==='kitBump'){
  const [i,g]=v.split(':').map(Number), x=kitchenDraft.rows[i];if(!x)return;
  const n=num(x.grams);x.grams=String(Math.min(20000,Math.round((Math.max(0,Number.isFinite(n)?n:0)+g)*100)/100));
  $('[data-ing="'+i+'"] [data-kit="grams"]').value=x.grams;kitchenPreview();return;
 }
 if(a==='kitSave'){
  const entries=kitchenDraft.rows.map(kitchenRead);
  if(!entries.length||entries.some(x=>!x))return;
  kitchenDraft.rows.forEach((row,i)=>{if(row.selected===kitchenManual&&row.remember){const x=entries[i];rememberProduct(x.name,x.macros,x.grams);}});
  const name=shortRecipe(kitchenDraft.name,entries), recipe=storeRecipe(name,entries);
  // Keep the new portions in the diary even when the recipe already existed.
  addDishTo(d,{...recipe,entries});
  dishPicker=false;kitchenSaved=true;kitchenDraft={text:'',name:'',rows:[]};save('Блюдо записано.');
  $('#kitchen')?.scrollIntoView({block:'start'});return;
 }
}

function showFood(){
 const d=day(), per=d.entries.filter(x=>x.meal===meal), source=editFood&&d.entries.find(x=>x.id===editFood);
 const nums=['Ккал','Белки, г','Жиры, г','Углеводы, г'].map((l,i)=>input(l,'m'+i,'inputmode="decimal" type="text" placeholder="0" value="'+esc(source?.macros[i]??'')+'" required')).join('');
 const preview=source?esc(f(source.grams)+' г → '+macroText(portion(source.macros,source.grams))):'Введи вес порции и значения с этикетки.';
 const earlier=Object.keys(state.days).filter(x=>x<date&&state.days[x].entries?.some(y=>y.meal===meal)).sort().at(-1);
 return dailyTargets()+'<div class="tabs kitchen-tabs">'+Object.entries(meals).map(([k,n])=>button(n,'meal',k,meal===k?'':'soft')).join('')+'</div>'+kitchenHTML()+catalogPanel()+
 '<section class="card section meal-log"><div class="between"><h2>'+meals[meal]+'</h2>'+button(d.meals[meal]?'✓ Приём отмечен':'Отметить приём','mealCheck','',d.meals[meal]?'done':'soft')+'</div><div class="muted meal-sum">'+macroText(total(per))+'</div>'+
 (removeFood?.date===date&&removeFood?.meal===meal?'<div class="undo-line"><span>Запись убрана</span>'+button('Отменить','foodUndo','','soft')+'</div>':'')+(diaryRows(per)||empty('Записей пока нет.'))+
 (earlier?'<div class="meal-repeat">'+button('Повторить за '+dateStr(earlier),'mealRepeat',earlier,'ghost')+'</div>':'')+'</section>'+
  '<details class="card section" id="manual-food"'+(source?' open':'')+'><summary>'+(source?'Изменить продукт':'Добавить продукт вручную')+'</summary><p class="muted">КБЖУ с этикетки на 100 г.</p>'+
 form('food','<div class="fields">'+input('Название','name','value="'+esc(source?.name??'')+'" required maxlength="120" placeholder="Например, творог 5%"')+input('Вес порции, г','grams','inputmode="decimal" value="'+esc(source?.grams??'')+'" required placeholder="150"')+'</div><div class="fields four">'+nums+'</div><div id="manual-portion" class="manual-portion" role="status">'+preview+'</div><label class="muted row"><input class="manual-check" type="checkbox" name="remember"> Сохранить в моих продуктах</label>',source?'Сохранить изменения':'Добавить продукт')+(source?button('Отмена','foodCancel','','ghost'):'')+'</details>';
}
let calendarView='week';
let gymOpened='', gymEditing=false, gymEditId='', gymActive='';
const gymSession=k=>state.gymSessions?.[k];
const gymPlan=k=>state.gymPlans?.[Gym.dayid(k)]||[];
const gymLogWeight=w=>Number.isFinite(w)?f(w,3)+' кг':'';
function gymPrev(k,name){
 const last=Gym.previous(state.gymSessions||{},k,name);
 return last?'Последний вес: '+gymLogWeight(last.weight)+' · '+dateStr(last.date):'';
}
function gymSummary(k){
 const a=gymSession(k);if(!a)return '';
 const rows=a.workout.filter(x=>Object.hasOwn(a.done,x.id));
 if(!rows.length)return '';
 return '<div class="gym-summary">'+rows.map(x=>'<div class="gym-summary-row"><span aria-hidden="true">✓</span><div><b>'+esc(x.name)+'</b><small>'+esc(x.scheme)+'</small></div><b>'+esc(gymLogWeight(a.done[x.id].weight))+'</b></div>').join('')+'</div>';
}
function gymDrawer(k){
 const a=gymSession(k), exercises=gymPlan(k), edit=exercises.find(x=>x.id===gymEditId), canStart=k<=today();
 const rows=exercises.map((x,i)=>'<div class="gym-plan-row"><b class="gym-index">'+(i+1)+'</b><div><b>'+esc(x.name)+'</b><small>'+esc(x.scheme)+(gymPrev(k,x.name)?' · '+esc(gymPrev(k,x.name)):'')+'</small></div>'+
 (gymEditing?'<div class="gym-actions">'+button('Изменить','gymEditRow',x.id,'ghost')+(i?button('↑','gymUp',x.id,'ghost'):'')+(i<exercises.length-1?button('↓','gymDown',x.id,'ghost'):'')+iconAction('remove','gymRemove',x.id,'Убрать: '+x.name)+'</div>':'')+'</div>').join('');
 const primary=a?.finished?tag('✓ Тренировка завершена',true):!canStart?tag('Можно открыть в день тренировки'):a||exercises.length?button(a?'Продолжить':'Я в зале','gymStart',k,'fit'):'';
 return '<section id="gym-program" class="gym-drawer"><div class="between"><div><div class="eyebrow">'+esc(longDate(k))+'</div><h3>'+esc(weeklyName(k))+'</h3></div>'+button(gymEditing?'Готово':'Изменить упражнения','gymEdit',k,'soft')+'</div>'+
 (a?.finished&&!gymEditing?'<details><summary>Посмотреть завершённую тренировку</summary>'+gymSummary(k)+'</details>':'')+
 (rows||empty('Здесь будут упражнения. Добавь их вручную или загрузи файл программы.'))+
 (gymEditing?form('gymPlan','<div class="fields">'+input('Упражнение','name','maxlength="120" required value="'+esc(edit?.name??'')+'"')+input('Повторы × подходы или время','scheme','maxlength="120" required value="'+esc(edit?.scheme??'')+'"')+'</div>',edit?'Сохранить упражнение':'Добавить упражнение'):'')+
 '<div class="row gym-actions">'+primary+(canStart&&!a&&!state.days[k]?.weeklyDone?button('Сходила, без записи','weeklyMark',k,'ghost'):'')+'</div></section>';
}
function gymView(k){
 const a=gymSession(k);if(!a||a.finished)return '';
 const count=Object.keys(a.done).length, x=a.workout[a.cursor], total=a.workout.length;
 const progress='<div class="gym-progress" role="progressbar" aria-label="Готовые упражнения" aria-valuenow="'+count+'" aria-valuemax="'+total+'"><i style="width:'+100*count/total+'%"></i></div>';
 const picks=a.workout.map((r,j)=>'<button type="button" class="gym-dot'+(Object.hasOwn(a.done,r.id)?' checked':'')+'" aria-label="'+esc((j+1)+'. '+r.name+(Object.hasOwn(a.done,r.id)?', сделано':''))+'" aria-pressed="'+(j===a.cursor)+'" data-action="gymGo" data-val="'+j+'">'+(Object.hasOwn(a.done,r.id)?'✓':j+1)+'</button>').join('');
 const last=x?gymPrev(k,x.name):'', checked=x&&Object.hasOwn(a.done,x.id), lastOwn=checked?gymLogWeight(a.done[x.id].weight):'';
 const cap=x?'Упражнение '+(a.cursor+1)+' из '+total:'Итоги тренировки';
 return '<section id="gym-mode" class="gym-stage"><div class="between"><div><div class="eyebrow">Я в зале · '+esc(dateStr(k))+'</div><h2>'+esc(weeklyName(k))+'</h2></div>'+button('Свернуть','gymExit','','ghost')+'</div>'+
 '<div class="gym-progress-note">'+count+' из '+total+' упражнений готово</div>'+progress+'<div class="gym-dots" role="group" aria-label="Перейти к упражнению">'+picks+'</div>'+
 '<article class="gym-current"><div class="eyebrow">'+cap+'</div>'+
 (x?'<h3>'+esc(x.name)+'</h3><div class="gym-scheme">'+esc(x.scheme)+'</div><p class="muted">'+esc(last||'Вес можно оставить пустым.')+'</p>'+
 '<form class="stack" data-form="gymDone">'+input('Вес, кг (необязательно)','gymWeight','id="gym-weight" inputmode="decimal" maxlength="8" value="'+esc(a.drafts?.[x.id]??(lastOwn?a.done[x.id].weight:''))+'"')+
 '<div class="row gym-actions"><button type="submit">'+(checked?'Сохранить и дальше':'Сделала →')+'</button>'+button('Пропустить пока','gymSkip','','ghost')+(checked?button('Снять отметку','gymUndo','','ghost'):'')+'</div></form>':
 '<h3>'+(count===total?'Все упражнения отмечены':'Тренировка сохранена')+'</h3><p class="muted">Можно вернуться к любому упражнению выше.</p>')+
 '</article>'+
 (count?'<div class="gym-finish">'+(count===total?gymSummary(k):'')+button('Завершить тренировку','gymFinish','','done')+'</div>':'')+'</section>';
}
function focusAction(action,value){
 const buttons=document.querySelectorAll('button[data-action="'+action+'"]');
 [...buttons].find(b=>b.dataset.val===value)?.focus({preventScroll:true});
}
function gymScroll(){
 const a=$('#gym-mode')||$('#gym-program');a?.scrollIntoView?.({block:'start'});
}

function showTraining(){
 if(gymActive&&gymSession(gymActive)&&!gymSession(gymActive).finished)return gymView(gymActive);
 const items=[...state.training].sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
 const anchor=new Date(date+'T12:00:00'), wd=(anchor.getDay()+6)%7;anchor.setDate(anchor.getDate()-wd);
 const week=[0,2,4].map(i=>{const x=new Date(anchor);x.setDate(x.getDate()+i);const k=dateKey(x);return {k,name:weeklyName(k),done:!!state.days[k]?.weeklyDone}});
 const expanded=week.findIndex(x=>x.k===gymOpened);
 const plan=card('Моя неделя','<div class="week gym-week'+(expanded>=0?' gym-expanded-'+expanded:'')+'">'+week.map((x,i)=>{
  const a=gymSession(x.k), picked=gymOpened===x.k;
  return '<div class="gym-slot"><button class="week-tile gym-tile'+(x.done?' complete':'')+(picked?' picked':'')+'" type="button" aria-expanded="'+picked+'"'+(picked?' aria-controls="gym-program"':'')+' aria-label="'+esc(['Понедельник','Среда','Пятница'][i]+': '+x.name+', '+dateStr(x.k))+'" data-action="gymOpen" data-val="'+x.k+'"><span class="gym-tile-copy">'+tag(['Понедельник','Среда','Пятница'][i])+'<strong>'+esc(x.name)+'</strong><span class="muted">'+dateStr(x.k)+'</span></span><span class="gym-tile-foot '+(x.done?'done':'soft')+'">'+esc(picked?'Свернуть':x.done?'✓ Сходила':a?'В процессе':'Открыть')+' <i aria-hidden="true">'+(picked?'⌃':'›')+'</i></span></button>'+(picked?gymDrawer(x.k):'')+'</div>';
 }).join('')+'</div>'+
 '<details class="gym-import"><summary>Загрузить личную программу</summary><p class="muted">Один раз выбери файл. Твои упражнения сохранятся в этом браузере.</p><label class="field">Файл программы<input type="file" id="gym-import" accept=".json,application/json"></label></details>');
 return '<div class="section">'+plan+'</div><div class="section">'+yogaCard()+'</div><div class="grid">'+card('Добавить тренировку вне плана',form('training',input('Тренировка','name','placeholder="Например, ягодицы и ноги" maxlength="100" required')+'<div class="fields">'+fieldDate()+input('Время для календаря','time','type="time"')+'</div>','Добавить тренировку')+'<p class="muted">Файл .ics переносит разовую тренировку в календарь. Если указать время, сигнал будет за 30 минут; без времени это событие на весь день. Фоновых пушей из приложения нет.</p>')+
 card('План и отметки',(items.map(x=>entry('<b>'+esc(x.name)+'</b><p class="muted">'+dateStr(x.date)+' · '+esc(x.time||'Без времени')+'</p>',button(x.done?'✓ Сходила':'Сходила','trainingDone',x.id,x.done?'done':'soft')+button('В календарь','trainingCal',x.id,'ghost')+button('Убрать','trainingDelete',x.id,'ghost danger'))).join('')||empty('Тренировок пока нет.')))+'</div>';
}
function showBudget(){
 const dated=nextCharges(), charges=[...dated,...state.subscriptions.filter(x=>!Number.isInteger(x.day))], sum=charges.reduce((a,b)=>a+b.amount,0), editing=state.subscriptions.find(x=>x.id===editSub);
 return '<div class="grid">'+card('Регулярные списания','<span class="metric">'+money(sum)+'</span><p class="muted">Сумма ежемесячных подписок.</p>'+(charges.map(x=>entry('<b>'+esc(x.name)+' · '+money(x.amount)+'</b><p class="muted">'+(x.due?'Каждое '+x.day+'-е · следующее: '+dateStr(x.due):'Дата списания не указана')+'</p>',button(x.due?'Изменить':'Указать дату','subEdit',x.id,'soft')+(x.due?button('В календарь','subCal',x.id,'ghost'):'')+button('Убрать','subDelete',x.id,'ghost danger'))).join('')||empty('Список подписок пуст.'))) +
 card(editing?'Изменить подписку':'Добавить подписку',form('subscription',input('Название','name','placeholder="Например, музыка" maxlength="100" required value="'+esc(editing?.name??'')+'"')+'<div class="fields">'+input('Сумма, ₽','amount','inputmode="decimal" required placeholder="399" value="'+esc(editing?.amount??'')+'"')+input('День списания (если знаешь)','day','type="number" min="1" max="31" placeholder="15" value="'+esc(editing?.day??'')+'"')+'</div>','Сохранить подписку')+(editing?button('Отмена','subCancel','','ghost'):'')+'<p class="muted">Если в месяце нет выбранного числа, показываю последний день месяца. «В календарь» выгружает следующее списание.</p>')+'</div>';
}
function taskTrail(x){
 const level=x.sent?3:x.done?2:x.started?1:0, stages=['Начала','Сделала','Сдала'], icons=['◔','◕','✿'];
 return '<div class="task-trail stage-'+level+(lastTask===x.id?' trail-changed':'')+'" role="group" aria-label="Этапы: '+esc(x.name)+'">'+stages.map((label,i)=>{
   const reached=i<level, action=['taskStart','taskDone','taskSent'][i];
   return '<button class="trail-node'+(reached?' reached':'')+(i===level?' next':'')+'" type="button" aria-pressed="'+reached+'" aria-label="'+label+': '+esc(x.name)+'" data-action="'+action+'" data-val="'+esc(x.id)+'"><span aria-hidden="true">'+icons[i]+'</span><small>'+label+'</small></button>';
 }).join('')+(level===3?'<span class="trail-win" aria-hidden="true">✦</span>':'')+'</div>';
}
let lastTask='', stageTimer;
function animateTask(id){lastTask=id;clearTimeout(stageTimer);stageTimer=setTimeout(()=>{lastTask='';document.querySelector('.trail-changed')?.classList.remove('trail-changed');},900);}

function showStudy(){
 const add=card('Добавить предмет',form('subject',input('Название предмета','name','required maxlength="100" placeholder="Например, Микроконтроллеры"')+'<div class="fields">'+input('Лабораторных','labs','type="number" min="0" max="40" value="0" required')+input('Курсовых','courses','type="number" min="0" max="10" value="0" required')+'</div><div class="fields"><label class="field">Что предстоит<select name="examType"><option>Экзамен</option><option>Зачёт</option></select></label>'+input('Дата экзамена или зачёта','exam','type="date"')+'</div>','Создать предмет'));
 const reminder=card('Напоминания по учёбе','<p class="muted">Укажи дату зачёта или экзамена: приложение предложит сроки работ до неё. Свои даты можно поставить вручную. Ближайшее появится на главной; в календарь можно выгрузить напоминания за день.</p>'+button('Дедлайны в календарь','studyCal'));
 return '<div class="grid">'+add+reminder+'</div>'+state.subjects.map(s=>'<section class="card section"><div class="between"><h2>'+esc(s.name)+'</h2>'+tag(s.tasks.filter(t=>t.sent).length+' из '+s.tasks.length+' сдано')+'</div>'+
 '<div class="study-plan">'+form('exam','<input type="hidden" name="subject" value="'+esc(s.id)+'"><div class="fields"><label class="field">Что предстоит<select name="examType"><option'+(s.examType!=='Зачёт'?' selected':'')+'>Экзамен</option><option'+(s.examType==='Зачёт'?' selected':'')+'>Зачёт</option></select></label>'+input('Дата','exam','type="date" value="'+esc(s.exam??'')+'"')+'</div>','Обновить план')+'</div>'+
 (s.tasks.map(x=>'<article class="task-scene"><div class="between"><b>'+esc(x.name)+'</b><div class="row">'+(x.due?button('В календарь','taskCal',x.id,'ghost'):'')+button('Убрать','taskDelete',x.id,'ghost danger')+'</div></div>'+taskTrail(x)+'<label class="field task-date">Дедлайн<input aria-label="Дедлайн: '+esc(x.name)+'" type="date" data-due="'+esc(x.id)+'" value="'+esc(x.due||'')+'"></label>'+(x.autoDue?'<span class="muted">Предложено автоматически</span>':'')+'</article>').join('')||empty('Добавь первую работу.'))+
 '<details class="spaced"><summary>Добавить работу</summary>'+form('task','<input type="hidden" name="subject" value="'+esc(s.id)+'">'+input('Название работы','name','required maxlength="100"')+input('Дедлайн, если известен','due','type="date"'),'Добавить работу')+'</details>'+button('Удалить предмет','subjectDelete',s.id,'ghost danger')+'</section>').join('');
}
function showGoals(){
 const tabs='<div class="tabs goal-tabs">'+button('На день','goalMode','daily',goalView==='daily'?'':'soft')+button('Большие цели','goalMode','big',goalView==='big'?'':'soft')+'</div>';
 const backups='<details class="card section"><summary>Резервная копия</summary><p class="muted">Записи хранятся в этом браузере. Для переноса скачай копию и загрузи её на другом устройстве.</p><div class="row">'+button('Скачать копию','export')+'</div><label class="field">Загрузить резервную копию<input type="file" id="import" accept=".json,application/json"></label></details>';
 if(goalView==='daily')return tabs+planForUI()+backups;
 return tabs+ '<div class="grid">'+state.goals.map(x=>card(x.name,'<div class="muted">'+x.steps.filter(s=>s.done).length+' из '+x.steps.length+' шагов</div>'+
 (x.steps.map(s=>entry('<b>'+esc(s.name)+'</b>',button(s.done?'✓ Готово':'Отметить','stepDone',s.id,s.done?'done':'soft')+button('Убрать','stepDelete',s.id,'ghost danger'))).join('')||empty('Запиши следующий конкретный шаг.'))+
 '<div class="spaced">'+form('step','<input type="hidden" name="goal" value="'+esc(x.id)+'">'+input('Следующий шаг','name','required maxlength="120"'),'Добавить шаг')+'</div>')).join('')+
 card('Новая цель',form('goal',input('Название','name','required maxlength="100"'),'Добавить цель'))+'</div>'+backups;
}
function dateRibbon(){
 const current=date===today(), label=longDate(date);
 return '<div class="date-ribbon"><label class="date-control"><span class="date-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v5m8-5v5M4 10h16m-11 5h.01m3 0h.01m3 0h.01"/></svg></span><strong>'+esc(label)+'</strong><time id="local-clock"'+(current?'':' hidden')+'>'+(current?clockText():'')+'</time><input id="globalDate" aria-label="Выбрать дату" type="date" value="'+esc(date)+'"></label>'+(current?'':button('К сегодня','backToday','','ghost'))+'</div>';
}
function render(){
 const p=tab(), [sym,title,desc]=pages[p];day();
 $('#nav').innerHTML=Object.entries(pages).map(([k,[ico,n]])=>'<a href="#'+k+'" class="nav '+(p===k?'active':'')+'"'+(p===k?' aria-current="page"':'')+'><span class="ico" aria-hidden="true">'+ico+'</span>'+n+'</a>').join('');
 $('#main').innerHTML=dateRibbon()+(p==='today'?gardenScene():'<header class="hero '+(p==='food'||p==='goals'?'compact-hero':'')+'"><div>'+(desc?'<small>Мой ритм</small>':'')+'<h1>'+title+'</h1>'+(desc?'<p>'+desc+'</p>':'')+'</div></header>')+
 (!storageOK?empty('Данные могут не сохраниться в этом браузере. Экспорт доступен в разделе «Цели».'):'')+
 ({today:showToday,food:showFood,training:showTraining,budget:showBudget,study:showStudy,goals:showGoals,calendar:showCalendar}[p])();
 if(p==='food')kitchenPreview();
}
function dl(name,ct,data){const url=URL.createObjectURL(new Blob([data],{type:ct}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),12000)}
const iEsc=x=>String(x).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
function cal(items){
 if(!items.length){flash('Сначала добавь дедлайн.');return;}
 const stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,'');
 const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Moi Ritm//Calendar//RU','CALSCALE:GREGORIAN',...items.flatMap(x=>['BEGIN:VEVENT','UID:'+x.uid+'@moy-ritm','DTSTAMP:'+stamp,(x.allDay?'DTSTART;VALUE=DATE:':'DTSTART:')+x.date.replaceAll('-','')+(x.allDay?'':'T'+(x.time||'18:00').replace(':','')+'00'),x.allDay?'DURATION:P1D':'DURATION:PT30M','SUMMARY:'+iEsc(x.title),'BEGIN:VALARM','TRIGGER:'+x.alert,'ACTION:DISPLAY','DESCRIPTION:'+iEsc(x.title),'END:VALARM','END:VEVENT']),'END:VCALENDAR',''].join('\r\n');
 dl('moy-ritm.ics','text/calendar;charset=utf-8',text);flash('Файл готов. Импортируй его в календарь.');
}
function assignStudy(s,start=today()){
 const slots=s.tasks.filter(x=>!x.sent&&(!x.due||x.autoDue));for(const x of slots){x.due='';x.autoDue=false;}
 const plan=studyPlan(start,s.exam,slots.length);
 plan.forEach((v,i)=>{slots[i].due=v;slots[i].autoDue=true;});
 return plan.length;
}
const taskAt=id=>state.subjects.flatMap(x=>x.tasks).find(x=>x.id===id);
const taskCal=x=>({uid:x.id,date:x.due,time:'18:00',title:x.subject?x.subject+' — '+x.name:x.name,alert:'-P1D'});
window.addEventListener('hashchange',()=>{editFood=null;editingPlan='';render();window.scrollTo(0,0)});
document.addEventListener('submit',e=>{
 const action=e.target.dataset.form;if(!action)return;e.preventDefault();
 const fd=new FormData(e.target), d=day();
 try{
  if(action==='kitchenParse'){const value=String(fd.get('kitchenText')||'').trim();if(value)parseKitchen(value.slice(0,320));return;}
  if(action==='gymPlan'){
   if(!gymEditing||!weeklyName(gymOpened))return;
   state.gymPlans??={};const rows=state.gymPlans[Gym.dayid(gymOpened)]??=[];
   const name=txt(fd,'name').slice(0,120),scheme=txt(fd,'scheme').slice(0,120), old=rows.find(x=>x.id===gymEditId);
   if(old)Object.assign(old,{name,scheme});else{if(rows.length>=30)throw Error('До 30 упражнений в программе.');rows.push({id:uid(),name,scheme});}
   gymEditId='';save('Программа сохранена.');return;
  }
  if(action==='gymDone'){
   const session=gymSession(gymActive), x=session?.workout[session.cursor];if(!x||session.finished)return;
   const weight=Gym.weight(fd.get('gymWeight'));session.done[x.id]={weight};
   session.drafts??={};delete session.drafts[x.id];
   session.cursor=Gym.next(session,session.cursor);
   save('Упражнение отмечено.');gymScroll();return;
  }
  if(action==='food'){
   const name=txt(fd,'name'), grams=safeNum(fd,'grams',20000,.01), macros=[0,1,2,3].map((x)=>safeNum(fd,'m'+x,x===0?1000:100));
   const original=d.entries.find(x=>x.id===editFood);
   const unchanged=original?.name===name&&original.macros.every((x,i)=>x===macros[i]);
   const source=unchanged?original.source:'Ручной ввод / этикетка';
   const item={...(original||{}),id:editFood||uid(),name,grams,macros,meal,source,catalogId:unchanged?original.catalogId:undefined};
   d.entries=editFood?d.entries.map(x=>x.id===editFood?item:x):[...d.entries,item];
   if(fd.has('remember'))rememberProduct(name,macros,grams);editFood=null;
  } else if(action==='targets'){state.settings.macroTargets=[0,1,2,3].map(i=>safeNum(fd,'t'+i,i===0?10000:1000,1));
  } else if(action==='bulk'){
   const lines=String(fd.get('lines')).split('\n').map(s=>s.trim()).filter(Boolean);if(lines.length>30)throw Error('До 30 строк за раз.');
   const norm=x=>x.toLowerCase().replaceAll('ё','е').trim();
   const aliases={'курица готовая':'cat09-1','грудка запеченная':'cat09-1','рис вареный':'cat20-0','яйцо':'cat14-1','банан':'cat43-0','яблоко':'cat45-0','оливковое масло':'oil'};
   const prepared=lines.map(line=>{const x=parseLine(line);if(!x||!(x.grams>0&&x.grams<=20000))throw Error('Не прочитала строку: '+line.slice(0,100));const n=norm(x.name);const parsed=Kitchen.parse(x.name,state.foods);const pick=parsed.parts.length===1?parsed.parts[0].selected:'';const found=allFoods().find(v=>norm(v.name)===n||v.id===(pick||aliases[n]));if(!found)throw Error('Уточни продукт «'+x.name.slice(0,80)+'»: уточни способ готовки или введи КБЖУ по этикетке. Список пока не сохранён.');return {id:uid(),name:found.name,grams:x.grams,macros:found.macros,meal,source:found.fdc?'USDA FoodData Central':found.url?'Карточка товара / сверь этикетку':'Мои продукты',catalogId:found.id}});
   d.entries.push(...prepared);
  } else if(action==='water'){const v=safeNum(fd,'volume',5000,1);d.water+=v;(d.waterLog??=[]).push(v)}
  else if(action==='vitamin'){const n=txt(fd,'name');if(state.vitamins.some(x=>x.name.toLowerCase()===n.toLowerCase()))throw Error('Этот витамин уже в списке.');state.vitamins.push({id:uid(),name:n,note:String(fd.get('note')??'').trim().slice(0,80)})}
  else if(action==='dishRename'){const x=state.dishes.find(y=>y.id===fd.get('dishId'));if(!x)return;x.name=txt(fd,'name').slice(0,65);renameDish='';}
  else if(action==='dayPlan'){
   const name=txt(fd,'name').slice(0,120), raw=String(fd.get('when')||''), time=/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(raw)?raw:'';
   const old=editingPlan==='legacy-focus'?d.focus:(d.plan||[]).find(x=>x.id===editingPlan);
   if(old)Object.assign(old,{name,time});else{
    if((d.plan||[]).length>=50)throw Error('До 50 дел на день.');
    (d.plan??=[]).push({id:uid(),name,time,done:false});
   }
   editingPlan='';save();$('#plan-name')?.focus({preventScroll:true});return;
  }
  else if(action==='exam'){const x=state.subjects.find(x=>x.id===fd.get('subject')),exam=fd.get('exam')||'';if(exam&&!goodDate(exam))throw Error('Проверь дату.');x.exam=exam;x.examType=fd.get('examType')==='Зачёт'?'Зачёт':'Экзамен';assignStudy(x)}
  else if(action==='training'){const when=fd.get('when');if(!goodDate(when))throw Error('Выбери дату.');state.training.push({id:uid(),name:txt(fd,'name'),date:when,time:fd.get('time')||'',done:false})}
  else if(action==='subscription'){const n=fd.get('day')?safeNum(fd,'day',31,1):null;if(n!==null&&!Number.isInteger(n))throw Error('Нужен целый день месяца.');const item={id:editSub||uid(),name:txt(fd,'name'),amount:safeNum(fd,'amount',1e7),day:n};if(editSub)state.subscriptions=state.subscriptions.map(x=>x.id===editSub?item:x);else state.subscriptions.push(item);editSub=null}
  else if(action==='subject'){const l=safeNum(fd,'labs',40), c=safeNum(fd,'courses',10);if(!Number.isInteger(l)||!Number.isInteger(c))throw Error('Укажи целое число работ.');const task=(name)=>({id:uid(),name,due:'',done:false,sent:false});const exam=fd.get('exam')||'';if(exam&&!goodDate(exam))throw Error('Проверь дату.');const subject={id:uid(),name:txt(fd,'name'),exam,examType:fd.get('examType')==='Зачёт'?'Зачёт':'Экзамен',tasks:[...Array.from({length:l},(_,i)=>task('Лабораторная № '+(i+1))),...Array.from({length:c},(_,i)=>task('Курсовой проект № '+(i+1)))]};assignStudy(subject);state.subjects.push(subject)}
  else if(action==='task'){const s=state.subjects.find(x=>x.id===fd.get('subject')), due=fd.get('due')||'';if(due&&!goodDate(due))throw Error('Проверь дату дедлайна.');s.tasks.push({id:uid(),name:txt(fd,'name'),due,done:false,sent:false});if(!due&&s.exam)assignStudy(s)}
  else if(action==='goal'){state.goals.push({id:uid(),name:txt(fd,'name'),steps:[]})}
  else if(action==='step'){state.goals.find(x=>x.id===fd.get('goal')).steps.push({id:uid(),name:txt(fd,'name'),done:false})}
  save('Сохранено');
 }catch(err){flash(err.message||'Не удалось сохранить.')}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');if(!b)return;
 const {action:a,val:v}=b.dataset,d=day();
 if(a==='gymOpen'){
  if(!goodDate(v)||!weeklyName(v))return;
  gymOpened=gymOpened===v?'':v;gymEditing=false;gymEditId='';render();focusAction('gymOpen',v);return;
 }
 if(a==='gymEdit'){if(!weeklyName(gymOpened))return;gymEditing=!gymEditing;gymEditId='';render();gymScroll();return;}
 if(a==='gymEditRow'){if(!gymPlan(gymOpened).some(x=>x.id===v))return;gymEditId=v;render();$('#gym-program form input')?.focus();return;}
 if(['gymUp','gymDown','gymRemove'].includes(a)){
  const rows=gymPlan(gymOpened), i=rows.findIndex(x=>x.id===v);
  if(i<0)return;
  if(a==='gymRemove'){if(!confirm('Убрать упражнение из будущей программы? История останется.'))return;rows.splice(i,1);if(gymEditId===v)gymEditId='';}
  else {const j=i+(a==='gymUp'?-1:1);if(j<0||j>=rows.length)return;[rows[i],rows[j]]=[rows[j],rows[i]];}
  save('Программа сохранена.');return;
 }
 if(a==='gymStart'){
  if(!goodDate(v)||!weeklyName(v)||v>today()||gymSession(v)?.finished)return;
  try{const items=gymPlan(v);state.gymSessions??={};state.gymSessions[v]??=Gym.createSession(items);gymActive=v;gymEditing=false;save();gymScroll();}catch(err){flash(err.message);}return;
 }
 if(a==='gymExit'){gymOpened=gymActive;gymActive='';render();gymScroll();return;}
 if(['gymGo','gymSkip','gymUndo','gymFinish'].includes(a)){
  const k=gymActive, session=gymSession(k);if(!session||session.finished)return;
  const row=session.workout[session.cursor];
  if(a==='gymGo'){const i=Number(v);if(!Number.isInteger(i)||i<0||i>=session.workout.length)return;session.cursor=i;}
  else if(a==='gymSkip'){session.cursor=Gym.next(session,session.cursor);}
  else if(a==='gymUndo'){if(!row)return;delete session.done[row.id];}
  else {
   const n=Object.keys(session.done).length;if(!n)return;
   if(n<session.workout.length&&!confirm('Завершить с '+n+' из '+session.workout.length+' упражнений?'))return;
   session.finished=true;const record=state.days[k]??={entries:[],water:0,taken:[],meals:{}};record.weeklyDone=true;
   gymOpened=k;gymActive='';save('Тренировка сохранена.');gymScroll();return;
  }
  save();gymScroll();return;
 }
 if(a==='calView'&&(v==='week'||v==='month')){calendarView=v;monthDate=date.slice(0,7);render();focusAction('calView',v);return;}
 if(a==='calWeek'&&(v==='-1'||v==='1')){setDay(offsetDay(date,7*Number(v)));focusAction('calWeek',v);return;}
 if(a==='calMonth'&&(v==='-1'||v==='1')){const m=new Date(monthDate+'-01T12:00:00');m.setMonth(m.getMonth()+Number(v));monthDate=dateKey(m).slice(0,7);render();focusAction('calMonth',v);return;}
 if(a==='calDate'&&goodDate(v)){setDay(v);focusAction('calDate',v);return;}
 if(a==='backToday'){setDay(today());return;}
 if(a==='yogaPick'){if(!yogaWeek().includes(v))return;yogaDate=v;yogaBloom=false;render();$('[data-action="yogaPick"][aria-pressed="true"]')?.focus({preventScroll:true});return;}
 if(a==='yogaMark'){
  const k=v||date;if(!goodDate(k)||k>today()||(tab()==='training'&&!yogaWeek().includes(k)))return;
  const rec=state.days[k]??={entries:[],water:0,taken:[],meals:{}};
  rec.yogaDone=!rec.yogaDone;yogaBloom=tab()==='training'&&rec.yogaDone;
  save(rec.yogaDone?'Йога отмечена.':'Отметка йоги снята.');
  $('[data-action="yogaMark"]')?.focus({preventScroll:true});yogaBloom=false;return;
 }
 if(a==='catalogMeat'){catGroup='Фарш';catQuery='';render();const pane=$('.food-catalog');pane.scrollIntoView({block:'start'});pane.querySelector('summary')?.focus({preventScroll:true});return;}
 if(a==='catalogUse'){const x=allFoods().find(y=>y.id===v);if(!x||kitchenDraft.rows.length>=24)return;kitchenDraft.rows.push(draftRow({name:x.name,icon:'✦',ids:[x.id],selected:x.id,grams:Number.isFinite(x.lastGrams)&&x.lastGrams>0?String(x.lastGrams):''}));if(kitchenDraft.rows.length===1)kitchenDraft.name=x.name;kitchenSaved=false;replaceKitchen();$('#kitchen')?.scrollIntoView({block:'start'});$('[data-ing="'+(kitchenDraft.rows.length-1)+'"] [data-kit="grams"]')?.focus({preventScroll:true});return;}
 if(a.startsWith('kit')){kitchenAction(a,v,d);return;}
 if(a==='meal'||a==='mealLink'){kitchenSaved=false;dishPicker=false;openedDish='';renameDish='';meal=v;editFood=null;if(tab()!=='food')location.hash='food';else render();return}
 if(a==='goalMode'){goalView=v;editingPlan='';render();return;}
 if(a==='planEdit'){editingPlan=editingPlan===v?'':v;render();$('#plan-name')?.focus();return;}
 if(a==='planToggle'||a==='planDelete'){
  const x=v==='legacy-focus'?d.focus:(d.plan||[]).find(y=>y.id===v);if(!x)return;
  if(a==='planToggle')x.done=!x.done;else{
   if(!confirm('Убрать это дело из плана?'))return;
   if(v==='legacy-focus')delete d.focus;else d.plan=d.plan.filter(y=>y.id!==v);
   if(editingPlan===v)editingPlan='';
  }
  save();if(a==='planToggle')[...document.querySelectorAll('.plan-check')].find(el=>el.dataset.val===v)?.focus({preventScroll:true});
  return;
 }
 if(a==='planCal')return cal(planItems(d).filter(x=>!x.done&&x.time).map(x=>({uid:(x.id==='legacy-focus'?date+'-focus':x.id),date,time:x.time,title:x.name,alert:'-PT15M'})));
 if(a==='inspectPlant'){if(!Object.hasOwn(gardenMeta,v))return;selectedPlant=v;const board=$('#garden');if(board){const y=window.scrollY,tmp=document.createElement('template');tmp.innerHTML=gardenScene();const newGarden=tmp.content.firstElementChild;board.replaceWith(newGarden);newGarden.querySelector('[data-val="'+v+'"]').focus({preventScroll:true});window.scrollTo(0,y);}return;}
 if(a==='gardenJump'){const target=$(v==='water-jump'?'.jump-water':'.jump-focus');target?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});target?.querySelector('input,button')?.focus({preventScroll:true});return;}
 if(a==='subEdit'){editSub=v;render();$('[data-form="subscription"]')?.scrollIntoView({block:'center',behavior:'smooth'});return}
 if(a==='subCancel'){editSub=null;render();return}
 if(a==='foodEdit'){editFood=v;render();$('#manual-food')?.scrollIntoView({block:'center',behavior:'smooth'});return}
 if(a==='foodCancel'){editFood=null;render();return}
 if(a==='dishPicker'){dishPicker=!dishPicker;renameDish='';replaceKitchen();if(dishPicker)$('#dish-query')?.focus({preventScroll:true});else $('[data-action="dishPicker"]')?.focus({preventScroll:true});return;}
 if(a==='dishOpenLog'){openedDish=openedDish===v?'':v;render();return;}
 if(a==='dishRenameOpen'){renameDish=renameDish===v?'':v;$('#recipe-list').innerHTML=recipeList();$('[data-form="dishRename"] input[name="name"]')?.focus();return;}
 if(a==='mealCheck')d.meals[meal]=!d.meals[meal];
 else if(a==='foodDelete'||a==='dishRemoveLog'){
  const match=x=>a==='foodDelete'?x.id===v:x.dishGroup===v;
  removeFood={date,meal,entries:d.entries.filter(match)};d.entries=d.entries.filter(x=>!match(x));editFood=null;
 }else if(a==='foodUndo'){
  if(removeFood?.date!==date||removeFood?.meal!==meal)return;
  d.entries.push(...removeFood.entries);removeFood=null;
 }
 else if(a==='water'){d.water+=+v;(d.waterLog??=[]).push(+v)}
 else if(a==='undoWater'){const x=d.waterLog?.pop();if(!x){flash('Нет последней записи для отмены.');return}d.water-=x}
 else if(a==='focusDone'){if(d.focus)d.focus.done=!d.focus.done}
 else if(a==='focusClear'){delete d.focus}
 else if(a==='weeklyMark'){const k=v||date;if(!weeklyName(k))return;const rec=state.days[k]??={entries:[],water:0,taken:[],meals:{}};rec.weeklyDone=!rec.weeklyDone}
 else if(a==='dishAdd'){const x=state.dishes.find(x=>x.id===v);if(!x)return;addDishTo(d,x);dishPicker=false;renameDish='';kitchenSaved=true;}
 else if(a==='dishDelete'){if(!confirm('Убрать блюдо из списка? Записи в дневнике останутся.'))return;state.dishes=state.dishes.filter(x=>x.id!==v);renameDish='';}
 else if(a==='mealRepeat'){
  const x=state.days[v];if(!x)return;const previous=x.entries.filter(z=>z.meal===meal);
  for(const g of groupEntries(previous))if(g.item)d.entries.push({...g.item,id:uid()});else addDishTo(d,{name:g.name,entries:g.items});
  d.meals[meal]=true;
 }
 else if(a==='take'){d.taken=d.taken.includes(v)?d.taken.filter(x=>x!==v):[...d.taken,v]}
 else if(a==='removeVitamin'){if(!confirm('Убрать из ежедневного списка?'))return;state.vitamins=state.vitamins.filter(x=>x.id!==v)}
 else if(a==='trainingDone'){const x=state.training.find(x=>x.id===v);x.done=!x.done}
 else if(a==='trainingDelete'){state.training=state.training.filter(x=>x.id!==v)}
 else if(a==='subDelete'){state.subscriptions=state.subscriptions.filter(x=>x.id!==v)}
 else if(a==='subjectDelete'){if(!confirm('Удалить предмет и все его работы?'))return;state.subjects=state.subjects.filter(x=>x.id!==v)}
 else if(a==='taskDelete'){for(const x of state.subjects)x.tasks=x.tasks.filter(t=>t.id!==v)}
 else if(a==='taskStart'||a==='taskDone'||a==='taskSent'){
  const x=taskAt(v);if(!x)return;
  if(a==='taskStart'){
   if(x.started&&!x.done&&!x.sent)x.started=false;else x.started=true;
  }else if(a==='taskDone'){
   if(!x.sent){x.done=!x.done;x.started=true;x.doneAt=x.done?today():'';}
  }else{
   x.sent=!x.sent;x.sentAt=x.sent?today():'';
  }
  animateTask(v);save();
  [...document.querySelectorAll('.trail-node')].find(el=>el.dataset.action===a&&el.dataset.val===v)?.focus({preventScroll:true});return;
 }
 else if(a==='stepDone'){const x=state.goals.flatMap(x=>x.steps).find(x=>x.id===v);x.done=!x.done;x.doneAt=x.done?today():''}
 else if(a==='stepDelete'){for(const x of state.goals)x.steps=x.steps.filter(t=>t.id!==v)}
 else if(a==='trainingCal'){const x=state.training.find(x=>x.id===v);return cal([{uid:x.id,date:x.date,time:x.time,title:'Тренировка: '+x.name,alert:x.time?'-PT30M':'-P1D',allDay:!x.time}])}
 else if(a==='subCal'){const x=nextCharges().find(x=>x.id===v);return cal([{uid:x.id+x.due,date:x.due,time:'10:00',title:'Списание '+x.name+' · '+money(x.amount),alert:'-P1D'}])}
 else if(a==='taskCal')return cal([taskCal(taskAt(v))]);
 else if(a==='studyCal')return cal([...upcoming().map(taskCal),...state.subjects.filter(s=>s.exam&&s.exam>=today()).map(s=>({uid:s.id+'-exam',date:s.exam,title:s.name+' — '+(s.examType||'Экзамен'),time:'09:00',alert:'-P1D'}))]);
 else if(a==='export'){dl('moy-ritm-backup.json','application/json',JSON.stringify({version:1,state},null,2));return;}
 save();
});
function validBackup(o){
 const s=o?.state, obj=x=>x&&typeof x==='object'&&!Array.isArray(x), array=(x,fn)=>Array.isArray(x)&&x.every(fn), st=x=>typeof x==='string', id=x=>obj(x)&&st(x.id)&&st(x.name), bool=x=>typeof x==='boolean', pos=x=>Number.isFinite(x)&&x>=0, qty=x=>Array.isArray(x)&&x.length===4&&x.every(pos);
 const ex=x=>id(x)&&/^[a-zA-Z0-9._-]{1,100}$/.test(x.id)&&st(x.scheme)&&x.name.length<=120&&x.scheme.length<=120;
 const wp=s?.gymPlans, ws=s?.gymSessions;
 const gymOK=(wp===undefined||obj(wp)&&Object.entries(wp).every(([d,p])=>Gym.slots.includes(d)&&array(p,ex)&&p.length<=30))&&
 (ws===undefined||obj(ws)&&Object.entries(ws).every(([k,g])=>goodDate(k)&&obj(g)&&array(g.workout,ex)&&g.workout.length>0&&g.workout.length<=30&&Number.isInteger(g.cursor)&&g.cursor>=0&&g.cursor<=g.workout.length&&bool(g.finished)&&obj(g.done)&&Object.entries(g.done).every(([id,y])=>g.workout.some(x=>x.id===id)&&obj(y)&&(y.weight===null||pos(y.weight)&&y.weight<=2000))&&(!g.drafts||obj(g.drafts)&&Object.entries(g.drafts).every(([id,v])=>g.workout.some(x=>x.id===id)&&st(v)&&v.length<=8))));
 return gymOK&&o?.version===1&&obj(s)&&obj(s.days)&&Object.entries(s.days).every(([k,d])=>goodDate(k)&&obj(d)&&pos(d.water)&&(!d.waterLog||array(d.waterLog,pos))&&array(d.taken,st)&&obj(d.meals)&&(d.plan==null||array(d.plan,x=>id(x)&&bool(x.done)&&(!x.time||/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(x.time))))&&array(d.entries,x=>id(x)&&qty(x.macros)&&x.grams>0&&Number.isFinite(x.grams)&&Object.hasOwn(meals,x.meal)))&&(!s.dishes||array(s.dishes,x=>id(x)&&Object.hasOwn(meals,x.meal)&&array(x.entries,z=>obj(z)&&st(z.name)&&qty(z.macros)&&Number.isFinite(z.grams)&&z.grams>0)))&&array(s.vitamins,id)&&array(s.foods,x=>id(x)&&qty(x.macros))&&array(s.training,x=>id(x)&&goodDate(x.date)&&(!x.time||/^\d{2}:\d{2}$/.test(x.time))&&bool(x.done))&&array(s.subscriptions,x=>id(x)&&pos(x.amount)&&(x.day===null||(Number.isInteger(x.day)&&x.day>=1&&x.day<=31)))&&array(s.subjects,x=>id(x)&&array(x.tasks,t=>id(t)&&(!t.due||goodDate(t.due))&&bool(t.done)&&bool(t.sent)))&&array(s.goals,x=>id(x)&&array(x.steps,t=>id(t)&&bool(t.done)));
}
document.addEventListener('input',e=>{
 const t=e.target, card=t.closest('[data-ing]');
 if(t.id==='gym-weight'){const pencil=gymSession(gymActive), item=pencil?.workout[pencil.cursor];if(item&&!pencil.finished){(pencil.drafts??={})[item.id]=String(t.value).slice(0,8);try{localStorage.setItem(KEY,JSON.stringify(state));}catch{storageOK=false;}}return;}
 if(t.closest('[data-form="food"]'))manualPreview(t.closest('form'));
 if(t.id==='catalog-search'){catQuery=t.value;$('#catalog-results').innerHTML=catalogResults();}
 else if(t.id==='kitchen-text')kitchenDraft.text=t.value;
 else if(t.id==='dish-query'){dishQuery=t.value;renameDish='';$('#recipe-list').innerHTML=recipeList();}
 else if(card&&t.dataset.kit&&t.tagName!=='SELECT'){
  const x=kitchenDraft.rows[+card.dataset.ing], k=t.dataset.kit;
  if(/^m[0-3]$/.test(k))x.macros[+k[1]]=t.value;else if(k==='remember')x.remember=t.checked;else x[k]=t.value;
  kitchenPreview();
 }
});
document.addEventListener('change',async e=>{
 const t=e.target;
 if(t.dataset.kit==='selected'){
  const i=+t.closest('[data-ing]').dataset.ing;
  kitchenDraft.rows[i].selected=t.value;replaceIngredient(i);
  $('[data-ing="'+i+'"] [data-kit="selected"]')?.focus({preventScroll:true});
 }
 else if(t.id==='gym-import'&&t.files[0]){
  try{
   if(t.files[0].size>45000)throw Error('Файл программы слишком большой.');
   const plans=Gym.readPlan(JSON.parse(await t.files[0].text()));
   if(Object.values(state.gymPlans||{}).some(p=>p.length)&&!confirm('Заменить упражнения в трёх программах? История тренировок останется.')){t.value='';return;}
   state.gymPlans=Object.fromEntries(Object.entries(plans).map(([k,arr])=>[k,arr.map(x=>({...x,id:uid()}))]));
   gymEditing=false;gymEditId='';save('Три программы загружены.');
  }catch(err){flash(err.message||'Не удалось загрузить программу.');t.value='';}
 }
 else if(t.id==='globalDate'&&goodDate(t.value)){setDay(t.value)}
 else if(t.id==='catalog-category'){catGroup=t.value;$('#catalog-results').innerHTML=catalogResults();}
 else if(t.dataset.due){if(!t.value||goodDate(t.value)){const x=taskAt(t.dataset.due);x.due=t.value;x.autoDue=false;save('Дедлайн сохранён.')}}
 else if(t.id==='preset'&&t.files[0]){try{if(t.files[0].size>10000)throw Error();const o=JSON.parse(await t.files[0].text());if(o?.type!=='moy-ritm-habits'||!Array.isArray(o.vitamins)||!o.vitamins.every(x=>typeof x.name==='string'&&x.name.length&&x.name.length<=80&&typeof x.note==='string'&&x.note.length<=80))throw Error();let n=0;for(const x of o.vitamins){if(!state.vitamins.some(y=>y.name.trim().toLowerCase()===x.name.trim().toLowerCase())){state.vitamins.push({id:uid(),name:x.name,note:x.note});n++}}save(n?'Личный список добавлен.':'Этот список уже добавлен.');}catch{t.value='';flash('Не удалось открыть личный список.');}}
 else if(t.id==='import'&&t.files[0]){try{if(t.files[0].size>5e6)throw Error();const o=JSON.parse(await t.files[0].text());if(!validBackup(o))throw Error();if(confirm('Загрузка заменит записи в этом браузере. Продолжить?')){state=o.state;state.dishes??=[];state.settings??={};state.settings.basics2026=true;previousLevels=gardenStats(state,today()).levels;save('Копия загружена.');}else t.value='';}catch{flash('Не удалось прочитать копию «Мой ритм».');t.value='';}}
});
const longDate=k=>new Date(k+'T12:00:00').toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
const clockText=()=>new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',hour12:false});
const offsetDay=(k,i)=>{const d=new Date(k+'T12:00:00');d.setDate(d.getDate()+i);return dateKey(d)};
function setDay(k){date=k;followToday=k===today();monthDate=k.slice(0,7);gymActive='';gymOpened='';gymEditing=false;gymEditId='';yogaDate='';yogaBloom=false;editFood=null;editingPlan='';kitchenSaved=false;dishPicker=false;render();}
let clockTimer;
function scheduleClock(){
 clearTimeout(clockTimer);
 const t=new Date(), now=dateKey(t);
 if(now!==wallDay){wallDay=now;if(followToday)setDay(now);else render();}
 else {const c=$('#local-clock');if(c)c.textContent=date===now?clockText():'';}
 clockTimer=setTimeout(scheduleClock,Math.max(100,60000-(t.getSeconds()*1000+t.getMilliseconds())+60));
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleClock()});
window.addEventListener('pageshow',scheduleClock);
window.addEventListener('focus',scheduleClock);
function nextWorkoutCard(){
 if(date!==today())return '';
 const picks=[];
 for(let i=0;i<8;i++){const k=offsetDay(date,i), n=weeklyName(k);if(n&&!state.days[k]?.weeklyDone)picks.push({date:k,name:n});}
 picks.push(...state.training.filter(t=>!t.done&&t.date>=date));
 picks.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
 const w=picks[0];if(!w)return '';
 return '<div class="next-workout"><span aria-hidden="true">↗</span><div><small>Ближайшая тренировка</small><br><b>'+esc(w.date===date?'Сегодня':longDate(w.date))+' · '+esc(w.name)+(w.time?' · '+esc(w.time):'')+'</b></div>'+link('План',href('training'))+'</div>';
}
let catGroup='',catQuery='';
function catalogSearch(x,q){
 const title=Kitchen.norm(x.name);
 const hay=x.category==='Фарш'?title.replace(/индюшин[а-я]*/,'индюшиный индейка индейки').replace(/говяж[а-я]*/,'говяжий говядина говядины').replace(/курин[а-я]*/,'куриный курица курицы'):title;
 return Kitchen.norm(q.trim()).split(/\s+/).every(word=>hay.includes(word));
}
function catalogResults(){
 const groups=allFoods().filter(x=>(!catGroup||x.category===catGroup)&&catalogSearch(x,catQuery));
 if(!groups.length)return empty(catGroup==='Мои продукты'?'Личный список пока пуст. Отметь «Сохранить в моих продуктах» при ручном вводе.':'Ничего не нашлось. Можно ввести КБЖУ по этикетке.');
 return groups.slice(0,20).map(x=>'<article class="neat-row"><div class="neat-info"><b>'+esc(x.name)+'</b><div class="neat-small">'+esc(macroText(x.macros))+' / 100 г '+sourceLink(x)+'</div></div>'+'<button class="soft" type="button" data-action="catalogUse" data-val="'+esc(x.id)+'" aria-label="Добавить: '+esc(x.name)+'">+</button>'+'</article>').join('')+(groups.length>20?'<p class="muted">Показано 20 из '+groups.length+'. Уточни поиск или выбери категорию.</p>':'');
}
function catalogPanel(){
 const cats=['Мои продукты',...new Set(stockFoods.map(x=>x.category))];
 return '<details class="card section food-catalog"'+(catGroup||catQuery?' open':'')+'><summary>Справочник продуктов · '+stockFoods.length+'</summary><div class="fields spaced"><label class="field">Найти продукт<input id="catalog-search" type="search" value="'+esc(catQuery)+'" placeholder="Например, палтус"></label><label class="field">Категория<select id="catalog-category"><option value="">Все категории</option>'+cats.map(x=>'<option'+(x===catGroup?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label></div><div id="catalog-results">'+catalogResults()+'</div></details>';
}
const nutMap={fiber:['Клетчатка','г',28],ca:['Кальций','мг',1300],fe:['Железо','мг',18],mg:['Магний','мг',420],k:['Калий','мг',4700],se:['Селен','мкг',55],a:['Витамин A','мкг',900],e:['Витамин E','мг',15],d:['Витамин D','мкг',20],c:['Витамин C','мг',90],b6:['Витамин B₆','мг',1.7],b12:['Витамин B₁₂','мкг',2.4],vk:['Витамин K','мкг',120],folate:['Фолат B₉','мкг',400],leu:['Лейцин','г',null],lys:['Лизин','г',null],omega:['Омега‑3 EPA + DHA','г',null]};
function nutrientUI(items,complete){
 const sum={};let seen=false,gaps=false;
 for(const x of items){const found=stockFoods.find(a=>a.id===x.catalogId), n=found?.fdc?FoodCatalog.nutrients[found.fdc]:null;
  if(!n||!Object.keys(n).length){gaps=true;continue;}seen=true;
  for(const [k,v] of Object.entries(n)){const id=k==='epa'||k==='dha'?'omega':k;if(nutMap[id])sum[id]=(sum[id]||0)+v*x.grams/100;}
 }
 if(!seen)return '';
 const high=Object.entries(nutMap).filter(([id,[,,daily]])=>daily&&sum[id]/daily>=.2).sort((a,b)=>sum[b[0]]/b[1][2]-sum[a[0]]/a[1][2]).slice(0,3);
 const other=Object.entries(nutMap).filter(([id,[,,daily]])=>!daily&&sum[id]>=.1).slice(0,3);
 const chips=[...high,...other];if(!chips.length)return '';
 return '<div class="nutrient-label">'+(complete&&!gaps?'Что даёт эта порция':'По доступным данным')+'</div><div class="nutrient-list">'+chips.map(([id,[label,u]])=>tag(label+' · '+f(sum[id],sum[id]<2?2:1)+' '+u,true)).join('')+'</div>'+
 (complete?'<small class="muted">Оценка USDA по известным ингредиентам; не оценка твоей личной нормы.</small>':'');
}
function calendarDay(k){
 const d=state.days[k]||{entries:[],water:0,taken:[],meals:{}}, t=state.training.filter(x=>x.date===k);
 const plans=planItems(d), steps=state.goals.flatMap(g=>g.steps.filter(x=>x.done&&x.doneAt===k).map(x=>g.name+': '+x.name));
 const studies=state.subjects.flatMap(s=>s.tasks.filter(x=>x.due===k||x.doneAt===k||x.sentAt===k).map(x=>({name:s.name+': '+x.name,state:x.sentAt===k?'Сдала':x.doneAt===k?'Сделала':'Дедлайн'}))).concat(state.subjects.filter(s=>s.exam===k).map(s=>({name:s.name,state:s.examType||'Экзамен'})));
 const charges=state.subscriptions.filter(x=>Number.isInteger(x.day)&&monthCharge(x.day,Number(k.slice(0,4)),Number(k.slice(5,7))-1)===k);
 const vitamins=state.vitamins.filter(x=>d.taken.includes(x.id));
 const marks=[
  d.entries.length||Object.values(d.meals).some(Boolean),
  d.yogaDone,
  d.weeklyDone||gymSession(k)?.finished||t.some(x=>x.done),
  plans.some(x=>x.done)||steps.length||studies.some(x=>x.state==='Сделала'||x.state==='Сдала')
 ];
 return {d,t,plans,steps,studies,charges,vitamins,marks};
}
const calendarMarks=[
 ['food','Еда','<path d="M5 3v7m3-7v7m3-7v7c0 3-6 3-6 0m3 2v9M18 3c-3 3-4 6-4 10h4m0-10v18"/>'],
 ['yoga','Йога','<path d="M12 19C8 16 7 11 12 5c5 6 4 11 0 14Zm0 0C5 19 3 15 3 10c6 0 8 4 9 9Zm0 0c7 0 9-4 9-9-6 0-8 4-9 9Z"/>'],
 ['lift','Силовая','<path d="M2 12h3m14 0h3m-12 0h4"/><rect x="5" y="7" width="5" height="10" rx="1"/><rect x="14" y="7" width="5" height="10" rx="1"/>'],
 ['task','Готовые дела','<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 12 3 3 5-6"/>']
];
function calendarIcon([key,label,path]){
 return '<span class="cal-mark cal-mark-'+key+'" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg></span>';
}
function showCalendar(){
 const start=new Date(monthDate+'-01T12:00:00'), year=start.getFullYear(), month=start.getMonth(), first=dateKey(start), lead=(start.getDay()+6)%7, count=new Date(year,month+1,0).getDate();
 const isWeek=calendarView==='week', weekStart=offsetDay(date,-((new Date(date+'T12:00:00').getDay()+6)%7)), weekEnd=offsetDay(weekStart,6);
 const short=k=>new Date(k+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
 const label=isWeek?(weekStart.slice(0,7)===weekEnd.slice(0,7)?Number(weekStart.slice(-2))+'–'+short(weekEnd):short(weekStart)+' – '+short(weekEnd)):start.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
 const days=Array.from({length:isWeek?7:lead+count},(_,i)=>{
  if(!isWeek&&i<lead)return '<span aria-hidden="true"></span>';
  const k=isWeek?offsetDay(weekStart,i):offsetDay(first,i-lead), picked=k===date, current=k===today();
  const activity=calendarDay(k).marks, marks=calendarMarks.filter((_,idx)=>activity[idx]);
  const name=[longDate(k),...(current?['сегодня']:[]),...marks.map(m=>m[1])].join(', ');
  return '<button class="cal-day'+(picked?' picked':'')+(current?' current':'')+'" type="button" aria-pressed="'+picked+'"'+(current?' aria-current="date"':'')+' aria-controls="cal-details" aria-label="'+esc(name)+'" data-action="calDate" data-val="'+k+'"><span>'+Number(k.slice(-2))+'</span><span class="cal-marks">'+marks.map(calendarIcon).join('')+'</span></button>';
 }).join('');
 const switchMode=['week','month'].map((m,i)=>'<button type="button" class="'+(calendarView===m?'':'soft')+'" data-action="calView" data-val="'+m+'" aria-pressed="'+(calendarView===m)+'">'+['Неделя','Месяц'][i]+'</button>').join('');
 const nav=(dir,caption)=>'<button type="button" class="ghost" data-action="'+(isWeek?'calWeek':'calMonth')+'" data-val="'+dir+'" aria-label="'+caption+'">'+(dir<0?'‹':'›')+'</button>';
 const a=calendarDay(date), d=a.d, list=(all,render,blank)=>all.length?all.map(render).join(''):empty(blank);
 const nutrition=Object.entries(meals).filter(([k])=>d.meals[k]||d.entries.some(x=>x.meal===k)).map(([k,n])=>{
  const e=d.entries.filter(x=>x.meal===k);
  return '<div class="cal-meal"><b>'+n+'</b> · '+esc(macroText(total(e)))+groupEntries(e).map(g=>'<div class="neat-small">'+esc(g.item?g.item.name+' · '+f(g.item.grams)+' г':g.name)+' </div>').join('')+'</div>';
 }).join('');
 const ex=[...(weeklyName(date)?[{name:weeklyName(date),done:d.weeklyDone||gymSession(date)?.finished}]:[]),...a.t];
 return '<section class="card section cal-panel"><div class="cal-switch" role="group" aria-label="Вид календаря">'+switchMode+'</div><div class="between">'+nav(-1,isWeek?'Предыдущая неделя':'Предыдущий месяц')+'<h2 aria-live="polite">'+esc(label)+'</h2>'+nav(1,isWeek?'Следующая неделя':'Следующий месяц')+'</div><div class="cal-grid">'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=>'<span class="muted cal-wd">'+x+'</span>').join('')+days+'</div><div class="cal-key">'+calendarMarks.map(m=>'<span>'+calendarIcon(m)+esc(m[1])+'</span>').join('')+'</div></section>'+
 '<section id="cal-details" tabindex="-1" class="section"><div class="between"><h2>'+esc(longDate(date))+'</h2>'+link('Открыть день',href('today'))+'</div><div class="grid">'+
 card('Питание и вода',(nutrition||empty('Еду не записывала.'))+'<div class="cal-meal"><b>Вода</b> · '+f(d.water,0)+' мл</div>'+(a.vitamins.length?'<div class="neat-small">Отмечены: '+a.vitamins.map(x=>esc(x.name)).join(', ')+'</div>':''))+
 card('Дела и цели',list([...a.plans,...a.steps.map(name=>({name,done:true}))],x=>entry('<b>'+esc(x.name)+'</b>',tag(x.done?'Готово':'В плане',x.done)),'На эту дату дел нет.'))+
 card('Силовые и йога',list(ex,x=>entry('<b>'+esc(x.name)+'</b>',tag(x.done?'Сходила':'В плане',x.done)),'На эту дату силовых нет.')+gymSummary(date)+entry('<b>Йога</b>',tag(d.yogaDone?'Сделана':'Без отметки',!!d.yogaDone)))+
 card('Учёба',list(a.studies,x=>entry('<b>'+esc(x.name)+'</b>',tag(x.state,x.state!=='Дедлайн')),'Нет отметок или дедлайнов.'))+
 (a.charges.length?card('Плановые списания',a.charges.map(x=>entry('<b>'+esc(x.name)+'</b>',tag(money(x.amount)))).join('')):'')+
 '</div></section>';
}

render();
scheduleClock();
