(function(root){
'use strict';
const catalog=typeof module!=='undefined'?require('./catalog.js'):root.FoodCatalog;
const foods=[
 ['quinoa-c','Киноа, варёная',[120,4.4,1.92,21.3],'168917'],['quinoa-r','Киноа, сухая',[368,14.12,6.07,64.16],'168874'],
 ['shrimp-c','Креветки, варёные, без панциря',[119,22.78,1.7,1.52],'171971'],['shrimp-r','Креветки, сырые, без панциря',[71,13.61,1.01,.91],'174210'],
 ['corn-t','Кукуруза консервированная, без жидкости',[67,2.29,1.22,14.34],'169214'],['corn-c','Кукуруза, варёные зёрна',[96,3.41,1.5,20.98],'169999'],
 ['cucumber','Огурец свежий',[15,.65,.11,3.63],'168409'],['lettuce','Листовой салат',[15,1.36,.15,2.87],'169249'],['iceberg','Салат айсберг',[14,.9,.14,2.97],'169248'],
 ['cabbage','Капуста белокочанная, свежая',[25,1.28,.1,5.8],'169975'],['cabbage-red','Капуста краснокочанная, свежая',[31,1.43,.16,7.37],'169977'],['cabbage-cn','Капуста пекинская, свежая',[16,1.2,.2,3.23],'169979'],
 ['salmon-s','Лосось копчёный (чавыча, справочно)',[117,18.28,4.32,0],'173687'],
 ['bread-w','Хлеб белый',[266,8.85,3.33,49.42],'174924'],['bread-wh','Хлеб цельнозерновой',[252,12.45,3.5,42.71],'172688'],
 ['cheese-cr','Сливочный сыр',[350,6.15,34.44,5.52],'173418'],['butter','Сливочное масло, солёное',[717,.85,81.11,.06],'173410'],
 ['mayo','Майонез классический',[680,.96,74.85,.57],'171009'],['soy','Соевый соус',[53,8.14,.57,4.93],'174277'],['tomato','Помидор свежий',[18,.88,.2,3.89],'170457']
];
const rx=[
 ['Хлеб','🍞','(?:бел[а-я]*|цельнозернов[а-я]*|тостов[а-я]*)\\s+хлеб[а-я]*|хлеб[а-я]*|тост[а-я]*',['bread-w','bread-wh'],[/бел/,/цельнозерн/]],
 ['Красная рыба','🐟','(?:(?:красн|копчен|подкоп[а-я]*)[а-я]*\\s+){1,3}рыб[а-я]*|(?:(?:копчен|подкоп)[а-я]*\\s+)?(?:лосос[а-я]*|семг[а-я]*|форел[а-я]*)',['salmon-s']],
 ['Киноа','🌾','(?:(?:варен|готов|сух|сыр)[а-я]*\\s+)?киноа',['quinoa-c','quinoa-r'],[/варен|готов/,/сух|сыр/]],
 ['Креветки','🦐','(?:(?:варен|готов|сыр)[а-я]*\\s+)?кревет[а-я]*',['shrimp-c'],[/^(?!.*сыр)/]],
 ['Кукуруза','🌽','(?:(?:консервир|варен)[а-я]*\\s+)?кукуруз[а-я]*',['corn-t','corn-c'],[/консерв/,/варен/]],
 ['Огурец','🥒','(?:свеж[а-я]*\\s+)?огур(?:ец|[а-я]+)',['cucumber'],[/^(?!.*(?:солен|марин))/]],
 ['Листовой салат','🥬','(?:(?:листов|зелен)[а-я]*\\s+)?салат[а-я]*(?:\\s+айсберг)?|айсберг[а-я]*',['lettuce','iceberg'],[/лист|зелен/,/айсберг/]],
 ['Капуста','🥬','(?:(?:белокочан|пекин|краснокочан)[а-я]*\\s+)?капуст[а-я]*',['cabbage','cabbage-red','cabbage-cn'],[/белокочан/,/красно\s*к[оа]ч/,/пекин/]],
 ['Сливочный сыр','🧀','(?:сливочн|творожн)[а-я]*\\s+сыр[а-я]*',['cheese-cr']],
 ['Масло','🫒','(?:оливков|сливочн)[а-я]*\\s+масл[а-я]*|масл[а-я]*',['oil','butter'],[/олив/,/слив/]],
 ['Соус','🥄','(?:соев[а-я]*\\s+соус[а-я]*|майонез[а-я]*|соус[а-я]*)',['soy','mayo'],[/соев/,/майонез/]],
 ['Курица','🍗','(?:(?:сыр|готов|запечен|варен)[а-я]*\\s+)?(?:курин[а-я]*\\s+грудк[а-я]*|куриц[а-я]*|грудк[а-я]*)',['ch_r','ch_c'],[/сыр/,/запечен/]],
 ['Рис','🍚','(?:(?:варен|готов|сух|сыр)[а-я]*\\s+)?рис[а-я]*',['rice_c','rice_r'],[/варен|готов/,/сух|сыр/]],
 ['Яйцо','🥚','(?:яйц[а-я]*|яиц[а-я]*)',['egg'],[/варен|вкрутую/]],
 ['Помидор','🍅','(?:помидор|томат)[а-я]*',['tomato']],
 ['Банан','🍌','банан[а-я]*',['banana']],['Яблоко','🍎','яблок[а-я]*',['apple']]
];
const norm=s=>String(s??'').toLowerCase().replace(/ё/g,'е');
const measure=/^\s*[:—-]?\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:г(?:рамм(?:ов|а)?)?|g)(?=$|[^\p{L}])\.?/iu;
const units=/^\s*[:—-]?\s*(\d{1,5}(?:[.,]\d{1,2})?\s*(?:(?:маленьк|больш|небольш)[а-я]*\s+)?(?:шт(?:ук[аи]?)?|бан(?:очк[аиу]|к[аиу])|лож(?:к[аиу]|ек)|мл|ломтик[а-я]*|кусоч[а-я]*)(?![а-я])\.?)/iu;
function parse(text,personal=[]){
 const raw=String(text).trim().slice(0,320), n=norm(raw), explicit=raw.match(/^([^:;\n]{1,65}):\s*(?=[\p{L}])/u), heading=n.match(/^(бутерброд[а-я]*|сэндвич[а-я]*|боул[а-я]*|салат[а-я]*|ролл[а-я]*|шаурм[а-я]*|смузи)\s*(?:[:—-]\s*|с[о]?\s+|$)/u), begin=explicit?.[0].length??heading?.[0].length??0;
 const known=personal.filter(x=>x.name.trim().length>1).map(x=>[x.name,'✦',norm(x.name.trim()).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),[x.id]]);
 const hits=[];
 const prepPattern=String.raw`слабосол[а-я]*|малосол[а-я]*|подкопч[а-я]*|копчен[а-я]*|жарен[а-я]*|обжар[а-я]*|запечен[а-я]*|печен[а-я]*|варен[а-я]*|отвар[а-я]*|тушен[а-я]*|сыр[а-я]*|сух[а-я]*|готов[а-я]*|свеж[а-я]*|заморожен[а-я]*|морожен[а-я]*|в\s+аэрогрил[а-я]*|на\s+сковород[а-я]*|на\s+гриле|вкрутую|омлет|пашот|скрембл|в\s+масле|в\s+собственном\s+соку|бур[а-я]*|бел[а-я]*|красн[а-я]*|черн[а-я]*`;
 const friendly=(raw,ids,name)=>{
  const choices=ids.map(id=>catalog.foods.find(x=>x[0]===id));
  if(name==='Ягодная смесь Мираторг'&&!/мираторг|(?:^|\s)[vв]итамин/.test(raw))return '';
  if(/(?:^|\s)(?:сыр[а-я]*|сух[а-я]*)(?:\s|$)/.test(raw)&&choices.some(x=>['Рыба','Мясо и птица','Фарш','Яйца','Гарниры'].includes(x[4])))return '';
  const fat=raw.match(/(?:^|\s)(\d{1,2})\s*%/);
  const filtered=fat?choices.filter(x=>x[5].startsWith(fat[1]+'%')):[];
  const options=filtered.length?filtered:choices;
  const variants=[
   [/омлет/,/^омлет/],[/пашот/,/пашот/],[/скрембл/,/скрембл/],
   [/аэрогрил/,/аэрогрил/],[/сковород/,/сковород|жарен/],[/слабосол|малосол/,/слабосол/],
   [/подкопч|копчен/,/подкопч/],[/пюре/,/пюре/],[/жарен|обжар/,/жарен|сковород/],
   [/запеч|печен/,/запеч/],[/на\s+гриле/,/^гриль/],[/тушен/,/тушен/],[/в\s+масле/,/^в масле/],
   [/собственном\s+соку/,/собственном соку/],[/заморожен|морожен/,/заморожен/],
   [/варен|отвар|вкрутую/,/варен/],[/сух/,/сух/],[/сыр/,/сыр/],[/свеж/,/свеж/],
   [/бур/,/бур/],[/красн/,/красн/],[/черн/,/черн/]
  ];
  for(const [a,b] of variants)if(a.test(raw)){
   const hit=options.find(x=>b.test(norm(x[5]))); if(hit)return hit[0];
   if(choices.length>1)return '';
  }
  if(name==='Ягодная смесь Мираторг'&&/мираторг|[vв]итамин/.test(raw))return ids[0];
  return options.length===1?options[0][0]:'';
 };
 for(const [name,pattern,ids] of catalog.groups){
  const re=new RegExp(String.raw`(?<![а-яa-z0-9])(?:(?:${prepPattern})\s+)?(?:${pattern})(?![а-яa-z0-9])`,'giu');
  for(const m of n.matchAll(re)){
   const start=m.index;
   if(start<begin||/без\s+(?:[а-я]+\s+){0,2}$/u.test(n.slice(Math.max(begin,start-30),start)))continue;
   let end=start+m[0].length;
   const fat=/(?:фарш)/.test(name.toLowerCase())?n.slice(end).match(/^\s+\d{1,2}\s*%/u):null;
   if(fat)end+=fat[0].length;
   const prep=n.slice(end).match(new RegExp(String.raw`^(?:\s+(?:${prepPattern})(?![а-я])){1,2}`,'u'));
   if(prep)end+=prep[0].length;
   const grams=n.slice(end).match(measure), unit=grams?null:raw.slice(end).match(units);
   if(grams||unit)end+=(grams||unit)[0].length;
   let icon=({Рыба:'🐟','Мясо и птица':'🍗','Фарш':'🍗','Яйца':'🥚',Гарниры:'🥔',Молочные:'🥛','Ягоды и фрукты':'🍓','Овощи и зелень':'🥬'})[catalog.foods.find(x=>x[0]===ids[0])?.[4]]||'✦';
   hits.push({start,end,name:name==='Ягодная смесь Мираторг'&&!/мираторг|[vв]итамин/.test(m[0])?'Ягодная смесь':name,icon,ids,selected:friendly(m[0]+(fat?.[0]||'')+(prep?.[0]||''),ids,name),grams:grams?.[1]||'',hint:unit?.[1]||'',matched:raw.slice(start,end),priority:1,matchLength:m[0].length});
  }
 }
 for(const [name,icon,pattern,ids,picks] of [...known,...rx.filter(x=>!['Красная рыба','Киноа','Сливочный сыр','Курица','Рис','Яйцо','Банан','Яблоко'].includes(x[0]))]){
  const re=new RegExp('(?<![а-яa-z0-9])(?:'+pattern+')(?![а-яa-z0-9])','gi');
  for(const m of n.matchAll(re)){
   const start=m.index;if(start<begin||/без\s+(?:[а-я]+\s+){0,2}$/u.test(n.slice(Math.max(begin,start-30),start)))continue;
   let end=start+m[0].length, suffix=n.slice(end), prep=suffix.match(/^\s+(варен[а-я]*|готов[а-я]*|сух[а-я]*|сыр[а-я]*|запечен[а-я]*|консервир[а-я]*|вкрутую|красно\s*к[оа]ч[а-я]*|белокочан[а-я]*|пекин[а-я]*)(?![а-я])/u);
   if(prep)end+=prep[0].length;
   const grams=n.slice(end).match(measure), unit=grams?null:raw.slice(end).match(units);if(grams||unit)end+=(grams||unit)[0].length;
   const chosen=picks?picks.findIndex(r=>r.test(m[0]+(prep?.[0]??''))):(ids.length===1&&name!=='Красная рыба'?0:-1);
   hits.push({start,end,name,icon,ids,selected:ids[chosen]||'',grams:grams?.[1]||'',hint:unit?.[1]||'',matched:raw.slice(start,end)});
  }
 }
 hits.sort((a,b)=>a.start-b.start||b.end-a.end||(b.priority||0)-(a.priority||0)||(b.matchLength||0)-(a.matchLength||0));
 const parts=[];
 function remainder(a,b){
  for(const segment of raw.slice(a,b).split(/(?<!\d),(?!\d)|[,.;](?=\s|$)|[;\n]+|\s*\+\s*|\s+и\s+/iu)){
   const s=segment.replace(/^[\s:—,.()+-]+|[\s:—,.()+-]+$/gu,'').replace(/^(?:[сив]о?|из|на)\s+/iu,'').trim();
   if(!s||/^(?:с|со|и|в|на|из|без|г)$/iu.test(s)||/^без\s/iu.test(s))continue;
   const m=s.match(/^(.+?)\s+(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:г(?:рамм(?:ов|а)?)?|g)$/iu);
   parts.push({name:(m?.[1]||s).slice(0,90),icon:'✦',ids:[],selected:'',grams:m?.[2]||'',matched:s});
  }
 }
 let end=begin;
 for(const hit of hits){if(hit.start<end)continue;remainder(end,hit.start);parts.push(hit);end=hit.end;}
 remainder(end,raw.length);
 // An implied bread slice is a suggestion, not a counted ingredient.
 if(/^(?:бутерброд|сэндвич)/u.test(heading?.[1]||'')&&!parts.some(x=>x.name==='Хлеб'||/хлеб|багет|булоч/i.test(x.matched))){
  parts.unshift({name:'Хлеб для бутерброда',icon:'🍞',ids:['bread-w','bread-wh'],selected:'',grams:'',matched:''});
 }
 const fallback=heading?raw.slice(0,heading[1].length):parts.slice(0,2).map(x=>x.name).join(' + ');
 const title=explicit?.[1]?.trim()||((heading&&raw.length<=65&&!/\d/.test(raw))?raw:fallback)||'Блюдо';
 return {title,parts:parts.slice(0,24),truncated:parts.length>24};
}
const api={foods,parse,norm};
if(typeof module!=='undefined')module.exports=api;else root.Kitchen=api;
})(globalThis);
