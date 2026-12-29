const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {EditorState,Transaction}=require('@codemirror/state');
const source=fs.readFileSync(__dirname+'/../camena/main.js','utf8');
let update,observers,notices=[];
class Stub{}
const host={obsidian:{Plugin:Stub,PluginSettingTab:Stub,Modal:Stub,MarkdownView:Stub,Notice:class{constructor(s){notices.push(s)}}},
 '@codemirror/view':{EditorView:{domEventObservers:o=>observers=o,updateListener:{of:fn=>update=fn}}}};
const {reception,imprint,publishers,reviews,readership,captureScene,capsuleKey,forgetScene,memoryAge,dueMemory,publicationLine,focusText,readFocusMode,panelMini,newSprint,stepSprint,readSprint,sprintRatio,nextSprintPhase,resetWord,newRival,rivalScene,readRival,progressRival,rivalTotal,sendRivalLetter,rememberLine,diaryMatches,accentColor,findingSpecs,compareSessions,sessionMetrics,questMetrics,sessionGrid,questTitle,questDefs,questBaseline,renewQuests,questProgress,questDone,questPrize,questTarget,swapQuest,collectQuests,monday,questDay,newFlow,beginLog,moveFlow,flowRow,flowReport,flowPlot,flowGoals,flowName,readFlow,gifts,toggleGift,careerGear,shopQuote,genres,literaryTitles,titleKey,addedWords,restore,Plugin,reward,suggestions,rateText,percentText,previewReward,wardrobe,offer,equip,items,catalog,artwork,seedFor,career,pageOf,coverArt,kindOf,dateOf,looks,lookOffer,applyLook,countWords,measure,setLanguage,trUI,english,lengthBonus,activeSeconds,duration,awards,metrics,earned,awardRows,awardName,conditionFor,startRun,standing,rankName,prizeTotal,awardPrices,ranks,report,emptyHistory,recordHistory,toggleHistory,civil,dayOf,readHistory,periodStart,headArt,portrait,productName,outfitArt,outfitThumb,displayGear,availableShelves,finish,roomShelf,motionClasses,shopList,shopView,shopIds,shopGroups,priceBand,previousLooks,previousShelf,studioPieces}=Function('module','require',source+'\nreturn {reception,imprint,publishers,reviews,readership,captureScene,capsuleKey,forgetScene,memoryAge,dueMemory,publicationLine,focusText,readFocusMode,panelMini,newSprint,stepSprint,readSprint,sprintRatio,nextSprintPhase,resetWord,newRival,rivalScene,readRival,progressRival,rivalTotal,sendRivalLetter,rememberLine,diaryMatches,accentColor,findingSpecs,compareSessions,sessionMetrics,questMetrics,sessionGrid,questTitle,questDefs,questBaseline,renewQuests,questProgress,questDone,questPrize,questTarget,swapQuest,collectQuests,monday,questDay,newFlow,beginLog,moveFlow,flowRow,flowReport,flowPlot,flowGoals,flowName,readFlow,gifts,toggleGift,careerGear,shopQuote,genres,literaryTitles,titleKey,addedWords,restore,Plugin:module.exports,reward,suggestions,rateText,percentText,previewReward,wardrobe,offer,equip,items,catalog,artwork,seedFor,career,pageOf,coverArt,kindOf,dateOf,looks,lookOffer,applyLook,countWords,measure,setLanguage,trUI,english,lengthBonus,activeSeconds,duration,awards,metrics,earned,awardRows,awardName,conditionFor,startRun,standing,rankName,prizeTotal,awardPrices,ranks,report,emptyHistory,recordHistory,toggleHistory,civil,dayOf,readHistory,periodStart,headArt,portrait,productName,outfitArt,outfitThumb,displayGear,availableShelves,finish,roomShelf,motionClasses,shopList,shopView,shopIds,shopGroups,priceBand,previousLooks,previousShelf,studioPieces}')({},id=>{assert.ok(host[id]);return host[id]});
// Compare prior progression separately from the new, one-time achievement income.
function legacyRecord(s){
 const a=s.achievements,n=a.ever.length,lit=a.ever.filter(x=>/^(ink|press|library|length|royalty|epic)-/.test(x)).length;
 const floor=s.version<12?0:n>=25&&lit>=10?11:n>=22?9:n>=18?8:n>=14?7:n>=10?5:n>=6?4:n>=3?2:0;
 return {words:Math.max(s.books.reduce((v,b)=>v+b.goal,0),a.press+s.books.slice(0,a.priorBooks).reduce((v,b)=>v+b.goal,0)),floor,partial:!!(s.removed&&(a.partial||a.restarted)),dates:{},pins:[]};
}
const net=s=>s.coins-standing(s).paid;
const oldProgress=s=>({...s,coins:net(s)});
function tr(doc,insert,from=doc.length,to=from,event='input.type'){
 return EditorState.create({doc}).update({changes:{from,to,insert},annotations:Transaction.userEvent.of(event)});
}
for(const [label,want,...args] of [
 ['inicio',1,'','Á'],['continuar',0,'Á','r'],['corregir',0,'pato','g',0,1],
 ['borrar',0,'casa','',0,4,'delete.backward'],['pegar',0,'','mil palabras',0,0,'input.paste'],
 ['arrastrar',0,'','algo',0,0,'input.drop'],['deshacer',0,'','algo',0,0,'undo'],
 ['rehacer',0,'','algo',0,0,'redo'],['espacio dentro',0,'hola',' ',2],
 ['signos',0,'hola','!? 🪶'],['multilínea',3,'','hola,\nmás 2026'],
 ['composición',0,'a','á',0,1,'input.type.compose'],['al principio',0,'arte','p',0],
 ['automatización',0,'','algo',0,0,'input.complete'],['tilde combinada',0,'a\u0301','r']
]) test(label,()=>assert.equal(addedWords(tr(...args)),want));
test('50 palabras reales carácter por carácter',()=>{
 let doc='',n=0;
 for(const ch of 'canción '.repeat(50)){n+=addedWords(tr(doc,ch));doc+=ch;}
 assert.equal(n,50);
});
test('rechaza datos dañados y descarta campos ajenos',()=>{
 assert.throws(()=>restore({goal:0}));assert.throws(()=>restore({...restore(),goal:-1}));
 assert.deepEqual(restore({...restore(),text:'privado'}),restore());
});
function setup(data){
 const p=new Plugin(),writes=[];
 const dir='plugins/camena',files=new Map(),path=dir+'/data.json';
 if(data!==undefined)files.set(path,JSON.stringify(data,null,2));
 Object.assign(p,{manifest:{dir},saveData:async s=>{writes.push(s);files.set(path,JSON.stringify(s,null,2))},registerEditorExtension(){},addSettingTab(){},registerEvent(){},addCommand(){},app:{workspace:{on(){},onLayoutReady(){},getActiveViewOfType:()=>({containerEl:{contains:()=>true}})}}});
 p.app.vault={adapter:{read:async k=>files.get(k),write:async(k,s)=>files.set(k,s),exists:async k=>files.has(k)}};
 return {p,writes,files};
}
test('foco, privacidad, límite, recarga, cierre y orden de guardado',async()=>{
 const {p,writes}=clocked({...restore(),goal:4});await p.onload();
 const send=(t,hasFocus=true)=>update({view:{hasFocus},docChanged:true,transactions:[t]});
 send(tr('','frase privada'),false);assert.equal(p.state.words,0);
 send(tr('','secreto irrepetible'));assert.equal(p.state.words,2);
 await p.persist();send(tr('','secreto irrepetible privado'));await p.onunload();
 assert.deepEqual(writes.map(s=>s.words),[2,4]);
 assert.doesNotMatch(JSON.stringify([writes,notices]),/secreto|irrepetible|privado/);
 const copy=setup(writes.at(-1));await copy.p.onload();assert.equal(copy.p.state.words,4);
 await copy.p.onunload();
});
test('desactivar antes del guardado y datos ilegibles',async()=>{
 const {p,writes}=setup();await p.onload();p.advance(1);await p.onunload();assert.equal(writes[0].words,1);
 const b=setup({invalid:true});await b.p.onload();await b.p.onunload();assert.equal(b.writes.length,0);
});
test('sin API de red, captura global ni lectura de notas',()=>{
 assert.doesNotMatch(source,/fetch\(|XMLHttpRequest|WebSocket|requestUrl|\.vault\.(read|cachedRead|getMarkdownFiles)|clipboard|keydown|keyup|keypress|console\.|localStorage|innerHTML/);
});
const v1={version:1,name:'Nora',title:'Invierno',goal:500,words:347,corner:'tl',size:'small',motion:false,mini:true};
const migration=setup;
async function migrateAndCheck(raw){
 const {p,files,writes}=migration(raw);
 await p.onload();
 assert.equal(writes.length,1);
 assert.equal(files.get('plugins/camena/data-v0.1.backup.json'),JSON.stringify(raw,null,2));
 for (const key of Object.keys(v1))if(key!=='version')assert.ok(p.state[key]===raw[key]);
 assert.equal(net(p.state),0);assert.equal(p.state.version,32);
 assert.ok(JSON.stringify(restore(JSON.parse(JSON.stringify(writes[0]))))===JSON.stringify(p.state));
 await p.onunload();
}
test('migración con copia exacta y recarga',()=>migrateAndCheck(v1));
if(process.env.CAMENA_CHECK_V1)test('guardado real en memoria, sin escrituras en la bóveda',async()=>{
 const raw=JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V1,'utf8'));
 await migrateAndCheck(raw);
});
test('copia fallida bloquea la migración',async()=>{
 const {p,writes}=migration(v1);p.app.vault.adapter.write=async()=>{};
 await p.onload();await p.onunload();assert.equal(writes.length,0);
});
test('preserva una copia anterior',async()=>{
 const {p,files}=migration(v1);
 files.set('plugins/camena/data-v0.1.backup.json','anterior');
 await p.onload();assert.equal(files.size,4);assert.equal(files.get('plugins/camena/data-v0.1.backup.json'),'anterior');
 await p.onunload();
});
test('obra v1 finalizada se importa una sola vez sin inventar fecha',async()=>{
 const {p}=migration({...v1,words:500});await p.onload();
 assert.equal(p.state.books.length,0);p.importLegacy();p.importLegacy();
 assert.equal(p.state.books.length,1);assert.equal(p.state.books[0].date,null);
 assert.equal(p.units,11000);await p.onunload();
});
test('cinco metas, premios y títulos diferentes',()=>{
 const choices=suggestions('El eco del río');
 assert.equal(new Set(choices.map(c=>c.title)).size,5);
 assert.ok(!choices.some(c=>c.title==='El eco del río'));
 assert.deepEqual(choices.map(c=>c.goal),[500,2500,10000,25000,80000]);
 assert.deepEqual(choices.map(c=>reward(c.goal)),[1000,6000,30000,90000,350000]);
 assert.equal(reward(1),0);assert.equal(reward(1500),3000);assert.equal(reward(160000),700000);
});
function clocked(data){
 const run=setup(data);let now=0;run.p.now=()=>now;
 return {...run,at:n=>{now=n;}};
}
const sendTx=t=>update({view:{hasFocus:true},docChanged:true,transactions:[t]});
test('0, 2, 5, 9 segundos y reanudación sin ingreso retroactivo',async()=>{
 const {p,at}=clocked();await p.onload();
 sendTx(tr('','a'));at(2000);sendTx(tr('a','b'));assert.equal(p.state.words,1);
 at(4999);p.tick();assert.equal(p.state.coins,4);
 at(5000);p.tick();assert.equal(p.until,0);assert.equal(p.state.coins,5);
 at(9000);p.tick();assert.equal(p.state.coins,5);
 sendTx(tr('ab','c'));at(9500);await p.onunload();assert.equal(p.state.coins,5);
});
test('pegar, deshacer y borrar no activan ni prolongan ingresos',async()=>{
 const {p,at}=clocked();await p.onload();
 sendTx(tr('','uno',0,0,'input.paste'));assert.equal(p.until,0);
 sendTx(tr('','a'));at(2800);
 sendTx(tr('a','',0,1,'delete.backward'));sendTx(tr('','test',0,0,'undo'));
 at(100000);p.tick();assert.equal(p.state.coins,3);await p.onunload();
});
test('regalías desde la publicación, excedente, guardado y reinicio',async()=>{
 const {p,at,writes}=clocked({...restore(),words:499});await p.onload();
 p.advance(0);at(1000);p.advance(2);at(2000);p.advance(1);
 assert.equal(net(p.state),2);assert.equal(p.state.carry,2);assert.equal(p.state.books.length,1);
 at(5000);p.tick();await p.onunload();
 const saved=writes.at(-1);assert.equal(net(saved),5);
 const next=clocked(JSON.parse(JSON.stringify(saved)));await next.p.onload();
 next.at(999999);next.p.tick();assert.equal(net(next.p.state),5);assert.equal(next.p.units,11000);
 next.p.selectProject('Segunda',10);assert.equal(next.p.state.words,2);assert.equal(next.p.state.carry,0);
 assert.equal(next.p.state.books.length,1);await next.p.onunload();
});
test('cambiar de obra conserva palabras y no duplica excedentes',async()=>{
 const {p}=clocked({...restore(),words:120});await p.onload();
 p.selectProject('Otra',100);assert.equal(p.state.carry,20);
 p.selectProject('Nueva',300);assert.equal(p.state.words,20);assert.equal(p.state.books.length,1);
 p.selectProject('Otra más',500);assert.equal(p.state.words,20);await p.onunload();
});
test('rechazo de saldo y publicaciones dañados',()=>{
 for(const ext of [{coins:-1},{books:[{}]},{carry:-2}])assert.throws(()=>restore({...restore(),...ext}));
});
const v2={...v1,version:2,coins:42.7635482,legacy:false,carry:0,books:[{title:'Breve',date:null,units:112,goal:56}]};
async function checkV2(raw){
 const {p,files,writes}=migration(raw);await p.onload();
 assert.equal(writes.length,1);
 assert.ok(files.get('plugins/camena/data-v0.2.backup.json')===JSON.stringify(raw,null,2));
 const s=p.state;
 assert.ok(net(s)===Math.floor(raw.coins)&&s.ticks===Math.round((raw.coins%1)*1e7));
 for(const k of [...Object.keys(v1),'carry','legacy'])if(k!=='version')assert.ok(s[k]===raw[k]);
 assert.equal(s.books.length,raw.books.length);
 s.books.forEach((b,i)=>{
   const prev=raw.books[i];assert.ok(b.goal===prev.goal&&b.date===prev.date&&b.title===prev.title);
   assert.ok(b.units>=prev.units&&b.units%1000===0);
 });
 assert.ok(JSON.stringify(restore(s))===JSON.stringify(s));
 await p.onunload();
}
test('migrar 0.2.0 conserva el saldo y eleva las regalías sin duplicarlas',()=>checkV2(v2));
if(process.env.CAMENA_CHECK_V2)test('migración de copia en memoria de v0.2.0',()=>checkV2(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V2,'utf8'))));
test('monedas enteras y avance hacia la próxima conservado tras reiniciar',async()=>{
 const {p,at,writes}=clocked(restore({...v2,coins:7.45}));await p.onload();
 p.advance(0);at(499);p.tick();assert.equal(net(p.state),7);await p.onunload();
 const r=clocked(writes.at(-1));await r.p.onload();r.p.advance(0);r.at(1);r.p.tick();
 assert.equal(net(r.p.state),8);assert.equal(r.p.state.ticks,0);await r.p.onunload();
});
test('obras breves combinadas, con excedente y guardado',async()=>{
 const {p}=clocked();await p.onload();
 for(const n of [200,200,150]){p.selectProject('Prueba',n);p.advance(n);}
 assert.equal(p.state.shortWords,50);assert.equal(p.units,11000);
 assert.deepEqual(restore(p.state).books.map(b=>b.units),[0,0,1000]);
 assert.equal(reward(450,50),1000);assert.match(previewReward(400,50),/450 \/ 500/);
 await p.onunload();
});
test('tasas y porcentajes sin ceros de relleno ni 100 % prematuro',()=>{
 assert.equal(rateText(10000),'1');assert.equal(rateText(11000),'1,1');
 assert.equal(percentText(2,3),'66,7 %');assert.equal(percentText(1,2),'50 %');
 assert.equal(percentText(99999,100000),'99,9 %');assert.equal(percentText(1,80000),'<0,1 %');
 assert.equal(percentText(500,500),'100 %');
 for(let n=500;n<=100000;n++)assert.ok(reward(n)%1000===0 && reward(n)>=reward(n-1));
});
test('interfaz sin decimales en el saldo, incluido el tooltip',async()=>{
 const {p}=clocked(restore(v2));await p.onload();p.root={remove(){}};
 p.state.mini=false;p.balance={setAttribute(){}};p.income={};p.history={};p.renderIncome();
 assert.equal(p.balance.textContent,'142');assert.equal(p.balance.title,'Monedas · 142');
 assert.match(p.income.textContent,/1,1 monedas/);await p.onunload();
});
test('rechaza formato nuevo con decimales o resto fuera de rango',()=>{
 for(const patch of [{coins:1.25},{ticks:1e7},{shortWords:500},{books:v2.books}])assert.throws(()=>restore({...restore(),...patch}));
});

const v3={...v2,version:3,coins:1550,ticks:9234100,shortWords:56,books:[{...v2.books[0],goal:500,units:1000}]};
async function checkV3(raw){
 const {p,files,writes}=migration(raw);await p.onload();
 assert.equal(writes.length,1);
 assert.ok(files.get('plugins/camena/data-v0.2.1.backup.json')===JSON.stringify(raw,null,2));
 assert.equal(p.state.version,32);
 for(const key of Object.keys(raw))if(key!=='version')assert.deepEqual(key==='books'?p.state.books.map(({seed,...b})=>b):oldProgress(p.state)[key],raw[key]);
 assert.deepEqual(p.state.owned,[]);assert.equal(p.state.gear.gender,'F');
 const r=setup(JSON.parse(JSON.stringify(p.state)));await r.p.onload();
 assert.equal(r.writes.length,0);assert.deepEqual(r.p.state,p.state);await p.onunload();await r.p.onunload();
}
test('0.2.1 → 0.3 preserva exactamente el progreso, los puntos, las obras breves y las preferencias',()=>checkV3(v3));
test('no iniciar si falla la verificación de la copia 0.2.1',async()=>{
 const {p,writes}=migration(v3);p.app.vault.adapter.write=async()=>{};
 await p.onload();await p.onunload();assert.equal(writes.length,0);
});
test('vista previa, cierre sin confirmar, saldo insuficiente, precio obsoleto y doble clic',()=>{
 const s={...restore(v3),coins:29},before=JSON.stringify(s);
 assert.equal(offer(s,'cup').after,-1);assert.equal(offer(s,'cup').gear.decor,'cup');
 assert.equal(equip(s,'cup',30),false);assert.equal(JSON.stringify(s),before);
 s.coins=30;assert.equal(equip(s,'cup',0),false);assert.ok(equip(s,'cup',30));
 assert.equal(equip(s,'cup',30),false);assert.equal(s.coins,20);assert.deepEqual(s.owned,['cup']);
});
test('reponer un objeto adquirido es gratis incluso con saldo cero',()=>{
 const s=restore({...v3,coins:350});
 assert.ok(equip(s,'pony',350));assert.ok(equip(s,'bun',0));
 s.coins=0;assert.equal(offer(s,'pony').cost,0);assert.ok(equip(s,'pony',0));
 assert.equal(s.coins,0);assert.deepEqual(s.owned,['pony']);
});
test('comprar pelo, cambiar género, reiniciar y recuperar ambos peinados',async()=>{
 const {p,writes}=setup(restore({...v3,coins:1600}));await p.onload();
 const s=p.state;
 assert.equal(offer(s,'ruffle').cost,250);
 assert.ok(equip(s,'pony',350));assert.ok(equip(s,'M',500));
 assert.equal(s.gear.hair,'pony');assert.ok(offer(s,'pony').equipped);
 assert.ok(equip(s,'ruffle',250));await p.persist();await p.onunload();
 const r=setup(JSON.parse(JSON.stringify(writes.at(-1))));await r.p.onload();
 const after=r.p.state;assert.equal(after.gear.hair,'ruffle');assert.ok(equip(after,'F',500));
 assert.equal(after.gear.hair,'ruffle');assert.ok(equip(after,'pony',0));assert.equal(net(after),0);assert.equal(offer(after,'M').gear.hair,'pony');
 assert.deepEqual(after.owned,['pony','ruffle']);
 for(const k of ['books','goal','words','ticks','title','name','shortWords','carry'])assert.deepEqual(after[k],restore(v3)[k]);
 await r.p.onunload();
});
test('todas las opciones de catálogo se pueden equipar y recargar sin alterar otras categorías',()=>{
 const s=restore({...v3,coins:1000000});
 assert.equal(items.size,Object.values(catalog).flat().length);
 for(const [id,item] of items){
   if(item.slot==='gender')continue;

   const old=s.gear,o=offer(s,id);
   if(o.equipped)continue;
   assert.ok(equip(s,id,o.cost));assert.equal(s.gear[item.slot],id);
   assert.notEqual(artwork(s.gear),artwork(old));
   assert.deepEqual(restore(JSON.parse(JSON.stringify(s))),s);
 }
});
test('inventario alterado o incompleto no sobrescribe el archivo',async()=>{
 const s=restore(v3);
 for(const patch of [{owned:['cup','cup']},{owned:['inventado']},{gear:null},{gear:{...s.gear,desk:'oak'}},{gear:{...s.gear,hair:'fake'}},{owned:['F']}]){
   const {p,writes}=setup({...s,...patch});await p.onload();await p.onunload();assert.equal(writes.length,0);
 }
});
test('saldo e inventario se guardan juntos y no mutan capturas previas',async()=>{
 const {p,writes}=clocked(restore(v3));await p.onload();
 const a=p.persist();equip(p.state,'cup',30);const b=p.persist();equip(p.state,'round',150);await Promise.all([a,b,p.persist()]);
 assert.deepEqual(writes.map(s=>[net(s),s.owned.length,s.gear.decor,s.gear.eyes]),[[1550,0,'bare','none'],[1520,1,'cup','none'],[1370,2,'cup','round']]);
 await p.onunload();
});

function legacy(s){
 const {hair,...gear}=s.gear;
 s.gear={...gear,hairF:hair,hairM:'short'};
 return s;
}
function unified(raw){
 const {hairF,hairM,...gear}=raw.gear;
 return {...raw,gear:{...gear,hair:gear.gender==='F'?hairF:hairM}};
}
const v4={...v3,...wardrobe(),version:4,owned:['cup','pony'],gear:{...legacy(wardrobe()).gear,decor:'cup',hairF:'pony'},
  books:[...v3.books,{title:'La casa',units:6000,goal:2500,date:'2026-11-23T21:00:00Z'},
  {title:'Ámbar',units:30000,goal:10000,date:'2026-11-25T18:00:00Z'}]};
async function checkV4(raw){
 const {p,writes,files}=migration(raw);await p.onload();
 assert.equal(writes.length,1);assert.equal(p.state.version,32);
 assert.ok(files.get('plugins/camena/data-v0.3.backup.json')===JSON.stringify(raw,null,2));
 for(const key of Object.keys(raw)){
   if(key==='version')continue;
   const upgraded=key==='books'?p.state.books.map(({seed,...b})=>b):oldProgress(p.state)[key];
   assert.ok(require('node:util').isDeepStrictEqual(upgraded,unified(raw)[key]),key);
 }
 const reload=setup(JSON.parse(JSON.stringify(writes[0])));await reload.p.onload();
 assert.equal(reload.writes.length,0);
 assert.ok(JSON.stringify(reload.p.state)===JSON.stringify(p.state));
 assert.equal(p.units,reload.p.units);await p.onunload();await reload.p.onunload();
}
test('migración 0.3 con inventario, equipo, saldo, regalías y publicaciones',()=>checkV4(v4));
if(process.env.CAMENA_CHECK_V4)test('bóveda real v0.3 en memoria sin modificar ningún archivo',()=>checkV4(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V4,'utf8'))));
test('tres libros, cuarta publicación, reinicio y suma exacta de regalías',async()=>{
 const {p,writes}=migration(v4);p.now=()=>0;await p.onload();
 const original=p.state.books.map(b=>coverArt(b.seed));
 p.advance(153);await p.onunload();
 const next=setup(JSON.parse(JSON.stringify(writes.at(-1))));await next.p.onload();
 const books=next.p.state.books;
 assert.equal(books.length,4);assert.equal(next.p.units,48000);
 assert.deepEqual(career(books),{words:13500,units:38000,longest:2});
 assert.deepEqual(books.slice(0,3).map(b=>coverArt(b.seed)),original);
 assert.deepEqual(books,p.state.books);assert.equal(next.writes.length,0);
 assert.equal(net(next.p.state),v4.coins);assert.deepEqual(next.p.state.gear,unified(v4).gear);
 await next.p.onunload();
});
test('copia de seguridad 0.3 no verificable detiene la actualización',async()=>{
 const {p,writes}=migration(v4);p.app.vault.adapter.write=async()=>{};
 await p.onload();await p.onunload();assert.equal(writes.length,0);
});
test('portadas estables, títulos repetidos, ocho motivos y ocho tintas',()=>{
 const books=restore({...v4,books:Array(8).fill(v4.books[0])}).books;
 const covers=books.map(b=>coverArt(b.seed));
 assert.equal(new Set(covers.map(c=>c.icon)).size,8);assert.equal(new Set(covers.map(c=>c.bg)).size,8);
 assert.deepEqual(restore({...v4,name:'Luz',books:Array(8).fill(v4.books[0])}).books,books);
});
test('búsqueda sin tildes, orden y paginación no modifican el historial',()=>{
 const books=restore({...v4,books:Array(10).fill(v4.books).flat()}).books;
 const snapshot=JSON.stringify(books);
 assert.deepEqual(pageOf(books,' AMBAR ','recent',1).indices,[5,2]);
 assert.equal(pageOf(books,'','length',0).indices[0],29);
 assert.equal(pageOf(books,'','first',50).indices.at(-1),29);
 assert.deepEqual(pageOf(books,'inexistente','recent',0).indices,[]);
 assert.equal(JSON.stringify(books),snapshot);
});
test('la estantería limita los lomos sin perder libros ni insertar el título en el SVG',()=>{
 for(const n of [0,1,6,7,12,13,500]){
  const books=restore({...v4,books:Array(n).fill({...v4.books[0],title:'<script>prueba</script>'})}).books;
  for(const room of ['empty','moon','attic']){
   const svg=artwork({...v4.gear,room},books);
   assert.equal((svg.match(/class="cmn-spine"/g)||[]).length,Math.min(12,n));
   assert.doesNotMatch(svg,/prueba|<script>/);assert.equal(books.length,n);
  }
 }
});
test('sin fecha ficticia, sin regalías dobles y sin palabras de la obra activa',()=>{
 assert.equal(dateOf(v4.books[0]),'Sin fecha registrada');
 assert.equal(kindOf(v4.books[1]),'Cuento');assert.equal(kindOf({goal:230}),'Obra breve');
 assert.deepEqual(career([]),{words:0,units:0,longest:-1});
 assert.deepEqual(career([...v4.books,{goal:56,units:0}]),{words:13056,units:37000,longest:2});
});
test('portada inválida en v0.4 detiene la apertura sin guardar',async()=>{
 const s=restore(v4);s.books[0].seed=-1;const {p,writes}=setup(s);await p.onload();await p.onunload();assert.equal(writes.length,0);
});

const noAwards=({record,history,achievements,achievementPopup,...s})=>s;
const oldFields=({record,history,achievements,achievementPopup,language,contrast,transfer,removed,retiredUnits,...rest})=>rest;
const v5=legacy(oldFields(restore(v4)));v5.version=5;
for(const k of ['plant','chair','light','pet','hat'])delete v5.gear[k];
async function checkV5(raw){
 const run=migration(raw),p=run.p;await p.onload();
 assert.equal(p.state.version,32);
 assert.equal(run.writes.length,1);
 assert.ok(run.files.get('plugins/camena/data-v0.4.backup.json')===JSON.stringify(raw,null,2));
 const equal=require('node:util').isDeepStrictEqual;
 for(const key of Object.keys(raw)){
   if(key==='version')continue;
   if(key==='gear'){for(const slot of Object.keys(unified(raw).gear))assert.ok(unified(raw).gear[slot]===p.state.gear[slot],slot);}
   else assert.ok(equal(raw[key],oldProgress(p.state)[key]),key);
 }
 const copy=setup(JSON.parse(JSON.stringify(run.writes[0])));await copy.p.onload();
 assert.ok(equal(copy.p.state,p.state));assert.equal(copy.p.units,p.units);assert.equal(copy.writes.length,0);
 await p.onunload();await copy.p.onunload();
}
test('0.4 → 0.5 conserva todas las piezas, valores, libros y portadas',()=>checkV5(v5));
if(process.env.CAMENA_CHECK_V5)test('copia del guardado real 0.4 en memoria, sin escribir en la bóveda',()=>checkV5(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V5,'utf8'))));
test('0.4 sin respaldo verificable no se sobrescribe',async()=>{
 const {p,writes}=migration(v5);p.app.vault.adapter.write=async()=>{};await p.onload();await p.onunload();assert.equal(writes.length,0);
});
test('los conjuntos descuentan lo comprado y no cobran dos veces',()=>{
 const s=restore({...v5,coins:100000}),initial=net(s);
 const full=lookOffer(s,'orbit');assert.ok(equip(s,'bot',1050));
 const reduced=lookOffer(s,'orbit');assert.equal(reduced.cost,full.cost-1050);
 assert.ok(!applyLook(s,'orbit',full.cost));assert.ok(applyLook(s,'orbit',reduced.cost));
 assert.equal(net(s),initial-full.cost);
 assert.ok(!applyLook(s,'orbit',reduced.cost));assert.equal(net(s),initial-full.cost);
 assert.equal(new Set(s.owned).size,s.owned.length);
});
test('fondos insuficientes, vista previa y conjunto inválido no modifican el estado',()=>{
 const s=restore({...v5,coins:0}),before=JSON.stringify(s);
 for(const id of Object.keys(looks)){
   const o=lookOffer(s,id);assert.ok(o.after<0);assert.ok(!applyLook(s,id,o.cost));
 }
 assert.ok(!applyLook(s,'__proto__',0));assert.equal(before,JSON.stringify(s));
});
test('once conjuntos en el mismo perfil y recarga sin costo ni cambio de género',()=>{
 for(const gender of ['M','F']){
   let s=restore({...v5,coins:200000,gear:{...v5.gear,gender}});
   for(const id of Object.keys(looks)){
     const o=lookOffer(s,id);assert.ok(applyLook(s,id,o.cost));assert.equal(s.gear.gender,gender);
     assert.deepEqual(s.gear,o.gear);assert.deepEqual(s.books,v5.books);
     s=restore(JSON.parse(JSON.stringify(s)));
   }
   const money=s.coins;
   for(const id of Object.keys(looks)){
     assert.equal(lookOffer(s,id).cost,0);assert.ok(applyLook(s,id,0));
     assert.equal(s.coins,money);
   }
   assert.equal(s.gear.hair,gender==='F'?'pony':'short');
 }
});
test('las tres habitaciones conservan estanterías y permiten combinar las mesas y herramientas',()=>{
 const s=restore(v5);
 for(const id of ['fireside','abbey','orbit']){
   const gear=lookOffer(s,id).gear;
   for(const [desk] of catalog.desk)for(const [tool] of catalog.tool){
     const svg=artwork({...gear,desk,tool},s.books);
     assert.equal((svg.match(/cmn-spine/g)||[]).length,s.books.length);
     assert.match(svg,/class="cmn-mode-(pen|keys|stylus|spell)"/);
     assert.doesNotMatch(svg,/undefined|NaN|<script|https:/);
     assert.equal((svg.match(/cmn-arm/g)||[]).length,1);
   }
 }
});
test('equipo incompleto en formato nuevo se rechaza',()=>{
 const s=restore(v5);delete s.gear.light;assert.throws(()=>restore(s));
});

const v6={...legacy(oldFields(restore(v5))),version:6};
async function checkV6(raw){
 assert.equal(raw.version,6);
 const {p,writes,files}=migration(raw);await p.onload();
 assert.equal(p.firstRun,false);assert.equal(p.state.version,32);assert.equal(writes.length,1);
 assert.ok(files.get('plugins/camena/data-v0.5.backup.json')===JSON.stringify(raw,null,2));
 assert.ok(require('node:util').isDeepStrictEqual({...oldFields(oldProgress(p.state)),version:6},unified(raw)),'campos de la v0.5');
 const r=setup(JSON.parse(JSON.stringify(writes[0])));await r.p.onload();
 assert.equal(r.writes.length,0);assert.equal(r.p.firstRun,false);
 assert.equal(p.units,r.p.units);assert.ok(JSON.stringify(p.state)===JSON.stringify(r.p.state));
 await r.p.onunload();await p.onunload();
}
test('migración desde 0.5 sin alterar ningún campo de progreso',()=>checkV6(v6));
if(process.env.CAMENA_CHECK_V6)test('copia real de v0.5 sin escrituras en la bóveda',()=>checkV6(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V6,'utf8'))));
test('la verificación fallida del respaldo de v0.5 impide migrar',async()=>{
 const {p,writes}=migration(v6);p.app.vault.adapter.write=async()=>{};await p.onload();await p.onunload();assert.equal(writes.length,0);
});
test('bienvenida solo para una bóveda nueva',async()=>{
 const {p,writes}=setup();await p.onload();assert.ok(p.firstRun);p.advance(1);assert.ok(!p.firstRun);await p.onunload();
 const r=setup(writes.at(-1));await r.p.onload();assert.ok(!r.p.firstRun);await r.p.onunload();
});
function series(s){
 let state=EditorState.create();
 for(const ch of s){
  const tx=state.update({changes:{from:state.doc.length,insert:ch},annotations:Transaction.userEvent.of('input.type')});
  sendTx(tx);state=tx.state;
 }
}
for(const [label,text,n] of [
 ['acentos','Árbol pingüino nin\u0303o café co\u0301mo',5],
 ['apóstrofos',"d’Artagnan rock'n'roll l’été OʼConnor",4],
 ['compuestos','teórico-práctico norte‑sur libro—casa',4],
 ['miles y decimales','1.234,56 3.14 9\u202f876,00 42',4],
 ['puntuación','¡Hola! ¿Cómo estás? 🌙 — ✨',3],
 ['chino','你好世界',2],['japonés','私は猫です',4],['tailandés','สวัสดีครับ',2]
])test(label+' en bloque y carácter a carácter',async()=>{
 const {p}=clocked();await p.onload();
 assert.equal(countWords(text),n);series(text);p.flushWords();assert.equal(p.state.words,n);
 await p.onunload();
});
test('multicursor suma solo los cambios positivos en rangos separados',()=>{
 const t=EditorState.create({doc:'uno dos tres'}).update({changes:[
   {from:0,to:3,insert:'mil'},{from:4,insert:'nuevo '},{from:12,insert:' y cuatro'}],
   annotations:Transaction.userEvent.of('input.type')});
 assert.equal(addedWords(t),3);
});
test('dictado identificado, sustitución y dictado presentado como pegado',()=>{
 assert.equal(addedWords(tr('','voz de prueba',0,0,'input.dictate')),3);
 assert.equal(addedWords(tr('voz de prueba','otra voz de prueba',0,13,'input.type')),1);
 assert.equal(addedWords(tr('','voz de prueba',0,0,'input.paste')),0);
});
test('IME no premia los borradores intermedios ni la cancelación',async()=>{
 const {p}=clocked();await p.onload();const view={hasFocus:true};
 const change=(old,next)=>update({view,docChanged:true,transactions:[tr(old,next,0,old.length,'input.type.compose')]});
 observers.compositionstart(null,view);change('','ni hao');change('ni hao','你好');
 assert.equal(p.state.words,0);observers.compositionend(null,view);await Promise.resolve();assert.equal(p.state.words,1);
 observers.compositionstart(null,view);change('','abc');change('abc','');observers.compositionend(null,view);await Promise.resolve();assert.equal(p.state.words,1);
 await p.onunload();
});
test('nota larga, lectura acotada alrededor de cada inserción',()=>{
 const doc='palabra '.repeat(125000),t=tr(doc,'final');
 const calls=[];const stub={docChanged:true,isUserEvent:()=>true,changes:t.changes,startState:{doc:{length:doc.length,sliceString(a,b){calls.push(b-a);return doc.slice(a,b);}}}};
 assert.equal(addedWords(stub),1);assert.ok(Math.max(...calls)<=64);
 assert.equal(addedWords(tr(doc,'reemplazo',0,doc.length)),0);
});
test('cambio de foco excluye editor inactivo, la vista mini sigue contando',async()=>{
 const {p}=clocked();await p.onload();let current=1;
 p.app.workspace.getActiveViewOfType=()=>({containerEl:{contains:dom=>dom.id===current}});
 const input=(id,hasFocus=true)=>update({view:{dom:{id},hasFocus},docChanged:true,transactions:[tr('','una dos tres')]});
 input(1);input(2);current=2;input(1);input(2,false);p.toggle();input(2);assert.equal(p.state.words,6);await p.onunload();
});
test('palabras pendientes atraviesan dos publicaciones y un reinicio sin duplicarse',async()=>{
 const {p,writes}=clocked({...restore(),goal:2});await p.onload();series('uno dos tres cuatro cinco seis');await p.onunload();
 const r=setup(writes.at(-1));await r.p.onload();assert.equal(r.p.state.carry,4);
 r.p.selectProject('Otra',3);assert.equal(r.p.state.carry,1);r.p.selectProject('Final',20);
 assert.equal(r.p.state.words,1);assert.equal(r.p.state.books.length,2);assert.equal(r.p.state.carry,0);await r.p.onunload();
});

const mainPath='plugins/camena/data.json',recoveryPath='plugins/camena/data-recovery.json';
const v7={...v6,version:7,words:500,carry:37};
function oldBundleBonus(raw){
 return !raw.owned.includes('walnut')&&['hearth','carved','velvet','stained','ivy','cat','tea','jumper','round'].every(k=>raw.owned.includes(k))?['walnut']:[];
}
// Independent projection of the new milestones on pre-21 counters.
function withMilestones(expected){
 const s=structuredClone(expected),a=s.achievements;
 const protectedIds=a.ever.filter(id=>/^(collection|workshop)-|^rooms-[45]$/.test(id));
 if(protectedIds.length)a.protectedPrizes=protectedIds;
 if(a.ever.includes('rooms-1'))s.coins+=50;
 if(a.ever.includes('rooms-2'))s.coins+=50;
 const slots=a.pieces.filter(id=>id!=='beret').map(id=>items.get(id).slot);
 const count=(...list)=>slots.filter(k=>list.includes(k)).length;
 s.coins+=1500*a.ever.filter(id=>/^(ink|press|library|length|royalty)-5$/.test(id)).length;
 for(const [key,value,goals,prices] of [
  ['epic',a.ink,[150000,250000,400000,650000,1000000],[1500,2500,3500,5000,7500]],
  ['styles',count('hair'),[5,12,24,40,62],[150,400,1200,2500,5000]],
  ['closet',count('outfit'),[3,6,10,15,20],[100,250,500,900,1600]],
  ['bench',count('tool','desk'),[3,6,10,16,23],[100,250,500,800,1200]],
  ['estates',count('room'),[6,7,8,10,12],[600,900,1200,1600,2500]],
  ['gallery',slots.length,[60,90,120,150,177],[500,1000,1800,3000,7500]]
 ])goals.forEach((n,i)=>{
  if(value<n)return;
  const id=key+'-'+(i+1);
  a.ever.push(id);a.unread.push(id);s.coins+=prices[i];
 });
 return s;
}
function afterRetirement(raw){
 const {hat,...gear}=unified(raw).gear;
 return {...raw,gear:{...gear,dye:'naturalHair'},owned:raw.owned.filter(id=>id!=='beret').concat(finish(gear)==='shelves'?[]:[finish(gear)],finish(gear)==='walnut'?[]:oldBundleBonus(raw)),coins:raw.coins+(raw.owned.includes('beret')?260:0)};
}
async function checkV7(raw){
 assert.equal(raw.version,7);
 const {p,writes,files}=setup(raw);await p.onload();
 assert.equal(writes.length,1);assert.equal(p.state.transfer,true);
 assert.deepEqual(oldFields({...oldProgress(p.state),version:7}),afterRetirement({...raw,gear:{bookcase:'autoCase',wall:'bareWall',sill:'bareSill',floor:'bareFloor',...raw.gear}}));
 assert.equal(files.get('plugins/camena/data-v0.6.backup.json'),JSON.stringify(raw,null,2));
 assert.deepEqual(JSON.parse(files.get(recoveryPath)),p.state);
 const other=setup(writes[0]);await other.p.onload();assert.deepEqual(other.p.state,p.state);
 assert.equal(other.p.units,p.units);assert.equal(other.writes.length,0);
 await p.onunload();await other.p.onunload();
}
test('v0.6 → v0.7 con excedentes, equipo, publicaciones y saldo',()=>checkV7(v7));
if(process.env.CAMENA_CHECK_V7)test('migración de archivo generado en Obsidian v0.6',()=>checkV7(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V7))));
for(const transfer of [true,false])test('98/100 + 5, reinicio y nueva obra, traslado '+transfer,async()=>{
 const {p,writes}=setup({...restore(),transfer,words:98,goal:100});await p.onload();
 p.credit(5);await p.onunload();
 const next=setup(writes.at(-1));await next.p.onload();
 next.p.selectProject('Nueva',100);assert.equal(next.p.state.words,transfer?3:0);
 assert.equal(next.p.state.carry,0);await next.p.onunload();
});
test('reserva congelada, reactivación y aplicación única',async()=>{
 const {p,writes}=setup({...restore(v7),transfer:false});await p.onload();
 p.credit(7);p.selectProject('Otra',100);p.credit(6);await p.onunload();
 const next=setup(writes.at(-1));await next.p.onload();const n=next.p;
 assert.equal(n.state.carry,37);n.state.transfer=true;n.credit(95);n.selectProject('Fin',100);
 assert.equal(n.state.words,38);assert.equal(n.state.carry,0);await n.onunload();
});
for(const revoke of [true,false])test('eliminar una edición y recargar, revocar '+revoke,async()=>{
 const s=restore(v7);s.books.push({...s.books[0],seed:341});s.record.words+=s.books[0].goal;
 const {p,writes}=setup(s);await p.onload();const book=p.state.books[0];
 await p.removeBook(book,revoke);await p.removeBook(book,revoke);await p.onunload();
 const r=setup(writes.at(-1));await r.p.onload();
 assert.deepEqual(r.p.state.books,s.books.slice(1));assert.equal(r.p.units,10000+career(s.books).units-(revoke?book.units:0));
 assert.equal(r.p.units,p.units);assert.equal(r.p.state.removed,1);
 for(const k of ['coins','carry','ticks','shortWords','words','gear','owned'])assert.deepEqual(r.p.state[k],s[k]);
 await r.p.onunload();
});
test('cambio externo con compra local preserva ambas partidas sin fusionar',async()=>{
 const {p,files,writes}=setup(restore(v7));await p.onload();equip(p.state,'M',500);
 const remote={...restore(v7),coins:4001};files.set(mainPath,JSON.stringify(remote));p.onExternalSettingsChange();await p.queue;
 await p.persist();await p.onunload();assert.ok(p.blocked);assert.equal(writes.length,0);
 assert.deepEqual(JSON.parse(files.get(mainPath)),remote);
 const branches=[...files].filter(([k])=>k.includes('data-local-'));assert.equal(branches.length,1);
 const local=setup(JSON.parse(branches[0][1]));await local.p.onload();assert.deepEqual(local.p.state,p.state);assert.equal(local.p.units,p.units);
 await local.p.onunload();
});
test('cambio durante la copia impide sobrescribir',async()=>{
 const {p,files,writes}=setup(restore());await p.onload();const io=p.io,write=io.write;
 io.write=async(k,s)=>{await write(k,s);if(k===recoveryPath)files.set(mainPath,'externo')};
 await p.persist();assert.equal(writes.length,0);assert.equal(files.get(mainPath),'externo');assert.ok(p.blocked);
});
test('archivo truncado, ausente, nulo, incompatible o con marcadores de Git',async()=>{
 for(const raw of ['{',undefined,'null','{"version":99}','<<<<<<< HEAD']){
  const {p,files,writes}=setup();if(raw!==undefined)files.set(mainPath,raw);
  files.set(recoveryPath,JSON.stringify(restore(v7)));await p.onload();await p.onunload();
  assert.ok(!p.ready);assert.equal(writes.length,0);assert.equal(files.get(mainPath),raw);
  assert.deepEqual(restore(JSON.parse(files.get(recoveryPath))),restore(v7));
 }
});
test('fallo de escritura, reintento y recuperación del último guardado íntegro',async()=>{
 const {p,files}=setup(restore());await p.onload();const save=p.saveData;
 p.state.words=42;p.saveData=async()=>{throw Error()};await p.persist();assert.ok(p.failed);
 p.saveData=save;await p.persist();assert.equal(p.failed,false);
 p.state.words=43;p.saveData=async()=>{files.set(mainPath,'{');throw Error()};await p.persist();
 assert.equal(JSON.parse(files.get(recoveryPath)).words,42);await p.onunload();
 assert.equal(files.get(mainPath),'{');assert.ok(p.blocked);
});
test('frase ausente en guardados, copias locales y avisos',async()=>{
 const {p,files}=setup(restore());await p.onload();sendTx(tr('','lunasentinalunica azul'));await p.persist();
 files.delete(mainPath);await p.persist();await p.onunload();
 assert.doesNotMatch(JSON.stringify([[...files],notices]),/lunasentinalunica/);
});
const v8={...v7,version:8,transfer:false,retiredUnits:1000,removed:1};
async function checkV8(raw){
 assert.equal(raw.version,8);
 const {p,files,writes}=setup(raw);
 await p.onload();assert.equal(writes.length,1);
 assert.equal(files.get('plugins/camena/data-v0.7.backup.json'),JSON.stringify(raw,null,2));
 assert.ok(require('node:util').isDeepStrictEqual(noAwards(oldProgress(p.state)),{...unified(raw),version:32,language:'es',contrast:false}),'preserva todos los campos de v0.7');
 const r=setup(writes[0]);await r.p.onload();assert.equal(r.writes.length,0);assert.equal(r.p.units,p.units);
 await r.p.onunload();await p.onunload();
}
test('v0.7 con excedentes congelados y regalías de libros retirados',()=>checkV8(v8));
if(process.env.CAMENA_CHECK_V8)test('actualización de partida v0.7 en memoria',()=>checkV8(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V8))));
test('idioma, contraste y animaciones sobreviven el reinicio sin traducir nombres del usuario',async()=>{
 const {p,writes}=setup({...restore(v8),language:'en',contrast:true,motion:false,title:'Tienda',name:'Libro'});
 await p.onload();await p.persist();const r=setup(writes[0]);await r.p.onload();
 assert.equal(trUI('Tienda'),'Shop');assert.equal(r.p.state.title,'Tienda');assert.equal(r.p.state.name,'Libro');
 assert.equal(r.p.state.contrast,true);assert.equal(r.p.state.motion,false);assert.equal(r.p.state.language,'en');
 assert.equal(rateText(11000),'1.1');assert.equal(percentText(1,3),'33.3 %');assert.equal(previewReward(500,0),'+0.1 coins/s');
 assert.deepEqual(suggestions('').map(x=>x.label),['Flash fiction','Short story','Long story','Novella','Novel']);
 for(const {label} of items.values())assert.ok(Object.hasOwn(english,label),label);
 await r.p.onunload();await p.onunload();setLanguage('es');assert.equal(rateText(11000),'1,1');
});
test('rechaza preferencias dañadas sin reiniciar la partida',()=>{
 for(const patch of [{language:'fr'},{language:null},{contrast:1}])assert.throws(()=>restore({...restore(),...patch}));
});
test('paginado cronológico sin recorrer los 10000 títulos',()=>{
 const books=Array.from({length:10000},()=>({get title(){throw Error('recorrido completo')}}));
 assert.deepEqual(pageOf(books,'','recent',0).indices,[9999,9998,9997,9996,9995,9994,9993,9992]);
 assert.deepEqual(pageOf(books,'','first',100).indices,[800,801,802,803,804,805,806,807]);
});
test('el contador minimizado no toca la escena, la barra o el saldo',async()=>{
 const {p}=setup({...restore(),mini:true});await p.onload();
 p.root={classList:{toggle(){}},remove(){}};p.compact={};p.credit(3);p.renderIncome();
 assert.equal(p.compact.textContent,'3 / 500');await p.onunload();
});
test('varias ediciones comparten un cuadro sin perder palabras ni demorar el guardado',async()=>{
 const {p,writes}=setup();await p.onload();let frame,requests=0,refreshes=0;
 p.root={ownerDocument:{defaultView:{document:{hidden:false},requestAnimationFrame(fn){frame=fn;return ++requests},cancelAnimationFrame(){frame=null}}},remove(){}};
 p.refresh=()=>refreshes++;
 p.credit(1);p.credit(2);p.credit(3);assert.equal(p.state.words,6);assert.equal(requests,1);assert.equal(refreshes,0);
 frame();assert.equal(refreshes,1);p.credit(2);await p.onunload();assert.equal(frame,null);assert.equal(writes.at(-1).words,8);
});

const v9={...v8,version:9,contrast:true,language:'en',shortWords:325};
async function checkV9(raw){
 assert.equal(raw.version,9);
 const {p,files,writes}=setup(raw);
 await p.onload();
 assert.equal(writes.length,1);
 assert.ok(files.get('plugins/camena/data-v0.8.backup.json')===JSON.stringify(raw,null,2));
 assert.ok(require('node:util').isDeepStrictEqual(noAwards(oldProgress(p.state)),{...unified(raw),version:32}),'partida completa sin recalcular las publicaciones');
 const r=setup(writes[0]);await r.p.onload();
 assert.equal(r.writes.length,0);assert.equal(r.p.units,p.units);assert.ok(!r.p.firstRun);
 await p.onunload();await r.p.onunload();setLanguage('es');
}
test('v0.8 → beta sin perder la reserva ni el acumulado ni los ajustes',()=>checkV9(v9));
if(process.env.CAMENA_CHECK_V9)test('copia real de la v0.8 en memoria sin modificar la bóveda',()=>checkV9(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V9,'utf8'))));
test('ninguna partición ensayada supera a la obra entera',()=>{
 for(const total of [2,499,500,501,999,1000,1500,1600,2499,2500,2501,9999,10000,10001,24999,25000,25001,79999,80000,80001,160000,9999999]){
  for(let a=1;a<total;a+=total>160000?137:1){
   const b=total-a;
   assert.ok(reward(a,331)+reward(b,(a+331)%500)<=reward(total,331));
  }
 }
 assert.equal(reward(800)+reward(800,300),reward(1600));
 assert.equal(reward(2500),6000);assert.equal(reward(500)*5,5000);
});
test('acumula sobrantes de obras personalizadas y conserva cada décima al reiniciar',async()=>{
 const {p,writes}=clocked();await p.onload();p.selectProject('Una',799);p.advance(799);await p.onunload();
 const r=clocked(writes.at(-1));await r.p.onload();
 assert.equal(r.p.state.shortWords,299);assert.equal(r.p.units,11000);
 r.p.selectProject('Dos',701);r.p.advance(701);assert.equal(r.p.state.shortWords,0);
 assert.equal(r.p.units,13000);assert.deepEqual(r.p.state.books.map(b=>b.units),[1000,2000]);await r.p.onunload();
});
test('rechaza una meta que descartaría el progreso en curso con traslado desactivado',async()=>{
 const {p}=setup({...restore(),transfer:false,words:180});await p.onload();
 const before=structuredClone(p.state);p.selectProject('Corta',50);assert.deepEqual(p.state,before);
 p.selectProject('Igual',180);assert.equal(p.state.books.length,1);await p.onunload();
});
test('estimación exacta de tiempo activo con regalías y fracción de moneda',()=>{
 assert.equal(activeSeconds(30,0,10000),30);assert.equal(activeSeconds(450,0,10000),450);
 assert.equal(activeSeconds(0,9000000,11000),0);assert.equal(activeSeconds(2,9000000,11000),1);
 assert.equal(activeSeconds(2,8999999,11000),2);
 assert.equal(duration(3661),'1 h 1 min 1 s');assert.equal(duration(450),'7 min 30 s');
});
test('precios de beta y compra única de las piezas del estudio',()=>{
 const s=restore();s.coins=50000;
 for(const [id,cost] of [['hearth',6000],['station',6900],['abbeyRoom',6400]])assert.equal(offer(s,id).cost,cost);
 assert.equal(offer(s,'attic').cost,450);
 for(const [id,total] of [['midway',2980],['fireside',10670],['abbey',13530],['orbit',24360]])assert.equal(lookOffer(s,id).cost,total);
 assert.ok(equip(s,'hearth',6000));assert.equal(lookOffer(s,'fireside').cost,4670);
 assert.ok(applyLook(s,'fireside',4670));assert.equal(net(s),39330);
});
test('carrera simulada a 40 palabras/min, primera compra, mudanza y estudio completo',async()=>{
 const {p,at,writes}=clocked();await p.onload();
 const s=p.state,times=[];
 let n=0;
 for(;n<10000;n++){
  at(n*1500);p.advance(1);
  if(!times.length&&s.coins>=30){assert.ok(equip(s,'cup',30));times.push(n*1.5);}
  if(times.length===1&&s.coins>=450){assert.ok(equip(s,'attic',450));times.push(n*1.5);}
  if(times.length===2&&s.coins>=10670){
   assert.ok(applyLook(s,'fireside',10670));times.push(n*1.5);break;
  }
  if(s.words===s.goal)p.selectProject('Relato '+s.books.length,500);
 }
 assert.equal(times.length,3);assert.equal(times[0],30);assert.equal(times[1],411);
 assert.equal(s.gear.room,'hearth');assert.equal(net(s),Math.floor((n*1500*10000+1000*s.books.reduce((a,b,i)=>a+(n-((i+1)*500-1))*1500,0))/10000000)-11150);
 await p.onunload();const r=clocked(writes.at(-1));await r.p.onload();
 assert.deepEqual(r.p.state,s);assert.equal(r.p.units,p.units);await r.p.onunload();
 console.log('Hitos en segundos activos, 40 ppm',times,'libros',s.books.length,'palabras',n+1);
});

const v10={...v9,version:10};
async function checkV10(raw){
 assert.equal(raw.version,10);
 const {p,files,writes}=setup(raw);await p.onload();
 assert.equal(writes.length,1);
 assert.ok(files.get('plugins/camena/data-v0.9.0.backup.json')===JSON.stringify(raw,null,2));
 const expected={...unified(raw),version:32};
 if(raw.gear.hat!==undefined){
  delete expected.gear.hat;
  expected.gear={...wardrobe().gear,...expected.gear};
  expected.owned=raw.owned.filter(k=>k!=='beret');
  if(raw.owned.includes('beret'))expected.coins+=260;
  const prior=previousShelf[raw.gear.room];
  if(prior&&items.get(prior).price)expected.owned.push(prior);
  if(!expected.owned.includes('walnut'))expected.owned.push(...oldBundleBonus(raw));
 }
 assert.deepEqual(noAwards(oldProgress(p.state)),expected);
 const a=p.state.achievements;
 assert.equal(a.press,raw.books.reduce((n,b)=>n+b.goal,0));
 assert.equal(a.ink,a.press+raw.carry+(raw.legacy||raw.words<raw.goal?raw.words:0));
 assert.equal(a.royalty,p.units-10000);assert.equal(a.partial,raw.removed>0);
 assert.equal(p.state.achievementPopup,false);
 assert.deepEqual(a.unread,earned(a));assert.deepEqual(a.ever,a.unread);
 const r=setup(writes[0]);await r.p.onload();assert.equal(r.writes.length,0);assert.deepEqual(r.p.state.achievements,a);
 await r.p.onunload();await p.onunload();setLanguage('es');
}
test('migración v0.9.0 con libros retirados, reserva y regalías',()=>checkV10(v10));
if(process.env.CAMENA_CHECK_V10)test('migración de partida v0.9.0 en memoria sin escribir en el archivo',()=>checkV10(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V10))));
test('72 emblemas con IDs y títulos únicos, condiciones bilingües y 16 familias',()=>{
 assert.equal(awards.length,72);assert.equal(new Set(awards.map(x=>x.id)).size,72);
 assert.equal(new Set(awards.map(x=>x.f.path)).size,16);
 for(const lang of ['en','es']){
  setLanguage(lang);assert.equal(new Set(awards.map(awardName)).size,72);
  for(const x of awards){assert.ok(awardName(x));assert.ok(!conditionFor(x).includes('#'))}
 }
 setLanguage('es');
});
test('una publicación desbloquea varios logros y transferir no duplica tinta',async()=>{
 const {p}=clocked();await p.onload();p.advance(1700);
 const a=p.state.achievements;assert.equal(a.ink,1700);assert.equal(earned(a).length,6);
 assert.deepEqual(a.unread,earned(a));
 p.selectProject('Dos',500);p.selectProject('Tres',500);p.selectProject('Cuatro',500);
 const b=p.state.achievements;
 assert.equal(b.ink,1700);assert.equal(b.press,1500);assert.equal(b.library,3);assert.equal(b.length,500);
 assert.equal(b.royalty,3000);assert.equal(p.state.words,200);
 assert.equal(new Set(b.unread).size,b.unread.length);assert.equal(a.library,1);await p.onunload();
});
test('publicar obras cortas, borrar y revocar conserva récords alcanzados',async()=>{
 const {p}=clocked();await p.onload();p.selectProject('A',250);p.advance(250);
 p.selectProject('B',250);p.advance(250);
 const a=p.state.achievements;assert.equal(a.library,0);assert.equal(a.press,500);assert.equal(a.length,250);
 await p.removeBook(p.state.books[1],true);
 assert.equal(p.units,10000);assert.equal(p.state.achievements.current,0);
 assert.equal(p.state.achievements.royalty,1000);assert.deepEqual(earned(p.state.achievements),earned(a));await p.onunload();
});
test('sin traslado se acredita escritura válida entre obras pero no pegado',async()=>{
 const {p}=clocked({...restore(),transfer:false,goal:1});await p.onload();
 sendTx(tr('','una dos'));sendTx(tr('','tres cuatro'));sendTx(tr('','cinco seis',0,0,'input.paste'));
 assert.equal(p.state.achievements.ink,4);assert.equal(p.state.carry,0);await p.onunload();
});
test('reinicio, recarga, recolección de equipo propio sin pago ni duplicados',async()=>{
 const {p,writes}=clocked({...restore(),coins:50000});await p.onload();const s=p.state;
 assert.ok(applyLook(s,'fireside',lookOffer(s,'fireside').cost));p.advance(500);
 const before=structuredClone(noAwards(s)),history=[...s.achievements.ever];await p.resetAwards();
 assert.deepEqual(noAwards(s),before);assert.deepEqual(s.achievements.ever,history);assert.deepEqual(earned(s.achievements),[]);
 await p.onunload();const r=clocked(writes.at(-1));await r.p.onload();const next=r.p.state;
 assert.equal(earned(next.achievements).length,0);assert.equal(next.achievements.unread.length,0);
 for(let i=0;i<2;i++){assert.ok(equip(next,'empty',0));assert.ok(equip(next,'hearth',0));}
 assert.equal(metrics(next.achievements).rooms,1);assert.equal(metrics(next.achievements).collection,1);
 assert.equal(next.coins,before.coins);assert.equal(next.achievements.unread.length,3);
 assert.deepEqual(next.achievements.ever,history);r.p.selectProject('Otra',500);r.p.advance(500);
 await r.p.removeBook(next.books[0],true);assert.equal(next.achievements.current,1000);
 assert.equal(next.achievements.priorBooks,0);await r.p.onunload();
});
test('filtros, orden por cercanía y porcentaje global',()=>{
 const a=restore(v10).achievements;const near=awardRows(a,'all','near');
 assert.ok(near.every((x,i)=>!x.done&&(!i||x.ratio<=near[i-1].ratio)));
 assert.equal(awardRows(a,'ink').length,5);assert.equal(awardRows(a,'all','done').length,earned(a).length);
 assert.equal(awardRows(a,'all','todo').length+earned(a).length,72);assert.equal(percentText(12,40),'30 %');
});
test('se pueden completar los 72 logros y recargar sin alterar el total',async()=>{
 const {p}=clocked({...restore(),coins:1000000});await p.onload();const s=p.state;
 for(const [id,item] of items)if(item.price&&item.slot!=='gender')equip(s,id,item.price);
 p.selectProject('Novela',1000000);p.advance(1000000);
 for(let i=0;i<24;i++){p.selectProject('Otra',500);p.advance(500)}
 readership(s,Date.now()+365*86400000);
 assert.equal(earned(s.achievements).length,72);assert.equal(restore(s).achievements.ever.length,72);
 assert.equal(awardRows(s.achievements,'all','near').length,0);await p.onunload();
});
test('estado de logros dañado detiene apertura sin sobrescribir',async()=>{
 const s=restore(v10);
 for(const patch of [{ink:-1},{ever:['fake']},{pieces:['missing']},{unread:['ink-1','ink-1']},{priorBooks:99999},{current:3}]){
  const {p,writes}=setup({...s,achievements:{...s.achievements,...patch}});await p.onload();await p.onunload();assert.equal(writes.length,0);
 }
});

const v11={...v10,version:11,achievementPopup:true,achievements:startRun(v10)};
async function checkV11(raw){
 assert.equal(raw.version,11);
 const {p,writes,files}=setup(raw);
 await p.onload();
 assert.equal(writes.length,1);assert.equal(p.state.version,32);
 assert.ok(files.get('plugins/camena/data-v0.9.1.backup.json')===JSON.stringify(raw,null,2),'copia exacta previa');
 const total=raw.achievements.ever.reduce((sum,id)=>sum+awardPrices.get(id),0);
 assert.ok(require('node:util').isDeepStrictEqual(p.state,{...unified(raw),version:32,record:legacyRecord(raw),history:emptyHistory(),coins:raw.coins+total}),'solo formato y premios modificados');
 assert.equal(standing(p.state).paid,total);
 assert.equal(p.units,10000+raw.retiredUnits+raw.books.reduce((n,b)=>n+b.units,0));
 await p.persist();await p.onunload();
 const r=setup(writes.at(-1));await r.p.onload();assert.equal(r.writes.length,0);
 assert.ok(require('node:util').isDeepStrictEqual(r.p.state,p.state),'sin pagos repetidos al recargar');
 await r.p.onunload();setLanguage('es');
}
test('v0.9.1 migra premios una vez, sin recalcular regalías ni cambiar ajustes',()=>checkV11(v11));
if(process.env.CAMENA_CHECK_V11)test('guardado real v0.9.1, migración en memoria y comparación completa',()=>checkV11(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V11))));
test('doce títulos · ambos requisitos, ambos idiomas y géneros',()=>{
 const s=restore(),ids=awards.map(x=>x.id);
 const goals=[[0,0],[2,500],[5,2500],[8,5000],[12,10000],[16,25000],[20,50000],[25,100000],[30,200000],[35,350000],[40,500000],[45,1000000]];
 for(const lang of ['es','en'])for(const gender of ['F','M']){
  setLanguage(lang);s.gear.gender=gender;
  goals.forEach(([n,w],i)=>{
   s.achievements.ever=ids.slice(0,n);s.record.words=w;
   assert.equal(standing(s).index,i);assert.equal(standing(s).title,rankName(i,gender));
   if(i){s.record.words=w-1;assert.equal(standing(s).index,i-1);
    s.record.words=w;s.achievements.ever=ids.slice(0,n-1);assert.equal(standing(s).index,i-1);}
  });
 }
 setLanguage('es');
});
test('premios por categoría con máximo de 7500 y énfasis en escritura',()=>{
 assert.equal(prizeTotal(awards.map(a=>a.id)),92095);assert.equal(Math.max(...awardPrices.values()),7500);
 for(const x of awards.slice(0,25))assert.ok(awardPrices.get(x.id)>=[50,150,400,1000,3000][x.index]);
});
test('protege el título aunque se haya reiniciado el recorrido en la v0.9.2',async()=>{
 const a={...restore().achievements,ever:awards.slice(0,25).map(x=>x.id),restarted:true};
 const {p}=setup({...v11,version:12,language:'es',achievements:a});await p.onload();
 assert.equal(standing(p.state).title,'Escritora legendaria');assert.equal(earned(p.state.achievements).length,0);
 assert.equal(p.state.coins,v11.coins+30500-5*(10+25+50+100+200));await p.onunload();
});
test('publicación simultánea, reinicio, género, borrado y repetición sin segundo pago',async()=>{
 const {p,writes}=clocked({...restore(),coins:1000});await p.onload();p.advance(500);
 assert.equal(p.state.coins,1250);assert.equal(p.units,11000);assert.equal(standing(p.state).count,5);
 await p.resetAwards();await p.removeBook(p.state.books[0],true);assert.equal(p.units,10000);
 assert.ok(equip(p.state,'M',500));p.selectProject('Otra',500);p.advance(500);
 assert.equal(p.state.coins,750);assert.equal(standing(p.state).count,5);
 await p.onunload();const r=clocked(writes.at(-1));await r.p.onload();
 assert.equal(r.p.state.coins,750);assert.equal(r.p.units,11000);assert.equal(r.p.state.gear.gender,'M');
 await r.p.onunload();
});
test('premios y desbloqueo en una captura coherente incluso si falla y se reintenta',async()=>{
 const {p,writes}=clocked();await p.onload();const save=p.saveData;p.saveData=async()=>{throw Error('espacio')};
 p.advance(100);await p.queue;assert.ok(p.failed);assert.equal(p.state.coins,50);assert.equal(p.units,10000);
 p.saveData=save;await p.persist();p.advance(400);await p.onunload();
 assert.equal(writes[0].coins,50);assert.deepEqual(writes[0].achievements.ever,['ink-1']);
 assert.equal(writes.at(-1).coins,250);assert.equal(writes.at(-1).achievements.ever.length,5);
});
test('rechaza una migración cuando el respaldo no se verifica y evita doble pago',async()=>{
 const {p,writes}=setup(v11);p.app.vault.adapter.write=async()=>{};await p.onload();await p.onunload();
 assert.equal(writes.length,0);assert.ok(p.closed);
 await checkV11(v11);
});

async function checkV12(raw){
 assert.equal(raw.version,12);
 const {p,writes,files}=setup(raw);await p.onload();
 const diff=raw.achievements.ever.reduce((sum,id)=>sum+awardPrices.get(id)-[0,10,25,50,100,200][Number(id.split('-')[1])],0);
 assert.equal(writes.length,1);
 assert.ok(files.get('plugins/camena/data-v0.9.2.backup.json')===JSON.stringify(raw,null,2));
 assert.ok(require('node:util').isDeepStrictEqual(p.state,{...unified(raw),version:32,record:legacyRecord(raw),coins:raw.coins+diff,history:emptyHistory()}));
 await p.onunload();const next=setup(writes[0]);await next.p.onload();
 assert.equal(next.writes.length,0);assert.equal(next.p.state.coins,raw.coins+diff);
 await next.p.onunload();setLanguage('es');
}
test('v0.9.2 paga solo la diferencia de los cinco niveles, aun después de reiniciar',()=>checkV12({...v11,version:12,achievements:{...v11.achievements,ever:awards.slice(0,40).map(a=>a.id)}}));
if(process.env.CAMENA_CHECK_V12)test('v0.9.2 real en memoria, todos los campos y el saldo',()=>checkV12(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V12))));
const hour=(y,m,d,i)=>civil(new Date(y,m-1,d,i));
test('fin de año, medianoche, bisiesto, sumas equivalentes y rachas',()=>{
 const start=hour(2023,12,31,23),now=hour(2024,3,1,12);
 const s={history:toggleHistory(emptyHistory(),start)};
 for(const [t,n] of [[start,1],[start+1,2],[hour(2024,2,28,21),4],[hour(2024,2,29,0),8],[hour(2024,2,29,22),16]])recordHistory(s,n,t);
 const h=readHistory(s.history),d=dayOf(now);
 for(const [mode,total] of [[0,24],[1,28],[2,30]]){
  const a=report(h,now,d-1,mode);
  assert.equal(a.total,total);assert.equal(a.streak,2);assert.equal(a.record,2);
  for(const list of [a.hours,a.week,a.parts,a.rows.map(r=>r.value),a.calendar.map(r=>r.value)])assert.equal(list.reduce((n,x)=>n+x,0),total);
  assert.equal(a.best.value,24);
 }
 assert.equal(report(h,now,d-1,1).rows.length,29);
 assert.equal(report(h,now+24,d,0).streak,0);
 assert.equal(report(h,now,dayOf(start),2).total,1);
 assert.equal(periodStart(d,1,-1),d-29);
});
test('sin registro, cero medido, hora futura y pausa',()=>{
 const t=hour(2026,1,1,5),d=dayOf(t);
 let h=emptyHistory();assert.equal(report(h,t,d,0).known,false);
 for(const x of [t,t+1,t+5])h=toggleHistory(h,x);
 const r=report(h,t+5,d,0);
 assert.deepEqual(r.rows.slice(4,12).map(x=>x.value),[null,0,0,null,null,null,0,null]);
 assert.deepEqual(readHistory(h),h);
});
test('cambio de zona horaria hacia atrás conserva las horas anteriores',()=>{
 const t=hour(2026,1,1,12),s={history:toggleHistory(emptyHistory(),t)};
 recordHistory(s,7,t);recordHistory(s,8,t-4);s.history=toggleHistory(s.history,t-4);
 assert.deepEqual(readHistory(s.history).hours,{[t]:7,[t-4]:8});
});
test('entre obras, sin traslado y sin duplicación de excedentes',async()=>{
 for(const transfer of [true,false]){
  const {p}=clocked({...restore(),transfer,goal:2});await p.onload();
  const s=p.state;s.history=toggleHistory(s.history,civil(new Date()));
  p.advance(5);p.advance(6);assert.equal(s.carry,transfer?9:0);
  p.selectProject('Nueva',100);assert.equal(s.words,transfer?9:0);
  assert.equal(Object.values(s.history.hours).reduce((a,b)=>a+b,0),11);
  await p.resetAwards();assert.equal(Object.values(s.history.hours).reduce((a,b)=>a+b,0),11);
  await p.onunload();
 }
});
test('historial opcional, persistencia, aislamiento de capturas y borrado de recuperación',async()=>{
 const {p,files,writes}=clocked();await p.onload();p.advance(4);
 assert.deepEqual(p.state.history,emptyHistory());
 p.state.history=toggleHistory(p.state.history,civil(new Date()));
 p.advance(2);const pending=p.persist();p.advance(5);await pending;
 assert.deepEqual(Object.values(writes.at(-1).history.hours),[2]);
 await p.persist();assert.equal(Object.values(writes.at(-1).history.hours).reduce((a,b)=>a+b,0),7);
 const prior={...p.state,history:emptyHistory()};p.state.history=emptyHistory();await p.persist(true);
 for(const path of [mainPath,recoveryPath])assert.deepEqual(JSON.parse(files.get(path)),prior);
 await p.onunload();
});
test('rechaza historiales inválidos y descarta campos ajenos al esquema',()=>{
 for(const patch of [{enabled:true},{hours:{4:1}},{spans:[[1,4],[3,5]]},{spans:[[1,5]],hours:{2:-5}},{spans:[[3,null]]},{spans:[[0,4]],hours:{ruta:42}}])assert.throws(()=>readHistory({...emptyHistory(),...patch}));
 assert.deepEqual(readHistory({...emptyHistory(),text:'descartar'}),emptyHistory());
});

async function checkV13(raw){
 assert.equal(raw.version,13);
 const {p,writes,files}=setup(raw);await p.onload();
 assert.equal(writes.length,1);
 assert.ok(files.get('plugins/camena/data-v0.9.3.backup.json')===JSON.stringify(raw,null,2));
 const expected=withMilestones(afterRetirement({...raw,version:32,gear:{...raw.gear,bookcase:'autoCase',wall:'bareWall',sill:'bareSill',floor:'bareFloor'}}));expected.record=legacyRecord(raw);
 assert.ok(require('node:util').isDeepStrictEqual(p.state,expected),'se agregan únicamente el formato y los tres anclajes');
 assert.ok(require('node:util').isDeepStrictEqual(JSON.parse(files.get(recoveryPath)),expected));
 await p.onunload();const next=setup(writes[0]);await next.p.onload();assert.equal(next.writes.length,0);
 assert.ok(require('node:util').isDeepStrictEqual(next.p.state,expected));await next.p.onunload();setLanguage('es');
}
const from93=()=>{const s=legacy(restore(v11));s.version=13;for(const key of ['wall','sill','floor'])delete s.gear[key];return s;};
test('migración desde v0.9.3 con historial y premios ya pagados',()=>{
 const s=from93();s.history=toggleHistory(s.history,400000);recordHistory(s,55,400004);return checkV13(s);
});
if(process.env.CAMENA_CHECK_V13)test('comparación completa en memoria de la partida v0.9.3',()=>checkV13(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V13))));
test('respaldo de v0.9.3 fallido no reemplaza el guardado',async()=>{
 const {p,writes}=setup(from93());p.app.vault.adapter.write=async()=>{};await p.onload();assert.ok(p.closed);assert.equal(writes.length,0);
});
test('zonas independientes, accesorios antiguos y desactivación gratis',()=>{
 let s={...restore(),coins:25000};
 for(const id of ['cup','cat','ivy','map','projector','fern'])assert.ok(equip(s,id,items.get(id).price));
 const old=s.coins;s=restore(JSON.parse(JSON.stringify(s)));
 for(const key of ['cup','cat','ivy','map','projector','fern'])assert.equal(s.gear[items.get(key).slot],key);
 for(const key of ['bareFloor','bareSill','bareWall','map','projector','fern'])assert.ok(equip(s,key,0));
 assert.equal(old,s.coins);assert.equal(s.gear.decor,'cup');
 for(const slot of ['floor','wall','sill'])assert.throws(()=>restore({...s,gear:{...s.gear,[slot]:'cup'}}));
});
test('todas las habitaciones, escritorios y herramientas con estantes llenos',()=>{
 const books=Array.from({length:17},(_,seed)=>({seed,title:'PRIVADO'}));
 const gear=restore().gear;
 assert.deepEqual([catalog.room.length,catalog.desk.length,catalog.tool.length,Object.keys(looks).length],[13,12,13,11]);
 let n=0;
 for(const [room] of catalog.room)for(const [desk] of catalog.desk)for(const [tool] of catalog.tool){
  const svg=artwork({...gear,room,desk,tool,decor:'crystal',wall:'vials',sill:'prism',floor:'basket',pet:'cat'},books);
  assert.equal((svg.match(/cmn-spine/g)||[]).length,12);assert.doesNotMatch(svg,/NaN|undefined|<script|PRIVADO|<image|href=/);
  const mode=['laptop','eink','portable','typewriter'].includes(tool)?'keys':['tablet','hologram'].includes(tool)?'stylus':tool==='spell'?'spell':'pen';
  assert.ok(svg.includes('cmn-mode-'+mode));
  if(['keys','spell'].includes(mode))assert.ok(!svg.includes('#e3ba78'));
  n++;
 }
 assert.equal(n,2028);
});
test('cada conjunto tiene una sola pieza visible por categoría y traducción',()=>{
 const s=restore();
 for(const id in looks){
  const o=lookOffer(s,id),slots=o.parts.map(k=>items.get(k).slot);
  assert.ok(english[o.item.label]);assert.equal(new Set(slots).size,slots.length);
  for(const key of ['bookcase','tool','room','desk'])assert.ok(slots.includes(key));
  assert.equal(o.cost,o.missing.reduce((n,k)=>n+items.get(k).price,0));
 }
});

function fixture94(){
 const s=legacy(restore(v11));s.version=14;delete s.gear.bookcase;
 s.history=toggleHistory(s.history,400001);recordHistory(s,14,400001);
 return s;
}
async function checkV14(raw){
 assert.equal(raw.version,14);
 const {p,writes,files}=setup(raw);await p.onload();
 const expected=grantExpected(withMilestones(afterRetirement({...raw,version:32,gear:{...raw.gear,bookcase:'autoCase'}})));expected.record=legacyRecord(raw);
 assert.equal(writes.length,1);
 assert.ok(files.get('plugins/camena/data-v0.9.4.backup.json')===JSON.stringify(raw,null,2));
 for(const data of [p.state,writes[0],JSON.parse(files.get(recoveryPath))])assert.ok(require('node:util').isDeepStrictEqual(data,expected));
 await p.onunload();const other=setup(writes[0]);await other.p.onload();assert.equal(other.writes.length,0);await other.p.onunload();setLanguage('es');
}
test('v0.9.4 mantiene todo el progreso y registra el estilo automático',()=>checkV14(fixture94()));
if(process.env.CAMENA_CHECK_V14)test('partida v0.9.4 real, comparación íntegra en memoria',()=>checkV14(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V14))));
test('no escribe al fallar el respaldo de v0.9.4',async()=>{
 const {p,writes}=setup(fixture94());p.app.vault.adapter.write=async()=>{};await p.onload();assert.ok(p.closed);assert.equal(writes.length,0);
});
test('bibliotecas de compra individual, conservación y modo automático',()=>{
 const s=restore();s.coins=30000;
 assert.deepEqual(availableShelves(s).map(r=>r[0]),['autoCase','shelves']);
 for(const [id,,price] of catalog.bookcase.slice(2)){
  const room=Object.keys(roomShelf).find(r=>roomShelf[r]===id);
  const auto={...s.gear,room,bookcase:'autoCase'};
  assert.equal(finish(displayGear(s,auto)),'shelves');
  const old=structuredClone(s);assert.ok(!equip(s,id,0));assert.deepEqual(s,old);
  assert.ok(equip(s,id,price));assert.equal(net(s),net(old)-price);
  assert.equal(finish(displayGear(s,auto)),id);
  assert.ok(availableShelves(s).some(r=>r[0]===id));assert.deepEqual(restore(s),s);
  for(const key in looks){const g=lookOffer(s,key).gear;assert.equal(g.bookcase,roomShelf[g.room]);}
  assert.ok(equip(s,'autoCase',0));assert.ok(equip(s,id,0));assert.equal(net(s),net(old)-price);
 }
 assert.equal(availableShelves(s).length,12);
 assert.throws(()=>restore({...s,gear:{...s.gear,bookcase:'cup'}}));
});
test('estantes con cinco fondos de pared y cuatro plantas en los once estilos',()=>{
 const gear=restore().gear,books=Array.from({length:15},(_,i)=>({seed:i,title:'NO_FILTRAR'}));
 for(const [bookcase] of catalog.bookcase.slice(1))for(const [wall] of catalog.wall)for(const [plant] of catalog.plant){
  const svg=artwork({...gear,bookcase,wall,plant,room:'alchemy',chair:'velvet',hair:'pony'},books);
  assert.equal((svg.match(/cmn-spine/g)||[]).length,12);
  assert.ok(svg.includes('data-shelf="'+bookcase+'"'));assert.doesNotMatch(svg,/NO_FILTRAR|undefined|NaN/);
  assert.equal(svg.includes('cmn-mount'),wall!=='bareWall');
  const boxes=[...svg.matchAll(/class="cmn-spine"><rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)];
  assert.equal(boxes.length,12);
  for(const m of boxes){
   const [x,y,w,h]=m.slice(1).map(Number);
   assert.ok(x>=16&&x+w<66&&y>32&&y+h<=91);
  }
 }
});

async function checkV15(raw){
 assert.equal(raw.version,15);
 const {p,writes,files}=setup(raw);await p.onload();
 const expected=grantExpected(withMilestones(afterRetirement({...raw,version:32})));expected.record=legacyRecord(raw);
 assert.equal(writes.length,1);assert.equal(files.get('plugins/camena/data-v0.9.4.1.backup.json'),JSON.stringify(raw,null,2));
 assert.deepEqual(p.state,expected);assert.deepEqual(JSON.parse(files.get(recoveryPath)),expected);
 await p.onunload();const next=setup(writes[0]);await next.p.onload();assert.equal(next.writes.length,0);assert.deepEqual(next.p.state,expected);await next.p.onunload();setLanguage('es');
}
test('v0.9.4.1 migra sin alterar preferencias, equipo, saldo ni historial',()=>checkV15({...legacy(restore(fixture94())),version:15}));
if(process.env.CAMENA_CHECK_V15)test('v0.9.4.1 de Obsidian en memoria',()=>checkV15(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V15))));
test('un respaldo fallido de v0.9.4.1 impide escribir',async()=>{
 const {p,writes}=setup({...legacy(restore()),version:15});p.app.vault.adapter.write=async()=>{};await p.onload();assert.ok(p.closed);assert.equal(writes.length,0);
});
test('46 diseños con capas delanteras y traseras distintas',()=>{
 const fronts=new Set(),backs=new Set(),s=restore();
 for(const gender of ['F','M']){
  const slot='hair';assert.equal(catalog[slot].length,64);
  for(const [id] of catalog[slot].filter(([id])=>!['bun','bob','pony','long','waves','braids','messy','victoria','neon','short','ruffle','bald','part','mane','samurai','curls','lord','crest'].includes(id))){
   const h=headArt({...s.gear,gender,[slot]:id});
   const layer=k=>h.match(new RegExp('<g class="cmn-hair-'+k+'">([\\s\\S]*?)</g>'))[1];
   assert.ok(layer('back').length>30&&layer('front').length>30);
   fronts.add(layer('front'));backs.add(layer('back'));
  }
 }
 assert.equal( fronts.size,46);assert.equal(backs.size,46);
});
test('384 combinaciones de pelo y anteojos conservan la misma cabeza en el panel y el retrato',()=>{
 const s=restore();let count=0;
 for(const gender of ['F','M'])for(const [id] of catalog.hair)for(const [eyes] of catalog.eyes){
  const g={...s.gear,gender,hair:id,eyes};
  const h=headArt(g),a=artwork(g);
  const {rear,faceLayer}=headArt(g,true);
  assert.ok(a.includes(faceLayer)&&a.includes(rear)&&portrait(g).includes(h));
  assert.equal(h,faceLayer.replace('<g class="cmn-head">','<g class="cmn-head">'+rear));assert.equal((a.match(/class="cmn-head"/g)||[]).length,1);
  assert.ok(!h.includes('cmn-headwear'));
  assert.equal(h.includes('class="cmn-eyewear"></g>'),eyes==='none');
  assert.doesNotMatch(h,/NaN|undefined|<script|href=/);count++;
 }
 assert.equal(count,384);
});
test('un solo catálogo, sin recompras ni cambios de silueta',()=>{
 for(const gender of ['F','M'])for(const [id,,price] of catalog.hair){
  const s={...restore(),coins:60000};s.gear.gender=gender;
  if(!offer(s,id).equipped)assert.ok(equip(s,id,price));
  const h=headArt(s.gear);assert.ok(equip(s,gender==='F'?'M':'F',500));
  const r=restore(structuredClone(s));assert.equal(r.gear.hair,id);assert.equal(headArt(r.gear),h);
  assert.ok(equip(r,id==='bun'?'short':'bun',0));assert.ok(equip(r,id,0));assert.equal(net(r),59500-price);
 }
});
test('nombres adaptados y únicos en ambos idiomas',()=>{
 for(const lang of ['es','en'])for(const gender of ['F','M']){
  setLanguage(lang);const name=id=>productName(items.get(id),{gender});
  assert.equal(new Set(catalog.hair.map(([id])=>name(id))).size,64);
  assert.equal(name('scholar'),lang==='en'?'Scholar':gender==='F'?'Erudita':'Erudito');
  assert.equal(name('lotus'),lang==='en'?(gender==='F'?'Lotus princess':'Lotus prince'):(gender==='F'?'Princesa de loto':'Príncipe de loto'));
 }
 setLanguage('es');
});
test('v0.9.5.1 conserva el corte activo y ambas compras con respaldo',async()=>{
 for(const gender of ['F','M']){
 const raw=legacy(restore());raw.version=17;Object.assign(raw.gear,{gender,hairF:'painter',hairM:'beanie',dye:'mintHair'});
 raw.owned=['painter','beanie','mintHair'];
 const {p,writes,files}=setup(raw);await p.onload();
 assert.deepEqual(p.state,{...unified(raw),version:32});assert.equal(writes.length,1);
 assert.equal(files.get('plugins/camena/data-v0.9.5.1.backup.json'),JSON.stringify(raw,null,2));
 assert.ok(equip(p.state,gender==='F'?'beanie':'painter',0));await p.onunload();
 }
});

async function checkV16(raw){
 const {p,files,writes}=setup(raw);await p.onload();
 const expected=grantExpected(withMilestones(afterRetirement({...raw,version:32})));expected.record=legacyRecord(raw);
 assert.equal(writes.length,1);assert.deepEqual(p.state,expected);
 assert.equal(files.get('plugins/camena/data-v0.9.5.backup.json'),JSON.stringify(raw,null,2));
 assert.deepEqual(JSON.parse(files.get(recoveryPath)),expected);
 assert.deepEqual(earned(p.state.achievements),earned(raw.achievements));
 await p.onunload();const next=setup(writes[0]);await next.p.onload();
 assert.equal(next.writes.length,0);assert.deepEqual(next.p.state,expected);
 await next.p.resetAwards();assert.equal(next.p.state.coins,expected.coins);
 assert.deepEqual(next.p.state.achievements.ever,expected.achievements.ever);
 assert.deepEqual(next.p.state.achievements.pieces,[]);await next.p.onunload();setLanguage('es');
}
if(process.env.CAMENA_CHECK_V16)test('migración v0.9.5 con boina y compras en Obsidian',()=>checkV16(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V16))));
test('reembolso único de la boina, equipada o guardada, sin afectar el reinicio de logros',async()=>{
 for(const owned of [false,true])for(const reset of [false,true])for(const equipped of [false,true]){
  if(equipped&&!owned)continue;
  const s=legacy(restore());s.version=16;s.gear.hat=equipped?'beret':'noHat';delete s.gear.dye;
  if(owned)s.owned.push('beret');s.achievements=startRun(s);
  if(reset){s.achievements.pieces=[];s.achievements.restarted=true;s.achievements.unread=[];}
  await checkV16(s);
 }
});
test('dos cortes con gorro integrado sin accesorio a la venta',()=>{
 const s=restore();assert.equal(offer(s,'beret'),null);assert.equal(catalog.hat,undefined);assert.ok(!Object.hasOwn(s.gear,'hat'));
 assert.equal(lookOffer(s,'deadline').cost,7120);assert.equal(lookOffer(s,'fireside').cost,10670);
 for(const [gender,key] of [['F','painter'],['M','beanie']]){
  const ornament=dye=>headArt({...s.gear,gender,hair:key,dye}).match(/class="cmn-ornament">([\s\S]*?)<\/g>/)[1];
  assert.ok(ornament('naturalHair').length>50);assert.equal(ornament('naturalHair'),ornament('roseHair'));
 }
});
test('tintes válidos en 63 cortes, con las tres opciones de anteojos',()=>{
 const s=restore();let count=0;
 for(const gender of ['F','M'])for(const [id] of catalog.hair)for(const [eyes] of catalog.eyes){
  const seen=new Set();
  for(const [dye] of catalog.dye){
   const g={...s.gear,gender,hair:id,dye,eyes};
   const h=headArt(g);assert.ok(portrait(g).includes(h));assert.doesNotMatch(h,/NaN|undefined|<script|href=/);if(dye!=='naturalHair')seen.add(h);count++;
  }
  assert.equal(seen.size,id==='bald'?1:16,id);
 }
 assert.equal(count,6528);
});
test('un tinte comprado se reutiliza entre cortes y géneros',()=>{
 const s=restore();s.coins=10000;
 assert.ok(equip(s,'elfWeave',2950));assert.ok(equip(s,'mintHair',350));assert.ok(equip(s,'M',500));
 assert.equal(s.gear.dye,'mintHair');assert.ok(equip(s,'beanie',850));assert.ok(equip(s,'naturalHair',0));assert.ok(equip(s,'mintHair',0));
 assert.equal(net(s),5350);assert.deepEqual(restore(s),s);
 assert.throws(()=>restore({...s,gear:{...s.gear,dye:'pinkHair'}}));
});

test('el rostro separa la nuca de los mechones en todos los cortes con cabello',()=>{
 const g=restore().gear;
 for(const [hair] of catalog.hair){
  if(hair==='bald')continue;
  const svg=headArt({...g,hair});
  assert.match(svg,/class="cmn-hair-back"><[^/].*<\/g><path d="M113 41.*class="cmn-hair-front"><[^/].*cmn-ornament.*cmn-eyewear/,hair);
  assert.doesNotMatch(svg,/M121 64Q96 25 134 18/,hair);
 }
});
test('los ocho cortes nuevos conservan el equipo, el precio y la compra al recargar',()=>{
 for(const [hair,cost] of Object.entries({crop:350,fade:450,curtains:550,mullet:700,lob:750,shag:900,wolf:1400,butterfly:1650})){
 const s=restore();s.coins=5000;const before=structuredClone(s.gear);
 assert.ok(equip(s,hair,cost));const r=restore(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(r.gear,{...before,hair});assert.equal(net(r),5000-cost);
 assert.ok(equip(r,'bun',0));assert.ok(equip(r,hair,0));assert.equal(net(r),5000-cost);
 }
});
async function check18(raw){
 const {p,writes,files}=setup(raw);await p.onload();
 const expected=withMilestones(raw);expected.version=32;expected.record=legacyRecord(raw);
 const visible=raw.gear.bookcase==='autoCase'?previousShelf[raw.gear.room]:raw.gear.bookcase;
 if(visible!=='shelves')expected.owned.push(visible);expected.owned.push(...oldBundleBonus(expected));grantExpected(expected);
 assert.equal(raw.version,18);assert.ok(require('node:util').isDeepStrictEqual(p.state,expected),'solo formato y estilo heredado');
 assert.equal(files.get('plugins/camena/data-v0.9.6.backup.json'),JSON.stringify(raw,null,2));
 assert.equal(writes.length,1);assert.deepEqual(restore(p.state),p.state);await p.onunload();
}
if(process.env.CAMENA_CHECK_V18)test('partida de formato 18 en memoria',()=>check18(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V18))));
test('respaldo y entrega de la biblioteca visible sin cambiar saldo ni historial',async()=>{
 for(const [room,id] of Object.entries(previousShelf))for(const bookcase of ['autoCase',id]){
 const s=restore();s.version=18;s.gear.room=room;s.gear.bookcase=bookcase;if(room!=='empty')s.owned.push(room);
 await check18(s);
 }
 const raw={...restore(),version:18};const {p,writes}=setup(raw);p.app.vault.adapter.write=async()=>{};await p.onload();assert.ok(p.closed);assert.equal(writes.length,0);
});
test('preferencias de movimiento independientes y persistentes',()=>{
 for(let i=0;i<32;i++){
 const keys=['actor','hair','fabric','pets','room'],pausedEffects=keys.filter((k,n)=>i&(1<<n));
 for(const motion of [false,true]){
 const saved=restore({...restore(),motion,pausedEffects}),states=new Map();
 motionClasses({classList:{toggle:(k,v)=>states.set(k,v)}},saved);
 assert.equal(states.get('cmn-still'),!motion);
 for(const key of keys)assert.equal(states.get('cmn-freeze-'+key),pausedEffects.includes(key));
 assert.deepEqual(restore(saved),saved);
 }}
 for(const pausedEffects of [['bad'],['hair','hair'],null])assert.throws(()=>restore({...restore(),pausedEffects}));
});
test('las ocho variantes conservan sus efectos al teñirlas y su compra tras recargar',()=>{
 for(const [hair,cost] of Object.entries({moonWolf:4500,solarLob:3900,firefly:4900,icePixie:3200,signalWolf:5700,matrixLob:4750,plasmaMullet:4200,rubyBob:3650})){
  const s=restore();s.coins=8000;
  const before=structuredClone(s.gear);
  assert.ok(equip(s,hair,cost));
  const r=restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(r.gear,{...before,hair});assert.equal(net(r),8000-cost);
  const ornament=dye=>headArt({...r.gear,dye}).match(/class="cmn-ornament">([\s\S]*?)<\/g>/)[1];
  assert.ok(ornament('naturalHair').length>60);assert.equal(ornament('mintHair'),ornament('naturalHair'));
  assert.ok(equip(r,'bun',0));assert.ok(equip(r,hair,0));assert.equal(net(r),8000-cost);
 }
});
test('transparencia limitada al relleno de las proyecciones',()=>{
 for(const hair of ['neon','crest','icePixie','matrixLob','signalWolf','plasmaMullet','rubyBob']){
  const h=headArt({...restore().gear,hair});
  assert.match(h,/fill-opacity="0\.[1-9]/);
  assert.doesNotMatch(h,/<g [^>]*opacity=/);
 }
});
test('vestuario compartido, 21 miniaturas distintas y prendas ordenadas por precio',()=>{
 const s=restore(),thumbs=new Set();let price=0;
 assert.equal(catalog.outfit.length,21);
 for(const [outfit,label,cost] of catalog.outfit){
  assert.ok(english[label]);assert.ok(cost>=price);price=cost;
  const g={...s.gear,outfit},svg=outfitThumb(g);thumbs.add(svg);
  assert.equal(svg,outfitThumb({...g,hair:'lob',gender:'M'}));
  assert.doesNotMatch(svg,/undefined|NaN|<script|href=/);
  for(const k of ['back','torso','front','pin','sleeve'])assert.ok(svg.includes(outfitArt(outfit)[k]));
 }
 assert.equal(thumbs.size,21);
});
test('vestuario por capas con 64 peinados y todas las herramientas',()=>{
 const g=restore().gear;
 for(const [outfit] of catalog.outfit){
  for(const [hair] of catalog.hair){
   const gear={...g,hair,outfit},svg=artwork(gear);
   const {rear,faceLayer}=headArt(gear,true);
   assert.ok(svg.includes(faceLayer)&&svg.includes(rear));
   if(rear)assert.ok(svg.indexOf(rear)<svg.indexOf('M135 69Q116')&&svg.indexOf('M135 69Q116')<svg.indexOf(faceLayer));assert.doesNotMatch(svg,/NaN|undefined/);
  }
  for(const [tool] of catalog.tool){
   const svg=artwork({...g,outfit,tool}),dress=outfitArt(outfit,svg.match(/cmn-mode-(\w+)/)[1]);
   const places=[dress.back,'M135 69Q116',dress.torso,dress.front,'class="cmn-head"',dress.pin,'class="cmn-arm"',dress.sleeve,'class="cmn-cheer"',dress.raised].filter(Boolean).map(k=>svg.indexOf(k));
   assert.ok(places.every((n,i)=>n>=0&&(!i||n>places[i-1])),outfit+' '+tool);
  }
 }
});
test('actualización desde v0.9.5.4 sin conversión ni pérdida de ropa, compra y recarga',async()=>{
 for(const [id,,price] of catalog.outfit){
  const s=restore();s.coins=30000;
  for(const old of ['scarf','jumper','cape','suit'])assert.ok(equip(s,old,offer(s,old).cost));
  const raw=structuredClone(s),{p,writes}=setup(raw);await p.onload();
  assert.deepEqual(p.state,s);assert.equal(writes.length,0);
  if(!offer(p.state,id).equipped)assert.ok(equip(p.state,id,offer(p.state,id).cost));
  const reloaded=restore(structuredClone(p.state));assert.equal(reloaded.gear.outfit,id);
  assert.equal(net(reloaded),net(s)-(s.owned.includes(id)?0:price));
  assert.equal(offer(reloaded,'cape').cost,0);assert.equal(offer(reloaded,id).cost,0);
  await p.onunload();
 }
});
test('los efectos de estudio se anclan a la pieza correcta y no cambian la partida',()=>{
 const s=restore(),before=structuredClone(s);
 for(const [slot,id,cls] of [
 ['pet','owl','pupils'],['pet','cat','tail'],['pet','bot','beacon'],['room','hearth','fire'],['room','rain','drizzle'],
 ['room','river','boat'],['room','alchemy','nightstar'],['desk','holoDesk','scan'],['light','candles','flame'],
 ['decor','cup','steam'],['hair','moonWolf','glint'],['hair','matrixLob','prism'],['hair','signalWolf','radio']]){
  const html=artwork({...s.gear,[slot]:id});
  assert.ok(html.includes('class="cmn-'+cls+'"'),id);
  assert.ok(!artwork(s.gear).includes('class="cmn-'+cls+'"'),id);
 }
 for(const outfit of ['starMantle','aurora','pulse','emberCoat'])assert.ok(artwork({...s.gear,outfit}).includes('data-cloth="'+outfit+'"'));
 assert.deepEqual(s,before);
});
test('la habitación sola no incluye biblioteca, cada estudio completo sí',()=>{
 for(const key of Object.keys(looks)){
  const s=restore();s.coins=100000;
  const full=lookOffer(s,key),{room,bookcase}=full.gear;
  assert.equal(bookcase,roomShelf[room]);assert.equal(full.parts.filter(id=>items.get(id).slot==='bookcase').length,1);
  assert.ok(equip(s,room,offer(s,room).cost));assert.equal(availableShelves(s).length,2);
  const o=lookOffer(s,key);assert.ok(applyLook(s,key,o.cost));assert.equal(net(s),100000-full.cost);
  assert.equal(finish(s.gear),bookcase);assert.equal(offer(s,bookcase).cost,0);
  assert.equal(lookOffer(restore(s),key).cost,0);
  const prev=restore();prev.coins=100000;const price=offer(prev,bookcase).cost;
  assert.ok(equip(prev,bookcase,price));assert.equal(lookOffer(prev,key).cost,full.cost-price);
 }
});
test('v0.9.7 concede una vez las bibliotecas pendientes de estudios completos y verifica respaldo',async()=>{
 const raw=restore();raw.version=19;
 for(const id of ['fireside','nile','zenith']){
  for(const key of previousLooks[id].slice(1))if(items.get(key).price&&!raw.owned.includes(key))raw.owned.push(key);
 }
 const {p,writes,files}=setup(raw);await p.onload();
 const expected=grantExpected({...raw,version:32,owned:[...raw.owned,'archive','stellar','walnut']});expected.record=legacyRecord(raw);
 assert.deepEqual([...p.state.owned].sort(),[...expected.owned].sort());expected.owned=p.state.owned;assert.deepEqual(p.state,expected);assert.deepEqual(restore(p.state),expected);
 assert.equal(writes.length,1);assert.equal(files.get('plugins/camena/data-v0.9.7.backup.json'),JSON.stringify(raw,null,2));await p.onunload();
 const bad=setup(raw);bad.p.app.vault.adapter.write=async()=>{};await bad.p.onload();assert.ok(bad.p.closed);assert.equal(bad.writes.length,0);
});
test('catálogo, favoritos, búsqueda, inventario y filtros en ambos idiomas',()=>{
 const s=restore(),v=shopView('all');s.coins=410;
 assert.equal(new Set(shopIds).size,shopIds.length);
 assert.equal(shopGroups.flatMap(g=>g[2]).length,Object.keys(catalog).length+3);
 s.favorites=['wolf','nile','bun'];assert.deepEqual(restore(s),s);
 assert.deepEqual(shopList(s,true,shopView('favorites')).map(e=>e.id),['bun']);
 assert.equal(shopList(s,false,shopView('favorites')).length,3);
 assert.ok(shopList(s,true,v).every(e=>!e.o.cost&&e.o.item.slot!=='gender'));
 for(const [lang,query] of [['es','RUBI'],['en','Ruby']]){
  setLanguage(lang);assert.ok(shopList(s,false,{...v,query}).some(e=>e.id==='rubyBob'));
 }
 setLanguage('es');
 assert.ok(shopList(s,false,{...v,query:'nogal de invierno'}).some(e=>e.id==='fireside'));
 const budget=shopList(s,false,{...v,filter:'budget',sort:'low'});
 assert.ok(budget.length>1&&budget.every(({o},i)=>o.cost>0&&o.cost<=410&&(!i||o.cost>=budget[i-1].o.cost)));
 for(const favorites of [['__proto__'],['M'],['wolf','wolf'],null])assert.throws(()=>restore({...s,favorites}));
});
test('el nombre exacto tiene prioridad y el filtro por inventario excluye conjuntos incompletos',()=>{
 const s=restore();s.coins=50000;setLanguage('es');
 const v={...shopView('all'),query:'orbita de io'};
 assert.equal(shopList(s,false,v)[0].id,'orbit');
 assert.equal(shopList(s,true,shopView('looks')).length,0);
 const pack=lookOffer(s,'orbit');assert.ok(applyLook(s,'orbit',pack.cost));
 assert.ok(shopList(s,true,shopView('looks')).some(e=>e.id==='orbit'&&e.o.equipped));
 assert.equal(offer(s,'stellar').cost,0);
});
if(process.env.CAMENA_CHECK_V19)test('guardado de la v0.9.7 en memoria con respaldo íntegro y conservación del progreso',async()=>{
 const raw=JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V19,'utf8'));assert.equal(raw.version,19);
 const {p,writes,files}=setup(raw);await p.onload();
 assert.equal(writes.length,1);assert.equal(p.state.version,32);
 const {owned,version,...before}=raw,{record,owned:updated,version:next,...after}=p.state;assert.deepEqual(record,legacyRecord(raw));
 assert.ok(require('node:util').isDeepStrictEqual(withMilestones(before),after));
 assert.ok(owned.every(id=>updated.includes(id)));
 assert.ok(updated.filter(id=>!owned.includes(id)).every(id=>items.get(id).slot==='bookcase'||studioPieces.some(r=>r[1]===id)));
 assert.ok(files.get('plugins/camena/data-v0.9.7.backup.json')===JSON.stringify(raw,null,2));await p.onunload();
});

test('v0.9.9.1 · todos los artículos desde 1200 monedas tienen su propio efecto en la escena',()=>{
 const base=restore().gear;
 for(const [slot,rows] of Object.entries(catalog))for(const [id,,cost] of rows){
  if(cost<1200)continue;
  const svg=artwork({...base,[slot]:id});
  const channel=slot==='outfit'?'fabric':['hair','eyes'].includes(slot)?'hair':'room';
  assert.ok(svg.includes('class="cmn-fx cmn-fx-'+channel+'" data-fx="'+id+'"'),slot+' / '+id);
  assert.doesNotMatch(svg,/NaN|undefined/);
 }
});
test('v0.9.9.1 · los accesorios animados coexisten sin modificar el guardado',()=>{
 const state=restore(),before=JSON.stringify(state);
 const gear={...state.gear,room:'dome',hair:'matrixLob',outfit:'aurora',desk:'runes',tool:'spell',wall:'vials',floor:'projector',sill:'prism',light:'ring',decor:'orb',plant:'biome',bookcase:'stellar'};
 const svg=artwork(gear);
 for(const id of ['dome','matrixLob','aurora','runes','spell','vials','projector','prism','ring','orb','biome','stellar'])assert.ok(svg.includes('data-fx="'+id+'"'),id);
 assert.equal(JSON.stringify(state),before);
 assert.equal(artwork(gear),svg);
 assert.doesNotMatch(artwork(state.gear),/data-fx=/);
});
async function check20(raw){
 assert.equal(raw.version,20);
 const before=structuredClone(raw),expected=grantExpected(withMilestones({...raw,version:32}));expected.record=legacyRecord(raw);
 const {p,writes,files}=setup(raw);await p.onload();
 assert.equal(writes.length,1);assert.deepEqual(raw,before);
 assert.deepEqual(JSON.parse(files.get('plugins/camena/data-v0.9.8-0.9.9.1.backup.json')),before);
 assert.deepEqual(p.state,expected);assert.deepEqual(writes[0],expected);
 await p.onunload();
 const next=setup(writes[0]);await next.p.onload();
 assert.deepEqual(next.p.state,expected);assert.equal(next.writes.length,0);await next.p.onunload();
}
if(process.env.CAMENA_CHECK_V20)test('v0.9.9.2 · formato 20, respaldo íntegro y premios únicos',()=>check20(JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_V20))));
test('un reinicio conserva el ajuste literario sin reactivar colecciones del recorrido anterior',async()=>{
 const raw=restore();raw.version=20;raw.owned=[...items.values()].filter(i=>i.price&&i.slot!=='gender').map(i=>i.id);
 raw.achievements.restarted=true;raw.achievements.ever=['ink-5','rooms-5'];
 assert.equal(restore(raw).coins,raw.coins+1500);
 assert.equal(earned(restore(raw).achievements).length,0);await check20(raw);
});
test('catálogo vigente y cobro retroactivo de los 30 logros nuevos una sola vez',async()=>{
 const s=restore();s.version=20;
 s.owned=[...items.values()].filter(i=>i.price&&i.slot!=='gender').map(i=>i.id);
 assert.equal(s.owned.length,192);assert.equal(s.owned.reduce((n,k)=>n+items.get(k).price,0),324780);
 const a=s.achievements;a.pieces=[...s.owned];a.ink=1000000;
 a.ever=earned(a).filter(id=>awards.slice(0,40).some(x=>x.id===id));
 assert.equal(restore(s).achievements.unread.length,30);await check20(s);
 const bad=setup(s);bad.p.app.vault.adapter.write=async()=>{};await bad.p.onload();assert.ok(bad.p.closed);assert.equal(bad.writes.length,0);
});
test('no se duplican premios al reequipar o repetir un millón de palabras',async()=>{
 const {p}=clocked({...restore(),coins:300000});await p.onload();
 const s=p.state;
 for(const [id,item] of items)if(item.price&&item.slot!=='gender')equip(s,id,item.price);
 p.advance(1000000);const first=s.coins;
 await p.resetAwards();
 for(const id of s.owned)equip(s,id,0);
 p.advance(1000000);assert.equal(s.coins,first);assert.ok(earned(s.achievements).includes('gallery-5'));await p.onunload();
});
test('los 40 artículos más baratos no cubren su propio coste con logros',()=>{
 const s=restore();s.coins=10000;
 const cheapest=[...items.values()].filter(x=>x.price&&x.slot!=='gender').sort((a,b)=>a.price-b.price).slice(0,40);
 for(const item of cheapest){assert.ok(equip(s,item.id,item.price));assert.ok(s.coins<10000);}
 assert.equal(standing(s).paid,2195);assert.equal(s.coins,3865);
});
test('se mantienen los premios históricos más altos después del reinicio y la recarga',async()=>{
 const raw=restore();raw.version=20;raw.achievements.ever=['collection-5','workshop-5','rooms-5','ink-5'];
 raw.achievements.restarted=true;raw.coins=123;
 const {p}=setup(raw);await p.onload();
 assert.equal(p.state.coins,1623);assert.equal(standing(p.state).paid,13500);
 await p.resetAwards();assert.equal(standing(restore(p.state)).paid,13500);
 assert.equal(restore(p.state).coins,1623);await p.onunload();
});

test('v0.9.9.3 · orden por precio de catálogo, variantes y niveles en ambos idiomas',()=>{
 const s=restore();s.coins=100000;
 for(const slot of Object.keys(catalog)){
  const prices=shopList(s,false,shopView(slot)).map(e=>e.o.item.price);
  assert.deepEqual(prices,[...prices].sort((a,b)=>a-b));
 }
 for(const [id,base] of Object.entries({rubyBob:'bob',moonWolf:'wolf',signalWolf:'wolf',firefly:'butterfly',solarLob:'lob',matrixLob:'lob',plasmaMullet:'mullet',icePixie:'pixie'})){
  assert.ok(items.get(id).price>=items.get(base).price*2);
 }
 for(const lang of ['en','es']){
  setLanguage(lang);
  const levels=new Set();
  for(const item of items.values()){
   assert.ok(Number.isSafeInteger(item.price)&&item.price>=0);
   if(!item.price||item.slot==='gender')assert.equal(priceBand(item),'');
   else levels.add(priceBand(item));
  }
  assert.equal(levels.size,5);
 }
 setLanguage('es');
});
test('v0.9.9.3 · cada conjunto muestra el precio completo y descuenta exactamente las piezas propias',()=>{
 const s=restore();s.coins=500000;
 for(const id of Object.keys(looks)){
  const quote=lookOffer(s,id);
  assert.equal(quote.listPrice,lookOffer(restore(),id).cost);
  assert.equal(quote.listPrice-quote.cost,quote.parts.filter(k=>s.owned.includes(k)).reduce((sum,k)=>sum+items.get(k).price,0));
  const before=net(s);assert.ok(applyLook(s,id,quote.cost));assert.equal(net(s),before-quote.cost);
  assert.equal(lookOffer(s,id).cost,0);
  const order=shopList(s,false,shopView('looks')).map(e=>e.o.cost);
  assert.deepEqual(order,[...order].sort((a,b)=>a-b));
 }
});
function grantExpected(s){
 if(s.gear?.bookcase==='autoCase'&&['river','dome','scribe'].includes(s.gear.room)&&s.owned.includes(previousShelf[s.gear.room]))s.gear.bookcase=previousShelf[s.gear.room];
 for(const [room,pairs] of Object.entries({
 rain:{velvet:'wicker',cat:'snail'},scribe:{throne:'curule',candles:'roseLamp',cup:'inkpot',gothic:'illuminated'},
 alchemy:{velvet:'rootSeat',owl:'moth',orb:'retort'},pressroom:{stained:'pressLamp'},river:{garden:'tide'},
 dome:{ring:'eclipse',bot:'rover',orb:'orrery',stellar:'atlas'}
 }))if(s.owned.includes(room))for(const [k,v] of Object.entries(pairs))if(s.owned.includes(k)&&!s.owned.includes(v))s.owned.push(v);
 return s;
}
for(const file of [process.env.CAMENA_CHECK_V21,process.env.CAMENA_CHECK_V22].filter(Boolean))test('actualización de formato 21 · respaldo verificado y sin cobros',async()=>{
 const raw=JSON.parse(fs.readFileSync(file,'utf8')),copy=structuredClone(raw);
 assert.equal(raw.version,21);
 const {p,writes,files}=setup(raw);await p.onload();
 assert.deepEqual(p.state,grantExpected({...structuredClone(copy),version:32,record:legacyRecord(copy)}));assert.equal(writes.length,1);
 assert.deepEqual(JSON.parse(files.get('plugins/camena/data-v0.9.9.2-0.9.9.3.backup.json')),raw);
 for(const id of copy.owned)assert.equal(offer(p.state,id).cost,0);
 assert.deepEqual(restore(p.state),p.state);await p.onunload();
});
test('v0.9.9.3 · tiempos de ahorro desde cero con distintas extensiones y ritmos',async()=>{
 for(const [ppm,goal] of [[30,500],[40,500],[60,500],[40,2500],[40,10000]]){
  const {p,at}=clocked({...restore(),goal});await p.onload();
  try{
   const s=p.state,step=60000/ppm,targets=[30,450,1200,2980,4500,7500,10670,24360],times=[];
   for(let i=0;i<40000&&times.length<targets.length;i++){
    at(i*step);p.advance(1);
    while(times.length<targets.length&&s.coins>=targets[times.length])times.push(i*step/1000);
    if(s.words===s.goal)p.selectProject('Ensayo',goal);
   }
   assert.equal(times.length,targets.length);assert.equal(times[0],30);
   assert.ok(times.every((x,i)=>i===0||x>=times[i-1]));
   console.log('Ahorro',ppm,goal,times.join(','));
  }finally{await p.onunload();}
 }
});

test('v0.9.9.4 · los 11 estudios tienen listas disjuntas, sin duplicados ni relleno',()=>{
 const s=restore(),used=new Set(),shelves=new Set();
 for(const id of Object.keys(looks)){
  const o=lookOffer(s,id);
  assert.equal(o.cost,o.listPrice);
  for(const key of o.parts){
   assert.ok(!used.has(key),id+' repite '+key);used.add(key);
   assert.ok(items.has(key));assert.equal(o.gear[items.get(key).slot],key);
  }
  shelves.add(o.gear.bookcase);
  assert.equal(o.missing.length,o.parts.filter(k=>items.get(k).price).length);
 }
 assert.equal(shelves.size,11);
 for(const id of [...studioPieces.map(r=>r[1]),'tide','atlas','illuminated'])assert.ok(used.has(id),id);
});
test('v0.9.9.4 · todos los estudios anteriores continúan completos tras migrar',async()=>{
 for(const [id,[name,...keys]] of Object.entries(previousLooks)){
  const raw=restore();raw.version=21;raw.coins=272;
  raw.owned=[...keys,previousShelf[keys[0]]].filter(k=>items.get(k).price);
  for(const k of raw.owned)raw.gear[items.get(k).slot]=k;
  raw.achievements=startRun(raw);
  const copy=structuredClone(raw),{p,writes,files}=setup(raw);await p.onload();
  try{
   assert.equal(writes.length,1,name);
   const s=p.state;assert.deepEqual(JSON.parse(files.get('plugins/camena/data-v0.9.9.2-0.9.9.3.backup.json')),copy);
   assert.deepEqual(s.gear,copy.gear);assert.deepEqual(s.achievements,copy.achievements);
   assert.equal(s.coins,272);assert.equal(lookOffer(s,id).cost,0,name);
   assert.ok(raw.owned.every(k=>s.owned.includes(k)));
   assert.deepEqual(restore(s),s);
   if(!lookOffer(s,id).equipped)assert.ok(applyLook(s,id,0));
   assert.equal(lookOffer(s,id).cost,0);
  }finally{await p.onunload();}
 }
});
test('v0.9.9.4 · no se acredita una pieza sin habitación o sin la pieza anterior',async()=>{
 for(const owned of [['dome'],['stellar'],['dome','stellar']]){
  const raw={...restore(),version:21,owned};
  const next=restore(raw);
  assert.equal(next.owned.includes('atlas'),owned.length===2);assert.equal(next.owned.includes('rover'),false);
 }
 const s=restore();s.version=21;s.owned=['dome','bot'];
 const {p,writes}=setup(s);p.app.vault.adapter.write=async()=>{};await p.onload();
 assert.ok(p.closed);assert.equal(writes.length,0);
});
test('v0.9.9.4 · los 15 diseños se traducen, se venden por separado y tienen siluetas propias',()=>{
 const s=restore(),newIds=[...studioPieces.map(r=>r[1]),'tide','atlas','illuminated'];
 const rendered=new Set();
 for(const k of newIds){
  const item=items.get(k);
  assert.ok(english[item.label]);assert.ok(offer(s,k).cost>0);
  const svg=artwork({...s.gear,[item.slot]:k});
  assert.doesNotMatch(svg,/undefined|NaN|<script|href=/);
  assert.ok(!rendered.has(svg));rendered.add(svg);
 }
 assert.equal(rendered.size,15);
});
test('v0.9.9.4.1 · los once pisos llegan debajo de la biblioteca sin parches',()=>{
 const s=restore(),colors=new Set();
 for(const id in looks){
  const {gear}=lookOffer(s,id),svg=artwork(gear);
  const floor=svg.match(/<g data-floor="([^"]+)"><rect x="0" y="144" width="360" height="37" rx="0" fill="(#[a-f0-9]+)"/);
  assert.equal(floor?.[1],gear.room,id);colors.add(floor[2]);
  assert.doesNotMatch(svg,/<rect x="85" y="144" width="275"/);
  assert.ok(svg.indexOf('data-floor=')<svg.indexOf('data-shelf='));
  if(gear.room==='attic')assert.ok(svg.includes('M272 62H337V117H272Z'));
 }
 assert.equal(colors.size,11);
});
test('v0.9.9.4.1 · cuatro tintes por estudio sin cambiar libros, equipo ni compras',()=>{
 const s=restore(),before=structuredClone(s),books=Array.from({length:12},(_,seed)=>({seed}));
 for(const id in looks){
  const {gear}=lookOffer(s,id),walls=new Set();
  for(const bg of ['ivory','sage','mist','peach']){
   const svg=artwork({...gear,bg},books);
   assert.equal(svg.match(/class="cmn-spine"/g).length,12);
   const wall=svg.match(/<rect (?:x="0" y="0" )?width="360" height="144" (?:rx="0" )?fill="(#[a-f0-9]+)"/);
   assert.ok(wall,id);walls.add(wall[1]);
   assert.doesNotMatch(svg,/undefined|NaN/);
  }
  assert.equal(walls.size,4,id);
 }
 assert.deepEqual(s,before);
});
test('v0.9.9.8 · formato 22 con copia exacta, sin segundo cobro',async()=>{
 const raw=process.env.CAMENA_CHECK_994?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_994,'utf8')):{...restore(),version:22};
 delete raw.record;
 const before=structuredClone(raw),{p,writes,files}=setup(raw);await p.onload();
 try{
  assert.equal(before.version,22);assert.deepEqual(p.state,{...before,version:32,record:legacyRecord(before)});assert.equal(writes.length,1);
  assert.equal(files.get('plugins/camena/data-v0.9.9.4-0.9.9.7.backup.json'),JSON.stringify(before,null,2));
  assert.deepEqual(restore(p.state),p.state);
 }finally{await p.onunload()}
});
test('RC · no iniciar de cero con una copia huérfana de migración o conflicto',async()=>{
 for(const name of ['data-v0.9.0.backup.json','data-v0.9.9.2-0.9.9.3-123.backup.json','data-local-123.json','styles.css']){
  const {p,files,writes}=setup();files.set(p.manifest.dir+'/'+name,'{');
  p.app.vault.adapter.list=async path=>{assert.equal(path,p.manifest.dir);return {files:[...files.keys()]}};
  await p.onload();assert.equal(!!p.ready,name==='styles.css');await p.onunload();assert.equal(writes.length,0);
 }
});
test('RC · el diagnóstico de recuperación distingue una copia válida de una dañada sin sobrescribir',async()=>{
 for(const copy of ['null','{','{"version":99}',JSON.stringify(restore())]){
  const {p,files}=setup();files.set(mainPath,'{');files.set(recoveryPath,copy);
  const before=new Map(files),n=notices.length;await p.onload();assert.ok(p.closed);
  assert.deepEqual(files,before);assert.equal(notices.length,n+1);
  assert.match(String(notices.at(-1)),copy.length>20?/verificó el formato|was verified/:/No se pudo validar|Could not validate/);
 }
});
test('RC · desactivar durante el arranque cancela la inicialización',async()=>{
 const {p,writes}=setup(v10);const pending=p.onload();await p.onunload();await pending;
 assert.ok(p.closed&&!p.ready);assert.equal(writes.length,0);
});
test('RC · cerrar una ventana auxiliar mantiene el panel con el editor activo',async()=>{
 const {p}=setup(restore()),events={};p.app.workspace.on=(id,handler)=>{events[id]=handler};await p.onload();
 const doc={hasFocus:()=>true};doc.defaultView={document:doc};p.root={ownerDocument:doc,remove(){}};
 let moved=0;p.follow=()=>moved++;
 events['window-close']({},{});assert.equal(moved,0);await p.onunload();
});
test('RC · seis horas simuladas, pausas, recarga y ausencia del texto de una nota de 100.000 palabras',async()=>{
 const {p,at,files,writes}=clocked({...restore(),goal:100000});await p.onload();
 const original='huellaprivadar c '.repeat(50000),tx=tr(original,'firmaunicarc ');
 for(let h=0;h<6;h++){
  for(let i=0;i<1800;i++){at(h*3600000+i*1500);sendTx(tx)}
  at((h+1)*3600000);p.tick();await p.queue;
 }
 await p.onunload();assert.equal(p.state.words,10800);assert.equal(net(p.state),6*(1799*1.5+3));
 assert.doesNotMatch(JSON.stringify([[...files],notices]),/huellaprivadar|firmaunicarc/);
 const r=setup(writes.at(-1));await r.p.onload();assert.deepEqual(r.p.state,p.state);assert.equal(r.writes.length,0);await r.p.onunload();
});
test('RC · escribir delante de una palabra existente, editar y separar sin contar espacios sueltos',async()=>{
 const {p}=clocked(restore());await p.onload();
 const view={hasFocus:true},type=t=>update({view,docChanged:true,transactions:[t]});
 let text='arte',i=0;
 for(const c of 'azul '.repeat(50)){type(tr(text,c,i));text=text.slice(0,i)+c+text.slice(i);i++}
 assert.equal(p.state.words,50);
 type(tr('arte','p',0));assert.equal(p.state.words,50);
 observers.blur(null,view);type(tr('parte',' ',1));assert.equal(p.state.words,50);
 type(tr('arte',' ',2));assert.equal(p.state.words,50);await p.onunload();
});
test('RC · solo las dependencias del editor, sin conexiones, ejecución dinámica ni recursos CSS externos',()=>{
 const css=fs.readFileSync(__dirname+'/../camena/styles.css','utf8');
 assert.deepEqual([...source.matchAll(/require\(([^)]+)\)/g)].map(m=>m[1]),["'obsidian'","'@codemirror/view'"]);
 assert.doesNotMatch(source,/\b(?:import\s*\(|eval\s*\(|new Function|sendBeacon|EventSource|WebTransport|RTCPeerConnection|indexedDB|sessionStorage|requestUrl|process\.env|child_process)\b/);
 assert.doesNotMatch(css,/@import|url\s*\(/i);
});
test('RC · una copia rota no bloquea la partida principal y se reemplaza al guardar',async()=>{
 const s=restore(),{files,p,writes}=setup(s);files.set(recoveryPath,'{');
 await p.onload();assert.ok(p.ready);assert.equal(writes.length,0);
 p.advance(1);await p.persist();assert.deepEqual(JSON.parse(files.get(recoveryPath)),s);
 assert.equal(JSON.parse(files.get(mainPath)).words,1);await p.onunload();
});
async function resetFixture(){
 const raw=process.env.CAMENA_CHECK_995?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_995,'utf8')):restore(v7);
 if(raw.version===22)Object.assign(raw,restore(raw));raw.language='es';raw.coins=1337;raw.name='Ensayo';
 const run=setup(raw),{p,files}=run;await p.onload();
 p.io.list=async dir=>({files:[...files.keys()]});
 p.io.remove=async path=>files.delete(path);
 files.set(recoveryPath,JSON.stringify(raw));
 files.set(p.dir+'/data-local-123.json','copia');
 files.set(p.dir+'/data-v0.9.9.2-0.9.9.3.backup.json','previa');
 files.set(p.dir+'/data-v0.9.0-999.backup.json','antigua');
 return run;
}
test('reinicio total · rechaza confirmación ausente, equivocada o parcial',async()=>{
 const {p,files,writes}=await resetFixture(),prior=new Map(files);
 for(const key of [undefined,'','REINICIAR','ELIMINA','eliminar','ELIMINAR ','RESET','DELETE'])assert.equal(await p.resetAll(key),'cancel');
 assert.deepEqual(files,prior);assert.equal(writes.length,0);await p.onunload();
});
test('reinicio total · limpia estado, copias propias y pendientes sin tocar otros archivos',async()=>{
 const {p,files}=await resetFixture();
 const keep=['mis notas.md','otro/data-local-123.json',p.dir+'/manual.json',p.dir+'/anidado/data-local-123.json',p.dir+'/data-vcopia.backup.json',p.dir+'/manifest.json'];
 for(const k of keep)files.set(k,'intacto');
 p.advance(3);p.persist();p.advance(2);p.buffered=7;
 const first=p.resetAll('ELIMINAR');assert.equal(await p.resetAll('ELIMINAR'),'cancel');assert.equal(await first,'ok');
 assert.deepEqual(p.state,restore());assert.equal(p.units,10000);assert.ok(p.firstRun&&!p.timer&&!p.pending&&!p.until);
 await p.onunload();assert.deepEqual(JSON.parse(files.get(mainPath)),restore());assert.equal(files.get(mainPath),files.get(recoveryPath));
 for(const k of keep)assert.equal(files.get(k),'intacto');
 assert.equal(files.size,keep.length+2);
 const reload=setup(JSON.parse(files.get(mainPath)));await reload.p.onload();assert.deepEqual(reload.p.state,restore());await reload.p.onunload();
});
test('reinicio total · un cambio externo protege la partida remota y los respaldos',async()=>{
 const {p,files,writes}=await resetFixture();files.set(mainPath,'externo');
 await p.resetAll('ELIMINAR');assert.ok(p.blocked);assert.equal(writes.length,0);
 assert.equal(files.get(mainPath),'externo');assert.equal(files.get(p.dir+'/data-local-123.json'),'copia');await p.onunload();
});
test('reinicio total · si falla el guardado se conserva la partida y no se borran copias',async()=>{
 const {p,files}=await resetFixture(),prior=files.get(mainPath);const save=p.saveData;p.saveData=async()=>{throw Error('sin espacio')};
 assert.equal(await p.resetAll('ELIMINAR'),'failed');assert.equal(files.get(mainPath),prior);assert.equal(p.state.coins,1337);
 assert.ok(files.has(p.dir+'/data-local-123.json'));p.saveData=save;await p.onunload();
});
test('reinicio total · avisa si falla la limpieza de copias y permite reintentar',async()=>{
 const {p,files}=await resetFixture();const remove=p.io.remove;p.io.remove=async()=>{throw Error('permiso')};
 assert.equal(await p.resetAll('ELIMINAR'),'partial');assert.deepEqual(p.state,restore());assert.ok(files.has(p.dir+'/data-local-123.json'));
 p.io.remove=remove;assert.equal(await p.resetAll('ELIMINAR'),'ok');assert.equal(files.size,2);await p.onunload();
});
test('títulos · 240 pares bilingües únicos y aptos para el campo de título',()=>{
 assert.equal(genres.length,10);assert.equal(literaryTitles.length,240);
 for(const [es,en,rows] of genres){assert.ok(es&&en);assert.equal(rows.length,24);}
 for(const lang of [0,1]){
  const names=literaryTitles.map(e=>e.pair[lang]);
  assert.equal(new Set(names.map(titleKey)).size,240);
  for(const n of names)assert.ok(n&&n.length<=90&&n.trim()===n);
 }
});
test('títulos · cada idioma recorre los 240 antes de repetir, sin cambiar metas ni premios',()=>{
 for(const lang of ['es','en']){
  setLanguage(lang);const history=new Map(),names=new Set();
  for(let i=0;i<48;i++){
   const batch=suggestions('',[],-1,history);
   if(i===0)assert.equal(new Set(batch.map(c=>c.genre)).size,5);
   assert.deepEqual(batch.map(c=>c.goal),[500,2500,10000,25000,80000]);
   for(const entry of batch)names.add(entry.title);
  }
  assert.deepEqual(names,new Set(literaryTitles.map(t=>t.pair[lang==='en'?1:0])));
 }
 setLanguage('es');
});
test('títulos · el filtro mantiene el género al volver a sortear',()=>{
 for(let i=0;i<genres.length;i++){
  const history=new Map();let last=[];
  for(let n=0;n<30;n++){
   const batch=suggestions('',[],i,history);
   assert.ok(batch.every(b=>b.genre===genres[i][0]));
   const names=batch.map(c=>c.title);
   assert.equal(new Set([...names,...last]).size,n?10:5);last=names;
  }
 }
});
test('títulos · excluye la obra, el borrador y la biblioteca incluso al cambiar de idioma',()=>{
 const [a,b,c]=literaryTitles;
 const books=[{title:b.pair[0].normalize('NFD').replace(/\p{M}/gu,'').toUpperCase()+'!'}];
 const copy=structuredClone(books),history=new Map();
 for(const lang of ['en','es']){
  setLanguage(lang);
  for(let i=0;i<15;i++){
   const batch=suggestions(a.pair[0],books,0,history,c.pair[1]);
   assert.ok(batch.every(t=>![...a.pair,...b.pair,...c.pair].includes(t.title)));
  }
 }
 assert.deepEqual(books,copy);
});
test('títulos · si se agotó el género, las continuaciones no repiten libros ni cambian la partida',()=>{
 const books=genres[0][2].flatMap(([title])=>[{title},{title:title+' · 2'}]);
 const batch=suggestions('',books,0);
 assert.equal(new Set(batch.map(b=>b.title)).size,5);
 assert.ok(batch.every(b=>b.title.endsWith(' · 3')));
});
test('0.9.9.8 · ocho títulos anteriores conservados sin elevar el rango al comprar',()=>{
 for(const [n,t] of [[0,0],[3,2],[6,4],[10,5],[14,7],[18,8],[22,9],[25,11]]){
  const raw={...restore(),version:22};delete raw.record;
  raw.achievements.ever=awards.slice(0,n).map(x=>x.id);
  const current=restore(raw);
  assert.equal(standing(current).index,t);
  current.achievements.ever=awards.map(x=>x.id);
  assert.equal(standing(restore(current)).index,t);
 }
 const raw={...restore(),version:22};raw.achievements.ever=awards.slice(25,50).map(x=>x.id);
 assert.equal(standing(restore(raw)).index,9);
});
test('0.9.9.8 · la publicación y cada premio cuentan una vez, incluso al borrar y reiniciar logros',async()=>{
 const {p,writes}=clocked(restore());await p.onload();
 try{
  p.advance(499);assert.equal(standing(p.state).index,0);assert.equal(p.state.record.words,0);
  p.advance(1);assert.equal(standing(p.state).index,1);assert.equal(p.state.record.words,500);
  const first=structuredClone(p.state.record.dates),coins=p.state.coins;
  assert.ok(Object.keys(first).length===5);
  await p.removeBook(p.state.books[0],true);await p.resetAwards();assert.equal(standing(p.state).index,1);
  p.selectProject('Segunda',500);p.advance(500);await p.persist();
  assert.equal(p.state.record.words,1000);assert.equal(p.state.coins,coins);assert.deepEqual(p.state.record.dates,first);
  assert.deepEqual(restore(writes.at(-1)),p.state);
 }finally{await p.onunload()}
});
test('0.9.9.8 · reconstrucción parcial con obras anteriores, eliminadas y guardadas',()=>{
 const raw={...restore(),version:22,removed:2};
 raw.books=[500,1000].map((goal,seed)=>({title:'Obra',goal,seed,date:null,units:goal*2}));
 raw.achievements.restarted=true;raw.achievements.priorBooks=1;raw.achievements.press=1500;
 raw.achievements.ever=['press-1'];
 const current=restore(raw);
 assert.equal(current.record.words,2000);assert.ok(current.record.partial);assert.deepEqual(current.record.dates,{});
});
test('0.9.9.8 · rechaza trayectoria dañada sin reescribir la partida',async()=>{
 for(const patch of [{floor:12},{words:-1},{pins:['ink-1','ink-1']},{pins:['ink-1','ink-2','ink-3','ink-4']},{dates:{'ink-1':20001}}]){
  const s=restore();Object.assign(s.record,patch);const {p,writes}=setup(s);await p.onload();assert.ok(p.closed);assert.equal(writes.length,0);
 }
});
test('0.9.9.8 · si no puede verificar el respaldo del formato 22 no escribe la partida',async()=>{
 const raw={...restore(),version:22};delete raw.record;
 const {p,files,writes}=setup(raw);p.app.vault.adapter.write=async(k,s)=>files.set(k,s.slice(0,40));
 await p.onload();assert.ok(p.closed);assert.equal(writes.length,0);assert.deepEqual(JSON.parse(files.get(mainPath)),raw);
});
test('0.9.9.8 · progreso combinado en proyectos de distinta extensión',async()=>{
 for(const goal of [500,2500,10000,25000,80000]){
  const {p}=clocked({...restore(),goal});await p.onload();
  try{
   p.persist=()=>Promise.resolve(); // Balance only. Persistence is exercised separately.
   let n=0;while(n*goal<1000000){
    if(n)p.selectProject('Volumen '+n,goal);
    p.advance(goal);n++;if(n%100===0)await p.queue;
   }
   const r=standing(p.state);assert.equal(r.words,n*goal);assert.ok(r.count<=30&&r.index<=8);
   console.log('Carrera sin compras',goal,n,r.count,r.title);
  }finally{await p.onunload()}
 }
});
test('0.9.9.8 · con 30 logros literarios y 15 de colección alcanza el máximo sin completar la tienda',async()=>{
 const {p}=clocked({...restore(),coins:1000000});await p.onload();
 try{
  const s=p.state;
  for(const [i,goal] of [80000,...Array(23).fill(40000)].entries()){
   p.selectProject('Serie '+i,goal);p.advance(goal);
  }
  assert.equal(s.record.words,1000000);
  p.selectProject('Epílogo',500);p.advance(500);
  assert.equal(standing(s).literary,30);assert.equal(standing(s).index,8);
  for(const id of Object.keys(looks)){
   const o=lookOffer(s,id);if(!o.equipped)assert.ok(applyLook(s,id,o.cost));
   if(standing(s).index===11)break;
  }
  assert.equal(standing(s).index,11);assert.ok(s.owned.length<192);
  assert.equal(standing(restore(s)).index,11);console.log('Máximo con',s.owned.length,'artículos');
 }finally{await p.onunload()}
});
test('0.9.9.8 · actualización desde v0.9.9.7 y preferencias de perfil tras reinicio',async()=>{
 const raw=process.env.CAMENA_CHECK_997?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_997,'utf8')):{...restore(),version:22};
 delete raw.record;const {p,files}=setup(raw);await p.onload();
 try{
  assert.equal(p.state.version,32);assert.deepEqual({...p.state,version:22,record:undefined},{...raw,record:undefined});
  assert.deepEqual(JSON.parse(files.get('plugins/camena/data-v0.9.9.4-0.9.9.7.backup.json')),raw);
  p.state.record={...p.state.record,pins:['ink-1','library-1','epic-5'],showProgress:true};
  await p.persist();const r=setup(JSON.parse(files.get(mainPath)));await r.p.onload();
  try{assert.deepEqual(r.p.state,p.state);assert.equal(r.writes.length,0)}finally{await r.p.onunload()}
 }finally{await p.onunload()}
});
test('0.9.9.8.1 · once rangos, premios retroactivos sin mover compras ni saldo',()=>{
 assert.equal(gifts.length,ranks.length);
 const s=restore(),before=structuredClone(s);
 for(let i=1;i<ranks.length;i++){
  const [id,slot]=gifts[i];
  assert.ok(!items.has(id)&&!shopIds.includes(id));
  assert.equal(toggleGift(s,i),false);
  s.record.floor=i;
  const previous=artwork(displayGear(s));assert.ok(toggleGift(s,i));
  assert.equal(displayGear(s)[slot],id);
  const art=artwork(displayGear(s));assert.notEqual(art,previous);assert.doesNotMatch(art,/undefined|NaN/);
  assert.deepEqual(restore(structuredClone(s)),s);
 }
 assert.deepEqual(s.gear,before.gear);assert.deepEqual(s.owned,before.owned);
 assert.equal(s.coins,before.coins);assert.deepEqual(s.achievements,before.achievements);
});
test('0.9.9.8.1 · reemplazo, comparación y recuperación del equipo anterior',()=>{
 const s=restore();s.record.floor=11;s.coins=30000;
 assert.ok(equip(s,'quill',items.get('quill').price));
 const coins=s.coins;
 toggleGift(s,1);toggleGift(s,7);
 assert.equal(displayGear(s).tool,'crystalNib');
 assert.equal(shopQuote(s,'quill').equipped,false);
 assert.equal(shopQuote(s,'cup').gear.tool,'crystalNib');
 toggleGift(s,7);assert.equal(displayGear(s).tool,'quill');
 toggleGift(s,2);toggleGift(s,8);assert.ok(equip(s,'quill',0));
 assert.equal(displayGear(s).tool,'quill');assert.equal(displayGear(s).bookcase,'classics');
 assert.ok(equip(s,'autoCase',0));assert.ok(!s.record.gifts);assert.equal(s.coins,coins);
 toggleGift(s,11);toggleGift(s,8);
 const id=Object.keys(looks)[0],o=lookOffer(s,id);
 assert.ok(applyLook(s,id,o.cost));assert.ok(!s.record.gifts);assert.deepEqual(restore(s),s);
});
test('0.9.9.8.1 · no admite premios ajenos al rango ni preferencias dañadas',()=>{
 for(const bad of [{gifts:{tool:'crystalNib'}},{gifts:[]},{gifts:{decor:'apprenticePen'}},{muteRanks:'sí'},{stillRanks:1}]){
  const s=restore();s.record.floor=1;Object.assign(s.record,bad);assert.throws(()=>restore(s));
 }
});
test('0.9.9.8.1 · primera publicación, ajustes y desbloqueo tras reiniciar logros y recargar',async()=>{
 const {p,writes}=clocked(restore());await p.onload();
 try{
  p.advance(500);assert.ok(toggleGift(p.state,1));
  Object.assign(p.state.record,{muteRanks:true,stillRanks:true});
  await p.resetAwards();await p.persist();
  const current=restore(writes.at(-1));assert.deepEqual(current,p.state);
  assert.equal(displayGear(current).tool,'apprenticePen');
  assert.equal(standing(current).index,1);
 }finally{await p.onunload()}
});

test('0.10.0 · migración 23 con equipo, historial, saldo y respaldo exacto',async()=>{
 const previous=process.env.CAMENA_CHECK_981?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_981,'utf8')):{...restore(),version:23};
 assert.equal(previous.version,23);
 const raw=structuredClone(previous);raw.record.floor=11;raw.record.gifts={tool:'crystalNib',outfit:'gala',room:'eternity'};
 raw.history={enabled:true,spans:[[456789,null]],hours:{456789:41}};raw.coins=3400;raw.ticks=210;raw.carry=23;
 const {p,files,writes}=setup(raw);
 await p.onload();
 assert.deepEqual(p.state,{...raw,version:32});assert.equal(writes.length,1);
 assert.equal(files.get(p.dir+'/data-v0.9.9.8-0.9.9.8.1.backup.json'),JSON.stringify(raw,null,2));
 await p.onunload();const q=setup(writes[0]);await q.p.onload();assert.equal(q.writes.length,0);await q.p.onunload();
 const fail=setup(raw);fail.p.app.vault.adapter.write=async()=>{};
 await fail.p.onload();assert.ok(fail.p.closed);assert.equal(fail.writes.length,0);
 assert.equal(fail.files.get(mainPath),JSON.stringify(raw,null,2));
});
function simulateFlow(seconds,enabled=true){
 const f=newFlow(0);if(enabled)beginLog(f,500000);
 for(let t=1000;t<=seconds*1000;t+=1000){
  moveFlow(f,t);f.input=t;f.drop=t+90000;
 }
 return f;
}
test('0.10.0 · seis estados, llegadas exactas y permanencia incompleta al cerrar',()=>{
 const f=simulateFlow(1830),row=readFlow(flowRow(f)),summary=flowReport(row);
 assert.deepEqual(summary.map(x=>x.first),[0,120000,300000,600000,1200000,1800000]);
 assert.equal(summary[5].elapsed,30000);assert.equal(summary[5].visits[0].to,null);
 assert.equal(summary.reduce((n,x)=>n+x.active,0),row.active);
 assert.equal(summary.reduce((n,x)=>n+x.elapsed,0),row.elapsed);
 assert.equal(flowReport(flowRow(simulateFlow(100)))[1].first,null);
 assert.equal(simulateFlow(1800,false).log,null);
});
test('0.10.0 · caída gradual, tiempo de recuperación y cierre a los diez minutos',()=>{
 const f=simulateFlow(600);
 moveFlow(f,689999);assert.equal(f.level,3);assert.equal(f.active,603000);
 moveFlow(f,690000);assert.equal(f.level,2);
 for(let t=695000;t<=725000;t+=1000){moveFlow(f,t);f.input=t;f.drop=t+90000;}
 const report=flowReport(flowRow(f));
 assert.equal(f.level,3);assert.deepEqual(report[3].recoveries,[35000]);
 assert.deepEqual(report[3].visits,[{duration:90000,to:2},{duration:0,to:null}]);
 assert.equal(report[2].visits[1].duration,35000);
 moveFlow(f,875000);assert.equal(f.level,1);
 assert.equal(moveFlow(f,1324999),false);assert.equal(moveFlow(f,1440000),true);
 assert.equal(f.cursor,1325000);assert.equal(f.level,0);assert.equal(f.active,636000);
});
test('0.10.0 · sesiones separadas, tolerancia sin regalías extra, recarga sin tiempo offline',async()=>{
 const {p,at,writes}=clocked(restore());await p.onload();
 try{
  p.state.history=toggleHistory(p.state.history,civil(new Date()));
  for(let t=0;t<=120000;t+=2000){at(t);p.advance(0)}
  assert.equal(p.flow.level,1);
  for(let t=125000;t<=205000;t+=5000){at(t);p.tick();p.settle()}
  assert.equal(net(p.state),123);assert.equal(p.flow.level,1);
  at(210000);p.settle();assert.equal(p.flow.level,0);assert.equal(net(p.state),123);
  for(let t=215000;t<=720000;t+=5000){at(t);p.settle()}
  assert.equal(p.flow,null);
  at(900000);p.advance(1);await p.persist();assert.equal(writes.at(-1).history.sessions.length,2);
  at(901500);await p.onunload();
  const h=writes.at(-1).history;assert.equal(h.sessions.length,2);
  assert.equal(h.sessions[0].elapsed,720000);assert.equal(h.sessions[0].active,123000);
  assert.equal(h.sessions[1].active,1500);assert.ok(!p.flowTimer);
  const q=clocked(writes.at(-1));await q.p.onload();q.at(9999999);q.p.settle();
  assert.ok(!q.p.flow);assert.deepEqual(q.p.state.history,h);await q.p.onunload();
 }finally{if(!p.closed)await p.onunload()}
});
test('0.10.0 · interrupción del reloj, historial parcial, pausa y privacidad',async()=>{
 const {p,at,writes}=clocked(restore());await p.onload();
 try{
  sendTx(tr('','privadozeta'));at(2000);p.settle();assert.ok(!p.state.history.sessions);
  p.state.history=toggleHistory(p.state.history,civil(new Date()));
  at(3000);p.advance(1);at(5000);p.settle();
  p.flow.wall-=90000;at(5100);p.settle();
  assert.ok(!p.flow);assert.equal(p.state.history.sessions[0].active,2000);
  assert.equal(p.state.history.sessions[0].partial,true);
  p.advance(1);at(6000);p.settle();p.closeLog();p.state.history=toggleHistory(p.state.history,civil(new Date()));
  p.advance(1);at(7000);await p.persist();
  assert.equal(writes.at(-1).history.sessions.length,2);assert.equal(writes.at(-1).history.sessions[1].elapsed,900);
  assert.doesNotMatch(JSON.stringify(writes),/privadozeta/);
  p.state.history=emptyHistory();await p.persist(true);assert.deepEqual(writes.at(-1).history,emptyHistory());
 }finally{await p.onunload()}
});
test('0.10.0 · rechaza transiciones dañadas y no conserva texto en los resúmenes',()=>{
 const row=flowRow(simulateFlow(125));
 assert.deepEqual(readFlow({...row,note:'ignorar'}),row);
 for(const patch of [{hour:-1},{partial:1},{elapsed:10},{marks:[]},{marks:[[0,0,0],[5,5,5]]},{marks:[[0,0,0],[5,1,7]]},{active:NaN},{marks:[[0,0,0,'texto']]}])
  assert.throws(()=>readHistory({...emptyHistory(),sessions:[{...row,...patch}]}));
});
test('0.10.1 · actividad y pausa comparten escala y la curva respeta las recuperaciones',()=>{
 const row={elapsed:400000,active:300000,marks:[[0,0,0],[120000,1,120000],[300000,2,300000],[390000,1,300000]]};
 const report=flowReport(row),plot=flowPlot(row,report);
 assert.equal(plot.path,'M0 5H30V4H75V3H97.5V4H100');
 assert.equal(plot.bars[1][0]+plot.bars[1][1],100);
 assert.deepEqual(plot.bars[2],[0,9000000/190000]);
 assert.deepEqual(plot.bars[5],[0,0]);
});
test('0.10.1 · el gráfico admite sesiones de duración cero y sesiones parciales',()=>{
 for(const k of [0,3,5]){
  const row={elapsed:0,active:0,marks:[[0,k,0]]},plot=flowPlot(row,flowReport(row));
  assert.equal(plot.path,'M0 '+(5-k));assert.ok(plot.bars.flat().every(x=>x===0));
 }
});

test('0.11 · partida 0.10.1 y respaldo exacto, sin escritura adicional al reabrir',async()=>{
 const prev=process.env.CAMENA_CHECK_101?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_101,'utf8')):{...restore(),version:24};
 const {p,files,writes}=setup(prev);await p.onload();
 assert.equal(prev.version,24);assert.deepEqual(p.state,{...prev,version:32});
 assert.equal(files.get(p.dir+'/data-v0.10.0-0.10.1.backup.json'),JSON.stringify(prev,null,2));
 await p.onunload();const q=setup(writes.at(-1));await q.p.onload();
 assert.deepEqual(q.p.state,p.state);assert.equal(q.writes.length,0);await q.p.onunload();
 const fail=setup(prev);fail.p.app.vault.adapter.write=async()=>{};
 await fail.p.onload();assert.ok(fail.p.closed);assert.equal(fail.writes.length,0);
});
test('0.11 · tres categorías, nombres y metas en español e inglés',()=>{
 const s=restore();renewQuests(s);
 for(const b of [s.quests.daily,s.quests.weekly]){
  assert.equal(new Set(b.ids.map(k=>questDefs[k][0])).size,3);
  for(const id of Object.keys(questDefs)){
   assert.ok(questTarget(b,id)>0);
   for(const lang of ['es','en']){setLanguage(lang);assert.equal(typeof questTitle(b,id),'string');assert.ok(questTitle(b,id).length>5);}
   setLanguage('es');
  }
 }
});
test('0.11 · reemplazos sin repetición ni recarga por reinicio, medianoche, lunes y reloj atrás',()=>{
 const d=monday(20815),s=restore();
 renewQuests(s,d);
 for(const key of ['daily','weekly']){
  const n=key==='daily'?3:5;
  for(let i=0;i<n;i++){
   const b=s.quests[key];assert.ok(swapQuest(s,key,0,b,d));
   assert.ok(!swapQuest(s,key,0,b,d));
   s.quests=restore(s).quests;
   const cur=s.quests[key];assert.equal(new Set(cur.ids.concat(cur.discarded)).size,n+i+1);
  }
  assert.equal(swapQuest(s,key,0,s.quests[key],d),false);
 }
 const before=structuredClone(s);
 assert.equal(renewQuests(s,d-3),false);questProgress(s,{},2000,5,d-1);assert.deepEqual(s,before);
 renewQuests(s,d+1);assert.equal(s.quests.daily.discarded.length,0);assert.deepEqual(s.quests.weekly,before.quests.weekly);
 renewQuests(s,d+6);assert.equal(s.quests.weekly.discarded.length,5);
 renewQuests(s,d+7);assert.equal(s.quests.weekly.discarded.length,0);
 assert.equal(s.quests.weekly.start,d+7);assert.equal(s.quests.daily.discarded.length,0);
});
test('0.11 · las monedas se cobran una sola vez incluso al cerrar, cambiar de semana y retroceder el reloj',()=>{
 const d=monday(20815),s=restore(),f={};renewQuests(s,d);
 s.quests.daily.ids=['pages','level','stretch'];
 questProgress(s,f,700,2,d);
 const expected=[s.quests.daily,s.quests.weekly].reduce((n,b)=>n+b.ids.reduce((t,k)=>t+(questDone(b,k)?questPrize(b,k):0),0),0);
 assert.equal(s.quests.pending,expected);assert.ok(expected>0&&Number.isInteger(expected));assert.equal(s.coins,0);
 assert.equal(swapQuest(s,'daily',0,s.quests.daily,d),false);
 questProgress(s,f,1,2,d);assert.equal(s.quests.pending,expected);
 const copy=restore(s);renewQuests(copy,d+7);
 assert.equal(collectQuests(copy),expected);assert.equal(copy.coins,expected);
 const back=restore(copy);questProgress(back,{},700,2,d);assert.equal(collectQuests(back),0);
 assert.equal(back.coins,expected);assert.deepEqual(back.history,emptyHistory());
});
test('0.11 · mediana de días anteriores, mínimo de muestras y alternativa manual',()=>{
 const d=20815,h=emptyHistory();h.enabled=true;
 for(const [i,n] of [[0,9999],[1,100],[3,450],[14,20000],[15,5000]])h.hours[(d-i)*24]=n;
 assert.deepEqual(questBaseline(h,d,700),[450,true]);
 delete h.hours[(d-14)*24];assert.deepEqual(questBaseline(h,d,700),[700,false]);
 h.hours[(d-5)*24]=1100;h.enabled=false;assert.deepEqual(questBaseline(h,d,700),[700,false]);
});
test('0.11 · historial optativo de metas, sesiones, reemplazos y días independientes',()=>{
 const s=restore(),d=monday(20815),f={};s.history=toggleHistory(s.history,d*24);renewQuests(s,d,500);
 assert.equal(s.history.challenges.length,8);assert.ok(swapQuest(s,'daily',0,s.quests.daily,d,503));
 assert.equal(s.history.challenges[0].status,'swap');assert.equal(s.history.challenges[0].duration,3);
 questProgress(s,f,55,1,d,505);questProgress(s,f,1000,5,d,506);questProgress(s,{},50,2,d,507);
 assert.equal(s.quests.daily.counts.sessions,2);assert.equal(s.quests.daily.counts.peak,1055);
 assert.equal(s.quests.daily.counts.inspired,1105);assert.equal(s.quests.daily.counts.deep,1050);
 const log=s.history.challenges;assert.ok(log.some(x=>x.status==='done'&&x.duration>0&&x.coins>0));
 assert.deepEqual(restore(s),s);
 questProgress(s,{},100,1,d+1,2000);assert.equal(s.quests.weekly.counts.days,2);assert.equal(s.quests.daily.counts.days,1);
 const prior=structuredClone(s.quests);s.history=emptyHistory();assert.deepEqual(restore(s).quests,prior);
});
test('0.11 · el traslado de excedentes y el pegado no avanzan desafíos, reabrir los preserva',async()=>{
 const {p,writes}=clocked({...restore(),goal:2,transfer:true});await p.onload();
 try{
  sendTx(tr('','ejemplo privado',0,0,'input.paste'));assert.equal(p.state.quests,undefined);
  p.advance(12);const before=structuredClone(p.state.quests);
  p.selectProject('Segunda',100);assert.deepEqual(p.state.quests,before);
  await p.persist();assert.deepEqual(restore(writes.at(-1)).quests,before);
  assert.equal(before.daily.counts.words,12);assert.doesNotMatch(JSON.stringify(writes),/ejemplo privado/);
 }finally{await p.onunload()}
});
test('0.11 · rechaza objetivos y premios corruptos sin sobrescribir',async()=>{
 const s=restore();renewQuests(s);
 for(const change of [q=>q.pending=-5,q=>q.daily.ids.fill('pages'),q=>q.weekly.counts.level=6,q=>q.daily.start++,q=>q.weekly.discarded=['x']]){
  const raw=structuredClone(s);change(raw.quests);
  const run=setup(raw);await run.p.onload();assert.ok(run.p.closed);assert.equal(run.writes.length,0);
 }
});

test('0.12 · migración exacta de v0.11.0 con desafíos y sesiones sin velocidad inventada',async()=>{
 const prev=process.env.CAMENA_CHECK_11?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_11,'utf8')):{...restore(),version:25};
 assert.equal(prev.version,25);
 if(!prev.quests)renewQuests(prev);
 prev.quests.pending=420;
 const run=setup(prev);await run.p.onload();
 assert.deepEqual(run.p.state,{...prev,version:32});
 assert.equal(run.files.get(run.p.dir+'/data-v0.11.0.backup.json'),JSON.stringify(prev,null,2));
 assert.equal(sessionMetrics(run.p.state.history.sessions||[]).measured,0);
 await run.p.onunload();const copy=setup(run.writes.at(-1));await copy.p.onload();
 assert.equal(copy.writes.length,0);assert.deepEqual(copy.p.state,run.p.state);await copy.p.onunload();
 const failed=setup(prev);failed.p.app.vault.adapter.write=async()=>{};await failed.p.onload();
 assert.ok(failed.p.closed);assert.equal(failed.writes.length,0);assert.equal(failed.files.get(mainPath),JSON.stringify(prev,null,2));
});
test('0.12 · palabras por estado, captura inmutable, pausa y persistencia sin texto',async()=>{
 const s=restore();s.history=toggleHistory(s.history,civil(new Date()));
 const {p,at,writes}=clocked(s);await p.onload();
 try{
  sendTx(tr('','privadodocedatos '));
  const pending=p.persist();p.advance(4);await pending;
  assert.deepEqual(writes.at(-1).history.sessions[0].stageWords,[1,0,0,0,0,0]);
  for(let t=2000;t<120000;t+=2000){at(t);p.advance(0);}
  at(120000);p.advance(7);at(122000);p.settle();p.closeLog();
  p.state.history=toggleHistory(p.state.history,civil(new Date()));p.advance(15);
  await p.persist();const saved=writes.at(-1),[row]=saved.history.sessions;
  assert.deepEqual(row.stageWords,[5,7,0,0,0,0]);assert.equal(sessionMetrics([row]).words,12);
  assert.equal(Object.values(saved.history.hours).reduce((a,b)=>a+b,0),12);
  assert.deepEqual(restore(saved),saved);assert.doesNotMatch(JSON.stringify(writes),/privadodocedatos/);
 }finally{await p.onunload()}
});
test('0.12 · tiempos mixtos, velocidad ponderada y recuperación sin duplicar alcance',()=>{
 const row={hour:24*20815+17,partial:false,elapsed:300000,active:200000,marks:[[0,0,0],[120000,1,120000],[230000,0,143000],[280000,1,173000]],stageWords:[90,25,0,0,0,0]};
 const old={...row,hour:row.hour+1};delete old.stageWords;
 const partial={hour:row.hour,partial:true,elapsed:5000,active:3000,marks:[[0,2,0]],stageWords:[0,0,1,0,0,0]};
 const a=sessionMetrics([old,row,partial]);
 assert.equal(a.measured,203000);assert.equal(a.active,403000);assert.equal(a.words,116);
 assert.equal(a.stages[1].count,2);assert.deepEqual(a.stages[1].back,[50000,50000]);
 assert.deepEqual(a.stages[1].stay,[110000,110000]);assert.deepEqual(a.stages[2].first,[]);
 assert.equal(a.stages[1].down,2);assert.equal(a.stages[0].up,4);
 assert.equal(a.stages.reduce((n,x)=>n+x.elapsed,0),a.elapsed);
 assert.equal(a.stages.reduce((n,x)=>n+x.words,0),a.words);
 const h=sessionGrid([old,row,partial],1);assert.equal(h.flat().reduce((n,k)=>n+k,0),2);assert.equal(h[0][17],1);assert.equal(h[0][18],1);
});
test('0.12 · cada plaza cuenta una vez, incluyendo cambios, fechas límite, pausas y premios',()=>{
 const d=20815,make=(start,slot,status,category,coins=0,week=false)=>({start,slot,status,category,coins,week,duration:12});
 const logs=[make(d-1,0,'done',0,40),make(d,0,'swap',0),make(d,0,'swap',2),make(d,0,'done',1,50),
  make(d,1,'expired',0),make(d,2,'paused',2),make(d,0,'done',2,270,true),make(d,1,'open',0,0,true),
  make(d+1,0,'open',2),make(d+2,0,'done',0,40)];
 const q=questMetrics(logs,d,d+2,d+1);
 assert.equal(q.all.count,5);assert.equal(q.all.done,2);assert.equal(q.all.coins,320);assert.equal(q.all.swaps,2);
 assert.equal(q.periods[0][1].count,2);assert.equal(q.periods[0][0].count,1);
 assert.equal(q.periods[1][0].count,2);assert.equal(q.unknown,1);
 for(const k of ['coins','count','done','swaps']){
  assert.equal(q.all[k],q.categories.reduce((n,x)=>n+x[k],0));
  assert.equal(q.all[k],q.periods.flat().reduce((n,x)=>n+x[k],0));
 }
 assert.equal(questMetrics(logs,d,d+1,d+7).periods[1][1].count,2);
});
test('0.12 · se rechazan recuentos de estados imposibles o malformados',()=>{
 const row=flowRow(simulateFlow(5));
 for(const stageWords of [[1,2],[-1,0,0,0,0,0],[0,0,0,3,0,0],['dato',0,0,0,0,0],null]){
  assert.throws(()=>readFlow({...row,stageWords}));
 }
});

const sample13=(n,hour,words)=>Array.from({length:n},(_,i)=>({hour:(100+i)*24+hour,stageWords:[words,0,0,0,0,0],active:120000}));
test('0.14 · actualización de formato 26 con copia exacta y sin cambios de progreso',async()=>{
 const prev=process.env.CAMENA_CHECK_12?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_12,'utf8')):{...restore(),version:26};
 const run=setup(prev);await run.p.onload();assert.deepEqual(run.p.state,{...prev,version:32});assert.equal(run.writes.length,1);
 assert.equal(run.files.get(run.p.dir+'/data-v0.12.0-0.13.0.backup.json'),JSON.stringify(prev,null,2));await run.p.onunload();
});
test('0.13 · ejemplo de 28 días, grupos desiguales, extremo y límites horarios',()=>{
 const [spec]=findingSpecs(),rows=[...sample13(16,20,500),...sample13(24,23,400)];
 rows[0].stageWords[0]=999999;
 const before=JSON.stringify(rows),r=compareSessions(spec,rows,100,128);
 assert.deepEqual(r.stats.map(s=>s.n),[16,24]);assert.equal(r.delta,25);
 assert.equal(JSON.stringify(rows),before);assert.equal(spec.match(22),true);assert.equal(spec.match(19),false);
});
test('0.13 · ausencia, pocas fechas, cobertura corta, cero y atípicos',()=>{
 const [spec]=findingSpecs(),a=sample13(7,21,90),b=sample13(7,11,100);
 for(const rows of [[],b,[...a.slice(0,5),...b],[...a.slice(0,6),...b],[...a.map((r,i)=>({...r,hour:i%2?a[0].hour:a[6].hour})),...b],[...a,...sample13(7,18,0)]])
  assert.equal(compareSessions(spec,rows,100,128).delta,null);
 assert.equal(compareSessions(spec,[...a,...b],100,107).delta,-10);
 assert.equal(compareSessions(spec,[...a,...b],101,107).delta,null);
});
test('0.13 · exclusiones, período semiabierto y mediana par',()=>{
 const [spec]=findingSpecs(),a=sample13(8,20,3),b=sample13(8,14,2),open={...b[0]};
 a.slice(4).forEach(r=>r.stageWords[0]++);
 const r=compareSessions(spec,[...a,...b,open,{...open,partial:true},{hour:open.hour},{hour:108*24},{hour:99*24}],100,108,open);
 assert.deepEqual(r.excluded,[1,1,1]);assert.equal(r.stats[0].median,3.5);assert.equal(r.delta,75);
});
test('0.13 · minutos activos, precisión, sábados y domingos, sesiones sin palabras',()=>{
 const [,speed,time]=findingSpecs();
 assert.equal(speed.value({...sample13(1,6,13)[0],active:180000}),4.3);
 assert.equal(speed.value({...sample13(1,6,13)[0],active:59999}),null);
 assert.equal(speed.match(6),true);assert.equal(speed.match(12),false);
 assert.equal(time.value({active:90000}),1.5);
 assert.deepEqual([0,1,2,3,4,5,6].map(i=>time.match(24*i)),[false,false,true,true,false,false,false]);
});

test('0.14 · publicación con historial apagado, nombre e idioma nuevos y recarga sin duplicar',async()=>{
 const {p,writes}=clocked({...restore(),goal:3,accent:'#be7950'});
 await p.onload();assert.equal(p.state.history.enabled,false);
 p.advance(3);const lines=structuredClone(p.state.diary);
 assert.equal(lines.filter(x=>x.kind==='book').length,1);
 assert.equal(lines.at(-1).name,'Camena');
 p.state.name='Ada';p.state.language='en';await p.persist();await p.onunload();
 const again=clocked(writes.at(-1));await again.p.onload();
 assert.equal(again.p.state.accent,'#be7950');assert.deepEqual(again.p.state.diary,lines);
 again.p.draw();again.p.draw();again.p.credit(1);assert.deepEqual(again.p.state.diary,lines);
 again.p.say('flow');assert.equal(again.p.state.diary.at(-1).name,'Ada');
 assert.deepEqual(again.p.state.history,emptyHistory());await again.p.onunload();setLanguage('es');
});
test('0.14 · búsqueda por firma, texto, día y clase, sin duplicar variantes recientes',()=>{
 const s=restore(),when=new Date(2026,5,3,10,23,50);
 for(const k of ['buy','back','flow','quest','book','rank']){
  const group=Array.from({length:3},()=>rememberLine(s,k,when));
  assert.equal(new Set(group.map(x=>x.text)).size,3);
 }
 const row=rememberLine(s,'book',when,'Llegó la última página.');
 assert.equal(row.at,'2026-06-03T10:23:50');
 assert.ok(diaryMatches(row,'book','2026-06-03','ULTIMA PAGINA'));
 assert.ok(diaryMatches(row,'','','camena'));
 assert.equal(diaryMatches(row,'flow','',''),false);
 assert.equal(diaryMatches(row,'','2026-06-04',''),false);
 assert.deepEqual(restore(JSON.parse(JSON.stringify(s))).diary,s.diary);
});
test('0.14 · borrar estadísticas conserva diario y viceversa, también en la copia de recuperación',async()=>{
 const {p,files}=clocked();await p.onload();p.say('buy');
 const lines=structuredClone(p.state.diary);p.state.history=toggleHistory(emptyHistory(),civil(new Date()));
 await p.persist();p.state.history=emptyHistory();await p.persist(true);
 assert.deepEqual(JSON.parse(files.get(mainPath)).diary,lines);
 p.state.history=toggleHistory(emptyHistory(),civil(new Date()));const prev=structuredClone(p.state);
 p.state.diary=[];await p.persist(true);
 for(const path of [mainPath,p.dir+'/data-recovery.json'])assert.deepEqual(JSON.parse(files.get(path)),{...prev,diary:[]});
 await p.onunload();
});
test('0.14 · regreso una sola vez, inspiración una vez por sesión, sin guardar texto de notas',async()=>{
 const s=restore();rememberLine(s,'book',new Date(2020,1,2));
 const {p,at}=clocked(s);await p.onload();
 for(let i=0;i<155;i++){at(i*2000);p.advance(1);}
 assert.equal(p.state.diary.filter(x=>x.kind==='back').length,1);
 assert.equal(p.state.diary.filter(x=>x.kind==='flow').length,1);
 sendTx(tr('','datoConfidencialFueraDeCamena'));await p.onunload();
 assert.doesNotMatch(JSON.stringify(p.state.diary),/datoConfidencial/);
});
test('0.14 · color para ambos temas y rechazo de archivo inválido',()=>{
 const s=restore();
 assert.equal(accentColor('#eea2c4',[32,32,32]),'#eea2c4');
 assert.notEqual(accentColor('#ffffff',[255,255,255]),'#ffffff');
 assert.notEqual(accentColor('#000000',[0,0,0]),'#000000');
 for(const accent of ['red','#123','url(x)',true,null])assert.throws(()=>restore({...s,accent}));
 const x=rememberLine(s,'back');
 for(const entry of [{...x,at:'ayer'},{...x,kind:'other'},{...x,text:5}])assert.throws(()=>restore({...s,diary:[entry]}));
});

const rivalSettings={name:'Elia',style:'potions',gender:'F',voice:1,look:0,cap:3,pace:450};
test('0.15 · migración de 0.14 exacta, rival opcional y copia verificada',async()=>{
 const prev=process.env.CAMENA_CHECK_14?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_14,'utf8')):{...restore(),version:27,accent:'#ad83ee'};
 const {p,files}=setup(prev);await p.onload();
 assert.deepEqual(p.state,{...prev,version:32});assert.equal(p.state.rival,undefined);
 assert.equal(files.get(p.dir+'/data-v0.14.0.backup.json'),JSON.stringify(prev,null,2));await p.onunload();
});
test('0.15 · ausencia limitada sin duplicar días, sin deuda tras pausar o retroceder el reloj',()=>{
 for(const cap of [1,3,7]){
  const s={rival:newRival({...rivalSettings,cap},1000,11)};
  assert.equal(progressRival(s,1042),true);assert.equal(s.rival.turn,cap);
  const saved=structuredClone(s);assert.equal(progressRival(s,1042),false);assert.equal(progressRival(s,1040),false);assert.deepEqual(saved,s);
  progressRival(s,1043);assert.equal(s.rival.turn,cap+1);
  s.rival.enabled=false;assert.equal(progressRival(s,1090),false);assert.equal(s.rival.day,1043);
 }
});
test('0.15 · carrera simulada independiente, mejoras graduales, bloqueos y estudios completos',()=>{
 for(const style of ['fireside','potions','abbey','orbit']){
  const s=restore(),before=structuredClone(s);
  s.rival=newRival({...rivalSettings,style},100,35);
  const start=rivalScene(s.rival);assert.equal(start.gear.room,'empty');assert.equal(start.gear.tool,'pencil');assert.equal(start.rank,0);
  const moods=new Set();let total=0;
  for(let d=101;d<=310;d++){
   const prev=rivalScene(s.rival);progressRival(s,d);const next=rivalScene(s.rival);
   assert.ok(next.rank>=prev.rank&&next.unlocked>=prev.unlocked);
   if(next.next)assert.ok(next.next>s.rival.published);
   moods.add(s.rival.mood);total+=s.rival.last;assert.equal(total,rivalTotal(s.rival));
  }
  assert.equal(moods.size,4);assert.ok(s.rival.books.length>8);assert.ok(rivalScene(s.rival).rank>4);
  const {gear}=rivalScene(s.rival);assert.notEqual(gear.room,'empty');assert.equal(gear.bookcase,roomShelf[gear.room]);
  assert.deepEqual(restore(s).rival,s.rival);assert.equal(s.diary.at(-1).kind,'rival');
  delete s.diary;delete s.rival;assert.deepEqual(s,before);
 }
});
test('0.15 · cartas solo locales, una por día, persistencia e independencia de las estadísticas',()=>{
 const s=restore(),now=new Date(2026,11,28,12),d=dayOf(civil(now));
 s.rival=newRival(rivalSettings,d,12);assert.ok(sendRivalLetter(s,0,now));assert.ok(!sendRivalLetter(s,1,now));
 assert.equal(s.diary.at(-1).text,s.rival.letters[0].text);assert.deepEqual(s.history,emptyHistory());
 progressRival(s,d+1);assert.ok(sendRivalLetter(s,0,new Date(2026,11,29,12)));
 assert.notEqual(s.rival.letters[0].reply,s.rival.letters[1].reply);
 const copy=restore(s);assert.deepEqual(copy.rival,s.rival);copy.diary=[];assert.equal(restore(copy).rival.letters.length,2);
 for(const bad of [{look:-1},{style:'invalid'},{pace:0},{cap:200},{published:9},{letters:[null]}])assert.throws(()=>readRival({...s.rival,...bad}));
});
test('0.15 · comparación solo durante rivalidad activa, guardado y reinicio bilingüe',async()=>{
 for(const [lang,yes,no] of [['es','ELIMINAR','DELETE'],['en','DELETE','ELIMINAR']]){
  const {p,files}=await resetFixture();setLanguage(lang);p.state.language=lang;
  p.state.rival=newRival(rivalSettings);p.credit(7);assert.equal(p.state.rival.own,7);
  p.state.rival.enabled=false;p.credit(11);assert.equal(p.state.rival.own,7);
  await p.persist();assert.deepEqual(JSON.parse(files.get(mainPath)).rival,p.state.rival);
  assert.equal(resetWord(),yes);for(const key of [no,'RESET','REINICIAR',yes+' ',yes.toLowerCase()])assert.equal(await p.resetAll(key),'cancel');
  assert.equal(await p.resetAll(yes),'ok');assert.deepEqual(p.state,restore());assert.equal(files.get(mainPath),files.get(recoveryPath));await p.onunload();
 }
});

test('0.16 · migración directa de v0.15 con respaldo íntegro y sin iniciar sesión',async()=>{
 const prev=process.env.CAMENA_CHECK_15?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_15,'utf8')):{...restore(),version:28,rival:newRival(rivalSettings)};
 const {p,files}=setup(prev);await p.onload();
 assert.deepEqual(p.state,{...prev,version:32});assert.equal(p.state.sprint,undefined);
 assert.equal(files.get(p.dir+'/data-v0.15.0.backup.json'),JSON.stringify(prev,null,2));await p.onunload();
});
test('0.16 · Pomodoro conserva el sobrante del reloj, termina sin descanso final y admite saltos',()=>{
 const x=newSprint('pomo',{rounds:3,minutes:1,rest:2});
 stepSprint(x,62000,61000);assert.equal(x.breaking,true);assert.equal(x.active,60000);
 assert.equal(x.breaks,2000);nextSprintPhase(x);assert.equal(x.round,2);
 stepSprint(x,181000,0);assert.equal(x.round,3);assert.equal(x.phase,1000);assert.equal(x.breaks,122000);
 stepSprint(x,90000,0);assert.equal(x.done,'goal');assert.equal(x.elapsed,180000);assert.equal(sprintRatio(x),1);assert.deepEqual(readSprint(x),x);
});
test('0.16 · objetivo temporal, combinado vencido y cronómetro sin límite',()=>{
 for(const mode of ['time','both','free']){
  const x=newSprint(mode,{minutes:1});stepSprint(x,61000,3000);
  assert.equal(x.elapsed,mode==='free'?61000:60000);assert.equal(x.done,mode==='time'?'goal':mode==='both'?'timeout':'');
  assert.equal(x.active,3000);assert.deepEqual(readSprint(x),x);
 }
});
test('0.16 · objetivo de palabras independiente, excedente, recarga y sin duplicar créditos',async()=>{
 const {p,at,writes}=clocked({...restore(),goal:4});await p.onload();p.state.sprint=newSprint('words',{target:5});p.runSprint();
 p.advance(3);at(2000);p.advance(4);assert.equal(p.state.sprint.done,'goal');assert.equal(p.state.sprint.active,2000);
 assert.equal(p.sprintClock,null);p.advance(1);assert.equal(p.state.sprint.words,7);assert.equal(sprintRatio(p.state.sprint),1.4);
 assert.equal(p.state.books.length,1);assert.equal(p.state.carry,4);await p.onunload();
 const again=clocked(writes.at(-1));await again.p.onload();assert.deepEqual(again.p.state.sprint,p.state.sprint);await again.p.onunload();
});
test('0.16 · pausa y descanso no suman palabras al informe pero sí a la obra',async()=>{
 const {p,at}=clocked(restore());await p.onload();const x=p.state.sprint=newSprint('pomo',{minutes:1,rounds:2,rest:1});p.runSprint();
 p.advance(2);for(let i=1;i<=6;i++){at(i*10000);p.syncSprint();}
 assert.ok(x.breaking);p.advance(7);p.pauseSprint();at(100000);p.advance(4);
 assert.equal(x.words,2);assert.equal(x.active,3000);assert.equal(p.state.words,13);
 p.runSprint();nextSprintPhase(x);at(102000);p.advance(1);assert.equal(x.words,3);assert.equal(x.elapsed,62000);await p.onunload();
});
test('0.16 · persistencia en pausa, suspensión, reanudación y tiempo activo',async()=>{
 const {p,at,writes}=clocked(restore());await p.onload();p.state.sprint=newSprint('free');p.runSprint();p.advance(1);
 at(7000);p.syncSprint();at(80000);p.syncSprint();assert.ok(!p.sprintClock);
 assert.equal(p.state.sprint.elapsed,7000);assert.equal(p.state.sprint.active,3000);p.runSprint();at(82000);await p.onunload();
 const next=clocked(writes.at(-1));await next.p.onload();next.at(350000);next.p.advance(4);
 assert.equal(next.p.state.sprint.elapsed,9000);assert.equal(next.p.state.sprint.words,1);assert.ok(!next.p.sprintClock);
 next.p.runSprint();next.p.advance(5);assert.equal(next.p.state.sprint.words,6);await next.p.onunload();
});
test('0.16 · datos inválidos y reinicio total durante Pomodoro',async()=>{
 const {p}=await resetFixture();p.state.sprint=newSprint('pomo');p.runSprint();
 for(const patch of [{mode:'x'},{rounds:0},{minutes:-1},{rest:NaN},{phase:1500000},{active:1},{peak:6}])assert.throws(()=>readSprint({...p.state.sprint,...patch}));
 assert.equal(await p.resetAll('ELIMINAR'),'ok');assert.ok(!p.sprintClock);assert.deepEqual(p.state,restore());await p.onunload();
});

test('0.17 · migración de 0.16 sin tocar el progreso, respaldo exacto y reanudación en pausa',async()=>{
 const raw=process.env.CAMENA_CHECK_16?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_16,'utf8')):{...restore(),version:29};
 const prev={...raw,mini:true,sprint:newSprint('pomo')};stepSprint(prev.sprint,123000,54000);prev.sprint.words=120;
 const {p,files}=setup(prev);await p.onload();
 assert.deepEqual(p.state,{...prev,version:32});assert.equal(p.state.focusMode,undefined);
 assert.equal(files.get(p.dir+'/data-v0.16.0.backup.json'),JSON.stringify(prev,null,2));
 assert.ok(!p.sprintClock);await p.onunload();
});
test('0.17 · contador de obra, sesión, descanso, pausa y escena sola',()=>{
 setLanguage('es');const s=restore();s.focusMode={enabled:true,opacity:65,counter:'auto'};
 assert.equal(focusText(s,false),'0 / 500 palabras');s.sprint=newSprint('pomo',{minutes:1});s.sprint.words=38;
 assert.match(focusText(s,true),/Bloque 1\/4.*38 pal/);stepSprint(s.sprint,61000,14000);
 assert.match(focusText(s,false),/Pausa.*Descanso/);s.focusMode.counter='project';assert.equal(focusText(s,true),'0 / 500 palabras');
 s.focusMode.counter='off';assert.equal(focusText(s,false),'');
 s.focusMode.counter='auto';s.sprint.done='manual';assert.equal(focusText(s,false),'0 / 500 palabras');
});
test('0.17 · alternar conserva la configuración y el progreso incluso empezando minimizada',async()=>{
 const prev={...restore(),mini:true,achievementPopup:true,pausedEffects:['hair'],contrast:true,motion:false};
 const {p,at}=clocked(prev);await p.onload();p.state.sprint=newSprint('words',{target:5});p.runSprint();
 p.toggleFocusMode();assert.equal(panelMini(p.state),false);p.advance(3);at(2000);p.advance(3);
 assert.equal(p.state.sprint.done,'goal');assert.equal(p.state.sprint.active,2000);
 assert.equal(p.state.words,6);assert.equal(p.state.sprint.words,6);
 p.toggleFocusMode();assert.ok(panelMini(p.state));
 for(const k of ['mini','achievementPopup','pausedEffects','contrast','motion','corner','size'])assert.deepEqual(p.state[k],prev[k]);
 await p.onunload();
});
test('0.17 · sin avisos ni celebraciones, diario intacto, recarga y reinicio total',async()=>{
 const {p,files}=await resetFixture();p.setFocusMode({enabled:true,opacity:25,counter:'off'});
 p.line={hidden:true};p.say('flow');assert.ok(p.line.hidden);assert.equal(p.state.diary.at(-1).kind,'flow');
 await p.persist();const saved=restore(JSON.parse(files.get(mainPath)));assert.deepEqual(saved.focusMode,p.state.focusMode);
 p.line=null;assert.equal(await p.resetAll('ELIMINAR'),'ok');assert.equal(p.state.focusMode,undefined);await p.onunload();
});
test('0.17 · no se aceptan modos inválidos ni opacidades invisibles',()=>{
 const v={enabled:true,opacity:100,counter:'auto'};assert.deepEqual(readFocusMode(v),v);
 for(const x of [{opacity:0},{opacity:101},{opacity:50.5},{counter:'other'},{enabled:'true'}])assert.throws(()=>restore({...restore(),focusMode:{...v,...x}}));
});
test('0.17 · recarga inmediata espera el guardado pendiente antes de leer la partida',async()=>{
 const first=clocked(restore());await first.p.onload();
 const second=clocked();second.p.app.vault=first.p.app.vault;
 const write=first.p.saveData;let release;
 const delay=new Promise(resolve=>{release=resolve;});
 first.p.saveData=async data=>{await delay;await write(data);};
 first.p.state.sprint=newSprint('pomo');first.p.runSprint();first.p.advance(7);first.at(1200);
 const stop=first.p.onunload(),start=second.p.onload();release();await Promise.all([stop,start]);
 assert.equal(second.p.state.words,7);assert.equal(second.p.state.sprint.elapsed,1200);assert.ok(!second.p.sprintClock);
 await second.p.onunload();
});

test('0.18 · migración exacta de 0.17 sin inventar escenas ni alterar Pomodoro, diario o rival',async()=>{
 const prev=process.env.CAMENA_CHECK_17?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_17,'utf8')):{...restore(),version:30,sprint:newSprint('pomo')};
 const {p,files}=setup(prev);await p.onload();
 assert.deepEqual(p.state,{...prev,version:32});assert.equal(files.get(p.dir+'/data-v0.17.0.backup.json'),JSON.stringify(prev,null,2));
 assert.ok(!p.state.diary?.some(x=>x.scene));assert.equal(dueMemory(p.state),undefined);
 await p.onunload();
});
test('0.18 · una publicación preserva escena, trazo, firma, rango y estante sin texto del editor',async()=>{
 const {p,writes}=clocked({...restore(),goal:2});await p.onload();
 sendTx(tr('','fragmento confidencialísimo'));p.flushWords();
 const row=p.state.diary.find(x=>x.scene);assert.ok(row);const old=structuredClone(row);
 assert.equal(row.scene.key,capsuleKey(p.state.books[0]));assert.equal(row.scene.number,1);assert.equal(row.scene.total,2);
 assert.deepEqual(row.scene.gear,displayGear(p.state));assert.equal(row.scene.rank,standing(p.state).title);
 assert.equal(row.scene.spines[0],p.state.books[0].seed);
 assert.doesNotMatch(JSON.stringify(old),/fragmento|confidencialísimo/);
 p.state.name='Luz';p.state.language='en';p.state.gear.hair='short';await p.persist();await p.onunload();
 const copy=setup(writes.at(-1));await copy.p.onload();assert.deepEqual(copy.p.state.diary.find(x=>x.scene),old);
 assert.equal(copy.p.state.history.enabled,false);await copy.p.onunload();setLanguage('es');
});
test('0.18 · calendario local a los 30 y 100 días, aniversarios, año bisiesto y sin adelantos',()=>{
 setLanguage('es');const at='2024-02-29T23:59:59';
 assert.equal(memoryAge(at,new Date(2024,2,29)), '');assert.match(memoryAge(at,new Date(2024,2,30)),/30/);
 assert.match(memoryAge(at,new Date(2024,5,8)),/100/);assert.equal(memoryAge(at,new Date(2024,5,9)),'');
 assert.match(memoryAge(at,new Date(2025,1,28)),/un año/);assert.equal(memoryAge(at,new Date(2025,2,1)),'');
 assert.match(memoryAge(at,new Date(2028,1,29)),/4 años/);assert.equal(memoryAge(at,new Date(2023,1,28)),'');
});
test('0.18 · sin duplicar recuerdos en recarga, al retroceder el reloj o al coincidir obras',async()=>{
 const {p}=clocked({...restore(),goal:1});await p.onload();p.credit(1);p.selectProject('Segunda',1);p.credit(1);
 const day=new Date();day.setDate(day.getDate()+30);
 assert.ok(p.checkMemories(day));assert.ok(!p.checkMemories(day));const saved=restore(p.state);
 assert.equal(saved.diary.filter(x=>x.kind==='memory').length,1);assert.equal(dueMemory(saved,day),undefined);
 const copy=setup(saved);await copy.p.onload();assert.equal(copy.p.checkMemories(day),false);
 await copy.p.onunload();await p.onunload();
});
test('0.18 · borrar una escena conserva el libro, el ingreso, las otras escenas y los datos de carrera',async()=>{
 const {p,files}=clocked({...restore(),goal:500});await p.onload();p.credit(500);p.selectProject('Otra',1000);p.credit(1000);
 const s=p.state,books=structuredClone(s.books),units=p.units,record=structuredClone(s.record);
 const key=capsuleKey(books[0]);assert.ok(forgetScene(s,key));assert.ok(!forgetScene(s,key));
 await p.persist(true);assert.equal(files.get(mainPath),files.get(recoveryPath));
 assert.deepEqual(s.books,books);assert.equal(p.units,units);assert.deepEqual(s.record,record);
 assert.equal(s.diary.filter(x=>x.scene).length,1);
 await p.removeBook(s.books[1]);assert.ok(!s.diary.some(x=>x.scene));await p.onunload();
});
test('0.18 · se rechazan referencias de escena corruptas y el reinicio borra las cápsulas',async()=>{
 const {p}=await resetFixture();p.selectProject('Obra nueva',500);p.credit(500);
 const s=p.state;assert.ok(s.diary.some(x=>x.scene));
 for(const patch of [{key:'x'},{gear:{}},{spines:[]},{total:-1}]){
  const raw=structuredClone(s);Object.assign(raw.diary.find(x=>x.scene).scene,patch);assert.throws(()=>restore(raw));
 }
 assert.equal(await p.resetAll('ELIMINAR'),'ok');assert.equal(p.state.diary,undefined);await p.onunload();
});
test('0.18 · recuperar desde data-recovery conserva las escenas, sin repetir ni atribuirlas a obras antiguas',async()=>{
 const {p,files}=clocked({...restore(),goal:5});await p.onload();p.credit(5);await p.persist();
 const s=p.state,original=structuredClone(s.diary.find(x=>x.scene));assert.ok(original);
 p.selectProject('Siguiente',60);await p.persist();await p.onunload();
 const raw=JSON.parse(files.get(recoveryPath));const restored=setup(raw);await restored.p.onload();
 assert.ok(!restored.p.closed);assert.deepEqual(restored.p.state.diary.find(x=>x.scene),original);
 restored.p.state.diary=[];await restored.p.persist(true);await restored.p.onunload();
 assert.deepEqual(JSON.parse(restored.files.get(recoveryPath)).diary,[]);
 assert.equal(JSON.parse(restored.files.get(mainPath)).books.length,1);
});
test('0.18 · el estante conserva los doce lomos visibles aunque se quite otro libro',async()=>{
 const {p}=clocked({...restore(),goal:1});await p.onload();p.credit(1);
 for(let i=2;i<=15;i++){p.selectProject('Obra '+i,1);p.credit(1);}
 const s=p.state,scene=structuredClone(s.diary.filter(x=>x.scene).at(-1).scene);
 assert.deepEqual(scene.spines,s.books.slice(-12).map(x=>x.seed));
 await p.removeBook(s.books[10]);assert.deepEqual(restore(s).diary.filter(x=>x.scene).at(-1).scene,scene);
 assert.equal(s.diary.filter(x=>x.scene).length,14);await p.onunload();
});

test('0.19 · migración exacta desde 0.18, respaldo y segunda apertura',async()=>{
 const prev=process.env.CAMENA_CHECK_18?JSON.parse(fs.readFileSync(process.env.CAMENA_CHECK_18)):{...restore(),version:31};
 const {p,files}=setup(prev);await p.onload();
 assert.deepEqual(p.state,{...prev,version:32});
 assert.equal(files.get(p.dir+'/data-v0.18.0.backup.json'),JSON.stringify(prev,null,2));
 assert.deepEqual(restore(p.state),p.state);await p.onunload();
});
const sample19={title:'Obra',goal:500,units:1000,date:'2025-01-01T00:00:00Z',seed:0,launch:0};
const future19=Date.parse(sample19.date)+365*86400000;
test('0.19 · dieciséis sellos, alcance, calidad independiente y resurgimiento',()=>{
 const seen=new Set();
 for(let seed=1;seed<=500;seed++){
  const b={...sample19,seed},high={...b,launch:11};
  seen.add(imprint(b));seen.add(imprint(high));
  assert.ok(imprint(high)>=imprint(b));
  const r=reception(b,0,future19),long=reception({...b,goal:80000},0,future19);
  assert.ok(r.sales<long.sales&&long.sales<=r.sales*1.46);
  assert.equal(long.score,r.score);assert.equal(r.score,reception(high,11,future19).score);
  assert.ok(reception(b,11,future19).sales>r.sales);
  assert.ok(reception(high,11,future19).sales>r.sales);
  assert.equal(imprint({...b,title:'Otro título'}),imprint(b));
 }
 assert.equal(seen.size,16);assert.equal(new Set(publishers.map(x=>x[1])).size,16);
});
test('0.19 · reseñas estables y crecimiento sin conexión, sin fecha inventada',()=>{
 for(let seed=1;seed<=120;seed++){
  const b={...sample19,seed},start=reception(b,0,Date.parse(b.date)),end=reception(b,0,future19);
  assert.ok(end.sales>start.sales&&end.votes>=start.votes&&end.editions>=start.editions);
  const first=reviews(b,start),later=reviews(b,end);
  assert.deepEqual(later.slice(0,first.length),first);
  assert.equal(new Set(later.map(x=>x.line)).size,later.length);
  assert.equal(new Set(later.map(x=>x.name)).size,later.length);
  assert.deepEqual(reception({...b,date:null},0,future19),start);
  setLanguage('en');assert.notEqual(reviews(b,start)[0].line,first[0].line);setLanguage('es');
 }
});
test('0.19 · ingreso intacto, premios únicos, reinicio y recarga',async()=>{
 const {p}=clocked();await p.onload();const s=p.state;
 for(let i=0;i<40;i++){p.selectProject('Libro '+i,500);p.advance(500);}
 const initial=s.coins,units=p.units,snapshot=structuredClone(s.books);
 const when=Date.now()+365*86400000;
 readership(s,when);
 assert.ok(s.achievements.ever.includes('sales-1')&&s.achievements.ever.includes('readers-1'));
 assert.equal(s.coins-standing(s).paid,0);assert.equal(p.units,units);assert.ok(s.coins>=initial);
 assert.deepEqual(s.books,snapshot);
 const paid=s.coins,again=restore(s);assert.equal(readership(again,when),false);assert.equal(again.coins,paid);
 await p.resetAwards();assert.equal(readership(s,when),false);assert.equal(s.coins,paid);
 assert.ok(!earned(s.achievements).includes('sales-1'));assert.deepEqual(restore(s),s);await p.onunload();
});
test('0.19 · rechaza datos editoriales dañados, conserva la cápsula y el rango original',async()=>{
 const {p}=clocked({...restore(),goal:500});await p.onload();p.advance(500);
 const s=p.state,book=s.books[0],saved=restore(s);assert.equal(book.launch,saved.books[0].launch);
 assert.deepEqual(saved.diary,s.diary);assert.ok(saved.diary.some(x=>x.scene));
 for(const launch of [-1,11.5,12,'7'])assert.throws(()=>restore({...s,books:[{...book,launch}]}));
 for(const sales of [-1,3.7,'42'])assert.throws(()=>restore({...s,achievements:{...s.achievements,sales}}));
 await p.onunload();
});
test('0.19 · las ventas no pagan por ejemplar y cada premio se cobra una sola vez',()=>{
 const s=restore();
 s.books=[{...sample19,seed:1}];
 readership(s,Date.parse(sample19.date));assert.equal(s.coins,0);
 const catalog=Array.from({length:500},(_,seed)=>({...sample19,seed}));
 const modest=catalog.filter(b=>reception(b,0,future19).score<40);
 s.books=modest.slice(0,60);readership(s,future19);assert.equal(s.coins,500);
 const favorite=catalog.find(b=>{const r=reception(b,0,future19);return r.score>=45&&r.votes>=100;});
 s.books.push(favorite);readership(s,future19);assert.equal(s.coins,1300);
 readership(s,future19+3650*86400000);assert.equal(s.coins,1300);
});
