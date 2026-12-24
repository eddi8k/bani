import test from 'node:test';import eq from 'node:assert/strict';import * as C from '../core.js';
const T='2026-12-24',mk=(d={})=>C.norm({acc:[{id:'cash',name:'Cash',cur:'RON',start:10000},{id:'card',name:'Card',cur:'RON',start:100000},{id:'eur',name:'Euro',cur:'EUR',start:5000}],...d,set:{eur:5,...d.set}});
let n=0;const x=(type,amt,date,o={})=>({id:'t'+ ++n,ts:n,type,amt,met:'card',cat:'Altele',note:'',date,...o});
test('sume și calculator',()=>{for(const[a,b]of[['12,5',1250],['1.500',150000],['1.234,56',123456],['1,234.56',123456],['12+8,50+30',5050],['3x12,50',3750],['100-20×2',6000],['12+',1200]])eq.equal(C.calc(a),b,a);for(const a of['','abc','5+abc','5÷0'])eq.ok(isNaN(C.calc(a)),a)});
test('datele din versiunea 3 se păstrează',()=>{
  const old={tx:[x('inc',150000,'2026-12-01'),x('tr',20000,'2026-12-02'),x('sav',15000,'2026-12-03'),x('sav',5000,'2026-12-04',{out:true})],set:{cash:5000,card:10000,sav:2000,goal:300000,bud:100000,pct:15}};
  const S=C.norm(old),b=C.bal(S);eq.deepEqual(b.acc,{cash:25000,card:130000-0});eq.equal(b.sav,12000);eq.equal(b.total,167000);
  const g=C.goals(S,T);eq.equal(g.list[0].have,12000);eq.equal(g.free,0);eq.equal(S.set.bud,100000);eq.equal(S.set.pct,15);
  eq.deepEqual(C.norm(JSON.parse(JSON.stringify(S))),S)});
test('euro și transferuri între conturi',()=>{
  const S=mk({tx:[x('tr',50000,'2026-12-05',{to:'eur',amt2:10000}),x('exp',2000,'2026-12-06',{met:'eur',ron:10000,rate:5})]}),b=C.bal(S);
  eq.deepEqual(b.acc,{cash:10000,card:50000,eur:13000});eq.equal(b.total,10000+50000+65000);eq.equal(C.stats(S,'2026-12').exp,10000)});
test('luna care începe pe 15',()=>{const S=mk({set:{day:15}});eq.equal(C.per(S,'2026-12-14'),'2026-11');eq.equal(C.per(S,'2027-01-03'),'2026-12');eq.deepEqual(C.range(S,'2026-12'),['2026-12-15','2027-01-14']);
  const F=mk();eq.deepEqual(C.range(F,'2027-02'),['2027-02-01','2027-02-28'])});
test('nota împărțită: doar partea ta e cheltuială',()=>{
  const e=x('exp',12000,'2026-12-10'),s=C.split(12000,['Ana','Mihai']);eq.deepEqual(s,{each:4000,mine:4000});eq.deepEqual(C.split(10000,['a','b']),{each:3333,mine:3334});
  const debts=['Ana','Mihai'].map((who,i)=>({id:'d'+i,who,amt:4000,dir:'in',kind:'split',src:e.id}));
  let S=mk({tx:[e],debts});eq.equal(C.stats(S,'2026-12').exp,4000);eq.equal(C.bal(S).acc.card,88000);eq.equal(C.owed(S).inSum,8000);
  S=mk({tx:[e,x('deb',1500,'2026-12-12',{debt:'d0'})],debts});eq.equal(C.owed(S).inSum,6500);eq.equal(C.bal(S).acc.card,89500);eq.equal(C.stats(S,'2026-12').inc,0);
  const p=C.dropTx(S,e);eq.equal(p.tx.length,0);eq.equal(p.debts.length,0)});
test('împrumut dat și primit înapoi nu e venit',()=>{
  const S=mk({tx:[x('deb',5000,'2026-12-01',{id:'o',debt:'d',out:true}),x('deb',5000,'2026-12-09',{debt:'d'})],debts:[{id:'d',who:'Ana',amt:5000,dir:'in',kind:'loan',open:'o'}]});
  eq.equal(C.bal(S).acc.card,100000);eq.equal(C.owed(S).inSum,0);eq.equal(C.stats(S,'2026-12').exp,0)});
test('bugetul scade ce urmează, cheltuielile rare și evenimentele separate',()=>{
  const S=mk({set:{bud:100000},rec:[{id:'r',type:'exp',amt:13000,met:'card',cat:'Sală',note:'',day:28,last:'2026-11'},{id:'q',type:'exp',amt:5000,met:'card',cat:'Facturi',note:'',day:3,last:'2026-12'}],
    rare:[{id:'c',name:'Taxă',amt:60000,by:'2027-12-20',from:'2026-12'}],ev:[{id:'v',name:'Vacanță',bud:50000,from:'2026-12-20',to:'2027-01-10'}],
    tx:[x('exp',30000,'2026-12-10'),x('exp',18000,'2026-12-22',{ev:'v'})]}),b=C.budget(S,T);
  eq.equal(b.spent,30000);eq.equal(b.up,13000);eq.equal(b.rare,Math.ceil(60000/13));eq.equal(b.left,100000-30000-13000-b.rare);eq.equal(b.days,8);eq.equal(b.perDay,Math.floor(b.left/800)*100);
  const e=C.evStats(S,S.ev[0],T);eq.equal(e.left,32000);eq.equal(e.days,18);eq.ok(e.on);
  eq.equal(C.rareFrom(S,T,'2027-12-20'),'2027-01');eq.equal(C.rarePer(S,{amt:60000,by:'2027-12-20',from:'2027-01'}),5000);eq.equal(C.rareFrom(S,T,'2026-12-30'),'2026-12')});
test('plățile lunare: o singură dată, și în luni scurte',()=>{
  let S=mk({rec:[{id:'r',type:'exp',amt:100,met:'eur',cat:'X',note:'',day:31,last:'2026-11'}]});const r=C.dueRec(S,'2027-03-05');eq.deepEqual(r.add.map(t=>t.date),['2026-12-31','2027-01-31','2027-02-28']);eq.equal(r.add[0].ron,500);
  S={...S,...r.patch};eq.equal(C.dueRec(S,'2027-03-05'),null)});
test('cheltuială rară anuală, plătită și apoi ștearsă',()=>{
  const old={by:'2026-12-20',from:'2026-01',done:false},t=x('exp',60000,T,{rare:'c'}),r={id:'c',name:'T',amt:60000,by:'2027-12-20',from:'2027-01',done:false,prev:old,paidKey:'2026-12',last:t.id};
  const S=mk({rare:[r],tx:[t]});eq.equal(C.rareMonth(S,r,'2026-12'),5000);eq.equal(C.rareMonth(S,r,'2027-01'),5000);const p=C.dropTx(S,t).rare[0];eq.equal(p.by,'2026-12-20');eq.equal(p.prev,null)});
test('ținte cu termen, rotunjiri, prognoză, meditații',()=>{
  const S=mk({goals:[{id:'g',name:'Laptop',amt:400000,by:'2027-06-01',start:10000}],set:{round:500,rf:'2026-12-01',sav:20000},
    tx:[x('sav',30000,'2026-12-05',{goal:'g'}),x('exp',1230,'2026-12-10'),x('exp',2000,'2026-12-11'),x('exp',800,'2026-12-12')],
    studs:[{id:'a',name:'Andrei',price:12000,mins:90}],less:[{id:'l1',stud:'a',date:'2026-12-01',mins:90,amt:12000},{id:'l2',stud:'a',date:'2026-12-08',mins:90,amt:12000,tx:'sters'}]});
  const g=C.goals(S,T);eq.equal(g.list[0].have,40000);eq.equal(g.list[0].month,60000);eq.equal(g.free,10000);
  eq.equal(C.rounded(S),270+0+200);const l=C.lessons(S,'2026-12');eq.equal(l.hour,8000);eq.equal(C.owed(S).inSum,24000);
  const f=C.forecast(S,T);eq.equal(f.exp,Math.round(4030/24*31/100)*100);eq.equal(C.forecast(S,'2026-12-03'),null)});
test('prețuri ținute minte',()=>{const S=mk({tx:[x('exp',2800,'2026-10-01',{note:'Shaorma'}),x('exp',3200,'2026-12-01',{note:'shaorma '}),x('exp',5000,'2026-10-01',{note:'Lidl'}),x('exp',15000,'2026-11-01',{note:'Lidl'})]});
  const p=C.prices(S);eq.equal(p.length,1);eq.deepEqual([p[0].a,p[0].b,p[0].n],[2800,3200,2])});
const imp=(csv,S=mk())=>{const r=C.parseCSV(csv);return C.csvItems(S,r,C.csvCols(r),'card')};
test('extras tip Revolut',()=>{const i=imp(`Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance
CARD_PAYMENT,Current,2026-12-01 10:00:00,2026-12-02 09:00:00,Lidl,-45.30,0.00,RON,COMPLETED,100
CARD_PAYMENT,Current,2026-12-01 10:00:00,2026-12-02 09:00:00,Lidl,-45.30,0.00,RON,COMPLETED,54.70
ATM,Current,2026-12-03 10:00:00,2026-12-03 10:00:00,Cash withdrawal at BCR,-200.00,2.00,RON,COMPLETED,0
TOPUP,Current,2026-12-04 10:00:00,2026-12-04 10:00:00,"Payment from ION, POP",1500.00,0.00,RON,COMPLETED,0
CARD_PAYMENT,Current,2026-12-05 10:00:00,,Bolt,-20.00,0.00,RON,REVERTED,
CARD_PAYMENT,Current,2026-12-05 10:00:00,2026-12-05 10:00:00,Steam,-9.99,0.00,EUR,COMPLETED,1`);
  eq.deepEqual(i.map(t=>[t.date,t.v,t.type,t.cat,t.on]),[['2026-12-02',-4530,'exp','Mâncare',true],['2026-12-02',-4530,'exp','Mâncare',true],['2026-12-03',-20200,'tr','Transfer',true],['2026-12-04',150000,'inc','Altele',true],['2026-12-05',-999,'exp','Distracție',false]]);eq.notEqual(i[0].key,i[1].key)});
test('extras cu debit și credit, antet și punct la mii',()=>{const i=imp(`Extras de cont;;;;;
Titular;POPESCU;;;;
Data tranzactie;Data valuta;Descriere;Referinta;Debit;Credit
01.12.2026;01.12.2026;"MEGA IMAGE 0123";X1;-1.234,50;
02/12/2026;02/12/2026;Incasare;X2;;2.000,00
03.12.2026;03.12.2026;Uber trip;X3;18,00;`);
  eq.deepEqual(i.map(t=>[t.date,t.v,t.cat]),[['2026-12-01',-123450,'Mâncare'],['2026-12-02',200000,'Altele'],['2026-12-03',-1800,'Transport']])});
test('extras cu luna scrisă și detalii pe rândul de jos',()=>{const i=imp(`Data,,Detalii tranzactie,,Debit,Credit
23 decembrie 2026,,Cumparare POS,,"12,50",
,,Terminal: 5 TO GO,,,
5 noiembrie 2026,,Incasare,,,"1.000,00"`);eq.equal(i.length,2);eq.equal(i[0].v,-1250);eq.ok(i[0].desc.includes('5 TO GO'));eq.equal(i[1].date,'2026-11-05')});
test('importul nu dublează',()=>{const csv='Data;Descriere;Suma\n10.12.2026;Lidl Titan;-45,30\n10.12.2026;Lidl Titan;-45,30',S=mk({tx:[x('exp',4530,'2026-12-09',{note:'lidl'})]});
  let i=imp(csv,S);eq.deepEqual(i.map(t=>t.on),[false,true]);
  S.tx.push({...x('exp',4530,'2026-12-10'),imp:i[1].key});i=imp(csv,S);eq.deepEqual(i.map(t=>t.on),[false,false])});
