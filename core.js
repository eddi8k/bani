// Calculele aplicației, fără interfață. Sumele sunt numere întregi: bani sau cenți.
// S = toate datele. Soldurile și totalurile nu se salvează, ies mereu din tranzacții.

/* ---- Date calendaristice: texte 'YYYY-MM-DD', luni 'YYYY-MM' ---- */
const pad=n=>String(n).padStart(2,'0');
const D=s=>new Date(s+'T12:00');
export const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const addD=(s,k)=>{const x=D(s);x.setDate(x.getDate()+k);return ymd(x)};
export const addM=(m,k)=>{const[y,o]=m.split('-').map(Number);return ymd(new Date(y,o-1+k,1)).slice(0,7)};
export const diffD=(a,b)=>Math.round((D(b)-D(a))/864e5);
export const diffM=(a,b)=>{const[y,m]=a.split('-').map(Number),[z,n]=b.split('-').map(Number);return(z-y)*12+n-m};
const lastDay=m=>{const[y,o]=m.split('-').map(Number);return new Date(y,o,0).getDate()};
export const onDay=(m,d)=>m+'-'+pad(Math.min(d,lastDay(m)));
const isD=s=>/^\d{4}-\d\d-\d\d$/.test(s);

/* ---- Sume scrise de mână ---- */
// 12,5 și 12.50 au zecimale; 1.500 și 1,500 înseamnă o mie cinci sute.
export function num(s){
  s=String(s).replace(/\s|lei|€/gi,'');const m=s.match(/^(.*)[.,](\d{1,2})$/);
  s=m?m[1].replace(/[.,]/g,'')+'.'+m[2]:s.replace(/[.,]/g,'');
  return/^\d*\.?\d+$/.test(s)?Math.round(parseFloat(s)*100):NaN}
export const isSum=s=>/[+\-−–×x*÷/:]/i.test(String(s));
// 12+8,50×2 : întâi înmulțirea și împărțirea. Un semn rămas la final se ignoră.
export function calc(s){
  s=String(s).replace(/\s|lei|€/gi,'').replace(/[x*]/gi,'×').replace(/[/:]/g,'÷').replace(/[−–]/g,'-').replace(/[+\-×÷]+$/,'');
  const p=s.split(/([+\-×÷])/);let sum=0,cur=num(p[0]);
  for(let i=1;i<p.length;i+=2){const b=num(p[i+1]);
    if(p[i]==='×')cur=cur*b/100;else if(p[i]==='÷')cur=b?cur/(b/100):NaN;else{sum+=cur;cur=p[i]==='-'?-b:b}}
  return Math.round(sum+cur)}

/* ---- Citirea datelor, inclusiv din versiunile vechi ---- */
export const KEYS=['tx','set','todo','rec','acc','fav','goals','debts','studs','less','wish','rare','ev','rev'];
const TODO=[['d1','Notează cheltuielile cash în aceeași zi'],['d2','Uită-te pe rezumat la final de lună']];
const arr=x=>Array.isArray(x)?x.filter(Boolean):[];
export function norm(d={}){
  const set={sav:0,bud:0,pct:10,day:1,round:0,rf:'',eur:0,hide:false,met:'card',cb:{},...d.set};
  let acc=arr(d.acc).filter(a=>a.id&&a.name);
  if(!acc.length)acc=[{id:'cash',name:'Cash',cur:'RON',start:set.cash||0},{id:'card',name:'Card',cur:'RON',start:set.card||0}];
  delete set.cash;delete set.card;
  const ids=new Set(acc.map(a=>a.id));if(!ids.has(set.met))set.met=acc[0].id;
  let goals=arr(d.goals),tx=arr(d.tx).filter(t=>['inc','exp','tr','sav','deb'].includes(t.type)&&t.amt>0&&ids.has(t.met)&&isD(t.date))
    .map(t=>t.type==='tr'&&!t.to?{...t,to:t.met==='cash'?'card':'cash'}:t);
  // Ținta unică din versiunea 3 devine prima țintă, cu tot ce era deja strâns.
  if(!d.goals&&set.goal>0){goals=[{id:'g0',name:'Economii',amt:set.goal,by:'',start:set.sav||0}];tx=tx.map(t=>t.type==='sav'&&!t.goal?{...t,goal:'g0'}:t)}
  delete set.goal;
  return{tx,set,acc,goals,
    todo:d.todo?arr(d.todo).filter(t=>t.id!=='d0'&&t.id!=='d3'):TODO.map(([id,text])=>({id,text,done:''})),
    rec:arr(d.rec).filter(r=>['inc','exp'].includes(r.type)&&r.amt>0&&r.day>0&&ids.has(r.met)&&/^\d{4}-\d\d$/.test(r.last)),
    fav:arr(d.fav),debts:arr(d.debts),studs:arr(d.studs),less:arr(d.less),wish:arr(d.wish),rare:arr(d.rare),ev:arr(d.ev),rev:d.rev||{}}}

/* ---- Luna ta: începe în ziua aleasă în Setări ---- */
export const per=(S,date)=>+date.slice(8)>=S.set.day?date.slice(0,7):addM(date.slice(0,7),-1);
export const range=(S,k)=>{const p='-'+pad(S.set.day);return[k+p,addD(addM(k,1)+p,-1)]};

/* ---- Valori în lei ---- */
export const accOf=(S,id)=>S.acc.find(a=>a.id===id)||S.acc[0];
export const toRon=(S,met,amt)=>accOf(S,met).cur==='EUR'?Math.round(amt*(S.set.eur||0)):amt;
export const val=t=>t.ron??t.amt;
const memo=new WeakMap();
function shares(S){let m=memo.get(S.debts);if(!m){m={};for(const d of S.debts)if(d.src)m[d.src]=(m[d.src]||0)+d.amt;memo.set(S.debts,m)}return m}
// Partea ta dintr-o cheltuială: la o notă împărțită, fără ce îți datorează ceilalți.
export const own=(S,t)=>Math.max(0,val(t)-(shares(S)[t.id]||0));

export function bal(S){
  const a={};for(const x of S.acc)a[x.id]=x.start||0;let sav=S.set.sav||0;
  for(const t of S.tx)switch(t.type){
    case'inc':a[t.met]+=t.amt;break;
    case'exp':a[t.met]-=t.amt;break;
    case'tr':a[t.met]-=t.amt;if(t.to in a)a[t.to]+=t.amt2??t.amt;break;
    case'deb':a[t.met]+=t.out?-t.amt:t.amt;break;
    case'sav':a[t.met]+=t.out?t.amt:-t.amt;sav+=t.out?-val(t):val(t)}
  return{acc:a,sav,total:sav+S.acc.reduce((s,x)=>s+toRon(S,x.id,a[x.id]),0)}}

export function stats(S,k,days=99){
  const[from,end]=range(S,k),to=days<99?addD(from,days-1):end;
  const r={inc:0,exp:0,sav:0,want:0,need:0,n:0,cats:{},met:{},days:{},tx:[]};
  for(const t of S.tx)if(t.date>=from&&t.date<=to&&t.date<=end){r.n++;r.tx.push(t);
    if(t.type==='inc')r.inc+=val(t);
    else if(t.type==='sav')r.sav+=t.out?-val(t):val(t);
    else if(t.type==='exp'){const v=own(S,t);r.exp+=v;r.cats[t.cat]=(r.cats[t.cat]||0)+v;r.met[t.met]=(r.met[t.met]||0)+v;r.days[t.date]=(r.days[t.date]||0)+v;if(t.want===1)r.want+=v;if(t.want===0)r.need+=v}}
  return r}

/* ---- Plăți lunare și ce urmează ---- */
export function dueRec(S,today){
  const add=[],rec=S.rec.map(r=>{r={...r};
    for(let m=addM(r.last,1);;m=addM(m,1)){const date=onDay(m,r.day);if(!(date<=today))break;
      const id=r.id+'-'+m,e=accOf(S,r.met).cur==='EUR';
      if(!S.tx.some(t=>t.id===id))add.push({id,ts:Date.now()+add.length,type:r.type,amt:r.amt,met:r.met,cat:r.cat,date,note:r.note,rec:r.id,...(e?{rate:S.set.eur,ron:toRon(S,r.met,r.amt)}:{}),...(r.want!=null?{want:r.want}:{})});
      r.last=m}
    return r});
  return add.length?{add,patch:{tx:[...S.tx,...add],rec}}:null}
export function upcoming(S,today){
  const end=range(S,per(S,today))[1],out=[];
  for(const r of S.rec)for(let m=addM(r.last,1);;m=addM(m,1)){const date=onDay(m,r.day);if(!(date<=end))break;
    if(date>today)out.push({id:r.id,type:r.type,amt:toRon(S,r.met,r.amt),date,name:r.note||r.cat})}
  return out.sort((a,b)=>a.date.localeCompare(b.date))}

/* ---- Cheltuieli rare, împărțite pe luni ---- */
// 600 de lei peste 12 luni înseamnă 50 pe lună, începând de luna viitoare.
export const rareFrom=(S,today,by)=>{const k=per(S,today);return diffM(k,per(S,by))>0?addM(k,1):k};
const share=(S,r,k)=>{const to=per(S,r.by);return k>=r.from&&k<=to?Math.ceil(r.amt/(diffM(r.from,to)+1)):0};
export const rareMonth=(S,r,k)=>(r.done?0:share(S,r,k))||(r.paidKey===k&&r.prev?share(S,{...r,...r.prev},k):0);
export const rarePer=(S,r)=>Math.ceil(r.amt/(Math.max(0,diffM(r.from,per(S,r.by)))+1));

/* ---- Bugetul: ce poți cheltui, după ce scazi ce urmează ---- */
const evBud=S=>new Set(S.ev.filter(e=>e.bud>0).map(e=>e.id));
export function budget(S,today){
  const k=per(S,today),st=stats(S,k),ev=evBud(S),spent=st.tx.reduce((s,t)=>s+(t.type==='exp'&&!t.rare&&!ev.has(t.ev)?own(S,t):0),0);
  const up=upcoming(S,today).filter(x=>x.type==='exp').reduce((s,x)=>s+x.amt,0),rare=S.rare.reduce((s,r)=>s+rareMonth(S,r,k),0);
  const bud=S.set.bud,left=bud-spent-up-rare,days=diffD(today,range(S,k)[1])+1;
  return{bud,spent,up,rare,left,days,perDay:left>0?Math.floor(left/days/100)*100:0}}
export function evStats(S,e,today){
  const tx=S.tx.filter(t=>t.ev===e.id),spent=tx.reduce((s,t)=>s+(t.type==='exp'?own(S,t):0),0),left=(e.bud||0)-spent;
  const days=e.to&&e.to>=today?diffD(e.from&&e.from>today?e.from:today,e.to)+1:0;
  return{tx,spent,left,days,perDay:left>0&&days?Math.floor(left/days/100)*100:0,on:!!(e.from&&e.from<=today&&(!e.to||today<=e.to))}}

// Cum se termină luna în ritmul de acum. Plățile lunare și cele rare nu intră în ritm.
export function forecast(S,today){
  const k=per(S,today),[a,b]=range(S,k),e=diffD(a,today)+1,n=diffD(a,b)+1;if(e<5||e>=n)return null;
  let fix=0,v=0,inc=0;for(const t of stats(S,k).tx){if(t.type==='inc')inc+=val(t);if(t.type==='exp'){if(t.rec||t.rare||t.date>today)fix+=own(S,t);else v+=own(S,t)}}
  if(!v)return null;for(const x of upcoming(S,today))x.type==='exp'?fix+=x.amt:inc+=x.amt;
  const exp=Math.round((v/e*n+fix)/100)*100;return{exp,left:Math.round((inc-exp)/100)*100}}

/* ---- Economii, ținte, rotunjiri ---- */
const mean=a=>a.length?Math.round(a.reduce((x,y)=>x+y)/a.length):0;
const past=(S,today)=>[1,2,3].map(i=>stats(S,addM(per(S,today),-i)));
export const avgExp=(S,today)=>mean(past(S,today).map(s=>s.exp).filter(Boolean));
export const savRate=(S,today)=>mean(past(S,today).map(s=>s.sav).filter(x=>x>0))||Math.max(0,stats(S,per(S,today)).sav);
export function goals(S,today){
  const got={};for(const t of S.tx)if(t.type==='sav'&&t.goal)got[t.goal]=(got[t.goal]||0)+(t.out?-val(t):val(t));
  const list=S.goals.map(g=>{const have=(g.start||0)+(got[g.id]||0),left=Math.max(0,g.amt-have);
    const n=g.by?Math.max(1,diffM(per(S,today),per(S,g.by))):0;return{...g,have,left,late:!!(g.by&&left&&g.by<today),month:n?Math.ceil(left/n/100)*100:0}});
  return{list,free:bal(S).sav-list.reduce((s,g)=>s+g.have,0)}}
// Diferența până la 5 sau 10 lei, strânsă de când ai pornit rotunjirea, minus ce ai mutat deja.
export function rounded(S){
  const r=S.set.round;if(!r)return 0;let x=0;
  for(const t of S.tx){if(t.type==='exp'&&t.date>=S.set.rf&&!t.adj){const v=val(t);x+=Math.ceil(v/r)*r-v}if(t.type==='sav'&&t.rnd)x-=val(t)}
  return Math.max(0,x)}

/* ---- Datorii și meditații ---- */
export const debtLeft=(S,d)=>Math.max(0,d.amt-S.tx.reduce((s,t)=>s+(t.debt===d.id&&t.id!==d.open?val(t):0),0));
export const isPaid=(S,l)=>!!l.tx&&S.tx.some(t=>t.id===l.tx);
export function studDue(S,id){const list=S.less.filter(l=>l.stud===id&&!isPaid(S,l));return{list,amt:list.reduce((s,l)=>s+l.amt,0)}}
export function owed(S){
  const d=S.debts.map(x=>({...x,left:debtLeft(S,x)})).filter(x=>x.left>0),st=S.studs.map(s=>({...s,...studDue(S,s.id)})).filter(s=>s.amt>0);
  return{in:d.filter(x=>x.dir==='in'),out:d.filter(x=>x.dir==='out'),studs:st,
    inSum:d.reduce((s,x)=>s+(x.dir==='in'?x.left:0),0)+st.reduce((s,x)=>s+x.amt,0),outSum:d.reduce((s,x)=>s+(x.dir==='out'?x.left:0),0)}}
export function lessons(S,k){const[a,b]=range(S,k),l=S.less.filter(x=>x.date>=a&&x.date<=b),amt=l.reduce((s,x)=>s+x.amt,0),mins=l.reduce((s,x)=>s+x.mins,0);
  return{n:l.length,amt,mins,hour:mins?Math.round(amt*60/mins):0}}
// Ștergerea unei tranzacții ia cu ea datoriile făcute din ea și redeschide cheltuiala rară plătită.
export function dropTx(S,t){
  const gone=S.debts.filter(d=>d.src===t.id||d.open===t.id).map(d=>d.id),p={tx:S.tx.filter(x=>x.id!==t.id&&!(x.type==='deb'&&gone.includes(x.debt)))};
  if(gone.length)p.debts=S.debts.filter(d=>!gone.includes(d.id));
  if(t.rare)p.rare=S.rare.map(r=>r.last===t.id&&r.prev?{...r,...r.prev,last:'',prev:null,paidKey:''}:r);
  return p}
export const dropDebt=(S,d)=>({debts:S.debts.filter(x=>x.id!==d.id),tx:S.tx.filter(t=>t.id!==d.open&&!(t.type==='deb'&&t.debt===d.id))});
// Nota împărțită egal; banii care nu se împart exact rămân la tine.
export function split(total,names){const each=Math.floor(total/(names.length+1));return{each,mine:total-each*names.length}}

/* ---- Merită? și prețuri ---- */
export function worth(S,today,amt){
  const k=per(S,today),[a,b]=range(S,k),n=diffD(a,b)+1,day=S.set.bud?S.set.bud/n:avgExp(S,today)/30,act=S.studs.filter(s=>!s.off&&s.price),ses=act.length?mean(act.map(s=>s.price)):0,rate=savRate(S,today);
  const g=goals(S,today).list.find(x=>x.left>0);
  return{days:day?amt/day:0,ses:ses?amt/ses:0,after:S.set.bud?budget(S,today).left-amt:null,goal:g&&rate?{name:g.name,weeks:amt/rate*4.35}:null}}
export const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,' ').trim();
export function prices(S){
  const m={};for(const t of S.tx)if(t.type==='exp'&&t.note&&!t.rec&&!t.imp&&!t.adj)(m[fold(t.note)]??=[]).push(t);
  return Object.values(m).map(l=>{l.sort((a,b)=>a.date.localeCompare(b.date)||a.ts-b.ts);const v=l.map(t=>own(S,t));return{name:l.at(-1).note,n:l.length,a:v[0],b:v.at(-1),from:l[0].date,ok:v[0]>0&&v[0]!==v.at(-1)&&Math.max(...v)<=Math.min(...v)*1.6}})
    .filter(x=>x.n>1&&x.ok).sort((a,b)=>b.n-a.n).slice(0,5)}

/* ---- Extras de cont CSV ---- */
export function parseCSV(text){
  text=text.replace(/^\ufeff/,'');const head=text.split('\n').slice(0,30).join('\n'),sep=[';','\t',','].map(c=>[c,head.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[];let row=[],c='',q=false;
  for(let i=0;i<text.length;i++){const x=text[i];
    if(q){if(x==='"'){if(text[i+1]==='"'){c+='"';i++}else q=false}else c+=x}
    else if(x==='"')q=true;else if(x===sep){row.push(c.trim());c=''}
    else if(x==='\n'){row.push(c.trim());rows.push(row);row=[];c=''}else if(x!=='\r')c+=x}
  if(c||row.length){row.push(c.trim());rows.push(row)}
  return rows.filter(r=>r.some(Boolean))}
const LUNI=['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','noi','dec'],EN=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
export function csvDate(s){s=fold(s);let m;
  if(m=s.match(/^(\d{4})[-./](\d\d?)[-./](\d\d?)/))return ok(+m[1],+m[2],+m[3]);
  if(m=s.match(/^(\d\d?)[-./](\d\d?)[-./](\d{4}|\d\d)(?!\d)/))return ok(m[3].length===2?2000+ +m[3]:+m[3],+m[2],+m[1]);
  if(m=s.match(/^(\d\d?)[ .-]+([a-z]{3})[a-z]*[ .-]+(\d{4})/)){const i=Math.max(LUNI.indexOf(m[2]),EN.indexOf(m[2]));return i<0?'':ok(+m[3],i+1,+m[1])}
  return'';function ok(y,mo,d){return mo>=1&&mo<=12&&d>=1&&d<=lastDay(y+'-'+pad(mo))?y+'-'+pad(mo)+'-'+pad(d):''}}
export function csvAmt(s){s=String(s||'').replace(/ron|lei|eur|€|\s|\u00a0/gi,'').replace(/[−–]/g,'-');if(!s)return 0;const neg=/^\(|-/.test(s),v=num(s.replace(/[()+-]/g,''));return isNaN(v)?0:neg?-v:v}
export function csvCols(rows){
  let h=rows.slice(0,40).findIndex(r=>r.some(c=>/^(data|date|.*\bdat[ae]\b)/.test(fold(c)))&&r.some(c=>/suma|amount|debit|credit|valoare/.test(fold(c))));
  const H=h<0?[]:rows[h].map(fold),find=(...res)=>{for(const re of res){const i=H.findIndex(x=>re.test(x));if(i>=0)return i}return-1};
  return{head:h,date:find(/complet|finaliz/,/dat[ae] (tranz|trans|oper)|transaction date/,/^dat[ae]$/,/dat[ae]/),amt:find(/^(suma|amount|valoare)/,/suma|amount/),deb:find(/debit/),cre:find(/credit/),
    desc:find(/descri/,/detal|explic/,/benef|merchant|comerciant|nume|name/),cur:find(/^(currency|moneda|valuta)/),fee:find(/^(fee|comision)/),state:find(/^(state|status|stare)/)}}
const SHOP=[['Mâncare',/lidl|kaufland|mega image|carrefour|auchan|profi\b|penny|glovo|tazz|wolt|bolt food|restaurant|pizz|mcdonald|kfc|5 to go|cafe|patis|luca/],['Transport',/bolt|uber|stb|metrorex|cfr|petrom|omv|rompetrol|mol\b|autogara|flixbus/],['Facturi',/digi|orange|vodafone|telekom|enel|engie|ppc|electrica|intretinere/],['Sănătate',/farmaci|catena|dr\.? ?max|help net|tei\b|regina maria|medlife|clinic/],['Distracție',/netflix|spotify|steam|hbo|cinema|playstation|youtube/],['Cumpărături',/emag|altex|zara|h&m|ikea|dedeman|jysk|decathlon|amazon|temu|pepco|dm\b/]];
export function guessCat(S,type,desc){
  const w=fold(desc).split(' ').slice(0,2).join(' ');
  if(w.length>3){const p=S.tx.filter(t=>t.type===type&&t.note&&fold(t.note).startsWith(w)).sort((a,b)=>b.ts-a.ts)[0];if(p)return p.cat}
  return type==='exp'&&SHOP.find(([,re])=>re.test(fold(desc)))?.[0]||'Altele'}
export function csvItems(S,rows,c,met){
  const out=[],cur=accOf(S,met).cur,seen={};
  for(const r of rows.slice(c.head+1)){
    const date=csvDate(r[c.date]);let v=c.amt>=0?csvAmt(r[c.amt]):0;
    if(c.amt<0||!v){const d=Math.abs(csvAmt(r[c.deb])),k=Math.abs(csvAmt(r[c.cre]));v=k-d}
    // Unele bănci pun detaliile pe rândurile de sub tranzacție
    if(!date){if(out.length&&!v){const x=r.filter(Boolean).join(' ');out.at(-1).desc=(out.at(-1).desc+' '+x).trim().slice(0,160)}continue}
    if(c.fee>=0)v-=Math.abs(csvAmt(r[c.fee]));if(!v)continue;
    if(c.state>=0&&/revert|declin|fail|respins|anulat|pending/.test(fold(r[c.state])))continue;
    out.push({date,v,desc:(r[c.desc]||'').replace(/\s+/g,' '),cur:c.cur>=0?(r[c.cur]||'').toUpperCase():''})}
  const mine=S.tx.map(t=>({t,s:t.met===met&&t.type!=='inc'&&!(t.type==='sav'&&t.out)&&!(t.type==='deb'&&!t.out)?-t.amt:t.type==='tr'&&t.to===met?t.amt2??t.amt:t.met===met?t.amt:null})).filter(x=>x.s!==null);
  const imp=new Set(S.tx.map(t=>t.imp).filter(Boolean)),used=new Set();
  return out.map(x=>{
    const base=[met,x.date,x.v,fold(x.desc).slice(0,40)].join('|');seen[base]=(seen[base]||0)+1;x.key=base+'|'+seen[base];
    const atm=x.v<0&&/\b(atm|retragere|numerar|cash withdrawal)\b/.test(fold(x.desc))&&S.acc.some(a=>a.id==='cash')&&met!=='cash';
    x.type=atm?'tr':x.v<0?'exp':'inc';x.cat=atm?'Transfer':guessCat(S,x.type,x.desc);x.other=!!(x.cur&&/^(RON|EUR|LEI|USD|GBP)$/.test(x.cur)&&x.cur.replace('LEI','RON')!==cur);
    if(imp.has(x.key))x.dup=true;
    else{const m=mine.filter(y=>!used.has(y.t.id)&&!y.t.imp&&y.s===x.v&&Math.abs(diffD(y.t.date,x.date))<=3).sort((a,b)=>Math.abs(diffD(a.t.date,x.date))-Math.abs(diffD(b.t.date,x.date)))[0];if(m){used.add(m.t.id);x.dup=true}}
    x.on=!x.dup&&!x.other;return x})}
