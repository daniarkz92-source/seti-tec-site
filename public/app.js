{
const SVG=`<svg viewBox="0 0 600 300" role="img" aria-label="Схема станции, к которой подходят цветные линии сетей">
<defs><linearGradient id="g1"><stop stop-color="#fff"/><stop offset="1" stop-color="#a9bdf7"/></linearGradient><linearGradient id="g2"><stop stop-color="#e4ebff"/><stop offset="1" stop-color="#86a0ef"/></linearGradient></defs>
<path d="M330 60c30-34 66-8 92-26s70-20 98-4 60-8 80-14v44c-40 14-70 0-104 12s-60 2-88 8-50-10-78-20z" fill="#3a63f0"/>
<path d="M352 226V56h18l5 170zM398 226V34h18l5 192z" fill="url(#g2)"/><path d="M352 74h18.500l.5 14h-19zM398 54h18.500l.5 14h-19zM398 84h19.500l.5 14h-20z" fill="#d8232a"/>
<path d="M440 226c14-46 16-76 8-124h70c-8 48-6 78 8 124z" fill="url(#g1)"/><path d="M512 226c12-40 14-62 7-102h62c-7 40-5 62 7 102z" fill="url(#g2)"/><ellipse cx="483" cy="102" rx="35" ry="6" fill="#5f7fe8"/><ellipse cx="550" cy="124" rx="31" ry="5" fill="#5f7fe8"/>
<path d="M276 226v-74h54v-26h60v100z" fill="#fff"/><path d="M390 126l26 14v86h-26z" fill="#a9bdf7"/><path d="M288 168h30v10h-30zM288 188h30v10h-30zM342 142h36v10h-36zM342 164h36v10h-36zM342 186h36v10h-36z" fill="#1240e0"/>
<g fill="none" stroke="#fff" stroke-width="3"><path d="M96 226l16-150 16 150M100 188l24-24M124 188l-24-24M78 100h68M84 122h56M112 76v-12M196 226l11-104 11 104M182 140h50M187 156h40"/><path d="M0 92q44 26 78 8M146 100q28 40 36 40M232 140q40 30 98 0M0 116q46 22 84 6M140 122q26 36 47 34" stroke-width="1.500"/></g>
<path d="M0 226h2000v74H0z" fill="#0a2ba6"/>
<g fill="none" stroke-width="6" id="pp"></g></svg>`;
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
const L={t:'Наименование',d:'Проект',g:'Раздел',n:'№ ГПР',st:'Статус',s:'Начало',e:'Окончание',a:'Дата выполнения',o:'Ответственный',p:'Ответственное лицо',k:'Примечание',del:'Удалена'},FK=Object.keys(L).filter(k=>k!='del');
const PK={name:'Название проекта',w:'Наименование работы',o:'Ответственный',s:'Начало',e:'Окончание'};
let S=null,E={},edit=false,R=[],LX=[],DEL=[],P=[],cur=null,ready=false;
let U={C:now(),aq:'',ap:'',ag:'',as:'',pre:'week',a:'',b:''};
function build(){
 P=P0.map((p,i)=>({name:p[0],...B.P[i],...str(E['p'+i]?.v),c:p[1],h:p[2]}));
 const all=B.T.map(r=>({...r,...pick(E[r.i]?.v)}));
 for(const[k,x]of Object.entries(E))if(k[0]=='n'&&x.v)all.push({i:k,q:'',f:0,...Object.fromEntries(FK.map(f=>[f,''])),st:'В плане',g:'i',...pick(x.v)});
 all.forEach(r=>{r.d=P[+r.d]?+r.d:0;r.g=r.g=='p'?'p':'i'});
 all.sort((a,b)=>a.d-b.d||(a.g<b.g?-1:a.g>b.g?1:0));R=all.filter(r=>!r.del&&!r.x);LX=all.filter(r=>r.x);DEL=all.filter(r=>r.del)}
const str=v=>Object.fromEntries(Object.entries(v||{}).filter(([k,x])=>PK[k]&&typeof x=='string'));
const pick=v=>{const o={};if(v)for(const k in L)if(k in v&&(typeof v[k]=='string'||typeof v[k]=='number'||typeof v[k]=='boolean'))o[k]=v[k];return o};
const done=r=>r.st=='Выполнено',late=(r,c=U.C)=>!done(r)&&!!r.e&&r.e<c;
const ctl=r=>done(r)?'Выполнено':!r.e?'Срок не задан':r.e<U.C?'Просрочено':r.e==U.C?'Срок сегодня':T(r.e)-T(U.C)<=7?'До 7 дней':'В графике';
const tag=s=>`<span class="tag ${{'Выполнено':'d','В работе':'w','Риск':'r','Просрочено':'o','Срок сегодня':'r','До 7 дней':'r'}[s]||''}">${X(s)}</span>`;
const n=(w,f)=>w.filter(f).length;
const kpi=(w,c)=>`<div class="kpi">${[['всего задач',w.length],['выполнено',n(w,done)],['просрочено',n(w,r=>late(r))],['в работе',n(w,r=>r.st=='В работе')],['в плане',n(w,r=>r.st=='В плане')],['риск',n(w,r=>r.st=='Риск')]].map(k=>`<div><span class="big">${k[1]}</span><span>${k[0]}</span></div>`).join('')}</div>`;
const fin=i=>['Окончание',P[i].e];
const opt=(a,v)=>a.map(([k,t])=>`<option value="${X(k)}"${String(k)===String(v)?' selected':''}>${X(t)}</option>`).join('');
const sel=(id,lab,a,v)=>`<label for="${id}">${lab}<select id="${id}" data-u="${id.slice(2)}">${opt(a,v)}</select></label>`;
const STS=['В плане','В работе','Риск','Выполнено'].map(x=>[x,x]);

/* ===== Главная ===== */
const home=()=>`<section class="band hero top"><div><h1>Внешние инженерные сети ТЭЦ в Оскемене</h1><p class="sub" style="margin-top:14px">Семь проектов: исходно-разрешительная документация, проектирование и сроки исполнения.</p></div>${SVG}</section>
<a class="sv" href="#summary"><div><span class="big">Сводная информация</span><p>Общая таблица задач и отчёт по всем проектам</p></div>${kpi(R)}</a>
<section class="band"><h2>Проекты</h2><div style="margin-top:20px">${P.map((p,i)=>{const w=R.filter(r=>r.d==i),d=n(w,done),l=n(w,r=>late(r)),f=fin(i),m=w.length||1;return`<a class="pr" href="#${p.h}" style="--c:${p.c}"><b><i class="dot"></i>${X(p.name)}</b><div><div class="bar"><i style="width:${d/m*100}%"></i><i style="width:${l/m*100}%"></i></div><small>${Z(w.length)}, выполнено ${d}${l?`, <span class="late">просрочено ${l}</span>`:''}</small></div><small>${f[0]}<br><strong style="color:var(--ink);font-size:16px">${F(f[1])||'не задано'}</strong></small></a>`}).join('')}</div></section>`;

/* ===== Сводная ===== */
const summary=()=>`<section class="band hero"><h1>Сводная информация</h1><p class="sub">Дорожная карта проектирования внешней инфраструктуры ТЭЦ в городе Оскемен, сводная по ГПР.</p><div style="margin-top:24px">${kpi(R)}</div></section>
<section class="band"><div class="ctl" style="margin:0"><label for="u-C">Контроль на дату<input type="date" id="u-C" data-u="C" value="${U.C}"></label></div><div class="scroll" tabindex="0" role="region" aria-label="Сводная таблица"><table class="xl" style="min-width:1080px"><thead><tr>${['№','Направление','Наименование работы','Ответственный (по ГПР)','Начало','Окончание','Количество задач','Из них выполнено','Просрочено'].map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${P.map((p,i)=>{const w=R.filter(r=>r.d==i),l=n(w,r=>late(r));return`<tr><td>${i+1}</td><td><a href="#${p.h}" style="--c:${p.c}"><i class="dot"></i>${X(p.name)}</a></td><td>${X(p.w)}</td><td>${X(p.o)}</td><td class="n">${F(p.s)}</td><td class="n">${F(p.e)}</td><td class="v">${w.length}</td><td class="v">${n(w,done)}</td><td class="v${l?' late':''}">${l}</td></tr>`}).join('')}<tr class="b"><td></td><td colspan="5">Итого</td><td class="v">${R.length}</td><td class="v">${n(R,done)}</td><td class="v">${n(R,r=>late(r))}</td></tr></tbody></table></div></section>${report()}
<section class="band"><h2>Земельные документы</h2><p class="sub">Сводные сроки по участкам и сервитутам. Эти задачи уже учтены в проектах, поэтому к общему числу не прибавляются.</p><table class="tb stack"><thead><tr><th>№</th><th>Участок</th><th>Ответственный</th><th>Начало</th><th>Окончание</th><th>Статус</th><th>Контроль сроков</th></tr></thead><tbody>${B.G.map(([k,t],i)=>[[...R,...LX].find(r=>r.i==k),t,i]).filter(a=>a[0]).map(([r,t,i])=>`<tr><td data-l="№">${i+1}</td><td data-l="Участок">${X(t)}</td><td data-l="Ответственный">${X(r.o)}</td><td data-l="Начало" class="n">${F(r.s)}</td><td data-l="Окончание" class="n">${F(r.e)}</td><td data-l="Статус">${tag(r.st)}</td><td data-l="Контроль">${done(r)?'':tag(ctl(r))}</td></tr>`).join('')}</tbody></table></section>`;
/* ===== Проект ===== */
const rows=(w,a)=>`<table class="tb stack"><thead><tr>${['№','Задача','Ответственный','Начало','Окончание','Статус','Контроль сроков',...(a?['']:[])].map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${w.map((r,j)=>(r.q&&r.q!=w[j-1]?.q?`<tr class="q"><td colspan="8">${X(r.q)}</td></tr>`:'')+`<tr><td data-l="№" class="n">${X(r.n)}</td><td data-l="Задача">${r.x?'Земельный участок: ':''}${X(r.t)}${r.k?`<small>${X(r.k)}</small>`:''}</td><td data-l="Ответственный">${X(r.o)}${r.p?`<small>${X(r.p)}</small>`:''}</td><td data-l="Начало" class="n">${F(r.s)}</td><td data-l="Окончание" class="n">${F(r.e)}</td><td data-l="Статус">${tag(r.st)}${r.a&&done(r)?`<small>${F(r.a)}</small>`:''}</td><td data-l="Контроль">${done(r)?'':tag(ctl(r))}</td>${a?`<td data-l=""><button class="ed" data-e="${X(r.i)}" aria-label="${r.del?'Восстановить':'Изменить'} задачу № ${X(r.n)}">${r.del?'Восстановить':'Изменить'}</button></td>`:''}</tr>`).join('')}</tbody></table>`;
const project=i=>{const p=P[i],w=R.filter(r=>r.d==i),f=fin(i);return`<section class="band hero"><h1>${X(p.name)}</h1><p class="sub">${X(p.w)}. Срок: ${F(p.s)||'…'} – ${F(p.e)||'…'}. Просрочка на ${F(U.C)}.</p><div style="margin-top:24px">${kpi(w)}</div><div class="act" style="margin-top:22px"><button class="btn" data-to="s-i">ИРД</button><button class="btn" data-to="s-p">ПРОЕКТИРОВАНИЕ</button><button class="btn" data-to="rep">Отчёт</button>${edit?`<button class="btn" data-adm="${i}">Редактировать</button>`:''}</div></section>
<section class="band" style="--c:${p.c}">${['i','p'].map(g=>{const a=w.filter(r=>r.g==g),l=n(a,r=>late(r));return`<div class="sec" id="s-${g}"><div class="hd"><h2>${GN[g]}</h2><span>${Z(a.length)}, выполнено ${n(a,done)}${l?`, <span class="late">просрочено ${l}</span>`:''}</span></div>${g=='i'?'<p class="sub">Исходно-разрешительная документация: технические условия, изыскания, справки и согласования.</p>':''}${a.length?rows(a):'<p class="sub">Задач пока нет.</p>'}</div>`}).join('')}</section>${report()}`};

/* ===== Отчёт ===== */
const PRE=[['day','День'],['week','Неделя'],['month','Месяц'],['all','Весь период'],['own','Свои даты']];
function period(){const t=now(),d=T(t);if(U.pre=='day')return[t,t];if(U.pre=='week'){const w=(d+3)%7;return[iso(d-w),iso(d-w+6)]}if(U.pre=='month'){const[y,m]=t.split('-').map(Number);return[t.slice(0,8)+'01',iso(Date.UTC(y,m,1)/864e5-1)]}
 if(U.pre=='all'){const a=scope().flatMap(r=>[r.s,r.e,r.a]).filter(Boolean).sort();return[a[0]||t,a.pop()||t]}return[U.a||t,U.b||t]}
let page='home';
const pi=()=>P0.findIndex(p=>p[2]==page),scope=()=>pi()<0?R:R.filter(r=>r.d==pi());
function rep(w,a,b){const c=b<now()?b:now(),inn=x=>!!x&&x>=a&&x<=b,G=[['Выполнено за период',[]],['Просрочено на '+F(c),[]],['Срок в этом периоде, ещё не выполнено',[]],['Начало в этом периоде',[]],['Остальные задачи',[]]];
 for(const r of w){const dn=done(r)&&!(r.a&&r.a>b);
  if(dn){if(inn(r.a||r.e)||U.pre=='all')G[0][1].push(r)}else if(r.e&&r.e<c)G[1][1].push(r);else if(inn(r.e))G[2][1].push(r);else if(inn(r.s))G[3][1].push(r);else if(U.pre=='all')G[4][1].push(r)}
 return{G,c}}
const report=()=>`<section class="band zone" id="rep"><h2>Отчёт за период</h2><div class="ctl" role="group" aria-label="Период отчёта">${PRE.map(p=>`<button class="btn" data-pre="${p[0]}" aria-pressed="${U.pre==p[0]}">${p[1]}</button>`).join('')}</div><div class="ctl"><label for="r-a">С<input type="date" id="r-a"></label><label for="r-b">По<input type="date" id="r-b"></label><button class="btn go" id="xls">Скачать отчёт в Excel</button></div><p class="sub" id="rm" role="status"></p><div id="rb" style="margin-top:22px"></div></section>`;
const dev=(r,c)=>r.e&&r.e<c?T(c)-T(r.e):0;
function fillRep(){if(!$('rb'))return;const[a,b]=period();if(document.activeElement!=$('r-a'))$('r-a').value=a;if(document.activeElement!=$('r-b'))$('r-b').value=b;
 document.querySelectorAll('[data-pre]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.pre==U.pre));
 if(a>b){$('rb').innerHTML='<p class="late">Дата начала позже даты окончания.</p>';$('xls').disabled=true;return}$('xls').disabled=false;
 const w=scope(),{G,c}=rep(w,a,b),all=pi()<0;
 $('rb').innerHTML=`<div class="kpi">${G.slice(0,4).map(([t,x])=>`<div><span class="big">${x.length}</span><span>${t.toLowerCase()}</span></div>`).join('')}</div>`+(G.filter(g=>g[1].length).map(([t,x],k)=>`<details${x.length<=12?' open':''} style="margin-top:22px"><summary style="cursor:pointer;min-height:44px;font-weight:600">${t}: ${x.length}</summary>${`<table class="tb stack"><thead><tr><th>№</th><th>Задача</th><th>Ответственный</th><th>Срок</th><th>Статус</th></tr></thead><tbody>${x.map(r=>`<tr><td data-l="№" class="n">${X(r.n)}</td><td data-l="Задача">${X(r.t)}<small>${all?X(P[r.d].name)+', ':''}${GN[r.g]}</small></td><td data-l="Ответственный">${X(r.o)}${r.p?`<small>${X(r.p)}</small>`:''}</td><td data-l="Срок" class="n">${F(r.s)||'…'} – ${F(r.e)||'…'}</td><td data-l="Статус">${tag(r.st)}${t.startsWith('Просрочено')?`<small class="late">на ${pl(dev(r,c),'день','дня','дней')}</small>`:done(r)?`<small>${r.a?F(r.a):'дата факта не указана'}</small>`:''}</td></tr>`).join('')}</tbody></table>`}</details>`).join('')||'<p class="sub" style="margin-top:18px">За этот период задач нет.</p>')}
const lib=()=>window.ExcelJS?Promise.resolve():new Promise((y,z)=>{const s=document.createElement('script');s.src='exceljs.min.js';s.onload=y;s.onerror=()=>{s.remove();z({code:'lib'})};document.head.append(s)});
async function xls(){const m=$('rm'),bt=$('xls');bt.disabled=true;m.textContent='Готовлю файл…';
 try{await lib();const[a,b]=period(),i=pi(),w=scope(),{G,c}=rep(w,a,b),name=i<0?'Сводная информация':P[i].name,wb=new ExcelJS.Workbook();
  const dt=s=>s?new Date(s+'T00:00:00Z'):null,hd=(s,k)=>{const r=s.getRow(k);r.eachCell(x=>{x.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1F4E78'}};x.font={bold:true,color:{argb:'FFFFFFFF'}};x.alignment={wrapText:true,vertical:'middle'}})};
  const s1=wb.addWorksheet('Итоги');s1.addRow(['Отчёт: '+name]).font={bold:true,size:14};s1.addRow(['Период: '+F(a)+' – '+F(b)]);s1.addRow(['Просрочка и статусы на '+F(c)]);s1.addRow([]);
  s1.addRow([i<0?'Проект':'Раздел','Всего задач','Выполнено всего','Выполнено за период','Просрочено','Срок в периоде, не выполнено','В работе','Риск']);hd(s1,5);
  const line=(t,x)=>{const g=rep(x,a,b).G;return[t,x.length,n(x,done),g[0][1].length,g[1][1].length,g[2][1].length,n(x,r=>r.st=='В работе'),n(x,r=>r.st=='Риск')]};
  if(i<0)P.forEach((p,k)=>s1.addRow(line(p.name,w.filter(r=>r.d==k))));else for(const g of'ip')s1.addRow(line(GN[g],w.filter(r=>r.g==g)));s1.addRow(line('Итого',w)).font={bold:true};s1.columns.forEach((x,k)=>x.width=k?17:34);
  const s2=wb.addWorksheet('Задачи',{views:[{state:'frozen',ySplit:1}]});s2.addRow(['Группа отчёта','№ ГПР','Проект','Раздел','Наименование работы','Ответственный (по ГПР)','Ответственное лицо','Начало','Окончание','Дата выполнения','Статус','Просрочка, дней','Примечание']);hd(s2,1);
  G.forEach(([t,x])=>x.forEach(r=>s2.addRow([t,r.n,P[r.d].name,GN[r.g],r.t,r.o,r.p,dt(r.s),dt(r.e),dt(r.a),r.st,t.startsWith('Просрочено')?dev(r,c):null,r.k])));
  [26,8,26,18,48,24,26,12,12,14,13,12,48].forEach((v,k)=>{const x=s2.getColumn(k+1);x.width=v;x.alignment={wrapText:true,vertical:'top'};if(k>6&&k<10)x.numFmt='dd.mm.yyyy'});hd(s2,1);s2.autoFilter=edit?'A1:M1':'A1:K1';
  if(!edit)s2.spliceColumns(13,1),s2.spliceColumns(7,1);
  if(edit){const s3=wb.addWorksheet('Изменения');s3.addRow(['Дата и время','Проект','№ ГПР','Задача','Что изменено','Было','Стало','Кто изменил']);hd(s3,1);const ids=new Set(w.map(r=>r.i));
  log().filter(([k,h])=>ids.has(k)&&day(h.at)>=a&&day(h.at)<=b).forEach(([k,h])=>{const r=R.find(r=>r.i==k);Object.entries(h.f||{}).forEach(([f,v])=>L[f]&&s3.addRow([when(h.at),P[r.d].name,r.n,r.t,L[f],show(f,v[0]),show(f,v[1]),who(h)]))});[18,26,8,44,20,26,26,24].forEach((v,k)=>{s3.getColumn(k+1).width=v})}
  const buf=await wb.xlsx.writeBuffer(),fn=`Отчёт ${name.replace(/[\\/:*?"<>|]/g,'-')} ${F(a)}-${F(b)}.xlsx`
  {const u=URL.createObjectURL(new Blob([buf])),l=document.createElement('a');l.href=u;l.download=fn;l.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}
  m.textContent='Отчёт сформирован: '+fn}
 catch(e){m.textContent=e?.code=='declined'?'Скачивание отменено.':e?.code=='lib'?'Не удалось загрузить модуль Excel. Проверьте интернет и попробуйте ещё раз.':'Не удалось скачать отчёт. Попробуйте ещё раз.'}
 bt.disabled=false}


/* ===== Админка ===== */
const log=()=>Object.entries(E).flatMap(([k,d])=>(d.h||[]).map(h=>[k,h])).sort((x,y)=>y[1].at-x[1].at);
const day=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')},when=t=>new Date(t).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const who=h=>h.by||'Сотрудник',show=(k,v)=>k=='s'||k=='e'||k=='a'?F(v)||'не задано':k=='d'?P[v]?.name||'':k=='g'?GN[v]||'':k=='del'?(v?'да':'нет'):v||'пусто';
const hist=(h,t='')=>`<div class="ch">${t}${h.new?'<div>Задача добавлена</div>':Object.entries(h.f||{}).map(([k,a])=>`<div>${h.pr?PK[k]:L[k]}: ${X(show(k,a[0]))} → <b>${X(show(k,a[1]))}</b></div>`).join('')}<small>${X(who(h))}, ${X(when(h.at))}</small></div>`;
const admin=()=>!edit?`<section class="band"><h1>Вход в админку</h1><p class="sub">Править данные могут только сотрудники с логином и паролем. Смотреть сайт и скачивать отчёты можно без входа.</p><form id="lf" class="ctl" style="display:grid;max-width:360px"><label for="l-l">Логин<input id="l-l" autocomplete="username" maxlength="60" required></label><label for="l-p">Пароль<input id="l-p" type="password" autocomplete="current-password" maxlength="200" required></label><p class="late" id="le" role="alert"></p><button class="btn go" style="justify-content:center">Войти</button></form></section>`:
`<section class="band hero"><h1>Админка</h1><p class="sub">Здесь меняют задачи, сроки, ответственных и статусы. Изменения сразу видны на всех страницах.</p><div class="act" style="margin-top:18px;align-items:center"><span>Вы вошли как <b>${X(me)}</b></span><button class="btn" id="out">Выйти</button></div></section>
<section class="band"><div class="hd"><h2>Задачи</h2></div><div class="ctl"><button class="btn go" id="add">Добавить задачу</button>${sel('u-ap','Проект',[['','Все'],...P.map((p,i)=>[i,p.name])],U.ap)}${sel('u-ag','Раздел',[['','Все'],['i','ИРД'],['p','ПРОЕКТИРОВАНИЕ']],U.ag)}${sel('u-as','Показать',[['','Все статусы'],...STS,['late','Просроченные'],['del','Удалённые']],U.as)}<label for="u-aq" style="flex:1 1 200px">Поиск<input type="search" id="u-aq" data-u="aq" value="${X(U.aq)}"></label></div><p class="sub" id="ac" aria-live="polite"></p><div id="at"></div></section>
<section class="band zone cols"><div><h2>Проекты</h2><div style="margin-top:14px">${P.map((p,i)=>`<div class="ch hd" style="justify-content:space-between;--c:${p.c}"><span><i class="dot"></i>${X(p.name)}</span><button class="ed" data-p="${i}" aria-label="Изменить проект ${X(p.name)}">Изменить</button></div>`).join('')}</div></div><div><h2>Последние изменения</h2><div id="lg" style="margin-top:14px"></div></div></section>${main?`<section class="band cols"><div><h2>Доступ сотрудников</h2><p class="sub">Сайт сам создаст пароль и покажет его один раз. Чтобы заменить пароль, добавьте тот же логин ещё раз.</p><form id="uf" class="ctl"><label for="u-new" style="flex:1 1 180px">Логин сотрудника<input id="u-new" maxlength="40" autocomplete="off" required></label><button class="btn go">Создать доступ</button></form><p class="late" id="ue" role="alert"></p>${made?`<p style="margin-top:14px">Логин <b>${X(made.login)}</b>, пароль <b style="user-select:all;overflow-wrap:anywhere">${X(made.password)}</b><br><small>Скопируйте сейчас, потом пароль посмотреть нельзя.</small></p>`:''}<div style="margin-top:14px">${users.map(u=>`<div class="ch hd" style="justify-content:space-between"><span>${X(u)}</span><button class="ed" data-ud="${X(u)}">Закрыть доступ</button></div>`).join('')||'<p class="sub">Других сотрудников пока нет.</p>'}</div></div><div><h2>Примечания из файла</h2><p class="sub">Загрузите файл primechaniya.json один раз после запуска. Уже заполненные примечания не изменятся.</p><div class="ctl"><label for="u-file">Файл<input type="file" id="u-file" accept=".json,application/json"></label></div><p class="sub" id="fe" role="status"></p></div></section>`:''}`;
function fillAdm(){if(!$('at'))return;const q=U.aq.trim().toLowerCase(),w=(U.as=='del'?DEL:[...R,...LX]).filter(r=>(U.ap===''||r.d==U.ap)&&(!U.ag||r.g==U.ag)&&(!U.as||U.as=='del'||(U.as=='late'?late(r):r.st==U.as))&&(!q||[r.n,r.t,r.o,r.p,r.k].join(' ').toLowerCase().includes(q)));
 $('ac').textContent=w.length?'Показано: '+Z(w.length):'Таких задач нет.';let h='';P.forEach((p,i)=>{for(const g of'ip'){const a=w.filter(r=>r.d==i&&r.g==g);if(a.length)h+=`<div class="sec" style="--c:${p.c};margin-top:28px"><h3>${X(p.name)} · ${GN[g]}</h3>${rows(a,1)}</div>`}});$('at').innerHTML=h;
 $('lg').innerHTML=log().slice(0,12).map(([k,x])=>{const r=[...R,...DEL].find(r=>r.i==k)||LX.find(r=>r.i==k);return r?hist(x,`<b>${X(r.x?'Земельные документы: '+r.t:r.t)}</b><small>${X(P[r.d].name)}, ${r.n?'№ '+X(r.n):'без номера'}</small>`):k[0]=='p'?hist(x,`<b>${X(P[+k[1]]?.name)}</b>`):''}).join('')||'<p class="sub">Изменений пока нет.</p>'}

/* ===== Показ страниц ===== */
const HS=['home','summary','admin',...P0.map(p=>p[2])];
function view(){const i=pi();$('app').innerHTML=page=='home'?home():page=='summary'?summary():page=='admin'?admin():project(i);
 if($('pp'))$('pp').innerHTML=P.map((d,i)=>`<path stroke="${d.c}" d="M0 ${241+i*8.5}H${300+i*38}V222"/>`).join('');
 document.querySelectorAll('nav a').forEach(a=>a.hash=='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));fill()}
const fill=()=>{fillRep();fillAdm()};
const refresh=()=>{const id=document.activeElement?.id,p=document.activeElement?.selectionStart,op=[...document.querySelectorAll('details')].map(d=>d.open);view();document.querySelectorAll('details').forEach((d,k)=>{if(op[k]!=null)d.open=op[k]});if(id&&$(id)&&!$('dlg').open){$(id).focus({preventScroll:true});try{if(p!=null)$(id).setSelectionRange(p,p)}catch{}}};
function route(){const h=location.hash.slice(1);page=HS.includes(h)&&!(noServer&&h=='admin')?h:'home';view();scrollTo(0,0);save()}
const form=()=>Object.fromEntries(FK.map(k=>[k,k=='d'?+$('e-d').value:$('e-'+k).value.trim()]));
const save=()=>{};

/* ===== Редактирование ===== */
const all=()=>[...R,...LX,...DEL];
function open(id,dr){const r=all().find(r=>r.i==id)||{t:'',d:+U.ap||0,g:U.ag||'i',n:'',st:'В плане',s:'',e:'',a:'',o:'',p:'',k:''};cur={id};$('dt').textContent=id?'Изменить задачу':'Новая задача';$('e-d').innerHTML=opt(P.map((p,i)=>[i,p.name]),r.d);FK.forEach(k=>$('e-'+k).value=r[k]??'');cur.was=dr?.was||form();if(dr)FK.forEach(k=>$('e-'+k).value=dr.v[k]);$('er').textContent='';$('dl').hidden=!id;$('dl').textContent='Удалить задачу';
 const h=(E[id]?.h||[]).slice().reverse();$('hs').innerHTML=h.length?'<h3 style="margin-bottom:10px">История</h3>'+h.map(x=>hist(x)).join(''):'';if(!$('dlg').open)$('dlg').showModal()}
const why=x=>({auth:'Время входа истекло. Скопируйте введённое, закройте окно и войдите снова.',bad:'Сервер не принял данные. Проверьте поля.',full:'Хранилище заполнено, изменение не сохранено.',login:'Неверный логин или пароль.',wait:'Слишком много попыток. Подождите 15 минут.',setup:'Вход ещё не настроен: в Cloudflare нужны ADMIN_LOGIN и ADMIN_PASSWORD не короче 10 символов.',name:'Логин: от 3 до 40 букв или цифр. Он не должен совпадать с главным.'})[x?.code]||'Не удалось выполнить. Проверьте связь и попробуйте ещё раз.';
async function put(id,f,v){const {doc}=await api('save',{id,v,was:Object.fromEntries(Object.entries(f).map(([k,a])=>[k,a[0]]))});E={...E,[id]:doc};rev='';build();refresh()}
async function busy(b,fn,er){b.disabled=true;try{await fn()}catch(x){er.textContent=why(x)}b.disabled=false}
$('fm').addEventListener('submit',e=>{e.preventDefault();const v=form(),f={},c={};if(!v.t)return $('er').textContent='Укажите наименование задачи.';if(v.s&&v.e&&v.e<v.s)return $('er').textContent='Окончание не может быть раньше начала.';if(v.a&&v.st!='Выполнено')return $('er').textContent='Дата выполнения указана, а статус не «Выполнено».';
 FK.forEach(k=>{if(v[k]!==cur.was[k]){f[k]=[cur.was[k],v[k]];c[k]=v[k]}});if(!Object.keys(f).length)return $('dlg').close();$('er').textContent='';
 busy($('sv'),async()=>{const id=cur.id||(cur.nid??='n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));await put(id,f,cur.id?c:v);$('dlg').close()},$('er'))});
$('e-st').addEventListener('change',e=>{if(e.target.value=='Выполнено'&&!$('e-a').value)$('e-a').value=now();if(e.target.value!='Выполнено')$('e-a').value=''});
$('dl').onclick=e=>{if(e.target.textContent!='Точно удалить?')return e.target.textContent='Точно удалить?';busy(e.target,async()=>{await put(cur.id,{del:[false,true]},{del:true});$('dlg').close()},$('er'))};
$('cn').onclick=()=>$('dlg').close();$('dlg').addEventListener('close',()=>{document.querySelector(`[data-e="${cur?.id}"]`)?.focus({preventScroll:true})});
let pj=0;$('pc').onclick=()=>$('pd').close();$('pf').addEventListener('submit',e=>{e.preventDefault();const f={},v={};for(const k in PK){const x=$('p-'+k).value.trim();if(x!==P[pj][k]){f[k]=[P[pj][k],x];v[k]=x}}if(!$('p-name').value.trim())return $('pe').textContent='Укажите название.';if($('p-s').value&&$('p-e').value&&$('p-e').value<$('p-s').value)return $('pe').textContent='Окончание не может быть раньше начала.';if(!Object.keys(f).length)return $('pd').close();busy(e.submitter||$('pc'),async()=>{await put('p'+pj,f,v);$('pd').close()},$('pe'))});

document.addEventListener('click',e=>{const b=e.target.closest('[data-e],[data-p],[data-to],[data-adm],[data-pre],#add,#xls,#out,[data-ud]');if(!b)return;const d=b.dataset;
 if(b.id=='out')return api('logout',{}).catch(()=>{}).then(()=>{made=null;rev='';return load()});
 if(d.ud){if(b.textContent!='Точно закрыть?')return b.textContent='Точно закрыть?';return api('user-del',{login:d.ud}).then(()=>{made=null;rev='';return load()}).catch(x=>$('ue').textContent=why(x))}
 if(d.e){const r=DEL.find(r=>r.i==d.e);if(r)put(d.e,{del:[true,false]},{del:false}).catch(x=>$('ac').textContent=why(x));else open(d.e)}
 else if(d.p){pj=+d.p;for(const k in PK)$('p-'+k).value=P[pj][k]||'';$('pe').textContent='';$('pd').showModal()}else if(d.to)$(d.to).scrollIntoView();else if(d.adm){U.ap=d.adm;U.ag=U.as=U.aq='';location.hash='admin'}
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
 E=j.docs;me=j.login;main=j.main;users=j.users;edit=!!me;build();refresh()}
const start=()=>{build();route()};
addEventListener('hashchange',route);start();load();setInterval(()=>{if(S&&!document.hidden&&!$('dlg').open&&!$('pd').open)load()},60000);
}
