const $=s=>document.querySelector(s);
const cats={'국내투어':'domestic','해외투어':'overseas','교육':'education','프로과정':'pro','해양정화':'cleanup','강사시험':'exam','행사':'event'};
const colors={domestic:'#e1f2f8',overseas:'#e5edff',education:'#def4ed',pro:'#eee8fa',cleanup:'#e9f1dd',exam:'#fff0da',event:'#f9e5ee'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=s=>{try{const u=new URL(s,location.href);return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}};
const parse=s=>new Date(...s.split('-').map((n,i)=>Number(n)-(i===1?1:0)));
const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const koreaNow=()=>parse(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date()));
let cursor=koreaNow();cursor.setDate(1);let filter='전체',view='calendar',events=[],loaded=false;
const params=new URLSearchParams(location.search);if(/^\d{4}-(0[1-9]|1[0-2])$/.test(params.get('month')||''))cursor=parse(params.get('month')+'-01');if(['전체','IDC · IE',...Object.keys(cats)].includes(params.get('filter')))filter=params.get('filter');if(['list','calendar','year'].includes(params.get('view')))view=params.get('view');
if(view==='year'){
  if(cursor.getFullYear()!==2027)cursor=new Date(2027,0,1);
  if(params.get('filter')==='연휴')filter='연휴';
}
$('#search').value=params.get('q')||'';
let allUpcoming=view==='list'&&(params.get('scope')==='upcoming'||!params.has('month'));
const end=e=>e.end_date||e.start_date;
const status=e=>end(e)<key(koreaNow())?'종료':e.status||'모집중';
const dateText=e=>{const f=s=>{const d=parse(s);return `${allUpcoming?d.getFullYear()+'. ':''}${d.getMonth()+1}.${String(d.getDate()).padStart(2,'0')} (${['일','월','화','수','목','금','토'][d.getDay()]})`};return e.start_date===end(e)?f(e.start_date)+(e.startOnly?' 시작':''):`${f(e.start_date)} – ${f(end(e))}`};
const isPro=e=>['프로과정','강사시험'].includes(e.category)||/\bIDC\b|\bIE\b/i.test(e.title);
function matching(){const q=$('#search').value.trim().toLowerCase();return events.filter(e=>(filter==='전체'||(filter==='IDC · IE'?isPro(e):e.category===filter))&&[e.title,e.location,e.description,e.category].join(' ').toLowerCase().includes(q))}
function monthEvents(){if(view==='year')return filter==='연휴'?[]:matching().filter(e=>end(e)>='2027-01-01'&&e.start_date<='2027-12-31');if(allUpcoming)return matching().filter(e=>end(e)>=key(koreaNow()));const a=key(cursor),b=key(new Date(cursor.getFullYear(),cursor.getMonth()+1,0));return matching().filter(e=>end(e)>=a&&e.start_date<=b)}
function weeks(){const y=cursor.getFullYear(),m=cursor.getMonth(),offset=new Date(y,m,1).getDay(),n=Math.ceil((offset+new Date(y,m+1,0).getDate())/7);return Array.from({length:n},(_,w)=>Array.from({length:7},(_,d)=>new Date(y,m,1-offset+w*7+d)))}
function segments(days){const tracks=[],a=key(days[0]),b=key(days[6]);return matching().filter(e=>end(e)>=a&&e.start_date<=b).map(e=>({e,start:Math.max(0,Math.round((parse(e.start_date)-days[0])/86400000)),stop:Math.min(6,Math.round((parse(end(e))-days[0])/86400000))})).sort((a,b)=>a.start-b.start||(b.stop-b.start)-(a.stop-a.start)).map(s=>{let t=tracks.findIndex(track=>track.every(x=>s.start>x.stop||s.stop<x.start));if(t<0){t=tracks.length;tracks.push([])}tracks[t].push(s);return {...s,track:t}})}
function render(){if(view!=='year'&&filter==='연휴'){filter='전체';$('#search').value=''}const list=monthEvents();$('#monthTitle').textContent=allUpcoming?'예정된 일정':`${cursor.getFullYear()}년 ${cursor.getMonth()+1}월`;$('#upcoming').setAttribute('aria-pressed',allUpcoming);document.querySelector('.results-heading h3').textContent=allUpcoming?'앞으로 함께할 일정':'이달의 다이빙 일정';$('#calendar').hidden=view!=='calendar';$('#list').hidden=view!=='list';$('#calendarView').setAttribute('aria-pressed',view==='calendar');$('#listView').setAttribute('aria-pressed',view==='list');$('#filters').innerHTML=['전체',...Object.keys(cats),'IDC · IE',...(view==='year'?['연휴']:[])].map(c=>`<button data-filter="${c}" aria-pressed="${filter===c}">${c}</button>`).join('');$('#filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render()});$('#count').textContent=loaded?`${filter} · ${allUpcoming?'예정':'이번 달'} ${list.length}개 일정`:'일정을 불러오는 중…';
const calendarLabels=new Set();$('#calendar').innerHTML='<div class="week-head">'+['일','월','화','수','목','금','토'].map(d=>`<span>${d}</span>`).join('')+'</div>'+weeks().map(days=>{const seg=segments(days),rows=Math.max(0,...seg.map(s=>s.track+1));return `<div class="calendar-week" style="min-height:${Math.max(106,48+rows*32)}px"><div class="week-days">${days.map(d=>`<div class="day ${d.getMonth()!==cursor.getMonth()?'out':''} ${key(d)===key(koreaNow())?'today':''}"><span>${d.getDate()}</span></div>`).join('')}</div><div class="event-layer">${seg.map(s=>`<button class="event-bar ${cats[s.e.category]||'event'} ${status(s.e)==='종료'?'ended':''}" data-id="${esc(s.e.id)}" aria-label="${esc(s.e.title)} · ${dateText(s.e)}" style="grid-column:${s.start+1}/${s.stop+2};grid-row:${s.track+1};${DSCalendarColors.style(s.e,true)}" title="${esc(s.e.title)} · ${dateText(s.e)} · ${status(s.e)}">${DSCalendarColors.firstSegment(s.e,calendarLabels)?esc(s.e.title):''}</button>`).join('')}</div></div>`}).join('');
$('#resultCount').textContent=loaded?`${list.length}개의 일정`:'';
const next=events.find(e=>end(e)>=key(koreaNow()));$('#scheduleSummary').textContent=next?`다음 일정 · ${next.title} / ${next.start_date} · ${next.location||'장소 협의'}`:'새로운 일정은 등록되는 대로 안내해 드립니다.';
$('#list').innerHTML=!loaded?'<p class="empty">일정을 불러오는 중입니다.</p>':list.length?list.map((e,i)=>{const section=allUpcoming&&(i===0||list[i-1].start_date.slice(0,7)!==e.start_date.slice(0,7))?`<h4 class="month-divider">${Number(e.start_date.slice(0,4))}년 <b>${Number(e.start_date.slice(5,7))}월</b></h4>`:'';const d=parse(e.start_date);return `${section}<button class="schedule-row" style="${DSCalendarColors.style(e)}" data-id="${esc(e.id)}"><span class="date-tile"><small>${allUpcoming?d.getFullYear()+'. ':''}${d.getMonth()+1}월</small><b>${d.getDate()}</b><small>${['일','월','화','수','목','금','토'][d.getDay()]}요일</small></span><span class="schedule-info"><span class="category-label ${cats[e.category]||'event'}">${esc(e.category)}</span><strong>${esc(e.title)}</strong><small><span class="row-period">${esc(dateText(e))}</span> <span class="meta-divider">/</span> <span class="row-location">${esc(e.location||'장소 추후 안내')}</span></small></span><span class="row-action"><span class="status-pill ${status(e)==='종료'?'past':status(e)==='마감'?'closed':status(e)==='마감임박'?'closing':''}">${esc(status(e))}</span><span class="arrow" aria-hidden="true">↗</span></span></button>`}).join(''):'<div class="empty"><span class="empty-icon" aria-hidden="true">≈</span><strong>이 조건에 맞는 일정이 없습니다</strong><p>다른 달이나 분류를 선택해 보세요.</p><button id="nextEvent">다음 등록 일정 보기 →</button></div>';
const nextButton=$('#nextEvent');if(nextButton){const upcoming=matching().find(e=>e.start_date>key(new Date(cursor.getFullYear(),cursor.getMonth()+1,0)));nextButton.hidden=!upcoming;nextButton.onclick=()=>{allUpcoming=false;cursor=parse(upcoming.start_date);cursor.setDate(1);render()}};
renderAnnual(list);
const pro=events.filter(e=>isPro(e)&&end(e)>=key(koreaNow())).slice(0,3);$('#proEvents').innerHTML=pro.length?pro.map(e=>`<button class="pro-card" data-id="${esc(e.id)}"><span class="eyebrow">${e.category==='강사시험'?'IE 강사시험':'강사 교육'}</span><strong>${dateText(e)} · ${esc(e.location||'장소 협의')}</strong><small>${esc(e.title)} · ${status(e)}</small></button>`).join(''):'<p>예정된 강사과정은 상담을 통해 안내드립니다.</p>';
document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{const entry=events.find(e=>String(e.id)===b.dataset.id);if(entry)openEvent(entry)});
const u=new URL(location.href);if(allUpcoming)u.searchParams.set('scope','upcoming');else u.searchParams.delete('scope');if(view==='year'){u.searchParams.set('year','2027');u.searchParams.delete('month')}else{u.searchParams.delete('year');u.searchParams.set('month',key(cursor).slice(0,7))}u.searchParams.set('filter',filter);u.searchParams.set('view',view);if($('#search').value)u.searchParams.set('q',$('#search').value);else u.searchParams.delete('q');history.replaceState(null,'',u);
}
function openEvent(e){$('#detailCategory').textContent=e.category;$('#detailTitle').textContent=e.title;$('#detailMeta').textContent=`${dateText(e)} · ${e.location||'장소 추후 안내'} · ${status(e)}`;$('#detailDescription').textContent=e.description||'자세한 내용은 카카오톡으로 문의해 주세요.';const u=safeUrl(e.detail_url||'');$('#detailLink').hidden=!e.detail_url||!u;if(u)$('#detailLink').href=u;
$('#detailLink').textContent=e.startOnly?'IE 일정·준비 안내':e.detail_url&&/cafe\.naver\.com/.test(e.detail_url)?'카페 안내 보기':'상세 안내';
$('#contactEvent').textContent=isPro(e)?'IDC·IE 등록 상담':'카카오톡 등록 상담';
$('#detail').showModal()}
$('#close').onclick=()=>$('#detail').close();$('#detail').onclick=e=>{if(e.target===$('#detail')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}};
$('#upcoming').onclick=()=>{allUpcoming=true;view='list';render()};$('#prev').onclick=()=>{allUpcoming=false;cursor.setMonth(cursor.getMonth()-1);render()};$('#next').onclick=()=>{allUpcoming=false;cursor.setMonth(cursor.getMonth()+1);render()};$('#today').onclick=()=>{allUpcoming=false;if(view==='year')view='calendar';cursor=koreaNow();cursor.setDate(1);render()};$('#calendarView').onclick=()=>{allUpcoming=false;view='calendar';render()};$('#listView').onclick=()=>{view='list';render()};$('#search').oninput=render;
$('#copyLink').onclick=async()=>{const u=new URL('https://ds-cal.vercel.app/');u.search=location.search;try{await navigator.clipboard.writeText(u.href);$('#notice').textContent='링크를 복사했습니다. 네이버카페 본문에 붙여넣으세요.'}catch{prompt('아래 링크를 복사하세요.',u.href)}};
const breaks2027 = [{"start": "2027-01-01", "end": "2027-01-03", "name": "신정", "days": 3, "label": "1/1(금)~1/3(일)"},
  {"start": "2027-02-06", "end": "2027-02-09", "name": "설날", "days": 4, "label": "2/6(토)~2/9(화)"},
  {"start": "2027-02-27", "end": "2027-03-01", "name": "삼일절", "days": 3, "label": "2/27(토)~3/1(월)"},
  {"start": "2027-05-01", "end": "2027-05-03", "name": "노동절", "days": 3, "label": "5/1(토)~5/3(월)"},
  {"start": "2027-07-17", "end": "2027-07-19", "name": "제헌절", "days": 3, "label": "7/17(토)~7/19(월)"},
  {"start": "2027-08-14", "end": "2027-08-16", "name": "광복절", "days": 3, "label": "8/14(토)~8/16(월)"},
  {"start": "2027-09-14", "end": "2027-09-16", "name": "추석", "days": 3, "label": "9/14(화)~9/16(목)"},
  {"start": "2027-10-02", "end": "2027-10-04", "name": "개천절", "days": 3, "label": "10/2(토)~10/4(월)"},
  {"start": "2027-10-09", "end": "2027-10-11", "name": "한글날", "days": 3, "label": "10/9(토)~10/11(월)"},
  {"start": "2027-12-25", "end": "2027-12-27", "name": "성탄절", "days": 3, "label": "12/25(토)~12/27(월)"}];

// Archive rows are still available by month. The year view groups trips once, by departure.
let partialSchedule=false;
const isExamFilter=()=>filter==='강사시험'||filter==='IDC · IE';
const normalize=value=>String(value||'').toLowerCase().replace(/[\s·\-_.·/()]/g,'');
function mergeCalendar(db){
  const output=db.map(DSCalendarColors.decode);
  for (const ref of window.IE_SCHEDULE||[]){
    const old=output.find(e=>{
      if(e.start_date!==ref.start_date||!(e.category==='강사시험'||/\bIE\b/i.test(e.title))) return false;
      if(!ref.startOnly)return e.location===ref.location;
      const loc=normalize(e.location||e.title);
      if (/제주|jeju/.test(loc))return ref.location==='제주';
      if (/강원|양양|고성|강릉|속초|동해|삼척|gangwon|yangyang/.test(loc))return ref.location==='강원';
      return !/부산|서울|대구|경기|해외/.test(loc);
    });
    if(!old){output.push({...ref});continue}
    if(ref.startOnly){
      old.location=old.location||ref.location;
      old.startOnly=!old.end_date;
      old.description=old.description||ref.description;
      if(!old.detail_url||old.detail_url.endsWith('ie-2026.html'))old.detail_url=ref.detail_url;
    }
  }
  for (const ref of window.DS_CAFE_EVENTS||[]){
    const tokens=[...(Array.isArray(ref.aliases)?ref.aliases:[]),ref.title,ref.location].map(normalize).filter(v=>v.length>=2);
    const old=output.find(e=>{
      if(ref.id!=null&&e.id===ref.id)return true;
      if(e.start_date!==ref.start_date)return false;
      if(ref.detail_url&&e.detail_url===ref.detail_url)return true;
      if(e.category!==ref.category&&!(/투어/.test(e.category)&&/투어/.test(ref.category)))return false;
      const text=normalize([e.title,e.location].join(' '));
      return tokens.some(word=>text.includes(word))||normalize(ref.title).includes(normalize(e.title))&&normalize(e.title).length>=3;
    });
    if(!old){output.push({...ref,status:ref.status||'참가 문의'});continue}
    if(ref.detail_url)old.detail_url=ref.detail_url;
    for(const k of ['location','end_date','description'])if(!old[k]&&ref[k])old[k]=ref[k];
    old.status=old.status||ref.status||'참가 문의';
  }
  return output.sort((a,b)=>a.start_date.localeCompare(b.start_date));
}
function annualBreaks(){
  if(!['전체','연휴'].includes(filter))return [];
  const q=$('#search').value.trim().toLowerCase();
  return breaks2027.filter(b=>[b.name,b.label,'연휴'].join(' ').toLowerCase().includes(q));
}
function annualRows(items,breaks){
  const groups=Array.from({length:12},()=>[]);
  const put=(start,item)=>groups[Number(start.slice(5,7))-1].push({start,...item});
  items.forEach(e=>put(e.start_date<'2027-01-01'?'2027-01-01':e.start_date,{e}));
  breaks.forEach(b=>put(b.start,{b}));
  groups.forEach(entries=>entries.sort((a,b)=>a.start.localeCompare(b.start)||Number(!!b.b)-Number(!!a.b)));
  return groups;
}
function annualDate(e){
  const date=s=>`${Number(s.slice(5,7))}/${Number(s.slice(8,10))}`;
  const last=end(e);
  return date(e.start_date)+(last===e.start_date?'':`~${date(last)}`)+(e.startOnly?' 시작':'');
}
function renderAnnual(list){
  const wrap=$('#annual');
  wrap.hidden=view!=='year';
  $('#yearView').setAttribute('aria-pressed',!wrap.hidden);
  $('#prev').hidden=$('#next').hidden=!wrap.hidden;
  $('#helpText').textContent=isExamFilter()?'IDC·IE 등록 상담':'일정·등록 상담';
  if(wrap.hidden)return;
  const breaks=annualBreaks();
  $('#monthTitle').textContent='2027년';
  document.querySelector('.results-heading h3').textContent=filter==='연휴'?'3일 이상 연휴':filter==='강사시험'?'PADI IE 시작일':'2027년 연간 일정';
  const counts=[filter!=='연휴'?`일정 ${list.length}건`:'', ['연휴','전체'].includes(filter)?`연휴 ${breaks.length}회`:''].filter(Boolean).join(' · ');
  $('#count').textContent=$('#resultCount').textContent=loaded?counts:'일정 불러오는 중…';
  if(!loaded){wrap.textContent='';return}
  const onlyBreaks=filter==='연휴', showBreaks=onlyBreaks||filter==='전체';
  const months=annualRows(list,breaks).map((entries,i)=>{
    if(!entries.length&&(filter!=='전체'||$('#search').value.trim()))return '';
    const inner=entries.map(({e,b})=>{
      if(b)return `<div class="year-entry year-break"><strong>${b.name} · ${b.days}일</strong><span>${b.label}</span></div>`;
      const subtitle=[e.category,e.location&&!e.title.includes(e.location)?e.location:'',status(e)].filter(Boolean);
      return `<button class="year-entry" data-id="${esc(e.id)}" style="${DSCalendarColors.style(e)}"><time datetime="${e.start_date}">${annualDate(e)}</time><strong>${esc(e.title)}</strong><small>${esc(subtitle.join(' · '))}</small></button>`;
    }).join('');
    return `<section class="year-month"><button class="ym-head" data-ds-month="${i+1}">${i+1}월<span>달력 보기 →</span></button>${inner||`<p class="year-empty">${partialSchedule?'등록 일정 확인 중':'등록된 일정이 없습니다.'}</p>`}</section>`;
  }).join('');
  const note=showBreaks?'연휴는 토·일 휴무 기준이며 다솔 일정과 구분해 표시합니다.':isExamFilter()?'IE는 시험 시작일입니다. 세부 장소와 종료일은 별도로 확인해 주세요.':'월을 누르면 해당 달의 일정표가 열립니다.';
  const source=showBreaks?'<a href="https://www.kasa.go.kr/prog/plcyBrf/brief/kor/sub01_01_04/view.do?plcyBrfNo=431" target="_blank" rel="noopener">월력요항</a>':isExamFilter()?`<a href="${padiIE2027Source}" target="_blank" rel="noopener">PADI 공식 일정</a>`:'';
  wrap.innerHTML=`<div class="year-tools"><p class="year-hint">${note} ${source}</p><div class="year-actions"><a href="ie-2027.html">IDC · IE 안내</a><a href="https://pf.kakao.com/_sxaxmfK/chat" rel="noopener" target="_blank">카카오톡 상담</a></div></div>${months?`<div class="year-grid">${months}</div>`:'<p class="year-empty">조건에 맞는 일정을 찾지 못했어요. 분류나 검색어를 바꿔 보세요.</p>'}`;
  wrap.querySelectorAll('[data-ds-month]').forEach(btn=>btn.onclick=()=>{
    cursor=new Date(2027,Number(btn.dataset.dsMonth)-1,1);
    if(filter==='연휴'){$('#search').value='';filter='전체'}
    view='calendar';allUpcoming=false;render();
    $('#schedule').scrollIntoView({block:'start'});
  });
}
$('#yearView').onclick=()=>{
  allUpcoming=false;view='year';
  if(cursor.getFullYear()!==2027)cursor=new Date(2027,0,1);
  render();
};
async function load(){
  let data=[];
  try{
    if(!window.supabase||!window.APP_CONFIG)throw Error('연결 모듈');
    const sb=supabase.createClient(APP_CONFIG.SUPABASE_URL,APP_CONFIG.SUPABASE_ANON_KEY);
    const result=await sb.from('events').select('*').order('start_date').abortSignal(AbortSignal.timeout(15000));
    if(result.error)throw result.error;
    data=result.data||[];
  }catch(err){partialSchedule=true}
  events=mergeCalendar(data);
  loaded=true;
  render();
  if(partialSchedule){
    $('#notice').textContent='실시간 연결이 원활하지 않아 카페와 PADI에 공지된 일정만 표시합니다. 모집 현황은 카카오톡으로 확인해 주세요.';
    $('#savePng').disabled=true;
  }
}

// Draw monthly groups with variable row heights so item titles wrap in the annual download.
async function exportAnnual(){
  const list=monthEvents(),breaks=annualBreaks();
  const months=annualRows(list,breaks);
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const W=1500,margin=58,gap=26,w=(W-2*margin-gap)/2;
  const font=(size,weight=500)=>{ctx.font=`${weight} ${size}px "Apple SD Gothic Neo","Malgun Gothic",sans-serif`};
  const put=(text,x,y,size,weight,color,width)=>{font(size,weight);ctx.fillStyle=color;ctx.fillText(text,x,y,width||W-margin*2)};
  const groups=months.map((entries,i)=>{
    const rows=entries.map(({e,b})=>{
      if(b)return {b,h:57};
      font(25,700);
      const lines=wrap(ctx,e.title,w-50);
      font(20);
      const meta=wrap(ctx,[e.category,e.title.includes(e.location)?'':e.location,status(e)].filter(Boolean).join(' · '),w-50);
      return {e,lines,meta,h:59+34*lines.length+28*meta.length};
    });
    return {month:i+1,rows,h:74+(rows.length?rows.reduce((n,r)=>n+r.h,0):60)};
  }).filter(g=>g.rows.length||(filter==='전체'&&!$('#search').value.trim()));
  const heights=groups.filter((g,i)=>i%2===0).map((g,i)=>Math.max(g.h,groups[i*2+1]?.h||0)+gap);
  const H=230+heights.reduce((sum,h)=>sum+h,0)+160;
  if(H>15500)throw Error('이미지 크기');
  canvas.width=W;canvas.height=H;
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
  put('DIVING SOLUTION',margin,60,24,700,'#007fa9');
  put(filter==='연휴'?'2027년 국내 연휴':filter==='강사시험'?'2027년 PADI 강사시험 시작일':'2027년 다이빙 일정',margin,126,49,700,'#103c5a');
  put([filter,$('#search').value.trim(),$('#resultCount').textContent].filter(Boolean).join('   ·   '),margin,174,23,500,'#425b70');
  let y=211;
  groups.forEach(({month,rows},i)=>{
    const x=margin+(i%2)*(w+gap);let top=y;
    ctx.fillStyle='#133e5b';ctx.fillRect(x,top,w,58);
    put(month+'월',x+18,top+39,29,700,'#ffffff');top+=65;
    if(!rows.length)put('등록된 일정이 없습니다.',x+18,top+37,22,500,'#526d7e');
    for(const {b,e,lines,meta,h} of rows){
      if(b){
        ctx.fillStyle='#fff2e9';ctx.fillRect(x,top,w,h-6);
        put(`${b.name} · ${b.days}일     ${b.label}`,x+18,top+34,22,700,'#983c1e',w-36);
      }else{
        const accent=DSCalendarColors.color(e);
        ctx.fillStyle=DSCalendarColors.tint(accent);ctx.fillRect(x,top,w,h-6);
        ctx.fillStyle=accent;ctx.fillRect(x,top,6,h-6);
        put(annualDate(e),x+20,top+31,21,700,'#294b63');
        lines.forEach((line,j)=>put(line,x+20,top+66+34*j,25,700,'#0d3855',w-44));
        meta.forEach((line,j)=>put(line,x+20,top+63+34*lines.length+28*j,20,500,'#39556d',w-44));
      }
      top+=h;
    }
    if(i%2||i===groups.length-1)y+=heights[Math.floor(i/2)];
  });
  if(!groups.length)put('조건에 맞는 일정이 없습니다.',margin,y+19,24,500,'#34566b');
  put(breaks.length?'연휴는 주 5일제(토·일 휴무) 기준입니다. IE는 시험 시작일을 표시합니다.':'IE는 시험 시작일을 표시합니다. 세부 일정은 변경될 수 있습니다.',margin,y+61,22,500,'#465e72');
  put('다이빙솔루션    010-9879-6365     ·     ds-cal.vercel.app',margin,y+108,24,700,'#134867');
  const blob=await new Promise(done=>canvas.toBlob(done,'image/png'));
  if(!blob)throw Error('PNG');
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=`다이빙솔루션-2027-${filter}-연간.png`;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  $('#notice').textContent='연간 일정 이미지를 저장했습니다.';
}

// PNG uses native canvas: no screenshots, clipped DOM, or remote images required.
function wrap(ctx,text,width){const lines=[];let line='';for(const c of text){if(ctx.measureText(line+c).width>width&&line){lines.push(line);line=''}line+=c}if(line)lines.push(line);return lines}
$('#savePng').onclick=async()=>{if(!loaded)return;const btn=$('#savePng');btn.disabled=true;try{await document.fonts.ready;if(view==='year'){await exportAnnual();return}const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');const W=1400,margin=60,cell=(W-margin*2)/7;canvas.width=W;ctx.font='600 19px sans-serif';const seenPngLabels=new Set();const rows=weeks().map(days=>{const seg=segments(days),heights=[];seg.forEach(s=>{s.lines=DSCalendarColors.firstSegment(s.e,seenPngLabels)?wrap(ctx,s.e.title,(s.stop-s.start+1)*cell-20):[];heights[s.track]=Math.max(heights[s.track]||0,Math.max(36,s.lines.length*24+12))});return {days,seg,heights,height:Math.max(110,45+heights.reduce((a,b)=>a+b+7,0))}});const items=monthEvents();const listRows=items.map(e=>({e,lines:wrap(ctx,e.title,W-400)}));const bodyHeight=view==='calendar'?rows.reduce((a,r)=>a+r.height,0)+44:Math.max(100,listRows.reduce((a,r)=>a+Math.max(96,r.lines.length*27+58),0));canvas.height=230+bodyHeight+110;ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,canvas.height);ctx.fillStyle='#087f8c';ctx.font='bold 20px sans-serif';ctx.fillText('DIVING SOLUTION',margin,55);ctx.fillStyle='#173d4a';ctx.font='bold 46px sans-serif';ctx.fillText(allUpcoming?'예정된 다이빙 일정':`${cursor.getFullYear()}년 ${cursor.getMonth()+1}월 다이빙 일정표`,margin,115);ctx.font='20px sans-serif';ctx.fillStyle='#647b84';ctx.fillText(`${filter} · ${items.length}개 일정${$('#search').value?' · 검색: '+$('#search').value:''}`,margin,157);let y=205;
if(view==='calendar'){ctx.fillStyle='#f1f7f8';ctx.fillRect(margin,y,W-margin*2,44);ctx.font='bold 19px sans-serif';['일','월','화','수','목','금','토'].forEach((d,i)=>{ctx.fillStyle=i===0?'#b76565':i===6?'#487bb0':'#647b84';ctx.fillText(d,margin+i*cell+cell/2-9,y+29)});y+=44;rows.forEach(r=>{ctx.strokeStyle='#dce8eb';for(let i=0;i<7;i++){ctx.strokeRect(margin+i*cell,y,cell,r.height);ctx.fillStyle=r.days[i].getMonth()===cursor.getMonth()?'#173d4a':'#aebdc2';ctx.font='19px sans-serif';ctx.fillText(String(r.days[i].getDate()),margin+i*cell+10,y+28)}r.seg.forEach(s=>{const x=margin+s.start*cell+4,sy=y+40+r.heights.slice(0,s.track).reduce((a,h)=>a+h+7,0),h=r.heights[s.track];ctx.fillStyle=DSCalendarColors.color(s.e);ctx.fillRect(x,sy,(s.stop-s.start+1)*cell-8,h);ctx.fillStyle=DSCalendarColors.text(DSCalendarColors.color(s.e));ctx.font='600 19px sans-serif';s.lines.forEach((line,i)=>ctx.fillText(line,x+8,sy+23+i*24))});y+=r.height})}else{listRows.forEach(r=>{const h=Math.max(96,r.lines.length*27+58);ctx.fillStyle='#dce8eb';ctx.fillRect(margin,y,W-margin*2,1);ctx.fillStyle='#087f8c';ctx.font='18px sans-serif';ctx.fillText(dateText(r.e),margin,y+36);ctx.fillStyle='#173d4a';ctx.font='bold 21px sans-serif';r.lines.forEach((line,i)=>ctx.fillText(line,margin+290,y+35+i*27));ctx.font='17px sans-serif';ctx.fillStyle='#647b84';ctx.fillText(`${r.e.location||'장소 추후 안내'} · ${r.e.category} · ${status(r.e)}`,margin+290,y+64+(r.lines.length-1)*27);y+=h});if(!items.length){ctx.fillStyle='#647b84';ctx.font='22px sans-serif';ctx.fillText('등록된 일정이 없습니다.',margin,y+45);y+=100}}
ctx.fillStyle='#647b84';ctx.font='18px sans-serif';ctx.fillText('일정은 변경될 수 있습니다.',margin,y+48);ctx.fillText('카카오톡 다이빙솔루션  |  010-9879-6365',margin,y+79);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`다이빙솔루션-${key(cursor).slice(0,7)}-${view==='calendar'?'달력':'목록'}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);$('#notice').textContent='PNG를 저장했습니다. 네이버카페에 사진으로 첨부하세요.'}catch{$('#notice').textContent='PNG 저장에 실패했습니다. 분류나 검색어로 일정을 좁혀 다시 시도해 주세요.'}finally{btn.disabled=false}};
render();load();
