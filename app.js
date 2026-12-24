import{ymd,addD,addM,diffD,onDay,num,isSum,calc,KEYS,norm,per,range,accOf,toRon,val,own,bal,stats,dueRec,upcoming,rareFrom,rareMonth,rarePer,budget,evStats,forecast,avgExp,savRate,goals,rounded,debtLeft,isPaid,studDue,owed,lessons,dropTx,dropDebt,split,worth,fold,prices,parseCSV,csvCols,csvItems}from'./core.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

/* ================= Stocare: totul stă în IndexedDB, pe telefon ================= */
// iOS mai închide conexiunea în fundal, așa că o redeschidem o dată.
let db,ready=false;const S=norm();
const openDB=()=>db=new Promise((ok,no)=>{const r=indexedDB.open('bani',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{r.result.onclose=()=>db=null;ok(r.result)};r.onerror=()=>no(r.error)});
async function store(mode,fn){for(let i=0;;i++)try{const d=await(db||openDB());return await new Promise((ok,no)=>{const t=d.transaction('kv',mode),q=fn(t.objectStore('kv'));t.oncomplete=()=>ok(q);t.onerror=t.onabort=()=>no(t.error)})}catch(e){db=null;if(i)throw e}}
const write=p=>store('readwrite',s=>{for(const k in p)s.put(p[k],k)});
// Întâi scriem pe telefon, abia apoi schimbăm ecranul. Dacă datele nu s-au citit, nu scriem deloc.
async function save(p){if(!ready)throw Error('datele nu au fost citite');await write(p);Object.assign(S,p);hideToast()}
async function tryDo(f){try{await f();render();return true}catch(e){console.error(e);toast('Nu s-a salvat. Închide aplicația și deschide-o din nou.')}}
// Salvează și lasă câteva secunde posibilitatea de anulare
async function act(p,msg){const old={};for(const k in p)old[k]=S[k];if(await tryDo(()=>save(p))&&msg)toast(msg,'Anulează',()=>tryDo(()=>save(old)))}

/* ================= Texte ================= */
const EXP=['Mâncare','Transport','Cumpărături','Facturi','Distracție','Sală','Facultate','Sănătate','Altele'],INC=['Meditații','Bursă','Cadou','Salariu','Altele'];
const today=()=>ymd(new Date()),now=()=>per(S,today());
const cap=s=>s[0].toUpperCase()+s.slice(1),fmt=(d,o)=>new Date(d+'T12:00').toLocaleDateString('ro-RO',o);
const dShort=d=>fmt(d,{day:'numeric',month:'short',...(d.slice(0,4)===today().slice(0,4)?{}:{year:'numeric'})}).replace('.','');
const dName=d=>d===today()?'Azi':d===addD(today(),-1)?'Ieri':cap(fmt(d,{weekday:'long',day:'numeric',month:'long'}));
const mName=k=>{if(S.set.day===1)return cap(fmt(k+'-01',{month:'long',year:'numeric'}));const[a,b]=range(S,k);return dShort(a)+' – '+dShort(b)};
const mShort=k=>cap(fmt(k+'-01',{month:'short'}).replace('.',''));
const f0=new Intl.NumberFormat('ro-RO',{useGrouping:true}),f2=new Intl.NumberFormat('ro-RO',{useGrouping:true,minimumFractionDigits:2,maximumFractionDigits:2});
const money=(b,c='RON')=>(b<0?'−':'')+(b%100?f2:f0).format(Math.abs(b)/100)+'\u00a0'+(c==='EUR'?'€':Math.abs(b)===100?'leu':'lei');
const lei=(b,c)=>S.set.hide?'•••':money(b,c);
const cnt=(n,one,many)=>n===1?one:n+(n%100>0&&n%100<20?' ':' de ')+many;
const raw=b=>b?String(b/100).replace('.',','):'';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const wantSav=a=>Math.round(a*S.set.pct/1e4)*100;
const byNew=(a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts;
const nm=t=>t.note||t.cat;
const catsOf=type=>{const b=type==='inc'?INC:EXP;return[...new Set([...b.slice(0,-1),...S.tx.filter(t=>t.type===type&&!t.adj).map(t=>t.cat).filter(c=>c!=='Altele').sort(),'Altele'])]};
const num1=x=>f0.format(Math.round(x*10)/10);

/* ================= Bucăți de ecran ================= */
const svg=(p,w=22)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const EYE='<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',FIND='<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>';
const ico=(a,l,p,x='')=>`<button class="ico" data-a="${a}" data-x="${x}" aria-label="${l}">${svg(p)}</button>`;
const cols=a=>`<div class="cols">${a.map(([l,v])=>`<div><span class="mut sm">${l}</span><b>${v}</b></div>`).join('')}</div>`;
const bar=(a,b=0)=>`<div class="bar" style="display:flex"><i style="width:${Math.min(100,Math.max(0,a*100))}%"></i>${b>0?`<i style="width:${Math.min(100,b*100)}%;background:var(--mid);border-radius:0"></i>`:''}</div>`;
const btn=(l,a,x='',c='btn')=>`<button type="button" class="${c}" data-a="${a}" data-x="${esc(x)}">${l}</button>`;
const link=(l,a,x='')=>btn(l,a,x,'act');
const item=(t,sub,right,a,x='',c='')=>`<button type="button" class="item ${c}" data-a="${a}" data-x="${esc(x)}"><span><span class="block-t">${t}</span>${sub?`<span class="mut sm">${sub}</span>`:''}</span><span>${right}</span></button>`;
const empty=t=>`<p class="mut empty">${t}</p>`;
// Secțiunile deschise rămân deschise când se redesenează ecranul
const OPEN=new Set();
const det=(k,sum,body)=>`<details data-d="${esc(k)}"${OPEN.has(k)?' open':''}><summary>${sum}</summary>${body}</details>`;
document.addEventListener('toggle',e=>{const k=e.target.dataset?.d;if(k)e.target.open?OPEN.add(k):OPEN.delete(k)},true);

function line(t,inCat){
  const a=accOf(S,t.met),mv=['tr','sav','deb'].includes(t.type),sh=t.type==='exp'&&own(S,t)!==val(t);
  const title=inCat?dName(t.date):t.type==='tr'?'Transfer':t.type==='sav'?(t.out?'Scos din economii':'Pus deoparte'):t.type==='deb'?(t.debt&&S.debts.find(d=>d.open===t.id)?(t.out?'Împrumut dat':'Împrumut primit'):(t.out?'Datorie plătită':'Datorie încasată')):esc(t.cat);
  const g=t.type==='sav'&&S.goals.find(g=>g.id===t.goal),e=t.ev&&S.ev.find(e=>e.id===t.ev);
  const sub=[t.type==='tr'?`${esc(a.name)} → ${esc(accOf(S,t.to).name)}`:t.type==='sav'?(t.out?'în ':'din ')+esc(a.name.toLowerCase()):esc(a.name),g&&esc(g.name),esc(t.note),e&&esc(e.name),sh&&`partea ta ${lei(own(S,t))}`].filter(Boolean).join(', ');
  const sign=t.type==='inc'?'+':t.type==='exp'?'−':t.type==='deb'?(t.out?'−':'+'):'';
  return`<button class="item" data-tx="${esc(t.id)}"><span><span class="block-t">${title}</span><span class="mut sm">${sub}</span></span><span class="${mv?'mut':t.type==='inc'?'strong':''}">${sign}${lei(t.amt,a.cur)}</span></button>`}
function byDay(tx){let h='',day='';for(const t of tx){
  if(t.date!==day){day=t.date;const x=tx.filter(y=>y.date===day&&y.type==='exp');h+=`<div class="row day"><span>${dName(day)}</span>${x.length>1?`<span>−${lei(x.reduce((s,y)=>s+own(S,y),0))}</span>`:''}</div>`}
  h+=line(t)}return h}

/* ================= Acasă ================= */
let cur,seen,calDay='';
const ARR=d=>svg(`<path d="${d<0?'M14.5 5.5L8 12l6.5 6.5':'M9.5 5.5L16 12l-6.5 6.5'}"/>`);
function mnav(c=''){const last=S.tx.reduce((a,t)=>{const k=per(S,t.date);return k>a?k:a},now());
  return`<div class="row mnav ${c}"><button class="ico" data-m="-1" aria-label="Luna anterioară">${ARR(-1)}</button><span aria-live="polite">${mName(cur)}</span><button class="ico" data-m="1" aria-label="Luna următoare"${cur>=last?' style="visibility:hidden"':''}>${ARR(1)}</button></div>`}
const endName=()=>fmt(range(S,now())[1],{day:'numeric',month:'long'});
function rHome(){
  const b=bal(S),T=today(),k=now();
  let h=`<div class="row top"><span class="mut sm">Sold total</span><span class="row" style="gap:0">${ico('hide',S.set.hide?'Arată sumele':'Ascunde sumele',EYE+(S.set.hide?'<path d="M4 4l16 16"/>':''))}${S.tx.length?ico('page','Caută',FIND,'search'):''}</span></div>
  <button class="big" data-a="hide" aria-label="Sold total ${lei(b.total)}. ${S.set.hide?'Arată':'Ascunde'} sumele">${lei(b.total)}</button>
  <div class="cols">${S.acc.map(a=>`<button data-a="fix" data-x="${esc(a.id)}"><span class="mut sm">${esc(a.name)}</span><b>${lei(b.acc[a.id],a.cur)}</b></button>`).join('')}<button data-a="tab" data-x="plan"><span class="mut sm">Pus deoparte</span><b>${lei(b.sav)}</b></button></div>`;
  if(S.fav.length)h+=`<div class="chips quick">${S.fav.map(f=>`<button data-a="fav" data-x="${esc(f.id)}">${esc(nm(f))} <span class="mut">${lei(f.amt,accOf(S,f.met).cur)}</span></button>`).join('')}</div>`;
  if(S.set.bud&&cur===k){const B=budget(S,T),later=B.up+B.rare;
    h+=`<div class="block"><div>${B.left>=0?`Mai poți cheltui <b>${lei(B.left)}</b> luna asta`:`Ai depășit bugetul cu <b>${lei(-B.left)}</b>`}</div>${bar(B.spent/B.bud,Math.min(later/B.bud,Math.max(0,1-B.spent/B.bud)))}<div class="mut sm">${B.perDay&&B.days>1?`Cam ${lei(B.perDay)} pe zi, din bugetul de ${lei(B.bud)}.`:`Bugetul e ${lei(B.bud)}.`}</div>`;
    if(later)h+=det('later',`<div class="row mut sm" style="min-height:40px"><span>Am scăzut deja ${lei(later)} care urmează</span></div>`,upcoming(S,T).filter(x=>x.type==='exp').map(x=>`<div class="item"><span>${esc(x.name)}<span class="mut sm block-t">${dShort(x.date)}</span></span><span>${lei(x.amt)}</span></div>`).join('')+(B.rare?item('Cheltuieli rare','partea de luna asta',lei(B.rare),'page','rares'):''));
    h+='</div>'}
  for(const e of S.ev){const s=evStats(S,e,T);if(!s.on)continue;
    h+=`<div class="block"><button class="row" style="width:100%;text-align:left" data-a="page" data-x="ev:${esc(e.id)}"><span>${esc(e.name)}: ${e.bud?(s.left>=0?`mai ai <b>${lei(s.left)}</b>`:`peste buget cu <b>${lei(-s.left)}</b>`):`ai cheltuit <b>${lei(s.spent)}</b>`}</span></button>${e.bud?bar(s.spent/e.bud):''}<div class="mut sm">${[e.bud&&`Din ${lei(e.bud)}`,s.perDay&&`cam ${lei(s.perDay)} pe zi`,e.to&&`până pe ${dShort(e.to)}`].filter(Boolean).join(', ')}</div></div>`}
  const p=addM(k,-1);if(cur===k&&!S.rev[p]?.seen&&diffD(range(S,k)[0],T)<10&&stats(S,p).n>2)h+=`<div class="block row"><span>${S.set.day===1?cap(fmt(p+'-01',{month:'long'})):'Luna ta'} s-a încheiat. Vezi cum a fost.</span>${link('Deschide','page','retro:'+p)}</div>`;
  h+=mnav();const r=stats(S,cur),tx=r.tx.sort(byNew);
  h+=tx.length?`<div class="row mut sm"><span>Cheltuit ${lei(r.exp)}</span><span>Primit ${lei(r.inc)}</span></div>`+byDay(tx):empty(S.tx.length?'Nicio tranzacție în luna asta.':'Apasă + ca să adaugi prima tranzacție. Atinge Cash sau Card ca să treci câți bani ai acum.');
  $('#home').innerHTML=h}

/* ================= Rezumat ================= */
function rSum(){
  const T=today(),k=now(),live=cur===k,r=stats(S,cur),net=r.inc-r.exp,prev=addM(cur,-1),cb=S.set.cb;
  let h='<h1>Rezumat</h1>'+mnav('flat')+cols([['Venituri',lei(r.inc)],['Cheltuieli',lei(r.exp)],['Rămas',lei(net)]]);
  const p=stats(S,prev,live?diffD(range(S,cur)[0],T)+1:99).exp,notes=[],f=live&&forecast(S,T);
  if(p&&r.exp){const x=r.exp-p;notes.push(x===0?'Ai cheltuit la fel ca luna dinainte.':`Ai cheltuit cu ${lei(Math.abs(x))} mai ${x>0?'mult':'puțin'} decât luna dinainte${live?', până la aceeași zi':''}.`)}
  if(f)notes.push(`În ritmul ăsta închei luna cu cheltuieli de cam ${lei(f.exp)}${f.left>=0?` și rămâi cu cam ${lei(f.left)}`:`, cu ${lei(-f.left)} peste cât ai primit`}.`);
  if(r.sav>0)notes.push(`Ai pus deoparte ${lei(r.sav)}.`);
  if(notes.length)h+=`<p class="mut sm" style="margin-top:12px">${notes.join(' ')}</p>`;
  if(cur<k&&r.n)h+=link('Vezi retrospectiva','page','retro:'+cur);
  const end=cur>addM(k,-6)&&cur<=k?k:cur,ms=[5,4,3,2,1,0].map(i=>addM(end,-i)),st=ms.map(m=>stats(S,m)),top=Math.max(...st.map(s=>Math.max(s.inc,s.exp)));
  if(st.filter(s=>s.inc||s.exp).length>1){const H=v=>`<i style="height:${v?Math.max(2,v/top*100):0}%"></i>`;
    h+=`<div class="key"><span><i></i>Venituri</span><span><i class="e"></i>Cheltuieli</span></div><div class="chart">${ms.map((m,i)=>`<button data-go="${m}"${m===cur?' class="on" aria-current="true"':''} aria-label="${mName(m)}: venituri ${lei(st[i].inc)}, cheltuieli ${lei(st[i].exp)}"><span class="bars">${H(st[i].inc)}${H(st[i].exp)}</span>${mShort(m)}</button>`).join('')}</div>`}
  if(r.exp){
    // Calendar: cu cât ziua e mai apăsată, cu atât ai cheltuit mai mult
    const[a,b]=range(S,cur),mx=Math.max(...Object.values(r.days)),off=(new Date(a+'T12:00').getDay()+6)%7;let c='';
    for(let d=a;d<=b;d=addD(d,1)){const v=r.days[d]||0,l=v?Math.min(4,Math.ceil(v/mx*4)):0;c+=`<button data-a="day" data-x="${d}" class="l${l}${d===calDay?' on':''}" aria-label="${dName(d)}: ${lei(v)}"${d===calDay?' aria-pressed="true"':''}${d===a?` style="grid-column-start:${off+1}"`:''}>${+d.slice(8)}</button>`}
    h+=`<h2>Calendar</h2><p class="mut sm">Zilele mai apăsate sunt cele în care ai cheltuit mai mult.</p><div class="cal">${['L','M','M','J','V','S','D'].map(x=>`<span>${x}</span>`).join('')}${c}</div>`;
    if(calDay>=a&&calDay<=b){const x=r.tx.filter(t=>t.date===calDay).sort(byNew);h+=x.length?byDay(x):empty(dName(calDay)+': nimic.')}}
  const names=[...new Set([...Object.keys(r.cats),...(live?Object.keys(cb):[])])].sort((x,y)=>(r.cats[y]||0)-(r.cats[x]||0));
  h+='<h2>Pe categorii</h2>'+(names.length?names.map(c=>{const v=r.cats[c]||0,B=cb[c];
    return det('c:'+c,`<div class="row"><span>${esc(c)}</span><span>${lei(v)} <span class="mut sm">${B?'din '+lei(B):Math.round(v/r.exp*100)+'%'}</span></span></div>${bar(B?v/B:v/r.exp)}${B&&v>B?`<div class="sm strong">Peste buget cu ${lei(v-B)}</div>`:''}`,
      `<div class="fld"><span class="mut sm">${B?'Buget pe lună: '+lei(B):'Fără buget'}</span>${link(B?'Schimbă':'Pune un buget','cb',c)}</div>`+r.tx.filter(t=>t.type==='exp'&&t.cat===c).sort(byNew).map(t=>line(t,1)).join(''))}).join(''):empty('Nicio cheltuială în luna asta.'));
  const ch=r.want+r.need;if(ch)h+=`<h2>Necesar sau poftă</h2><div class="row"><span>Pofte</span><span>${lei(r.want)} <span class="mut sm">${Math.round(r.want/ch*100)}%</span></span></div>${bar(r.want/ch)}<p class="mut sm">${r.exp>ch?`Din ${lei(ch)} marcați. Alți ${lei(r.exp-ch)} n-au marcaj.`:'Toate cheltuielile sunt marcate.'}</p>`;
  if(r.exp)h+=`<h2>Cum ai plătit</h2>${S.acc.filter(a=>r.met[a.id]).map(a=>`<div class="fld"><span>${esc(a.name)}</span><b>${lei(r.met[a.id])}</b></div>`).join('')}`;
  const pr=prices(S);if(pr.length)h+=`<h2>Prețuri care s-au schimbat</h2>${pr.map(x=>`<div class="item"><span>${esc(x.name)}<span class="mut sm block-t">din ${dShort(x.from)}, de ${cnt(x.n,'o dată','ori')}</span></span><span>${lei(x.a)} → ${lei(x.b)} <span class="mut sm">${x.b>x.a?'+':'−'}${Math.round(Math.abs(x.b-x.a)/x.a*100)}%</span></span></div>`).join('')}`;
  $('#sum').innerHTML=h}

/* ================= Planuri ================= */
const waited=w=>!w.no&&diffD(w.date,today())>=7;
function rPlan(){
  const T=today(),m=now(),r=stats(S,m),b=bal(S),{pct,bud}=S.set,G=goals(S,T),O=owed(S),L=lessons(S,m),rnd=Math.floor(rounded(S)/100)*100;
  const target=wantSav(r.inc),rest=Math.max(0,target-r.sav);
  let h=`<h1>Planuri</h1><div class="mut sm">Pus deoparte</div><div class="big">${lei(b.sav)}</div><div class="pair">${btn(`Pune deoparte${rest?' '+lei(rest):''}`,'sav',rest)}${b.sav>0?btn('Scoate','out','','btn2'):''}</div>`;
  if(rnd)h+=`<div class="row todo"><span class="sm">Din rotunjiri s-au strâns ${lei(rnd)}</span>${link('Pune deoparte','rnd',rnd)}</div>`;
  // Checklist: primele rânduri se bifează singure, din datele tale
  const A=[];
  if(pct)A.push([`Pune deoparte ${pct}% din venituri`,r.inc?`${lei(Math.max(0,r.sav))} din ${lei(target)}`:'încă n-ai venituri luna asta',r.inc>0&&!rest,rest?['Pune','sav',rest]:0]);
  if(!bud)A.push(['Alege un buget lunar','ca să vezi cât mai poți cheltui pe zi',false,['Alege','bud']]);
  if(S.tx.length)A.push(['Fă un backup','datele stau doar pe telefon',!!S.set.lastBackup&&per(S,S.set.lastBackup)===m,['Exportă','backup']]);
  h+='<h2>Checklist pentru luna asta</h2>'+A.map(([t,s,ok,a])=>`<div class="row todo"><div class="chk"><input type="checkbox" disabled${ok?' checked':''} aria-label="${t}"><span${ok?' class="done"':''}>${t}<span class="mut sm block-t">${s}</span></span></div>${a&&!ok?link(...a):''}</div>`).join('')
   +S.todo.filter(t=>!t.only||t.only===m).map(t=>`<div class="row todo"><label class="chk"><input type="checkbox" data-todo="${esc(t.id)}"${t.done===m?' checked':''}><span${t.done===m?' class="done"':''}>${esc(t.text)}${t.only?'<span class="mut sm block-t">obiectivul lunii</span>':''}</span></label><button class="x" data-a="deltodo" data-x="${esc(t.id)}" aria-label="Șterge obiectivul: ${esc(t.text)}">✕</button></div>`).join('')
   +`<form id="tf" class="fld"><input id="ti" class="left light" placeholder="Adaugă un obiectiv" autocomplete="off" enterkeyhint="done"><button class="act">Adaugă</button></form>`;
  const rx=S.rec.filter(x=>x.type==='exp').reduce((s,x)=>s+toRon(S,x.met,x.amt),0),rr=S.rare.filter(x=>!x.done),rm=rr.reduce((s,x)=>s+rareMonth(S,x,m),0),w=S.wish.filter(x=>!x.no),act=S.ev.find(e=>evStats(S,e,T).on);
  const go=(t,sub,x,p)=>item(t,sub,x,'page',p,'go');
  h+='<h2>Instrumente</h2>'
   +go('Ținte de economii',G.list.length?G.list.map(g=>esc(g.name)).join(', '):'laptop, vacanță, fond de urgență',G.list.length||'','goals')
   +go('De încasat și de dat',O.inSum||O.outSum?[O.inSum&&'ai de primit '+lei(O.inSum),O.outSum&&'ai de dat '+lei(O.outSum)].filter(Boolean).join(', '):'cine îți datorează și cui datorezi','','debts')
   +go('Meditații',L.n?`${cnt(L.n,'o ședință','ședințe')} luna asta, ${lei(L.hour)} pe oră`:'elevi, ședințe, cine a plătit',L.n?lei(L.amt):'','studs')
   +go('Merită?',w.some(waited)?`O mai vrei? ${esc(w.find(waited).name)}`:w.length?`${cnt(w.length,'un lucru','lucruri')} în așteptare`:'verifică un preț înainte să cumperi','','worth')
   +go('Se repetă lunar',S.rec.length?S.rec.map(x=>esc(nm(x))).join(', '):'abonamente și venituri fixe',rx?lei(rx):'','recs')
   +go('Cheltuieli rare',rr.length?rr.map(x=>esc(x.name)).join(', '):'cadouri, taxe, asigurări, împărțite pe luni',rm?lei(rm):'','rares')
   +go('Evenimente',act?esc(act.name)+' e în desfășurare':S.ev.length?S.ev.map(e=>esc(e.name)).join(', '):'excursii și vacanțe, cu bugetul lor','','evs');
  // Sfaturi
  const a=[],net=r.inc-r.exp,avg=avgExp(S,T),over=Object.entries(S.set.cb).filter(([c,v])=>r.cats[c]>v);
  if(r.inc)a.push(net>=0?`Luna asta ți-au rămas ${lei(net)} din ${lei(r.inc)} primiți.`:`Luna asta ai cheltuit cu ${lei(-net)} mai mult decât ai primit.`);
  if(over.length)a.push(`Ai trecut de buget la ${over.map(([c])=>esc(c)).join(', ')}.`);
  a.push(avg?`Fond de urgență: cheltuiești în medie ${lei(avg)} pe lună, deci o rezervă pentru 3 luni înseamnă ${lei(avg*3)}.${b.sav>=avg*3?' O ai deja.':''}`+(b.sav>=avg*3||G.list.some(g=>fold(g.name).includes('urgen'))?'':link('Fă-ți o țintă','urg',avg*3))
   :'Fond de urgență: o rezervă care acoperă 3 luni de cheltuieli. După prima lună întreagă îți calculez suma.');
  a.push(avg&&b.sav>=avg*3?'Ai rezerva pentru 3 luni. Banii de care nu ai nevoie câțiva ani îi poți investi, dar citește întâi despre costuri și riscuri: valoarea lor poate să și scadă.':'Cu investițiile e mai sigur să începi după ce ai fondul de urgență, ca să nu fii nevoit să vinzi când ai nevoie de bani.');
  h+='<h2>Sfaturi</h2>'+a.map(x=>`<div class="tip">${x}</div>`).join('')+'<p class="mut sm" style="margin-top:16px">Sunt reguli generale, nu consultanță financiară.</p>';
  $('#plan').innerHTML=h}

/* ================= Setări ================= */
const fld=(l,k,t,v,ph,mode='decimal')=>`<label class="fld"><span>${l}</span><input data-k="${k}" data-type="${t}" inputmode="${mode}" value="${esc(v)}" placeholder="${ph}" autocomplete="off"></label>`;
const eurs=()=>S.acc.some(a=>a.cur==='EUR');
function rSet(){
  if($('#set').contains(document.activeElement)&&/INPUT|SELECT/.test(document.activeElement.tagName))return;
  const s=S.set,b=bal(S);
  $('#set').innerHTML=`<h1>Setări</h1>
  ${fld('Buget lunar','bud','money',raw(s.bud),'fără buget')}
  ${fld('Pun deoparte din venituri, %','pct','int',s.pct||'','0','numeric')}
  ${fld('Luna mea începe pe','day','day',s.day,'1','numeric')}
  <label class="fld"><span>Rotunjesc cheltuielile</span><select data-k="round" data-type="round">${[[0,'nu'],[100,'la 1 leu'],[500,'la 5 lei'],[1000,'la 10 lei']].map(([v,l])=>`<option value="${v}"${v===s.round?' selected':''}>${l}</option>`).join('')}</select></label>
  ${eurs()?fld('Un euro înseamnă, în lei','eur','rate',String(s.eur||'').replace('.',','),'5,00'):''}
  <h2>Conturi</h2>${S.acc.map(a=>item(esc(a.name),a.cur==='EUR'?'în euro':'',lei(b.acc[a.id],a.cur),'editacc',a.id,'go')).join('')}
  <div class="acts nob">${link('Adaugă un cont','newacc')}</div>
  <h2>Butoane rapide</h2>${S.fav.length?S.fav.map(f=>`<div class="row todo"><span style="padding:10px 0">${esc(nm(f))}<span class="mut sm block-t">${f.type==='inc'?'+':'−'}${lei(f.amt,accOf(S,f.met).cur)}, ${esc(accOf(S,f.met).name)}</span></span><button class="x" data-a="delfav" data-x="${esc(f.id)}" aria-label="Șterge butonul: ${esc(nm(f))}">✕</button></div>`).join(''):'<p class="mut sm">Când adaugi ceva ce cumperi des, bifează „Buton rapid pe Acasă”. Data viitoare îl treci dintr-o atingere.</p>'}
  <h2>Extras de cont</h2><p class="mut sm">Descarcă extrasul CSV din aplicația băncii și trece plățile dintr-odată. Fișierul se citește doar pe telefon.</p>${btn('Importă extras CSV','csv','','btn2')}
  <h2>Backup</h2><p class="mut sm">Datele stau doar pe telefon. Exportă un backup o dată pe lună și păstrează fișierul în altă parte. ${s.lastBackup?'Ultimul: '+fmt(s.lastBackup,{day:'numeric',month:'long',year:'numeric'})+'.':'Încă n-ai făcut niciunul.'}</p>
  ${btn('Exportă backup','backup')}${btn('Importă backup','import','','btn2')}${btn('Exportă tabel (CSV)','table','','btn2')}
  <button class="act mut" data-a="wipe" style="margin-top:20px">Șterge toate datele</button><p class="mut sm">Versiunea 4</p>`}
$('#set').addEventListener('input',e=>{const i=e.target,k=i.dataset.k;if(!k)return;const s={...S.set},x=i.value.trim();let v;
  switch(i.dataset.type){
    case'money':v=x?calc(x):0;break;
    case'int':v=x?Math.min(100,parseInt(x)):0;break;
    case'day':v=x?parseInt(x):1;if(v<1||v>28)return;break;
    case'rate':v=parseFloat(x.replace(',','.'));if(!(v>=1&&v<=20))return;break;
    case'round':v=+x;if(v&&!s.round)s.rf=today();break}
  if(isNaN(v))return;s[k]=v;S.set=s;if(k==='day')cur=seen=now();save({set:s}).catch(()=>toast('Nu s-a salvat. Închide aplicația și deschide-o din nou.'))});

/* ================= Paginile din Planuri ================= */
const goalNeed=g=>g.left?[g.month&&`pune ${lei(g.month)} pe lună`,g.by&&(g.late?'termenul a trecut':`până pe ${dShort(g.by)}`)].filter(Boolean).join(', '):'ai strâns tot';
let Q='',W={name:'',amt:''},X=null;
const P={
  goals:{t:'Ținte de economii',add:'goal',h(){const G=goals(S,today()),n=savRate(S,today());
    return(G.list.length?G.list.map(g=>`<div class="todo">${item(esc(g.name),goalNeed(g),`${lei(g.have)}<span class="mut sm block-t">din ${lei(g.amt)}</span>`,'goal',g.id,'nob')}${bar(g.have/g.amt)}<div class="acts nob">${g.left?link('Pune deoparte','goalsav',g.id):''}${g.left&&n&&!g.by?`<span class="mut sm" style="align-self:center">În ritmul de acum, gata în ${cnt(Math.ceil(g.left/n),'o lună','luni')}</span>`:''}</div></div>`).join(''):empty('Pune o țintă, de exemplu „Laptop, 4.000 lei până în iunie”, și afli cât trebuie să pui deoparte pe lună.'))
     +(G.free&&G.list.length?`<div class="fld"><span>Economii fără țintă</span><b>${lei(G.free)}</b></div>`:'')}},
  debts:{t:'De încasat și de dat',add:'debt',h(){const O=owed(S),d=x=>item(esc(x.who),[esc(x.note),dShort(x.date),x.left<x.amt&&`din ${lei(x.amt)}`].filter(Boolean).join(', '),lei(x.left),'pay',x.id,'go');
    return O.inSum||O.outSum?(O.inSum?`<div class="row base"><h2 style="margin-top:12px">Ai de primit</h2><b>${lei(O.inSum)}</b></div>${O.in.map(d).join('')}${O.studs.map(s=>item(esc(s.name),cnt(s.list.length,'o ședință','ședințe')+' de meditații',lei(s.amt),'page','stud:'+s.id,'go')).join('')}`:'')
     +(O.outSum?`<div class="row base"><h2>Ai de dat</h2><b>${lei(O.outSum)}</b></div>${O.out.map(d).join('')}`:''):empty('Nimeni nu datorează nimic. Când împarți o notă din formularul de cheltuială, datoriile apar aici singure.')}},
  studs:{t:'Meditații',add:'stud',h(){const L=lessons(S,now()),l=S.studs.filter(s=>!s.off||studDue(S,s.id).amt);
    return '<p class="mut sm" style="margin-bottom:-8px">Luna asta</p>'+cols([['Ședințe',L.n],['Câștigat',lei(L.amt)],['Pe oră',L.hour?lei(L.hour):'–']])+(l.length?'<div style="height:12px"></div>'+l.map(s=>{const u=studDue(S,s.id);return`<div class="todo">${item(esc(s.name),`${lei(s.price)}, ${s.mins} min`,u.amt?`${lei(u.amt)}<span class="mut sm block-t">neplătit</span>`:'<span class="mut sm">la zi</span>','page','stud:'+s.id,'go nob')}<div class="acts nob">${link('Adaugă ședință','lesson',s.id)}${u.amt?link('A plătit','studpay',s.id):''}</div></div>`}).join(''):empty('Adaugă un elev cu prețul unei ședințe. Apoi treci ședințele dintr-o atingere și vezi cine n-a plătit.'))}},
  stud:{t:x=>S.studs.find(s=>s.id===x)?.name||'',h(x){const s=S.studs.find(s=>s.id===x);if(!s)return'';const u=studDue(S,x),l=S.less.filter(l=>l.stud===x).sort((a,b)=>b.date.localeCompare(a.date));
    return`<div class="pair">${btn('Adaugă ședință','lesson',x)}${btn('Editează','stud',x,'btn2')}</div>${u.amt?btn(`A plătit ${lei(u.amt)}`,'studpay',x,'btn2'):''}<div style="height:16px"></div>`+(l.length?l.map(y=>item(dName(y.date),y.mins+' min',`${lei(y.amt)}<span class="mut sm block-t">${isPaid(S,y)?'plătită':'neplătită'}</span>`,'editless',y.id)).join(''):empty('Nicio ședință încă.'))}},
  worth:{t:'Merită?',h(){const w=S.wish.filter(x=>!x.no),kept=S.wish.filter(x=>x.no).reduce((s,x)=>s+x.amt,0);
    return`<label class="fld"><span>Ce vrei</span><input id="wn" class="light" value="${esc(W.name)}" placeholder="căști" autocomplete="off" maxlength="60"></label><label class="fld"><span>Cât costă</span><input id="wa" inputmode="decimal" value="${esc(W.amt)}" placeholder="0" autocomplete="off"></label><div id="wr"></div>`
     +(w.length?'<h2>În așteptare</h2>'+w.map(x=>`<div class="todo"><div class="item nob"><span>${esc(x.name)}<span class="mut sm block-t">${waited(x)?'A trecut o săptămână. O mai vrei?':`te întreb pe ${dShort(addD(x.date,7))}`}</span></span><span>${lei(x.amt)}</span></div><div class="acts nob">${link('Cumpăr','buy',x.id)}${link('Renunț','drop',x.id)}</div></div>`).join(''):'')
     +(kept?`<p class="mut sm" style="margin-top:16px">Ai renunțat până acum la lucruri de ${lei(kept)}.</p>`:'')},after(){$('#wn').oninput=$('#wa').oninput=()=>{W={name:$('#wn').value,amt:$('#wa').value};worthOut()};worthOut()}},
  recs:{t:'Se repetă lunar',add:'newrec',h(){const y=S.rec.filter(r=>r.type==='exp').reduce((s,r)=>s+toRon(S,r.met,r.amt),0),m=today().slice(0,7),pm=addM(m,-1);
    return(y?cols([['Plătești pe lună',lei(y)],['Pe an',lei(y*12)]]):'')+(S.rec.length?'<div style="height:12px"></div>'+S.rec.map(r=>{const c=accOf(S,r.met).cur,n=r.uses?.[m]||0,o=r.uses?.[pm]||0;return`<div class="todo">${item(esc(nm(r)),`pe ${r.day} ale lunii, ${esc(accOf(S,r.met).name)}`,(r.type==='inc'?'+':'−')+lei(r.amt,c),'rec',r.id,'go nob')}${r.count?`<div class="row" style="margin-top:-6px"><span class="mut sm">${n?`Folosit de ${cnt(n,'o dată','ori')} luna asta: ${lei(Math.round(r.amt/n/10)*10,c)} o dată`:'Încă nefolosit luna asta'}${o?`. Luna trecută: ${lei(Math.round(r.amt/o/10)*10,c)}`:''}</span>${link('+1','use',r.id)}</div>`:''}</div>`}).join(''):empty('Adaugă un abonament sau un venit fix. Se trece singur în fiecare lună.'))}},
  rares:{t:'Cheltuieli rare',add:'rare',h(){const l=S.rare.filter(r=>!r.done).sort((a,b)=>a.by.localeCompare(b.by));
    return l.length?`<p class="mut sm hint">Partea lunară se scade din buget, ca să nu te ia prin surprindere.</p>`+l.map(r=>`<div class="todo">${item(esc(r.name),`${lei(r.amt)}, ${r.by<today()?'termenul a trecut':'pe '+dShort(r.by)}${r.year?', în fiecare an':''}`,`${lei(rarePer(S,r))}<span class="mut sm block-t">pe lună</span>`,'rare',r.id,'go nob')}<div class="acts nob">${link('Am plătit','rarepay',r.id)}</div></div>`).join(''):empty('Cadourile de Crăciun, o taxă, o asigurare: 600 de lei o dată pe an înseamnă 50 pe lună. Aplicația îi scade din timp din buget.')}},
  evs:{t:'Evenimente',add:'ev',h(){const l=[...S.ev].sort((a,b)=>(b.from||'').localeCompare(a.from||''));
    return l.length?l.map(e=>{const s=evStats(S,e,today());return item(esc(e.name),[e.from&&dShort(e.from),e.to&&dShort(e.to)].filter(Boolean).join(' – '),`${lei(s.spent)}${e.bud?`<span class="mut sm block-t">din ${lei(e.bud)}</span>`:''}`,'page','ev:'+e.id,'go')}).join(''):empty('O excursie sau o vacanță, cu perioada și bugetul ei. Cheltuielile din zilele acelea se adună aici singure.')}},
  ev:{t:x=>S.ev.find(e=>e.id===x)?.name||'',h(x){const e=S.ev.find(e=>e.id===x);if(!e)return'';const s=evStats(S,e,today());
    return cols([['Cheltuit',lei(s.spent)],...(e.bud?[['Buget',lei(e.bud)],['Rămas',lei(s.left)]]:[])])+(e.bud?bar(s.spent/e.bud)+'<p class="mut sm">Are bugetul lui, deci nu se scade din bugetul lunar.</p>':'')+btn('Editează','ev',x,'btn2')+(s.tx.length?byDay(s.tx.sort(byNew)):empty('Încă nicio cheltuială. Alege evenimentul din formular, la „Mai multe”.'))}},
  search:{t:'Caută',h:()=>`<label class="fld"><input id="q" class="left light" type="search" value="${esc(Q)}" placeholder="shaorma, transport, Ana, 45,50" autocomplete="off" enterkeyhint="search" aria-label="Caută în tranzacții"></label><div id="qr"></div>`,after(){$('#q').oninput=()=>{Q=$('#q').value;findOut()};findOut()}},
  retro:{t:x=>mName(x),h:retro,after(x){const f=$('#rf');if(f)f.onsubmit=e=>{e.preventDefault();const v=$('#rg').value.trim(),n=addM(x,1);if(!v)return;tryDo(()=>save({todo:[...S.todo.filter(t=>t.only!==n),{id:uid(),text:v,done:'',only:n}]}))}}},
  csv:{t:'Extras de cont',h:csvPage}};
function worthOut(){const a=calc(W.amt),o=$('#wr');if(!(a>0)){o.innerHTML='<p class="mut sm hint">Scrii prețul și vezi ce înseamnă pentru tine.</p>';return}
  const w=worth(S,today(),a),l=[];
  if(w.days)l.push(`Cât cheltuiești în ${w.days<1?'mai puțin de o zi':cnt(Math.round(w.days),'o zi','zile')} din buget.`);
  if(w.ses)l.push(`Cât câștigi din ${num1(w.ses)==='1'?'o ședință':num1(w.ses)+' ședințe'} de meditații.`);
  if(w.after!==null)l.push(w.after>=0?`Dacă îl iei acum, îți mai rămân ${lei(w.after)} luna asta.`:`Dacă îl iei acum, treci de buget cu ${lei(-w.after)}.`);
  if(w.goal)l.push(`Puși la „${esc(w.goal.name)}”, banii ăștia te duc la țintă cu ${w.goal.weeks<1?'câteva zile':cnt(Math.round(w.goal.weeks),'o săptămână','săptămâni')} mai devreme.`);
  if(!l.length)l.push('Pune un buget lunar în Setări ca să pot compara.');
  o.innerHTML=l.map(x=>`<div class="tip">${x}</div>`).join('')+`<div class="pair">${btn('Aștept o săptămână','wait')}${btn('Cumpăr','buynow','','btn2')}</div>`}
function findOut(){const q=fold(Q),n=num(Q),o=$('#qr');if(q.length<2){o.innerHTML='';return}
  const r=S.tx.filter(t=>t.amt===n||[t.cat,t.note,S.ev.find(e=>e.id===t.ev)?.name,S.goals.find(g=>g.id===t.goal)?.name,...S.debts.filter(d=>d.src===t.id).map(d=>d.who)].some(x=>x&&fold(x).includes(q))).sort(byNew),e=r.reduce((s,t)=>s+(t.type==='exp'?own(S,t):0),0),i=r.reduce((s,t)=>s+(t.type==='inc'?val(t):0),0);
  o.innerHTML=r.length?`<p class="mut sm hint">${cnt(r.length,'O tranzacție','tranzacții')}${e?', cheltuit '+lei(e):''}${i?', primit '+lei(i):''}</p>${byDay(r.slice(0,100))}`:empty('Nu am găsit nimic.')}
function retro(x){const r=stats(S,x),p=stats(S,addM(x,-1)),net=r.inc-r.exp,l=[],top=Object.entries(r.cats).sort((a,b)=>b[1]-a[1])[0],day=Object.entries(r.days).sort((a,b)=>b[1]-a[1])[0],g=S.todo.find(t=>t.only===x),n=addM(x,1),has=S.todo.find(t=>t.only===n),over=Object.entries(S.set.cb).filter(([c,v])=>r.cats[c]>v);
  if(p.exp)l.push(r.exp<=p.exp?`Ai cheltuit cu ${lei(p.exp-r.exp)} mai puțin decât luna dinainte.`:`Ai cheltuit cu ${lei(r.exp-p.exp)} mai mult decât luna dinainte.`);
  if(r.sav>0)l.push(`Ai pus deoparte ${lei(r.sav)}${r.inc?`, adică ${Math.round(r.sav/r.inc*100)}% din venituri`:''}.`);
  if(top)l.push(`Cei mai mulți bani s-au dus pe ${esc(top[0])}: ${lei(top[1])}.`);
  if(day)l.push(`Cea mai scumpă zi: ${fmt(day[0],{weekday:'long',day:'numeric',month:'long'})}, cu ${lei(day[1])}.`);
  if(r.want)l.push(`Pe pofte s-au dus ${lei(r.want)}.`);
  if(over.length)l.push(`Peste buget: ${over.map(([c,v])=>`${esc(c)} cu ${lei(r.cats[c]-v)}`).join(', ')}.`);
  if(g)l.push(`Ți-ai propus: „${esc(g.text)}”. ${g.done===x?'Ai reușit.':'N-ai bifat-o.'}`);
  return cols([['Venituri',lei(r.inc)],['Cheltuieli',lei(r.exp)],['Rămas',lei(net)]])+'<div style="height:12px"></div>'+l.map(t=>`<div class="tip">${t}</div>`).join('')
   +(n>=now()?`<h2>Un obiectiv pentru ${S.set.day===1?fmt(n+'-01',{month:'long'}):'luna următoare'}</h2><form id="rf" class="fld"><input id="rg" class="left light" value="${esc(has?.text)}" placeholder="de exemplu: gătesc de 3 ori pe săptămână" autocomplete="off" maxlength="80"><button class="act">${has?'Schimbă':'Pune'}</button></form>${has?'<p class="mut sm hint">E în checklistul din Planuri.</p>':''}`:'')}

let stack=[];
function openP(s){const[n,...x]=s.split(':');stack.push([n,x.join(':')]);$('#page').hidden=false;rPage();$('#page').scrollTop=0;lock();
  if(n==='search')$('#q').focus();
  if(n==='retro'&&!S.rev[x[0]]?.seen&&ready)save({rev:{...S.rev,[x[0]]:{seen:1}}}).then(rHome,()=>{})}
function back(){stack.pop();if(stack.length)rPage();else{$('#page').hidden=true;lock()}}
function rPage(){if(!stack.length)return;const[n,x]=stack.at(-1),p=P[n];$('#pt').textContent=typeof p.t==='function'?p.t(x):p.t;$('#pa').style.visibility=p.add?'':'hidden';$('#pa').dataset.x=p.add||'';$('#pb').innerHTML=p.h(x);p.after?.(x)}

/* ================= Navigare și mesaje ================= */
function render(){rHome();rSum();rPlan();rSet();rPage()}
function go(t){document.activeElement?.blur();$$('nav [data-t]').forEach(x=>x.classList.toggle('on',x.dataset.t===t));$$('main>section').forEach(s=>s.hidden=s.id!==t);render();scrollTo(0,0)}
function lock(){const o=['page','sheet','dlg'].map(i=>!$('#'+i).hidden);$('main').inert=$('nav').inert=o.some(Boolean);$('#page').inert=o[1]||o[2];$('#sheet').inert=o[2]}
let tt;const hideToast=()=>{clearTimeout(tt);$('#toast').hidden=true};
function toast(msg,label,fn){clearTimeout(tt);const b=$('#tb');$('#tm').textContent=msg;b.hidden=!label;b.textContent=label||'';b.onclick=()=>{hideToast();fn()};$('#toast').hidden=false;tt=setTimeout(hideToast,7000)}

/* ================= Fereastra mică, pentru orice altceva decât tranzacții ================= */
// Câmpuri: {k: cheie, l: etichetă, t: money|text|date|int|rate|check|sel|pick, v, o: opțiuni, ph, opt: poate lipsi, show: când apare}
let A=null,fresh=false;
function ask(title,fields,ok,o={}){
  A={fields,ok,o,pick:{}};$('#dt').textContent=title;$('#dsave').textContent=o.save||'Salvează';$('#de').hidden=true;$('#ddel').hidden=!o.del;$('#ddel').textContent=o.delText||'Șterge';
  $('#db').innerHTML=fields.map(f=>{const id='d_'+f.k;
    if(f.t==='pick'){A.pick[f.k]=f.v;return`<div class="chips" data-f="${f.k}" style="margin:8px 0 12px">${f.o.map(([v,l])=>`<button type="button" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`}
    const c=f.t==='sel'?`<select id="${id}">${f.o.map(([v,l])=>`<option value="${esc(v)}"${v===f.v?' selected':''}>${esc(l)}</option>`).join('')}</select>`
      :f.t==='check'?`<input id="${id}" type="checkbox"${f.v?' checked':''}>`
      :`<input id="${id}" ${f.t==='date'?'type="date"':f.t==='int'?'inputmode="numeric"':f.t==='text'?'maxlength="60"':'inputmode="decimal"'} value="${esc(f.t==='money'?raw(f.v):f.v??'')}" placeholder="${esc(f.ph||(f.opt?'opțional':''))}" autocomplete="off">`;
    return`<label class="fld" data-f="${f.k}"><span>${f.l}${f.t==='date'&&f.opt?' <span class="mut">(opțional)</span>':''}</span>${c}</label>`}).join('');
  dSync();$('#dlg').hidden=false;$('#dlg').scrollTop=0;lock();const f=fields[0];if(['text','money'].includes(f.t)&&(!f.v||o.focus)){const i=$('#d_'+f.k);i.focus();i.select()}}
function dVals(){const v={};for(const f of A.fields){if(f.t==='pick'){v[f.k]=A.pick[f.k];continue}const e=$('#d_'+f.k);
  v[f.k]=f.t==='check'?e.checked:f.t==='money'?(e.value.trim()?calc(e.value):0):f.t==='int'?parseInt(e.value)||0:f.t==='rate'?parseFloat(e.value.replace(',','.'))||0:e.value.trim()}return v}
function dSync(){const v=dVals();for(const f of A.fields){$(`#db [data-f="${f.k}"]`).hidden=f.show?!f.show(v):false;if(f.t==='pick')$$(`#db [data-f="${f.k}"] button`).forEach(b=>{b.classList.toggle('on',b.dataset.v===v[f.k]);b.setAttribute('aria-pressed',b.dataset.v===v[f.k])})}$('#di').textContent=A.o.info?.(v)||''}
const closeD=()=>{document.activeElement?.blur();$('#dlg').hidden=true;A=null;lock();if(fresh&&$('#sheet').hidden)location.reload()};
const dErr=m=>{$('#de').textContent=m;$('#de').hidden=false};
$('#db').addEventListener('input',()=>{$('#de').hidden=true;dSync()});
$('#db').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){A.pick[b.parentElement.dataset.f]=b.dataset.v;dSync()}});
$('#dcancel').onclick=closeD;
$('#ddel').onclick=()=>{const d=A.o.del;closeD();d()};
let busy=false;
$('#d').onsubmit=async e=>{e.preventDefault();if(busy)return;const v=dVals();
  for(const f of A.fields){if(f.show&&!f.show(v))continue;const x=v[f.k];
    if(f.t==='money'&&(isNaN(x)||(!f.opt&&!(x>0))))return dErr('Scrie o sumă mai mare ca 0.');
    if(['text','date','int'].includes(f.t)&&!f.opt&&!x)return dErr(`Completează „${f.l}”.`);
    if(f.t==='rate'&&!(x>=1&&x<=20))return dErr('Scrie cât înseamnă un euro în lei, de exemplu 5,09.')}
  busy=true;try{const r=await A.ok(v);if(typeof r==='string')dErr(r);else{closeD();render();if(typeof r==='function')r()}}catch(x){console.error(x);dErr('Nu s-a salvat. Mai încearcă o dată.')}finally{busy=false}};
const accOpts=()=>S.acc.map(a=>[a.id,a.name]);
// La datorii și meditații suma e în lei; pe un cont în euro păstrăm exact valoarea în lei.
const ronTx=(o,ron)=>{const t=mkTx({...o,amt:inCur(o.met,ron)});if(t.rate)t.ron=ron;return t};
const inCur=(met,ron)=>accOf(S,met).cur==='EUR'?Math.round(ron/(S.set.eur||1)):ron;
// O tranzacție nouă, cu valoarea în lei dacă e pe un cont în euro
function mkTx(o){const t={id:uid(),ts:Date.now(),cat:'Altele',note:'',date:today(),...o};if(accOf(S,t.met).cur==='EUR'&&t.type!=='tr'){t.rate??=S.set.eur;t.ron=Math.round(t.amt*t.rate)}else{delete t.rate;delete t.ron}return t}

/* ================= Formularul de tranzacție ================= */
let F={},edit=null;
const pick=(id,v)=>$$(id+' button').forEach(b=>{const on=b.dataset.v===String(v);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
const accBtns=(id,v)=>{$(id).className=S.acc.length>3?'chips':'seg';$(id).innerHTML=S.acc.map(a=>`<button type="button" data-v="${esc(a.id)}">${esc(a.name)}</button>`).join('');pick(id,v)};
const other=m=>(S.acc.find(a=>a.id===(m==='cash'?'card':'cash'))||S.acc.find(a=>a.id!==m)||S.acc[0]).id;
const names=()=>$('#fsp').value.split(/[,;]|\s+și\s+/).map(x=>x.trim()).filter(Boolean);
function amount(){
  const v=$('#fa').value,a=calc(v),c=accOf(S,F.met).cur;$('#fa').style.width=Math.max(1,v.length)+.3+'ch';$('.amt').style.fontSize=v.length>8?'30px':'';
  $('#fcu').textContent=c==='EUR'?'€':'lei';$('#fsum').textContent=isSum(v)&&!isNaN(a)?'= '+money(a,c):c==='EUR'&&a>0?'cam '+money(Math.round(a*S.set.eur)):'';
  const n=names(),r=a>0?toRon(S,F.met,a):0,x=$('#fsh');x.hidden=!n.length||F.type!=='exp';if(n.length){const s=split(r,n);x.textContent=r?`Partea ta: ${money(s.mine)}. ${n.join(', ')}: câte ${money(s.each)}, la „De încasat”.`:'Scrie întâi suma întreagă a notei.'}}
function hint(){const q=fold($('#fn').value),o=$('#fh');const t=F.type==='exp'&&q.length>2&&S.tx.filter(t=>t.type==='exp'&&t.id!==edit?.id&&fold(t.note)===q).sort(byNew)[0];o.hidden=!t;if(t)o.textContent=`Ultima dată: ${money(own(S,t))}, pe ${dShort(t.date)}.`}
function syncF(){
  const tr=F.type==='tr',sv=F.type==='sav',ex=F.type==='exp',mv=tr||sv;
  pick('#fty',F.type);pick('#fo',F.out?'out':'in');accBtns('#fm',F.met);accBtns('#fm2',F.to);pick('#fw',F.want??'');
  $('#fml').textContent=tr||(sv&&!F.out)?'Din':sv?'În':'';$('#fo').hidden=!sv;$('#fm2w').hidden=!tr;$('#fcw').hidden=mv;$('#fw').hidden=!ex;$('#fcn').hidden=!F.other;
  const cross=tr&&accOf(S,F.met).cur!==accOf(S,F.to).cur;$('#fa2w').hidden=!cross;if(cross)$('#fa2w span').textContent=`Au ajuns, în ${accOf(S,F.to).cur==='EUR'?'euro':'lei'}`;
  $('#fgw').hidden=!sv||!S.goals.length;$('#fx').hidden=mv;$('#fevw').hidden=!ex||!S.ev.length;$('#fspw').hidden=!ex;$('#frw').hidden=!!edit?.rec;
  if(!mv)$('#fch').innerHTML=catsOf(F.type).map(x=>`<button type="button" data-c="${esc(x)}"${x===F.cat&&!F.other?' class="on" aria-pressed="true"':''}>${esc(x)}</button>`).join('')+`<button type="button" data-new${F.other?' class="on"':''}>Categorie nouă</button>`;
  amount();hint()}
function autoTo2(){if(F.type!=='tr'||F.to2)return;const a=calc($('#fa').value),x=accOf(S,F.met).cur,y=accOf(S,F.to).cur;if(x!==y)$('#fa2').value=a>0?raw(y==='EUR'?Math.round(a/S.set.eur):Math.round(a*S.set.eur)):''}
const evNow=d=>S.ev.find(e=>e.from&&e.from<=d&&(!e.to||d<=e.to))?.id||'';
function openF(t,pre={}){
  if(t?.type==='deb')return debTx(t);
  const v=t||pre,met=S.acc.some(a=>a.id===v.met)?v.met:S.set.met;edit=t||null;
  F={type:v.type||'exp',met,to:v.to||other(met),out:!!v.out,cat:v.cat||'',other:false,want:v.want,touched:v.want!=null,to2:!!v.amt2,pre};
  $('#ft').textContent=t?'Editează':'Adaugă';$('#fa').value=raw(v.amt);$('#fa2').value=raw(v.amt2);$('#fc').value='';$('#fd').value=v.date||today();$('#fn').value=v.note||'';$('#fr').checked=!!pre.rep;$('#fq').checked=false;$('#del').hidden=!t;$('#fe').hidden=true;
  $('#fg').innerHTML=`<option value="">economii</option>`+S.goals.map(g=>`<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');$('#fg').value=v.goal||'';
  $('#fev').innerHTML='<option value="">fără</option>'+S.ev.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('');$('#fev').value=t?t.ev||'':v.ev??evNow(today());
  $('#fsp').value=t?S.debts.filter(d=>d.src===t.id).map(d=>d.who).join(', '):'';$('#fx').open=!!(pre.rep||$('#fsp').value);
  hideToast();syncF();$('#sheet').hidden=false;$('#sheet').scrollTop=0;lock();if(!v.amt)$('#fa').focus()}
function closeF(){document.activeElement?.blur();$('#sheet').hidden=true;lock();if(fresh)location.reload()}
const err=m=>{$('#fe').textContent=m;$('#fe').hidden=false;$('#sheet').scrollTop=0};
$('#fty').onclick=e=>{const v=e.target.dataset.v;if(v&&v!==F.type){Object.assign(F,{type:v,cat:'',other:false,out:false,want:undefined,touched:false});autoTo2();syncF()}};
$('#fm').onclick=e=>{const v=e.target.dataset.v;if(v){F.met=v;if(F.to===v)F.to=other(v);autoTo2();syncF()}};
$('#fm2').onclick=e=>{const v=e.target.dataset.v;if(v){F.to=v;if(F.met===v)F.met=other(v);autoTo2();syncF()}};
$('#fo').onclick=e=>{const v=e.target.dataset.v;if(v){F.out=v==='out';syncF()}};
$('#fw').onclick=e=>{const v=e.target.dataset.v;if(v){F.want=F.want===+v?undefined:+v;F.touched=true;syncF()}};
$('#fch').onclick=e=>{const b=e.target.closest('button');if(!b)return;F.other='new'in b.dataset;F.cat=b.dataset.c||'';
  // Propunem ce ai ales ultima dată la categoria asta
  if(!F.touched)F.want=S.tx.filter(t=>t.type==='exp'&&t.cat===F.cat&&t.want!=null).sort((a,b)=>b.ts-a.ts)[0]?.want;
  syncF();if(F.other)$('#fc').focus()};
$('#fop').addEventListener('pointerdown',e=>e.preventDefault());
$('#fop').onclick=e=>{const b=e.target.closest('button'),i=$('#fa');if(!b||!i.value)return;i.setRangeText(b.textContent,i.selectionStart,i.selectionEnd,'end');i.focus();i.oninput()};
$('#fa').oninput=()=>{$('#fe').hidden=true;autoTo2();amount()};
$('#fa2').oninput=()=>F.to2=true;$('#fev').onchange=()=>F.evSet=1;$('#fd').onchange=()=>{if(!edit&&!F.evSet&&F.pre.ev==null)$('#fev').value=evNow($('#fd').value||today())};$('#fsp').oninput=amount;$('#fn').oninput=hint;
$('#cancel').onclick=closeF;
$('#f').onsubmit=async e=>{
  e.preventDefault();if(busy)return;const amt=calc($('#fa').value);
  if(!(amt>0)){err('Scrie o sumă mai mare ca 0.');$('#fa').focus();return}
  const{type,pre}=F,mv=type==='tr'||type==='sav',date=$('#fd').value||today(),isNew=!edit,p={};
  const keep={};if(edit&&edit.type===type)for(const k of['rec','rare','imp','adj','rnd','debt'])if(edit[k])keep[k]=edit[k];
  const t=mkTx({...(edit?{id:edit.id,ts:edit.ts}:{}),...keep,type,amt,met:F.met,date,note:$('#fn').value.trim(),cat:type==='tr'?'Transfer':type==='sav'?'Economii':(F.other?$('#fc').value.trim():F.cat)||'Altele',...(edit?.met===F.met&&edit.rate?{rate:edit.rate}:{})});
  if(type==='tr'){t.to=F.to;if(accOf(S,F.met).cur!==accOf(S,F.to).cur){t.amt2=calc($('#fa2').value);if(!(t.amt2>0))return err('Scrie și câți bani au ajuns în celălalt cont.')}if(t.to===t.met)return err('Alege două conturi diferite.')}
  if(type==='sav'){if(F.out)t.out=true;if($('#fg').value)t.goal=$('#fg').value;if(pre.rnd)t.rnd=1}
  if(type==='exp'){if(F.want!=null)t.want=F.want;if($('#fev').value)t.ev=$('#fev').value}
  p.tx=[...S.tx.filter(x=>x.id!==t.id),t];
  // Nota împărțită: păstrăm datoriile celor care au rămas pe listă
  const had=S.debts.filter(d=>d.src===t.id),n=type==='exp'?names():[];
  if(n.length||had.length){const each=split(val(t),n).each;if(n.length&&!each)return err('Suma e prea mică pentru câți sunteți.');
    p.debts=[...S.debts.filter(d=>d.src!==t.id),...n.map(who=>{const o=had.find(d=>d.who===who);return{...(o||{id:uid(),dir:'in',kind:'split',src:t.id}),who,amt:each,date,note:t.note||t.cat}})]}
  if(!mv&&!edit?.rec&&$('#fr').checked){t.rec=uid();p.rec=[...S.rec,{id:t.rec,type,amt,met:t.met,cat:t.cat,note:t.note,day:+date.slice(8),last:date.slice(0,7),...(t.want!=null?{want:t.want}:{})}]}
  if(!mv&&$('#fq').checked)p.fav=[...S.fav,{id:uid(),type,amt,met:t.met,cat:t.cat,note:t.note,...(t.want!=null?{want:t.want}:{})}];
  if(pre.wish)p.wish=S.wish.filter(w=>w.id!==pre.wish);
  if(pre.rare){t.rare=pre.rare;p.rare=S.rare.map(r=>r.id!==pre.rare?r:{...r,prev:{by:r.by,from:r.from,done:false},paidKey:per(S,date),last:t.id,...(r.year?{by:onDay(addM(r.by.slice(0,7),12),+r.by.slice(8)),from:addM(now(),1)}:{done:true})})}
  if(!mv)p.set={...S.set,met:F.met};
  busy=true;try{await save(p);if(!stack.length)cur=per(S,date);closeF();await runRec();render();
    if(isNew&&type==='inc'&&wantSav(amt))toast(`Pui deoparte ${S.set.pct}%, adică ${lei(wantSav(amt),accOf(S,t.met).cur)}?`,'Da',()=>openF(null,{type:'sav',amt:wantSav(amt),met:t.met}));
    else if(pre.wish||pre.buy)W={name:'',amt:''},rPage();
  }catch(x){console.error(x);err('Nu s-a salvat. Mai încearcă o dată.')}finally{busy=false}};
const remove=(t,msg='Tranzacția a fost ștearsă.')=>act(dropTx(S,t),msg);
$('#del').onclick=()=>{const t=edit;closeF();remove(t)};

/* ================= Plăți lunare ================= */
async function runRec(){const r=dueRec(S,today());if(!r)return;await save(r.patch);toast(r.add.length===1?`S-a trecut singur: ${nm(r.add[0])}, ${lei(r.add[0].amt,accOf(S,r.add[0].met).cur)}.`:`S-au trecut singure ${cnt(r.add.length,'','tranzacții')} lunare.`)}

/* ================= Datorii ================= */
function debtNew(){ask('Datorie nouă',[
  {k:'kind',t:'pick',v:'in:due',o:[['in:due','Are să-mi plătească'],['in:loan','I-am împrumutat'],['out:due','Am să-i plătesc'],['out:loan','M-a împrumutat']]},
  {k:'who',l:'Cine',t:'text'},{k:'amt',l:'Cât',t:'money'},{k:'note',l:'Pentru ce',t:'text',opt:1},{k:'met',l:'Din ce cont',t:'sel',v:S.set.met,o:accOpts(),show:v=>v.kind.endsWith('loan')},{k:'date',l:'Data',t:'date',v:today()}],
  async v=>{const[dir,kind]=v.kind.split(':'),d={id:uid(),who:v.who,amt:v.amt,note:v.note,dir,kind,date:v.date},p={};
    if(kind==='loan'){const t=ronTx({type:'deb',met:v.met,date:v.date,note:v.who,cat:'Datorie',debt:d.id,...(dir==='in'?{out:true}:{})},v.amt);d.open=t.id;p.tx=[...S.tx,t]}
    p.debts=[...S.debts,d];await save(p)},
  {info:v=>({'in:due':'Se trece ca venit când primești banii.','in:loan':'Banii ies acum din cont. Când îi primești înapoi, nu se socotesc ca venit.','out:due':'Se trece ca o cheltuială când plătești.','out:loan':'Banii intră acum în cont. Când îi dai înapoi, nu se socotesc ca o cheltuială.'})[v.kind]})}
function pay(id){const d=S.debts.find(d=>d.id===id),left=debtLeft(S,d),inn=d.dir==='in',due=d.kind==='due';
  ask(d.who,[{k:'amt',l:inn?'Am primit':'Am dat',t:'money',v:left},{k:'met',l:inn?'În ce cont':'Din ce cont',t:'sel',v:S.set.met,o:accOpts()},{k:'cat',l:'Categorie',t:'sel',v:'Altele',o:catsOf(inn?'inc':'exp').map(c=>[c,c]),show:()=>due},{k:'date',l:'Data',t:'date',v:today()}],
  async v=>{if(v.amt>left)return`Mai sunt doar ${money(left)}.`;await save({tx:[...S.tx,ronTx({type:due?(inn?'inc':'exp'):'deb',met:v.met,date:v.date,note:[d.who,due&&d.note].filter(Boolean).join(', '),cat:due?v.cat:'Datorie',debt:d.id,...(!due&&!inn?{out:true}:{})},v.amt)]})},
  {save:inn?'Am primit':'Am plătit',info:v=>v.amt>0&&v.amt<left?`Mai rămân ${money(left-v.amt)}.`:d.kind==='split'?'Partea lui dintr-o notă împărțită.':'',delText:'Șterge datoria',del:()=>act(dropDebt(S,d),'Datoria a fost ștearsă.')})}
function debTx(t){const d=S.debts.find(d=>d.id===t.debt),op=d?.open===t.id;
  ask(t.note||'Datorie',[{k:'amt',l:accOf(S,t.met).cur==='EUR'?'Suma, în euro':'Suma',t:'money',v:t.amt},{k:'met',l:'Cont',t:'sel',v:t.met,o:accOpts()},{k:'date',l:'Data',t:'date',v:t.date}],
  async v=>{const n=mkTx({...t,...v}),p={tx:S.tx.map(x=>x.id===t.id?n:x)};if(op)p.debts=S.debts.map(x=>x.id===d.id?{...x,amt:val(n),date:v.date}:x);await save(p)},{del:()=>remove(t)})}

/* ================= Meditații ================= */
function studForm(id){const s=S.studs.find(s=>s.id===id);ask(s?'Editează elevul':'Elev nou',[{k:'name',l:'Nume',t:'text',v:s?.name},{k:'price',l:'Prețul unei ședințe',t:'money',v:s?.price},{k:'mins',l:'Minute pe ședință',t:'int',v:s?.mins||60}],
  async v=>{if(v.price>0&&v.mins>0)await save({studs:s?S.studs.map(x=>x.id===id?{...x,...v}:x):[...S.studs,{id:uid(),...v}]})},
  s?{delText:'Nu mai face meditații',del:()=>{const has=S.less.some(l=>l.stud===id);if(stack.at(-1)?.[0]==='stud')back();act({studs:has?S.studs.map(x=>x.id===id?{...x,off:1}:x):S.studs.filter(x=>x.id!==id)},'Elevul a fost scos din listă.')}}:{})}
function lesson(sid,id){const l=S.less.find(l=>l.id===id),s=S.studs.find(s=>s.id===(l?.stud||sid)),paid=l&&isPaid(S,l);
  ask(s?.name||'Ședință',[{k:'date',l:'Data',t:'date',v:l?.date||today()},{k:'amt',l:'Preț',t:'money',v:l?.amt||s.price},{k:'mins',l:'Minute',t:'int',v:l?.mins||s.mins},{k:'paid',l:'Plătită deja',t:'check',show:()=>!paid},{k:'met',l:'În ce cont',t:'sel',v:S.set.met,o:accOpts(),show:v=>v.paid&&!paid}],
  async v=>{const n={...(l||{id:uid(),stud:sid}),date:v.date,amt:v.amt,mins:v.mins},p={};if(v.paid&&!paid){const t=ronTx({type:'inc',met:v.met,date:v.date,cat:'Meditații',note:s.name},v.amt);n.tx=t.id;p.tx=[...S.tx,t]}p.less=[...S.less.filter(x=>x.id!==n.id),n];await save(p)},
  {info:()=>paid?'Plătită. Ca s-o treci ca neplătită, șterge venitul din lista de pe Acasă.':'',...(l?{delText:'Șterge ședința',del:()=>act({less:S.less.filter(x=>x.id!==id)},'Ședința a fost ștearsă.')}:{})})}
function studPay(id){const s=S.studs.find(s=>s.id===id),u=studDue(S,id);ask(s.name,[{k:'met',l:'În ce cont',t:'sel',v:S.set.met,o:accOpts()},{k:'date',l:'Data',t:'date',v:today()}],
  async v=>{const t=ronTx({type:'inc',met:v.met,date:v.date,cat:'Meditații',note:s.name},u.amt),ids=new Set(u.list.map(l=>l.id));await save({tx:[...S.tx,t],less:S.less.map(l=>ids.has(l.id)?{...l,tx:t.id}:l)})},
  {save:'Am primit',info:()=>`${money(u.amt)} pentru ${cnt(u.list.length,'o ședință','ședințe')}. Se trece ca venit la Meditații.`})}

/* ================= Restul ferestrelor ================= */
function goalForm(id,pre={}){const g=S.goals.find(g=>g.id===id)||pre,free=Math.max(0,goals(S,today()).free)+(g.start||0);
  ask(g.id?'Editează ținta':'Țintă nouă',[{k:'name',l:'Pentru ce',t:'text',v:g.name},{k:'amt',l:'Cât vrei să strângi',t:'money',v:g.amt},{k:'by',l:'Până când',t:'date',v:g.by,opt:1},{k:'start',l:'Din economiile de acum',t:'money',v:g.start,opt:1,show:()=>free>0}],
  async v=>{if(v.start>free)return`Ai doar ${money(free)} fără țintă.`;await save({goals:g.id?S.goals.map(x=>x.id===id?{...x,...v}:x):[...S.goals,{id:uid(),...v}]})},
  {info:v=>free>0&&!v.start?`Ai ${money(free)} puși deoparte fără țintă.`:'',...(g.id?{delText:'Șterge ținta',del:()=>act({goals:S.goals.filter(x=>x.id!==id)},'Ținta a fost ștearsă, banii rămân puși deoparte.')}:{})})}
function rareForm(id){const r=S.rare.find(r=>r.id===id);ask(r?'Editează':'Cheltuială rară',[{k:'name',l:'Pentru ce',t:'text',v:r?.name},{k:'amt',l:'Cât costă',t:'money',v:r?.amt},{k:'by',l:'Când o plătești',t:'date',v:r?.by},{k:'year',l:'În fiecare an',t:'check',v:r?.year??true}],
  async v=>{if(!r&&v.by<today())return'Alege o dată din viitor.';const from=r&&r.by===v.by?r.from:rareFrom(S,today(),v.by);await save({rare:r?S.rare.map(x=>x.id===id?{...x,...v,from}:x):[...S.rare,{id:uid(),...v,from}]})},
  {info:v=>v.amt>0&&v.by>=today()?`Cam ${money(rarePer(S,{...v,from:r&&r.by===v.by?r.from:rareFrom(S,today(),v.by)}))} pe lună, scăzuți din buget.`:'',...(r?{del:()=>act({rare:S.rare.filter(x=>x.id!==id)},'Cheltuiala a fost ștearsă.')}:{})})}
function evForm(id){const e=S.ev.find(e=>e.id===id);ask(e?'Editează evenimentul':'Eveniment nou',[{k:'name',l:'Nume',t:'text',v:e?.name,ph:'Munte'},{k:'bud',l:'Buget',t:'money',v:e?.bud,opt:1},{k:'from',l:'De pe',t:'date',v:e?e.from:today(),opt:1},{k:'to',l:'Până pe',t:'date',v:e?.to,opt:1}],
  async v=>{if(v.from&&v.to&&v.to<v.from)return'Sfârșitul e înainte de început.';await save({ev:e?S.ev.map(x=>x.id===id?{...x,...v}:x):[...S.ev,{id:uid(),...v}]})},
  {info:v=>v.bud?'Cheltuielile lui nu se scad din bugetul lunar.':'Fără buget, cheltuielile rămân în bugetul lunar.',...(e?{delText:'Șterge evenimentul',del:()=>{if(stack.at(-1)?.[0]==='ev')back();act({ev:S.ev.filter(x=>x.id!==id)},'Evenimentul a fost șters, cheltuielile rămân.')}}:{})})}
function recForm(id){const r=S.rec.find(r=>r.id===id);ask(nm(r),[{k:'amt',l:'Suma',t:'money',v:r.amt},{k:'day',l:'Ziua din lună',t:'int',v:r.day},{k:'met',l:'Cont',t:'sel',v:r.met,o:accOpts()},{k:'count',l:'Număr de câte ori îl folosesc',t:'check',v:r.count,show:()=>r.type==='exp'}],
  async v=>{if(v.day<1||v.day>31)return'Ziua e între 1 și 31.';await save({rec:S.rec.map(x=>x.id===id?{...x,...v}:x)})},
  {info:v=>v.count?'Apeși +1 la fiecare folosire și vezi cât te costă o dată.':'Schimbările se aplică de luna viitoare.',delText:'Nu se mai repetă',del:()=>act({rec:S.rec.filter(x=>x.id!==id)},'Nu se mai repetă.')})}
// Corectarea soldului: scrii cât ai, diferența se trece singură
function fix(id){const a=accOf(S,id),have=bal(S).acc[id],used=S.tx.some(t=>t.met===id||t.to===id);
  ask(a.name,[{k:'now',l:a.cur==='EUR'?'Cât ai acum, în euro':'Cât ai acum',t:'money',v:have>0?have:0,opt:1}],
  async v=>{const d=v.now-have;if(!d)return;if(!used)return save({acc:S.acc.map(x=>x.id===id?{...x,start:v.now}:x)});
    const old=S.tx;await save({tx:[...S.tx,mkTx({type:d>0?'inc':'exp',amt:Math.abs(d),met:id,cat:'Neînregistrat',note:'Corectare sold',adj:1})]});return()=>toast('Soldul e corectat.','Anulează',()=>tryDo(()=>save({tx:old})))},
  {focus:1,info:v=>{if(isNaN(v.now))return'';const d=v.now-have;return!d?`În aplicație ai ${money(have,a.cur)}. Dacă în realitate ai altă sumă, scrie-o aici.`:!used?'Ăsta devine soldul de pornire.':d<0?`Lipsesc ${money(-d,a.cur)}. Se trec ca o cheltuială la „Neînregistrat”.`:`Sunt cu ${money(d,a.cur)} mai mulți. Se trec ca un venit la „Neînregistrat”.`}})}
function accForm(id){const a=S.acc.find(a=>a.id===id),used=a&&(S.tx.some(t=>t.met===id||t.to===id)||S.rec.some(r=>r.met===id)||S.fav.some(r=>r.met===id));
  ask(a?'Editează contul':'Cont nou',[{k:'name',l:'Nume',t:'text',v:a?.name,ph:'Revolut'},{k:'cur',l:'Monedă',t:'sel',v:a?.cur||'RON',o:[['RON','lei'],['EUR','euro']],show:()=>!used},{k:'eur',l:'Un euro înseamnă, în lei',t:'rate',v:String(S.set.eur||'').replace('.',','),ph:'5,09',show:v=>v.cur==='EUR'&&!used},{k:'start',l:'Sold de pornire',t:'money',v:a?.start,opt:1}],
  async v=>{const n={id:a?.id||uid(),name:v.name,cur:used?a.cur:v.cur,start:v.start},p={acc:a?S.acc.map(x=>x.id===id?n:x):[...S.acc,n]};if(n.cur==='EUR'&&!used)p.set={...S.set,eur:v.eur};await save(p)},
  {info:()=>a?'Soldul de pornire e cât aveai înainte de prima tranzacție trecută aici.':'',...(a&&S.acc.length>1?{delText:'Șterge contul',del:()=>{if(used)return toast('Contul are tranzacții, deci nu se poate șterge.');act({acc:S.acc.filter(x=>x.id!==id),set:{...S.set,met:S.set.met===id?S.acc.find(x=>x.id!==id).id:S.set.met}},'Contul a fost șters.')}}:{})})}
function catBud(c){ask(c,[{k:'v',l:'Buget pe lună',t:'money',v:S.set.cb[c],opt:1,ph:'fără buget'}],async v=>{const cb={...S.set.cb};v.v?cb[c]=v.v:delete cb[c];await save({set:{...S.set,cb}})},{focus:1})}

/* ================= Extras de cont ================= */
$('#csv').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const b=await f.arrayBuffer();let t=new TextDecoder().decode(b);if(t.includes('\ufffd'))t=new TextDecoder('windows-1250').decode(b);
  const rows=parseCSV(t);if(rows.length<2||Math.max(...rows.map(r=>r.length))<3)return toast('Nu găsesc un tabel în fișier. Alege extrasul în format CSV, nu PDF sau Excel.');
  X={rows,cols:csvCols(rows),met:S.acc.some(a=>a.id==='card')?'card':S.acc[0].id};csvRead();openP('csv')};
const csvOk=()=>X.cols.date>=0&&(X.cols.amt>=0||X.cols.deb>=0||X.cols.cre>=0);
function csvRead(){X.items=csvOk()?csvItems(S,X.rows,X.cols,X.met).sort((a,b)=>b.date.localeCompare(a.date)):[]}
function csvPage(){if(!X)return'';const n=Math.max(...X.rows.map(r=>r.length)),head=X.cols.head>=0?X.rows[X.cols.head]:[],o=k=>`<select data-csv="${k}"><option value="-1">–</option>${Array.from({length:n},(_,i)=>`<option value="${i}"${i===X.cols[k]?' selected':''}>${esc(head[i]||'Coloana '+(i+1))}</option>`).join('')}</select>`;
  const on=X.items.filter(x=>x.on),dup=X.items.filter(x=>x.dup).length,oth=X.items.filter(x=>x.other).length;if(!X.items.length)OPEN.add('csvc');
  return`<label class="fld"><span>În ce cont</span><select data-csv="met">${S.acc.map(a=>`<option value="${esc(a.id)}"${a.id===X.met?' selected':''}>${esc(a.name)}</option>`).join('')}</select></label>`
   +det('csvc','<div class="row"><span>Coloanele din fișier</span></div>',[['date','Data'],['desc','Descriere'],['amt','Suma'],['deb','Debit'],['cre','Credit']].map(([k,l])=>`<label class="fld"><span>${l}</span>${o(k)}</label>`).join(''))
   +(X.items.length?`<p class="mut sm hint">${cnt(X.items.length,'O tranzacție găsită','tranzacții găsite')}.${dup?dup===1?' Una există deja și nu e bifată.':` ${dup} există deja și nu sunt bifate.`:''}${oth?oth===1?' Una e în altă monedă.':` ${oth} sunt în altă monedă.`:''} Verifică categoriile înainte.</p>${btn(on.length?`Adaugă ${cnt(on.length,'o tranzacție','tranzacții')}`:'Nimic de adăugat','csvadd')}<div style="height:12px"></div>`
     +X.items.slice(0,400).map((x,i)=>`<div class="csv"><div class="row"><label class="chk"><input type="checkbox" data-ci="${i}"${x.on?' checked':''}><span class="${x.on?'':'mut'}">${esc(x.desc.slice(0,60))||'Fără descriere'}<span class="mut sm block-t">${dShort(x.date)}${x.dup?', există deja':x.other?', în '+esc(x.cur):''}</span></span></label><span class="${x.on?'':'mut'}">${x.v>0?'+':''}${money(x.v,accOf(S,X.met).cur)}</span></div>${x.type==='tr'?`<span class="mut sm" style="margin-left:36px">Retragere, trece în Cash</span>`:`<select data-cc="${i}" style="margin-left:36px" aria-label="Categorie">${[...new Set([x.cat,...catsOf(x.type)])].map(c=>`<option${c===x.cat?' selected':''}>${esc(c)}</option>`).join('')}</select>`}</div>`).join('')
    :empty(csvOk()?'N-am găsit nicio tranzacție. Verifică dacă sunt alese coloanele potrivite.':'Alege mai sus coloana cu data și cea cu suma.'))}
document.addEventListener('change',e=>{const d=e.target.dataset;
  if(d.todo){const id=d.todo,on=e.target.checked;tryDo(()=>save({todo:S.todo.map(t=>t.id===id?{...t,done:on?now():''}:t)}))}
  else if(d.csv){d.csv==='met'?X.met=e.target.value:X.cols[d.csv]=+e.target.value;csvRead();rPage()}
  else if(d.ci){X.items[d.ci].on=e.target.checked;const y=$('#page').scrollTop;rPage();$('#page').scrollTop=y}
  else if(d.cc){const x=X.items[d.cc],k=fold(x.desc).split(' ').slice(0,2).join(' ');for(const y of X.items)if(y===x||(k.length>3&&y.type===x.type&&fold(y.desc).startsWith(k)))y.cat=e.target.value;const p=$('#page').scrollTop;rPage();$('#page').scrollTop=p}});
function csvAdd(){const on=X.items.filter(x=>x.on);if(!on.length)return;const base=Date.now();
  const add=on.map((x,i)=>mkTx({type:x.type,amt:Math.abs(x.v),met:X.met,cat:x.cat,date:x.date,note:x.desc.slice(0,80),ts:base+on.length-i,imp:x.key,...(x.type==='tr'?{to:'cash',...(accOf(S,X.met).cur!==accOf(S,'cash').cur?{amt2:toRon(S,X.met,Math.abs(x.v))}:{})}:{})}));
  X=null;back();act({tx:[...S.tx,...add]},`${cnt(add.length,'O tranzacție adăugată','tranzacții adăugate')}.`)}

/* ================= Backup ================= */
async function out(name,text,type){const file=new File([text],name,{type});
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return true}catch(e){if(e.name==='AbortError')return false}}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return true}
async function backup(){if(await out(`bani-backup-${today()}.json`,JSON.stringify({app:'bani',v:4,...Object.fromEntries(KEYS.map(k=>[k,S[k]]))}),'application/json'))tryDo(()=>save({set:{...S.set,lastBackup:today()}}))}
function table(){const q=s=>'"'+String(s).replace(/"/g,'""')+'"',T={exp:'cheltuială',inc:'venit',tr:'transfer',sav:'economii',deb:'datorie'},n=b=>(b/100).toFixed(2).replace('.',',');
  out(`bani-${today()}.csv`,'\ufeff'+[['data','tip','suma','moneda','partea mea in lei','cont','categorie','nota','eveniment','necesar/pofta'],...[...S.tx].sort((a,b)=>byNew(b,a)).map(t=>[t.date,t.type==='sav'&&t.out?'scos din economii':T[t.type],n(t.amt),accOf(S,t.met).cur,n(t.type==='exp'?own(S,t):val(t)),accOf(S,t.met).name+(t.type==='tr'?' → '+accOf(S,t.to).name:''),t.cat,t.note||'',S.ev.find(e=>e.id===t.ev)?.name||'',t.want===1?'poftă':t.want===0?'necesar':''])].map(r=>r.map(q).join(';')).join('\n'),'text/csv')}
$('#imp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let d;
  try{d=JSON.parse(await f.text());if(!Array.isArray(d.tx))throw 0;d=norm(d)}catch{return alert('Fișierul nu e un backup al aplicației.')}
  if(confirm(`Înlocuiești ce ai acum cu backup-ul (${cnt(d.tx.length,'o tranzacție','tranzacții')})?`))tryDo(async()=>{await save(d);cur=seen=now();await runRec();toast('Backup importat.')})};

/* ================= Toate butoanele ================= */
const ronMet=()=>(accOf(S,S.set.met).cur==='RON'?accOf(S,S.set.met):S.acc.find(a=>a.cur==='RON')||S.acc[0]).id;
const ACT={
  add:()=>openF(),back,padd:x=>ACT[x](''),page:openP,tab:go,
  hide:()=>tryDo(()=>save({set:{...S.set,hide:!S.set.hide}})),fix,
  fav:x=>{const f=S.fav.find(f=>f.id===x),ev=f.type==='exp'&&evNow(today()),t=mkTx({type:f.type,amt:f.amt,met:f.met,cat:f.cat,note:f.note,...(f.want!=null?{want:f.want}:{}),...(ev?{ev}:{})});cur=now();act({tx:[...S.tx,t]},`${nm(f)}, ${lei(f.amt,accOf(S,f.met).cur)}, adăugat.`)},
  delfav:x=>act({fav:S.fav.filter(f=>f.id!==x)},'Butonul a fost șters.'),
  day:x=>{calDay=calDay===x?'':x;rSum()},cb:catBud,
  sav:x=>openF(null,{type:'sav',met:ronMet(),amt:+x||0}),out:()=>openF(null,{type:'sav',out:true}),rnd:x=>openF(null,{type:'sav',met:ronMet(),amt:+x,rnd:1}),
  bud:()=>{go('set');$('[data-k=bud]').focus()},urg:x=>goalForm('',{name:'Fond de urgență',amt:+x}),
  deltodo:x=>act({todo:S.todo.filter(t=>t.id!==x)},'Obiectivul a fost șters.'),
  goal:x=>goalForm(x),goalsav:x=>{const g=goals(S,today()).list.find(g=>g.id===x);openF(null,{type:'sav',met:ronMet(),goal:x,amt:g.month?Math.min(g.month,g.left):0})},
  debt:debtNew,pay,stud:studForm,lesson:x=>lesson(x),editless:x=>lesson('',x),studpay:studPay,
  wait:()=>{const a=calc(W.amt);if(!W.name.trim())return toast('Scrie și ce vrei să cumperi.');const w={id:uid(),name:W.name.trim(),amt:a,date:today()};W={name:'',amt:''};act({wish:[...S.wish,w]},`Te întreb din nou pe ${dShort(addD(today(),7))}.`)},
  buynow:()=>openF(null,{type:'exp',met:ronMet(),amt:calc(W.amt),note:W.name.trim(),want:1,buy:1}),
  buy:x=>{const w=S.wish.find(w=>w.id===x);openF(null,{type:'exp',met:ronMet(),amt:w.amt,note:w.name,want:1,wish:x})},
  drop:x=>act({wish:S.wish.map(w=>w.id===x?{...w,no:1}:w)},`Ai păstrat ${lei(S.wish.find(w=>w.id===x).amt)}.`),
  newrec:()=>openF(null,{rep:1}),rec:recForm,use:x=>{const m=today().slice(0,7);act({rec:S.rec.map(r=>r.id===x?{...r,uses:{...r.uses,[m]:(r.uses?.[m]||0)+1}}:r)},'Am trecut o folosire.')},
  rare:rareForm,rarepay:x=>{const r=S.rare.find(r=>r.id===x);openF(null,{type:'exp',met:ronMet(),amt:r.amt,note:r.name,rare:x,ev:''})},ev:evForm,
  newacc:()=>accForm(),editacc:accForm,csv:()=>$('#csv').click(),csvadd:csvAdd,
  backup,import:()=>$('#imp').click(),table,
  wipe:()=>{if(confirm('Ștergi toate tranzacțiile și setările? Nu se poate anula, așa că exportă întâi un backup.'))tryDo(async()=>{await save({...norm({}),bak3:null});cur=seen=now()})}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.t)go(d.t);else if(d.m){cur=addM(cur,+d.m);calDay='';render()}else if(d.go){cur=d.go;calDay='';render()}
  else if(d.tx){const t=S.tx.find(x=>x.id===d.tx);if(t)openF(t)}else if(d.a)ACT[d.a](d.x||'')});
document.addEventListener('submit',e=>{if(e.target.id!=='tf')return;e.preventDefault();const v=$('#ti').value.trim();if(v)tryDo(()=>save({todo:[...S.todo,{id:uid(),text:v,done:''}]}))});

/* ================= Pornire ================= */
async function wake(){if(!cur||cur===seen)cur=now();seen=now();await runRec()}
async function init(){try{
    const q=await store('readonly',s=>KEYS.map(k=>s.get(k))),d=Object.fromEntries(KEYS.map((k,i)=>[k,q[i].result]));Object.assign(S,norm(d));
    // Prima pornire după versiunea 3: scriem formatul nou și păstrăm o copie a celui vechi.
    if(!d.acc&&d.set)await write({...Object.fromEntries(KEYS.map(k=>[k,S[k]])),bak3:{tx:d.tx,set:d.set,todo:d.todo,rec:d.rec}});
    ready=true;await wake()
  }catch(e){console.error(e);cur=seen=now();toast('Nu pot citi datele. Închide aplicația și deschide-o din nou.')}render()}
cur=seen=now();init();navigator.storage?.persist?.();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)ready?tryDo(wake):init()});
if('serviceWorker'in navigator){const sw=navigator.serviceWorker,had=!!sw.controller;
  sw.addEventListener('controllerchange',()=>{if(!had)return;if($('#sheet').hidden&&$('#dlg').hidden)location.reload();else fresh=true});
  sw.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{})}
