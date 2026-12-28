{
/* Проекты: название по умолчанию, цвет линии, адрес страницы */
const P0=[['Временное электроснабжение','#e0a100','temp-power'],['Сети связи','#8a50d6','telecom'],['Автомобильная дорога','#77808f','road'],['Железнодорожные пути','#a35b33','railway'],['ВЛ 110/220 кВ','#e0353b','power-lines'],['Тепловые сети','#f0701f','heat'],['Водозабор','#1496dc','water']];
const GN={i:'ИРД',p:'ПРОЕКТИРОВАНИЕ'};
const $=i=>document.getElementById(i),X=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const T=s=>{const[a,b,c]=s.split('-');return Date.UTC(a,b-1,c)/864e5},iso=n=>new Date(n*864e5).toISOString().slice(0,10),F=s=>s?s.split('-').reverse().join('.'):'';
const now=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const pl=(n,a,b,c)=>n+' '+(n%10==1&&n%100!=11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c),Z=n=>pl(n,'задача','задачи','задач');

/* ===== Связь с сервером: вход, правки, история ===== */
async function api(path,body){let r;try{r=await fetch('api/'+path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})}catch{throw{code:'net'}}
 const j=await r.json().catch(()=>null);if(!r.ok||!j)throw{code:j?.error||(r.status==404||r.status==405||r.ok?'none':'net')};return j}
let noServer=false,me='',main=false,users=[],rev='',made=null;
const L={t:'Наименование',d:'Проект',g:'Раздел',n:'№ ГПР',st:'Статус',s:'Начало',e:'Окончание',a:'Дата выполнения',o:'Ответственный',p:'Ответственное лицо',k:'Примечание',del:'Удалена',doc:'Документ'},FK=Object.keys(L).filter(k=>k!='del'&&k!='doc');
const PK={name:'Название проекта',w:'Наименование работы',o:'Ответственный',s:'Начало',e:'Окончание'};
let FL={},used=0,room=1,LAND=[],NOTE=[],S=null,E={},edit=false,R=[],LX=[],DEL=[],P=[],cur=null,ready=false;
let U={C:now(),aq:'',ap:'',ag:'',as:'',pre:'week',a:'',b:''};
function build(){
 P=P0.map((p,i)=>({name:p[0],...B.P[i],...str(E['p'+i]?.v),c:p[1],h:p[2]}));
 const all=B.T.map(r=>({...r,...pick(E[r.i]?.v)}));
 for(const[k,x]of Object.entries(E))if(k[0]=='n'&&x.v)all.push({i:k,q:'',f:0,...Object.fromEntries(FK.map(f=>[f,''])),st:'В плане',g:'i',...pick(x.v)});
 all.forEach(r=>{r.d=P[+r.d]?+r.d:0;r.g=r.g=='p'?'p':'i'});
 all.sort((a,b)=>a.d-b.d||(a.g<b.g?-1:a.g>b.g?1:0));R=all.filter(r=>!r.del&&!r.x);LX=all.filter(r=>r.x&&!r.del);NOTE=Object.entries(E).filter(([k,x])=>k[0]=='r'&&x.v?.t&&!x.v.del).map(([i,x])=>({i,...x.v})).sort((a,b)=>a.s<b.s?1:-1);LAND=B.G.map(([k,t])=>{const r=[...R,...LX].find(r=>r.i==k);return r&&{...r,t}}).filter(Boolean);DEL=all.filter(r=>r.del)}
const str=v=>Object.fromEntries(Object.entries(v||{}).filter(([k,x])=>PK[k]&&typeof x=='string'));
const pick=v=>{const o={};if(v)for(const k in L)if(k in v&&(typeof v[k]=='string'||typeof v[k]=='number'||typeof v[k]=='boolean'))o[k]=v[k];return o};
const done=r=>r.st=='Выполнено',late=(r,c=U.C)=>!done(r)&&!!r.e&&r.e<c;
/* Четыре состояния: каждая задача попадает ровно в одно */
const SN={d:'Выполнено',o:'Просрочено',w:'В работе',p:'В графике'},open_=(r,c)=>r.e&&r.e<c?'o':r.st=='В работе'||r.st=='Риск'||(r.s&&r.s<=c)?'w':'p',state=(r,c=U.C)=>done(r)?'d':open_(r,c);
const ctl=r=>done(r)?'Выполнено':!r.e?'Срок не задан':r.e<U.C?'Просрочено':r.e==U.C?'Срок сегодня':T(r.e)-T(U.C)<=7?'До 7 дней':state(r)=='p'?'В графике':'В срок';
const tag=s=>`<span class="tag ${{'Выполнено':'d','В работе':'w','Риск':'r','Просрочено':'o','Срок сегодня':'r','До 7 дней':'r'}[s]||''}">${X(s)}</span>`;
const n=(w,f)=>w.filter(f).length;
/* Наборы задач для цифр: all, land или номер проекта */
const pack=k=>k=='all'?R:k=='land'?LAND:R.filter(r=>r.d==k),num=(k,s,n,h)=>n?`<button class="num" data-k="${k}" data-s="${s}">${h}</button>`:`<div>${h}</div>`;
const kpi=(k,first='всего задач')=>{const w=pack(k);return`<div class="kpi">${[['',first],['d','выполнено'],['o','просрочено'],['w','в работе'],['p','в графике']].map(([s,t])=>{const c=s?n(w,r=>state(r)==s):w.length;return num(k,s,c,`<span class="big">${c}</span><span${c?' class="un"':''}>${t}</span>`)}).join('')}</div>`};
const docs=r=>edit&&FL[r.i]?`<small>${FL[r.i].map(f=>`<a class="doc" href="api/file?id=${f.id}" target="_blank" rel="noopener">${X(f.name)}</a>`).join('<br>')}</small>`:'';
function list(k,s){const w=pack(k).filter(r=>!s||state(r)==s),nm=k=='all'?'Все проекты':k=='land'?'Земельные вопросы':P[k].name;$('lt').textContent=(s?SN[s]:'Все задачи')+': '+w.length;
 $('lb').innerHTML=`<p class="sub">${X(nm)}, на ${F(U.C)}</p><table class="tb stack"><thead><tr><th>№</th><th>Задача</th><th>Начало</th><th>Завершение</th><th>${s=='o'?'Просрочка':'Статус'}</th></tr></thead><tbody>${w.map((r,j)=>(k=='all'&&r.d!=w[j-1]?.d?`<tr class="q"><td colspan="5">${X(P[r.d].name)}</td></tr>`:'')+`<tr><td data-l="№" class="n">${X(r.n)}</td><td data-l="Задача">${X(r.t)}<small>${GN[r.g]}</small>${docs(r)}</td><td data-l="Начало" class="n">${F(r.s)||'не задано'}</td><td data-l="Завершение" class="n">${F(r.e)||'не задано'}</td><td data-l="${s=='o'?'Просрочка':'Статус'}">${s=='o'?`<span class="late">${pl(dev(r,U.C),'день','дня','дней')}</span>`:tag(r.st)+(r.a&&done(r)?`<small>${F(r.a)}</small>`:'')}</td></tr>`).join('')}</tbody></table>`;pop($('ld'));$('ld').scrollTop=0}
const fin=i=>['Окончание',P[i].e];
const opt=(a,v)=>a.map(([k,t])=>`<option value="${X(k)}"${String(k)===String(v)?' selected':''}>${X(t)}</option>`).join('');
const sel=(id,lab,a,v)=>`<label for="${id}">${lab}<select id="${id}" data-u="${id.slice(2)}">${opt(a,v)}</select></label>`;
const STS=['В плане','В работе','Риск','Выполнено'].map(x=>[x,x]);

/* ===== Главная ===== */
/* ST: сколько задач в каждом состоянии; sb: полоса состояний; lates: самые просроченные */
const ST=k=>{const w=pack(k);return{all:w.length,...Object.fromEntries('dowp'.split('').map(s=>[s,w.filter(r=>state(r)==s).length]))}};
const pc=(a,b)=>b?a/b*100:0,ic=i=>`<svg class="pic" viewBox="0 0 48 48" aria-hidden="true">${IC[i]}</svg>`;
const sb=(q)=>`<div class="sb">${'dowp'.split('').map(s=>`<i class="s-${s}" style="width:${pc(q[s],q.all)}%"></i>`).join('')}</div>`;
const lates=m=>R.filter(r=>late(r)).sort((a,b)=>a.e<b.e?-1:1).slice(0,m).map(r=>`<a class="lt" href="#${P[r.d].h}"><span>${X(r.t)}<small>${X(P[r.d].name)}, срок ${F(r.e)}</small></span><b>${pl(dev(r,U.C),'день','дня','дней')}</b></a>`).join('');
const landline=()=>{const q=ST('land'),e=LAND.filter(r=>!done(r)&&r.e).map(r=>r.e).sort()[0];return`${pl(q.all,'участок','участка','участков')}, выполнено ${q.d}${q.o?`, просрочено ${q.o}`:''}${e?`. Ближайший срок ${F(e)}`:''}`};
const home=()=>{const q=ST('all');return`<section class="band ah"><div><h1>Внешние инженерные сети ТЭЦ в Оскемене</h1><p class="sub">Состояние на ${F(U.C)}, семь проектов</p></div><div class="ap"><span class="huge">${q.d}<em> из ${q.all}</em></span><p>задач выполнено</p>${sb(q)}<div class="lg">${[['d','выполнено'],['o','просрочено'],['w','в работе'],['p','в графике']].map(([s,t])=>`<button class="num" data-k="all" data-s="${s}"><i class="s-${s}"></i><b>${q[s]}</b> ${t}</button>`).join('')}</div></div></section>
<section class="band am"><div><div class="hd"><h2>Проекты</h2><a class="btn" href="#summary">Сводная таблица и отчёт</a></div>${P.map((p,i)=>{const q=ST(i);return`<a class="ar" href="#${p.h}">${ic(i)}<b>${X(p.name)}<small>до ${F(p.e)}</small></b>${sb(q)}<span class="fr"><strong>${q.d}</strong> / ${q.all}</span><span class="ov">${q.o?`просрочено ${q.o}`:''}</span></a>`}).join('')}</div>
<aside><h2>Требует внимания</h2>${q.o?`${lates(5)}<button class="num all" data-k="all" data-s="o">Все просроченные: ${q.o}</button>`:'<p class="sub">Просроченных задач нет.</p>'}<div class="ld"><h3><a href="#land">Земельные вопросы</a></h3><p>${landline()}</p></div></aside></section>`};

/* ===== Сводная ===== */
const summary=()=>`<section class="band hero"><h1>Сводная информация</h1><p class="sub">Дорожная карта проектирования внешней инфраструктуры ТЭЦ в городе Оскемен, сводная по ГПР.</p><div style="margin-top:24px">${kpi('all')}</div></section>
<section class="band"><div class="ctl" style="margin:0"><label for="u-C">Контроль на дату<input type="date" id="u-C" data-u="C" value="${U.C}"></label></div><div class="scroll" tabindex="0" role="region" aria-label="Сводная таблица"><table class="xl sm" style="min-width:1080px"><thead><tr>${['№','Направление','Наименование работы','Ответственный (по ГПР)','Начало','Окончание','Количество задач','Из них выполнено','Просрочено'].map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${P.map((p,i)=>{const w=R.filter(r=>r.d==i),l=n(w,r=>late(r));return`<tr><td data-l="№">${i+1}</td><td data-l="Направление"><a href="#${p.h}" style="--c:${p.c}"><i class="dot"></i>${X(p.name)}</a></td><td data-l="Работа">${X(p.w)}</td><td data-l="Ответственный">${X(p.o)}</td><td data-l="Начало" class="n">${F(p.s)}</td><td data-l="Окончание" class="n">${F(p.e)}</td><td data-l="задач" class="v">${num(i,'',w.length,w.length)}</td><td data-l="выполнено" class="v">${num(i,'d',n(w,done),n(w,done))}</td><td data-l="просрочено" class="v${l?' late':''}">${num(i,'o',l,l)}</td></tr>`}).join('')}<tr class="b"><td></td><td colspan="5">Итого</td><td data-l="задач" class="v">${num('all','',R.length,R.length)}</td><td data-l="выполнено" class="v">${num('all','d',n(R,done),n(R,done))}</td><td data-l="просрочено" class="v">${num('all','o',n(R,r=>late(r)),n(R,r=>late(r)))}</td></tr></tbody></table></div></section>${report()}`;
/* ===== Земельные вопросы ===== */
const land=()=>`<section class="band hero"><h1>Земельные вопросы</h1><p class="sub">Земельные участки, госакты и сервитуты по всем проектам. Просрочка на ${F(U.C)}.</p><div style="margin-top:24px">${kpi('land','участков')}</div></section>
<section class="band"><h2>Участки</h2><table class="tb stack"><thead><tr>${['№','Участок','Ответственный','Начало','Окончание','Статус','Контроль сроков',...(edit?['']:[])].map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${LAND.map((r,i)=>`<tr><td data-l="№">${i+1}</td><td data-l="Участок">${X(r.t)}${r.k?`<small>${X(r.k)}</small>`:''}${docs(r)}</td><td data-l="Ответственный">${X(r.o)}${r.p?`<small>${X(r.p)}</small>`:''}</td><td data-l="Начало" class="n">${F(r.s)}</td><td data-l="Окончание" class="n">${F(r.e)}</td><td data-l="Статус">${tag(r.st)}</td><td data-l="Контроль">${done(r)?'':tag(ctl(r))}</td>${edit?`<td data-l=""><button class="ed" data-e="${X(r.i)}" aria-label="Изменить: ${X(r.t)}">Изменить</button></td>`:''}</tr>`).join('')}</tbody></table></section>${report()}`;
/* ===== Проект ===== */
const rows=(w,a)=>`<table class="tb stack"><thead><tr>${['№','Задача','Ответственный','Начало','Окончание','Статус','Контроль сроков',...(a?['']:[])].map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${w.map((r,j)=>(r.q&&r.q!=w[j-1]?.q?`<tr class="q"><td colspan="8">${X(r.q)}</td></tr>`:'')+`<tr><td data-l="№" class="n">${X(r.n)}</td><td data-l="Задача">${r.x?'Земельный участок: ':''}${X(r.t)}${r.k?`<small>${X(r.k)}</small>`:''}${docs(r)}</td><td data-l="Ответственный">${X(r.o)}${r.p?`<small>${X(r.p)}</small>`:''}</td><td data-l="Начало" class="n">${F(r.s)}</td><td data-l="Окончание" class="n">${F(r.e)}</td><td data-l="Статус">${tag(r.st)}${r.a&&done(r)?`<small>${F(r.a)}</small>`:''}</td><td data-l="Контроль">${done(r)?'':tag(ctl(r))}</td>${a?`<td data-l=""><button class="ed" data-e="${X(r.i)}" aria-label="${r.del?'Восстановить':'Изменить'} задачу № ${X(r.n)}">${r.del?'Восстановить':'Изменить'}</button></td>`:''}</tr>`).join('')}</tbody></table>`;
const project=i=>{const p=P[i],w=R.filter(r=>r.d==i),f=fin(i);return`<section class="band hero"><h1>${X(p.name)}</h1><p class="sub">${X(p.w)}. Срок: ${F(p.s)||'…'} – ${F(p.e)||'…'}. Просрочка на ${F(U.C)}.</p><div style="margin-top:24px">${kpi(i)}</div><div class="act" style="margin-top:22px"><button class="btn" data-to="s-i">ИРД</button><button class="btn" data-to="s-p">ПРОЕКТИРОВАНИЕ</button><button class="btn" data-to="rep">Отчёт</button>${edit?`<button class="btn" data-add="${i}">Добавить задачу</button>`:''}</div></section>
<section class="band" style="--c:${p.c}">${['i','p'].map(g=>{const a=w.filter(r=>r.g==g),l=n(a,r=>late(r));return`<div class="sec" id="s-${g}"><div class="hd"><h2>${GN[g]}</h2><span>${Z(a.length)}, выполнено ${n(a,done)}${l?`, <span class="late">просрочено ${l}</span>`:''}</span></div>${g=='i'?'<p class="sub">Исходно-разрешительная документация: технические условия, изыскания, справки и согласования.</p>':''}${a.length?rows(a,edit):'<p class="sub">Задач пока нет.</p>'}</div>`}).join('')}</section>${report()}`};

/* ===== Отчёт ===== */
const PRE=[['day','День'],['week','Неделя'],['month','Месяц'],['all','Весь период'],['own','Свои даты']];
function period(){const t=now(),d=T(t);if(U.pre=='day')return[t,t];if(U.pre=='week'){const w=(d+3)%7;return[iso(d-w),iso(d-w+6)]}if(U.pre=='month'){const[y,m]=t.split('-').map(Number);return[t.slice(0,8)+'01',iso(Date.UTC(y,m,1)/864e5-1)]}
 if(U.pre=='all'){const a=scope().flatMap(r=>[r.s,r.e,r.a]).filter(Boolean).sort();return[a[0]||t,a.pop()||t]}return[U.a||t,U.b||t]}
let page='home';
const pi=()=>P0.findIndex(p=>p[2]==page),scope=()=>pack(page=='land'?'land':pi()<0?'all':pi());
/* Период отбирает выполненные и предстоящие задачи; просроченные и в работе показываются все.
   Выполненные без даты факта входят в отчёт за любой период, иначе они терялись бы. */
function rep(w,a,b){const c=b<now()?b:now(),G={d:[],o:[],w:[],p:[]},N={d:0,o:0,w:0,p:0};let nod=0,und=0;
 for(const r of w){const s=done(r)&&!(r.a&&r.a>b)?'d':open_(r,c);N[s]++;
  if(s=='d'){if(r.a?r.a>=a:U.pre=='all'||!(r.s&&r.s>b)){G.d.push(r);if(!r.a)nod++}}else if(s!='p'||U.pre=='all'||(r.s&&r.s<=b))G[s].push(r);else if(!r.s)und++}
 return{G,N,c,nod,und,more:N.p-G.p.length-und}}
const GT={d:'Выполнено',o:'Просрочено',w:'В работе',p:'В графике, срок начала ещё не наступил'};
const notes=x=>[x.nod?`У выполненных задач без даты выполнения (${x.nod}) неизвестно, когда они закончены, поэтому они входят в отчёт за любой период.`:'',x.more?`Ещё ${Z(x.more)} в графике ${x.more%10==1&&x.more%100!=11?'начнётся':'начнутся'} после этого периода, они есть в отчёте за весь период.`:'',x.und?`В графике без даты начала: ${x.und}. Они есть в отчёте за весь период.`:''].filter(Boolean);
const report=()=>`<section class="band zone" id="rep"><h2>Отчёт за период</h2><div class="ctl pre" role="group" aria-label="Период отчёта">${PRE.map(p=>`<button class="btn" data-pre="${p[0]}" aria-pressed="${U.pre==p[0]}">${p[1]}</button>`).join('')}</div><div class="ctl"><label for="r-a">С<input type="date" id="r-a"></label><label for="r-b">По<input type="date" id="r-b"></label><button class="btn go" id="xls">Скачать отчёт в Excel</button><button class="btn go" id="doc">Скачать отчёт в Word</button></div><p class="sub" id="rm" role="status"></p><div id="rb" style="margin-top:22px"></div>${edit&&page!='land'?entries():''}</section>`;
const dev=(r,c)=>r.e&&r.e<c?T(c)-T(r.e):0;
function fillRep(){if(!$('rb'))return;const[a,b]=period();if(document.activeElement!=$('r-a'))$('r-a').value=a;if(document.activeElement!=$('r-b'))$('r-b').value=b;
 document.querySelectorAll('[data-pre]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.pre==U.pre));
 $('xls').disabled=$('doc').disabled=a>b;if(a>b){$('rb').innerHTML='<p class="late">Дата начала позже даты окончания.</p>';return}
 const w=scope(),x=rep(w,a,b),{G,N,c}=x,all=pi()<0;
 $('rb').innerHTML=`<div class="kpi">${[['всего',w.length],...Object.keys(SN).map(k=>[SN[k].toLowerCase(),N[k]])].map(([t,v])=>`<div><span class="big">${v}</span><span>${t}</span></div>`).join('')}</div><p class="sub">Состояние на ${F(c)}.</p>`+Object.keys(SN).map(k=>{const l=G[k];return`<details${l.length&&l.length<=12?' open':''} style="margin-top:14px"><summary style="cursor:pointer;min-height:44px;font-weight:600">${GT[k]}: ${l.length}</summary>${l.length?`<table class="tb stack"><thead><tr><th>№</th><th>Задача</th><th>Ответственный</th><th>Срок</th><th>Статус</th></tr></thead><tbody>${l.map(r=>`<tr><td data-l="№" class="n">${X(r.n)}</td><td data-l="Задача">${X(r.t)}<small>${all?X(P[r.d].name)+', ':''}${GN[r.g]}</small></td><td data-l="Ответственный">${X(r.o)}${r.p?`<small>${X(r.p)}</small>`:''}</td><td data-l="Срок" class="n">${F(r.s)||'…'} – ${F(r.e)||'…'}</td><td data-l="Статус">${tag(r.st)}${k=='o'?`<small class="late">на ${pl(dev(r,c),'день','дня','дней')}</small>`:k=='d'?`<small>${r.a?F(r.a):'дата не указана'}</small>`:''}</td></tr>`).join('')}</tbody></table>`:'<p class="sub">За этот период таких задач нет.</p>'}</details>`}).join('')+notes(x).map(t=>`<p class="sub" style="margin-top:14px">${t}</p>`).join('')}
const lib=()=>window.ExcelJS?Promise.resolve():new Promise((y,z)=>{const s=document.createElement('script');s.src='exceljs.min.js';s.onload=y;s.onerror=()=>{s.remove();z({code:'lib'})};document.head.append(s)});
const title=()=>page=='land'?'Земельные вопросы':pi()<0?'Сводная информация':P[pi()].name;
const give=(buf,fn)=>{const u=URL.createObjectURL(new Blob([buf])),l=document.createElement('a');l.href=u;l.download=fn;l.click();setTimeout(()=>URL.revokeObjectURL(u),60000)},fname=(t,a,b,x)=>`${t} ${title().replace(/[\\/:*?"<>|]/g,'-')} ${F(a)}-${F(b)}.${x}`;
/* Отчёт Word по форме заказчика: записи сотрудников и задачи дорожной карты, по датам */
const HEAD=['Проект «Строительство энергетического комплекса в городе Усть-Каменогорск»','Для ТОО «Самрук Энерго» от '],GC={pl:'План',fa:'Факт',nx:'Дальнейшие действия'};
const MON='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' '),long=s=>{const[y,m,d]=s.split('-');return+d+' '+MON[m-1]+' '+y+' года'};
const entries=()=>{const l=NOTE.filter(x=>pi()<0||x.d==pi());return`<div class="sec"><div class="hd"><h3>Записи в отчёт Word</h3><button class="btn" data-r="">Добавить запись</button></div><p class="sub">Свои пункты для граф «План», «Факт» и «Дальнейшие действия». Они попадают в отчёт по дате, а скачать его может любой посетитель.</p>${l.map(x=>`<div class="ch hd" style="justify-content:space-between"><div><b>${X(x.t)}</b><small>${X(P[x.d].name)}, ${GC[x.c].toLowerCase()}, ${F(x.s)}</small></div><button class="ed" data-r="${x.i}" aria-label="Изменить запись: ${X(x.t)}">Изменить</button></div>`).join('')||'<p class="sub">Записей пока нет.</p>'}</div>`};
/* План: сроки и начала в периоде. Факт: выполненное. Дальше: просроченное и ближайшие сроки после периода. */
function graphs(w,a,b,d){const c=b<now()?b:now(),all=U.pre=='all',inn=x=>!!x&&x>=a&&x<=b,G={pl:[],fa:[],nx:[]},far=iso(T(b)+(U.pre=='month'?31:14)),t=r=>r.t.replace(/[.\s]+$/,''),day=s=>F(s)+'\u00a0г.',own=r=>r.o?', '+r.o:'',later=[];
 for(const r of w){const dn=done(r)&&!(r.a&&r.a>b);
  if(inn(r.e))G.pl.push([r.e,`${t(r)} – ${day(r.e)}`]);else if(inn(r.s))G.pl.push([r.s,`${t(r)}: начало – ${day(r.s)}`]);
  if(dn){if(r.a?r.a>=a:all||!(r.s&&r.s>b))G.fa.push([r.a||'0',r.a?`${t(r)} – ${day(r.a)}`:`${t(r)} – выполнено, дата не указана`])}
  else if(r.e&&r.e<c)G.nx.push([r.e,`${t(r)} – срок был ${day(r.e)}, просрочено на ${pl(dev(r,c),'день','дня','дней')}${own(r)}`]);
  else if(all||r.e>b)later.push([r.e||'9',`${t(r)} – ${r.e?day(r.e):'срок не задан'}${own(r)}`])}
 later.sort((x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:0);const near=later.filter(x=>all||x[0]<=far);G.nx.push(...(near.length?near:later.slice(0,3)));
 for(const x of NOTE)if(x.d===d&&(x.c=='nx'?x.s>=a:inn(x.s)))G[x.c].push([x.s,`${x.t.replace(/[.\s]+$/,'')} – ${day(x.s)}`]);
 const o={};for(const k in G)o[k]=G[k].sort((x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:0).map(x=>x[1]);return{plan:o.pl.length?o.pl:['Сроков в этом периоде нет'],fact:o.fa.length?o.fa:['Выполненных задач за период нет'],next:o.nx}}
function word(){const[a,b]=period(),w=scope(),i=pi(),fn=fname('Отчёт',a,b,'docx'),c=b<now()?b:now(),row=k=>({n:'1.'+(k+1),name:P[k].name,who:P[k].o,...graphs(R.filter(r=>r.d==k),a,b,k)}),land=page=='land';
 give(otchet({title:({day:'Ежедневный отчёт',week:'Еженедельный отчёт',month:'Ежемесячный отчёт'}[U.pre]||`Отчёт за ${F(a)} – ${F(b)}`)+' по проектированию и строительным работам EPC-подрядчика',head:[HEAD[0],HEAD[1]+long(c)],section:land?'Земельные вопросы':'Внешние сети',rows:land?[{n:'1.1',name:'Земельные участки, госакты и сервитуты',who:[...new Set(w.map(r=>r.o).filter(Boolean))].join(', '),...graphs(w,a,b,-1)}]:i<0?P.map((p,k)=>row(k)):[row(i)]}),fn);$('rm').textContent='Отчёт сформирован: '+fn}
async function xls(){const m=$('rm'),bt=$('xls');bt.disabled=true;m.textContent='Готовлю файл…';
 try{await lib();const[a,b]=period(),i=pi(),w=scope(),x=rep(w,a,b),{G,c}=x,name=title(),wb=new ExcelJS.Workbook();
  const dt=s=>s?new Date(s+'T00:00:00Z'):null,hd=(s,k)=>{const r=s.getRow(k);r.eachCell(x=>{x.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1F4E78'}};x.font={bold:true,color:{argb:'FFFFFFFF'}};x.alignment={wrapText:true,vertical:'middle'}})};
  const s1=wb.addWorksheet('Итоги');s1.addRow(['Отчёт: '+name]).font={bold:true,size:14};s1.addRow(['Период: '+F(a)+' – '+F(b)]);s1.addRow(['Состояние на '+F(c)]);s1.addRow([]);
  s1.addRow([i<0?'Проект':'Раздел','Всего','Выполнено','Просрочено','В работе','В графике (не начаты)']);hd(s1,5);
  const line=(t,q)=>{const{N}=rep(q,a,b);return[t,q.length,N.d,N.o,N.w,N.p]};
  if(i<0)P.forEach((p,k)=>s1.addRow(line(p.name,w.filter(r=>r.d==k))));else for(const g of'ip')s1.addRow(line(GN[g],w.filter(r=>r.g==g)));s1.addRow(line('Итого',w)).font={bold:true};s1.addRow([]);notes(x).forEach(t=>s1.addRow([t]));s1.columns.forEach((x,k)=>x.width=k?17:34);
  for(const k in SN){const s2=wb.addWorksheet(SN[k],{views:[{state:'frozen',ySplit:1}]}),col=[['№ ГПР',8,r=>r.n],['Проект',26,r=>P[r.d].name],['Раздел',18,r=>GN[r.g]],['Наименование работы',48,r=>r.t],['Ответственный (по ГПР)',24,r=>r.o],...(edit?[['Ответственное лицо',26,r=>r.p]]:[]),['Начало',12,r=>dt(r.s)],['Окончание',12,r=>dt(r.e)],...(k=='d'?[['Дата выполнения',14,r=>dt(r.a)||'не указана']]:[]),['Статус',13,r=>r.st],...(k=='o'?[['Просрочка, дней',12,r=>dev(r,c)]]:[]),...(edit?[['Примечание',48,r=>r.k]]:[])];
   s2.addRow(col.map(x=>x[0]));if(G[k].length)G[k].forEach(r=>s2.addRow(col.map(x=>x[2](r))));else s2.addRow(['','За этот период таких задач нет']);
   col.forEach((x,j)=>{const q=s2.getColumn(j+1);q.width=x[1];q.alignment={wrapText:true,vertical:'top'};q.numFmt='dd.mm.yyyy';if(!/^(Нач|Окон|Дата)/.test(x[0]))q.numFmt='General'});hd(s2,1);s2.autoFilter={from:{row:1,column:1},to:{row:1,column:col.length}}}
  if(edit){const s3=wb.addWorksheet('Изменения');s3.addRow(['Дата и время','Проект','№ ГПР','Задача','Что изменено','Было','Стало','Кто изменил']);hd(s3,1);const ids=new Set(w.map(r=>r.i));
  log().filter(([k,h])=>ids.has(k)&&day(h.at)>=a&&day(h.at)<=b).forEach(([k,h])=>{const r=w.find(r=>r.i==k);Object.entries(h.f||{}).forEach(([f,v])=>L[f]&&s3.addRow([when(h.at),P[r.d].name,r.n,r.t,L[f],show(f,v[0]),show(f,v[1]),who(h)]))});[18,26,8,44,20,26,26,24].forEach((v,k)=>{s3.getColumn(k+1).width=v})}
  const buf=await wb.xlsx.writeBuffer(),fn=fname('Отчёт',a,b,'xlsx');give(buf,fn);
  m.textContent='Отчёт сформирован: '+fn}
 catch(e){m.textContent=e?.code=='declined'?'Скачивание отменено.':e?.code=='lib'?'Не удалось загрузить модуль Excel. Проверьте интернет и попробуйте ещё раз.':'Не удалось скачать отчёт. Попробуйте ещё раз.'}
 bt.disabled=false}


/* ===== Админка ===== */
const mb=x=>x<1e9?(x/1048576).toFixed(x&&x<1e7?1:0).replace('.',',')+' МБ':(x/1073741824).toFixed(1).replace('.',',')+' ГБ';
const log=()=>Object.entries(E).flatMap(([k,d])=>(d.h||[]).map(h=>[k,h])).sort((x,y)=>y[1].at-x[1].at);
const day=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')},when=t=>new Date(t).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const who=h=>h.by||'Сотрудник',show=(k,v)=>k=='s'||k=='e'||k=='a'?F(v)||'не задано':k=='d'?P[v]?.name||'':k=='g'?GN[v]||'':k=='del'?(v?'да':'нет'):v||'пусто';
const hist=(h,t='')=>`<div class="ch">${t}${h.new?'<div>Задача добавлена</div>':Object.entries(h.f||{}).map(([k,a])=>k=='doc'?`<div>${a[0]?'Документ удалён':'Документ прикреплён'}: <b>${X(a[0]||a[1])}</b></div>`:`<div>${h.pr?PK[k]:L[k]}: ${X(show(k,a[0]))} → <b>${X(show(k,a[1]))}</b></div>`).join('')}<small>${X(who(h))}, ${X(when(h.at))}</small></div>`;
const admin=()=>!edit?`<section class="band"><h1>Вход</h1><p class="sub">Править данные могут только сотрудники с логином и паролем. Смотреть сайт и скачивать отчёты можно без входа.</p><form id="lf" class="ctl" style="display:grid;max-width:360px"><label for="l-l">Логин<input id="l-l" autocomplete="username" maxlength="60" required></label><label for="l-p">Пароль<input id="l-p" type="password" autocomplete="current-password" maxlength="200" required></label><p class="late" id="le" role="alert"></p><button class="btn go" style="justify-content:center">Войти</button></form></section>`:
`<section class="band hero"><h1>Редактирование данных</h1><p class="sub">Здесь меняют задачи, сроки, ответственных и статусы. Изменения сразу видны на всех страницах.</p><div class="act" style="margin-top:18px;align-items:center"><span>Вы вошли как <b>${X(me)}</b></span><button class="btn" id="out">Выйти</button></div></section>
<section class="band"><div class="hd"><h2>Задачи</h2></div><div class="ctl"><button class="btn go" id="add">Добавить задачу</button>${sel('u-ap','Проект',[['','Все'],...P.map((p,i)=>[i,p.name])],U.ap)}${sel('u-ag','Раздел',[['','Все'],['i','ИРД'],['p','ПРОЕКТИРОВАНИЕ']],U.ag)}${sel('u-as','Показать',[['','Все статусы'],...STS,['late','Просроченные'],['del','Удалённые']],U.as)}<label for="u-aq" style="flex:1 1 200px">Поиск<input type="search" id="u-aq" data-u="aq" value="${X(U.aq)}"></label></div><p class="sub" id="ac" aria-live="polite"></p><div id="at"></div></section>
<section class="band zone cols"><div><h2>Проекты</h2><div style="margin-top:14px">${P.map((p,i)=>`<div class="ch hd" style="justify-content:space-between;--c:${p.c}"><span><i class="dot"></i>${X(p.name)}</span><button class="ed" data-p="${i}" aria-label="Изменить проект ${X(p.name)}">Изменить</button></div>`).join('')}</div></div><div><h2>Последние изменения</h2><div id="lg" style="margin-top:14px"></div></div></section>${main?`<section class="band cols"><div><h2>Доступ сотрудников</h2><p class="sub">Сайт сам создаст пароль и покажет его один раз. Чтобы заменить пароль, добавьте тот же логин ещё раз.</p><form id="uf" class="ctl"><label for="u-new" style="flex:1 1 180px">Логин сотрудника<input id="u-new" maxlength="40" autocomplete="off" required></label><button class="btn go">Создать доступ</button></form><p class="late" id="ue" role="alert"></p>${made?`<p style="margin-top:14px">Логин <b>${X(made.login)}</b>, пароль <b style="user-select:all;overflow-wrap:anywhere">${X(made.password)}</b><br><small>Скопируйте сейчас, потом пароль посмотреть нельзя.</small></p>`:''}<div style="margin-top:14px">${users.map(u=>`<div class="ch hd" style="justify-content:space-between"><span>${X(u)}</span><button class="ed" data-ud="${X(u)}">Закрыть доступ</button></div>`).join('')||'<p class="sub">Других сотрудников пока нет.</p>'}</div></div><div><h2>Примечания из файла</h2><p class="sub">Загрузите файл primechaniya.json один раз после запуска. Уже заполненные примечания не изменятся.</p><div class="ctl"><label for="u-file">Файл<input type="file" id="u-file" accept=".json,application/json"></label></div><p class="sub" id="fe" role="status"></p></div></section>`:''}<section class="band"><h2>Место для документов</h2><p class="sub">Занято ${mb(used)} из ${mb(room)}. PDF прикрепляют в окне задачи, открыть их можно только после входа.</p></section>`;
const phone=matchMedia('(max-width:760px)');
function fillAdm(){if(!$('at'))return;const q=U.aq.trim().toLowerCase(),w=(U.as=='del'?DEL:[...R,...LX]).filter(r=>(U.ap===''||r.d==U.ap)&&(!U.ag||r.g==U.ag)&&(!U.as||U.as=='del'||(U.as=='late'?late(r):r.st==U.as))&&(!q||[r.n,r.t,r.o,r.p,r.k].join(' ').toLowerCase().includes(q)));
 $('ac').textContent=w.length?'Показано: '+Z(w.length):'Таких задач нет.';let h='';P.forEach((p,i)=>{for(const g of'ip'){const a=w.filter(r=>r.d==i&&r.g==g);const nm=X(p.name)+' · '+GN[g];if(a.length)h+=phone.matches?`<details${w.length<=20?' open':''} style="--c:${p.c};border-top:1px solid var(--rule)"><summary style="cursor:pointer;min-height:52px;font-weight:600">${nm}: ${a.length}</summary>${rows(a,1)}</details>`:`<div class="sec" style="--c:${p.c};margin-top:28px"><h3>${nm}</h3>${rows(a,1)}</div>`}});$('at').innerHTML=h;
 $('lg').innerHTML=log().slice(0,12).map(([k,x])=>{const r=[...R,...DEL].find(r=>r.i==k)||LX.find(r=>r.i==k);return k[0]=='r'?`<div class="ch"><b>${X(E[k].v.t)}</b><div>Запись в отчёт ${x.new?'добавлена':x.f?.del?.[1]?'удалена':'изменена'}</div><small>${X(who(x))}, ${X(when(x.at))}</small></div>`:r?hist(x,`<b>${X(r.x?'Земельные документы: '+r.t:r.t)}</b><small>${X(P[r.d].name)}, ${r.n?'№ '+X(r.n):'без номера'}</small>`):k[0]=='p'?hist(x,`<b>${X(P[+k[1]]?.name)}</b>`):''}).join('')||'<p class="sub">Изменений пока нет.</p>'}

/* ===== Показ страниц ===== */
const HS=['home','summary','land','admin',...P0.map(p=>p[2])];
function view(){const i=pi();$('app').innerHTML=page=='home'?home():page=='summary'?summary():page=='land'?land():page=='admin'?admin():project(i);
 document.querySelectorAll('nav a:not(.lk)').forEach(a=>a.hash=='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));fill()}
const fill=()=>{fillRep();fillAdm()};
const refresh=()=>{const id=document.activeElement?.id,p=document.activeElement?.selectionStart,op=[...document.querySelectorAll('details')].map(d=>d.open);view();document.querySelectorAll('details').forEach((d,k)=>{if(op[k]!=null)d.open=op[k]});if(id&&$(id)&&!$('dlg').open){$(id).focus({preventScroll:true});try{if(p!=null)$(id).setSelectionRange(p,p)}catch{}}};
/* Кнопка «назад»: запоминаем место на странице, раздел проекта и открытое окно */
history.scrollRestoration='manual';
let mt=0,quiet=false;
const mark=()=>{clearTimeout(mt);if(!document.querySelector('dialog[open]'))history.replaceState({...history.state,y:Math.round(scrollY),op:[...document.querySelectorAll('main details')].map(d=>d.open)},'')};
const back=()=>{clearTimeout(mt);const h=history.state;if(h?.op)document.querySelectorAll('main details').forEach((d,k)=>{if(h.op[k]!=null)d.open=h.op[k]});scrollTo({top:h?.y||0,behavior:'instant'})};
const jump=el=>{mark();const h={sec:1};history.state?.sec?history.replaceState(h,''):history.pushState(h,'');el.scrollIntoView();mark()};
const snap=d=>[...d.querySelectorAll('input,select,textarea')].map(e=>e.value).join('\n');
const pop=d=>{if(d.open)return;mark();history.pushState({dlg:1},'');d.showModal();d.was=snap(d)};
/* Несохранённые изменения кнопка «назад» не выбрасывает */
const held=d=>{if(snap(d)===d.was)return false;d.querySelector('[role=alert]').textContent='Есть несохранённые изменения. Нажмите «Сохранить» или «Отмена».';return true};
document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('cancel',e=>{if(e.target==d&&held(d))e.preventDefault()});d.addEventListener('close',()=>{if(history.state?.dlg){quiet=true;history.back()}})});
addEventListener('scroll',()=>{clearTimeout(mt);mt=setTimeout(mark,200)},{passive:true});
document.addEventListener('click',mark,true);
addEventListener('popstate',()=>{clearTimeout(mt);if(quiet){quiet=false;return}const d=document.querySelector('dialog[open]');if(d){if(held(d))history.pushState({dlg:1},'');else d.close();return}if((location.hash.slice(1)||'home')==page)back()});
function route(){const h=location.hash.slice(1);page=HS.includes(h)&&!(noServer&&h=='admin')?h:'home';view();back();save()}
const form=()=>Object.fromEntries(FK.map(k=>[k,k=='d'?+$('e-d').value:$('e-'+k).value.trim()]));
const save=()=>{};

/* ===== Редактирование ===== */
const all=()=>[...R,...LX,...DEL];
function box(){const l=FL[cur.id]||[];$('fb').innerHTML=l.map(f=>`<div class="fl"><a href="api/file?id=${f.id}" target="_blank" rel="noopener">${X(f.name)}</a><small>${mb(f.size)}, ${X(f.by)}, ${X(when(f.at))}</small><button class="ed" type="button" data-fd="${f.id}">Удалить</button></div>`).join('')||'<small>Документов пока нет.</small>'}
const past=id=>{const h=(E[id]?.h||[]).slice().reverse();$('hs').innerHTML=h.length?'<h3 style="margin-bottom:10px">История</h3>'+h.map(x=>hist(x)).join(''):''};
async function send(id,fs){let n=0;for(const f of fs){$('fs').textContent=`Загружаю ${++n} из ${fs.length}: ${f.name}`;if(f.size>26214400)throw{code:'size',f:f.name};if(!/\.pdf$/i.test(f.name))throw{code:'pdf',f:f.name};let r;try{r=await fetch('api/file?task='+id+'&name='+encodeURIComponent(f.name),{method:'POST',headers:{'content-type':'application/pdf'},body:f})}catch{throw{code:'net',f:f.name}}if(!r.ok)throw{code:(await r.json().catch(()=>null))?.error,f:f.name}}}
const fresh=async()=>{rev='';await load();if(cur?.id){box();past(cur.id)}};
function open(id,dr,d){const r=all().find(r=>r.i==id)||{t:'',d:d??(+U.ap||0),g:U.ag||'i',n:'',st:'В плане',s:'',e:'',a:'',o:'',p:'',k:''};cur={id};$('dt').textContent=id?'Изменить задачу':'Новая задача';$('e-d').innerHTML=opt(P.map((p,i)=>[i,p.name]),r.d);FK.forEach(k=>$('e-'+k).value=r[k]??'');cur.was=dr?.was||form();if(dr)FK.forEach(k=>$('e-'+k).value=dr.v[k]);$('er').textContent='';$('dl').hidden=!id;$('dl').textContent='Удалить задачу';
 past(id);box();$('e-f').value='';$('fs').textContent=id?'':'Файлы загрузятся вместе с сохранением задачи.';pop($('dlg'));if(phone.matches){$('dt').tabIndex=-1;$('dt').focus();$('dlg').scrollTop=0}}
let en='';
function entry(id){en=id;const x=NOTE.find(x=>x.i==id)||{d:Math.max(pi(),0),c:'fa',t:'',s:now()};$('rt').textContent=id?'Изменить запись':'Новая запись в отчёт';$('r-d').innerHTML=opt(P.map((p,i)=>[i,p.name]),x.d);$('r-c').value=x.c;$('r-t').value=x.t;$('r-s').value=x.s;$('re').textContent='';$('rx').hidden=!id;$('rx').textContent='Удалить запись';pop($('rd'))}
$('rc').onclick=()=>$('rd').close();
$('rx').onclick=e=>{if(e.target.textContent!='Точно удалить?')return e.target.textContent='Точно удалить?';busy(e.target,async()=>{await put(en,{},{del:true});$('rd').close()},$('re'))};
$('rf').addEventListener('submit',e=>{e.preventDefault();const v={d:+$('r-d').value,c:$('r-c').value,t:$('r-t').value.trim(),s:$('r-s').value};if(!v.t)return $('re').textContent='Введите текст.';busy($('rv'),async()=>{await put(en||(en='r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),{},v);$('rd').close()},$('re'))});
const why=x=>(x?.f?x.f+': ':'')+({size:'файл больше 25 МБ.',pdf:'это не PDF.',space:'место для документов закончилось, файл не сохранён.',many:'у задачи уже 20 документов, больше прикрепить нельзя.',upload:'файл не загрузился, попробуйте ещё раз.',auth:'Время входа истекло. Скопируйте введённое, закройте окно и войдите снова.',bad:'Сервер не принял данные. Проверьте поля.',full:'Хранилище заполнено, изменение не сохранено.',login:'Неверный логин или пароль.',wait:'Слишком много попыток. Подождите 15 минут.',setup:'Вход ещё не настроен: в Cloudflare нужны ADMIN_LOGIN и ADMIN_PASSWORD не короче 10 символов.',name:'Логин: от 3 до 40 букв или цифр. Он не должен совпадать с главным.'})[x?.code]||'Не удалось выполнить. Проверьте связь и попробуйте ещё раз.';
async function put(id,f,v){const {doc}=await api('save',{id,v,was:Object.fromEntries(Object.entries(f).map(([k,a])=>[k,a[0]]))});E={...E,[id]:doc};rev='';build();refresh()}
async function busy(b,fn,er){b.disabled=true;try{await fn()}catch(x){er.textContent=why(x)}b.disabled=false}
$('fm').addEventListener('submit',e=>{e.preventDefault();const v=form(),f={},c={};if(!v.t)return $('er').textContent='Укажите наименование задачи.';if(v.s&&v.e&&v.e<v.s)return $('er').textContent='Окончание не может быть раньше начала.';if(v.a&&v.st!='Выполнено')return $('er').textContent='Дата выполнения указана, а статус не «Выполнено».';
 FK.forEach(k=>{if(v[k]!==cur.was[k]){f[k]=[cur.was[k],v[k]];c[k]=v[k]}});if(!Object.keys(f).length)return $('dlg').close();$('er').textContent='';
 busy($('sv'),async()=>{const id=cur.id||(cur.nid??='n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));await put(id,f,cur.id?c:v);const fs=[...$('e-f').files];if(!cur.id&&fs.length){cur.id=id;cur.was=form();$('dt').textContent='Изменить задачу';$('dl').hidden=false;try{await send(id,fs)}finally{$('e-f').value='';$('fs').textContent='';await fresh()}}$('dlg').close()},$('er'))});
$('e-st').addEventListener('change',e=>{if(e.target.value=='Выполнено'&&!$('e-a').value)$('e-a').value=now();if(e.target.value!='Выполнено')$('e-a').value=''});
$('dl').onclick=e=>{if(e.target.textContent!='Точно удалить?')return e.target.textContent='Точно удалить?';busy(e.target,async()=>{await put(cur.id,{del:[false,true]},{del:true});$('dlg').close()},$('er'))};
$('e-f').onchange=async e=>{const fs=[...e.target.files],b=e.target;if(!cur.id||!fs.length)return;const id=cur.id;$('er').textContent='';b.disabled=$('sv').disabled=true;let t='Документы прикреплены.';try{await send(id,fs)}catch(x){t='';$('er').textContent=why(x)}b.value='';b.disabled=$('sv').disabled=false;await fresh();$('fs').textContent=t};
$('fb').onclick=async e=>{const b=e.target.closest('[data-fd]');if(!b)return;if(b.textContent!='Точно удалить?')return b.textContent='Точно удалить?';try{await api('file-del',{id:b.dataset.fd});await fresh()}catch(x){$('er').textContent=why(x)}};
$('lc').onclick=()=>$('ld').close();
$('cn').onclick=()=>$('dlg').close();$('dlg').addEventListener('close',()=>{document.querySelector(`[data-e="${cur?.id}"]`)?.focus({preventScroll:true})});
let pj=0;$('pc').onclick=()=>$('pd').close();$('pf').addEventListener('submit',e=>{e.preventDefault();const f={},v={};for(const k in PK){const x=$('p-'+k).value.trim();if(x!==P[pj][k]){f[k]=[P[pj][k],x];v[k]=x}}if(!$('p-name').value.trim())return $('pe').textContent='Укажите название.';if($('p-s').value&&$('p-e').value&&$('p-e').value<$('p-s').value)return $('pe').textContent='Окончание не может быть раньше начала.';if(!Object.keys(f).length)return $('pd').close();busy(e.submitter||$('pc'),async()=>{await put('p'+pj,f,v);$('pd').close()},$('pe'))});

document.addEventListener('click',e=>{const b=e.target.closest('[data-e],[data-p],[data-to],[data-adm],[data-pre],[data-k],[data-add],[data-r],#add,#xls,#doc,#out,[data-ud]');if(!b)return;const d=b.dataset;
 if(d.k)return list(d.k,d.s);if(d.r!=null)return entry(d.r);if(d.add)return open('',null,+d.add);if(b.id=='doc')return word();
 if(b.id=='out')return api('logout',{}).catch(()=>{}).then(()=>{made=null;rev='';return load()});
 if(d.ud){if(b.textContent!='Точно закрыть?')return b.textContent='Точно закрыть?';return api('user-del',{login:d.ud}).then(()=>{made=null;rev='';return load()}).catch(x=>$('ue').textContent=why(x))}
 if(d.e){const r=DEL.find(r=>r.i==d.e);if(r)put(d.e,{del:[true,false]},{del:false}).catch(x=>$('ac').textContent=why(x));else open(d.e)}
 else if(d.p){pj=+d.p;for(const k in PK)$('p-'+k).value=P[pj][k]||'';$('pe').textContent='';pop($('pd'))}else if(d.to)jump($(d.to));
 else if(d.pre){if(d.pre=='own')[U.a,U.b]=period();U.pre=d.pre;fillRep();save();if(d.pre=='own')$('r-a').focus()}else if(b.id=='add')open('');else xls()});
const inp=e=>{const t=e.target,k=t.dataset?.u;if(k){if(k=='C'){if(!t.value)return;U.C=t.value;refresh()}else{U[k]=t.value;fillAdm()}save()}else if((t.id=='r-a'||t.id=='r-b')&&t.value){const[a,b]=period();U.a=a;U.b=b;U[t.id.slice(2)]=t.value;U.pre='own';fillRep();save()}};
$('app').addEventListener('input',inp);
$('app').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter||e.target.querySelector('button');
 if(e.target.id=='lf'){const p=$('l-p').value;b.disabled=true;$('le').textContent='';try{await api('login',{login:$('l-l').value,password:p});rev='';await load()}catch(x){if($('le')){$('le').textContent=why(x);$('l-p').value=''}}b.disabled=false}
 if(e.target.id=='uf'){b.disabled=true;try{made=await api('user-add',{login:$('u-new').value});rev='';await load()}catch(x){$('ue').textContent=why(x)}b.disabled=false}});
$('app').addEventListener('change',async e=>{if(e.target.id!='u-file'||!e.target.files[0])return;try{const j=JSON.parse(await e.target.files[0].text());const {n}=await api('notes',{notes:j.notes});rev='';await load();$('fe').textContent='Добавлено примечаний: '+n}catch(x){$('fe').textContent=x instanceof SyntaxError?'Это не тот файл.':why(x)}});
async function load(){const net=s=>{$('net').textContent=s};let j;
 try{j=await api('data');if(j.app!='seti')throw{code:'none'}}catch(x){if(x.code=='none'&&!S){noServer=true;net('Внешняя инфраструктура ТЭЦ в городе Оскемен. Данные по таблице от 28.12.2026.');if(page=='admin')location.hash='home';return}net('Нет связи с сервером. Показаны последние загруженные данные.');return}
 S=1;$('na').hidden=false;const k=JSON.stringify(j);net('Внешняя инфраструктура ТЭЦ в городе Оскемен.'+(j.login?' Вы вошли как '+j.login+'.':''));if(k==rev)return;rev=k;
 E=j.docs;FL=j.files||{};used=j.used||0;room=j.room||1;me=j.login;main=j.main;users=j.users;edit=!!me;build();refresh()}
const start=()=>{if(history.state?.dlg)history.replaceState(null,'');build();route()};
addEventListener('hashchange',route);start();load();setInterval(()=>{if(S&&!document.hidden&&!$('dlg').open&&!$('pd').open&&!$('rd').open)load()},60000);
}
