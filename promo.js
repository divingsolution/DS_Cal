(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const panel = el('promoPanel');
  const presets = {
    square: {width:800, height:800, capacity:4, label:'카페 · 카톡'},
    feed: {width:1080, height:1350, capacity:5, label:'인스타 피드'},
    story: {width:1080, height:1920, capacity:5, label:'스토리'}
  };
  const photos = {reef:'images/diver-coral.jpg', diver:'images/divers.jpg'};
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
  const two = n => String(n).padStart(2,'0');
  const number = m => Number(m.slice(5));
  const shift = (m, by) => new Date(Date.UTC(+m.slice(0,4),number(m)-1+by,1)).toISOString().slice(0,7);
  const publicURL = m => 'https://ds-cal.vercel.app/?month=' + m + '&view=list';
  const normal = s => String(s || '').replace(/\s+/g,' ').trim();
  const openStatus = e => ['모집중','마감임박'].includes(e.status);
  const defaults = e => !/취소|종료|비공개|출장|개인일정|휴무/.test((e.title+e.status+e.category).replace(/\s/g,''));
  const lineDate = e => {
    const f = s => Number(s.slice(5,7))+'/'+Number(s.slice(-2));
    return f(e.start_date)+(e.start_date===e.end_date?'':' – '+f(e.end_date));
  };
  const node = (tag, text) => {
    const n = document.createElement(tag);
    n.textContent = text;
    return n;
  };
  const normalized = rows => {
    const now = today();
    return rows.filter(e=>e.start_date).map(e => {
      const end = e.end_date || e.start_date;
      return {id:e.id, title:normal(e.title) || '제목 없는 일정', category:normal(e.category),
        location:normal(e.location), start_date:e.start_date, end_date:end,
        status:e.status==='취소'?'취소':end<now?'종료':normal(e.status)||'모집중',
        detail_url:e.detail_url};
    }).sort((a,b)=>a.start_date.localeCompare(b.start_date));
  };

  let events=[], month='', visible=[], picked=[], checks=[];
  let format='square', channel='cafe', page=0;
  let source={}, edits={}, working=false, authenticated=false, oldScroll=0, backFocus;
  let logo, photo, ownURL, photoToken=0, toastTimer, generation=0;
  const current = key => edits[key] ?? source[key] ?? '';
  const dirty = () => Object.keys(edits).length>0;
  function notice(text) {
    el('pmToast').textContent=text;
    el('pmToast').hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>el('pmToast').hidden=true,3100);
  }
  function allowChange(resetStyle=false) {
    const hasStyle=resetStyle && (el('pmTitle').value || el('pmLead').value);
    if(!dirty() && !hasStyle)return true;
    return confirm((hasStyle?'입력한 제목과 소개, 게시글 문구':'직접 수정한 게시글 문구')+'가 초기화돼요. 계속할까요?');
  }
  function buttons(group, key, value) {
    for (const b of el(group).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset[key]===value));
  }
  function fillMonths() {
    const now=today().slice(0,7);
    const options=new Set([month,...events.map(e=>e.start_date.slice(0,7))]);
    for(let i=-12;i<=24;i++) options.add(shift(now,i));
    for(let i=-2;i<=2;i++) options.add(shift(month,i));
    el('pmMonth').replaceChildren();
    for(const m of [...options].sort()) {
      const option=node('option',m.slice(0,4)+'년 '+number(m)+'월');
      option.value=m;
      el('pmMonth').appendChild(option);
    }
    el('pmMonth').value=month;
    el('pmLink').textContent=number(month)+'월 전체 일정 링크 복사';
  }
  function setMonth(next, single, refresh=false) {
    month=next;
    fillMonths();
    visible=events.filter(e=>e.start_date.slice(0,7)<=month && e.end_date.slice(0,7)>=month);
    const list=el('pmEvents');
    list.replaceChildren();
    list.scrollTop=0;
    if(!visible.length) list.appendChild(node('p','이달에 등록된 일정이 없어요. 다른 달을 선택해 보세요.'));
    checks=visible.map(e=>{
      const label=document.createElement('label'), check=document.createElement('input');
      check.type='checkbox';
      check.checked=single?e.id===single.id:defaults(e);
      const info=document.createElement('span'), badge=node('em',e.status);
      badge.dataset.state=e.status;
      info.append(node('b',e.title),node('small',[lineDate(e),e.category,e.location].filter(Boolean).join(' · ')));
      label.append(check,info,badge);
      list.appendChild(label);
      check.onchange=()=>{
        if(!allowChange()){check.checked=!check.checked;return;}
        selection();
      };
      return check;
    });
    if(!refresh) {
      el('pmTitle').value='';
      el('pmLead').value='';
    }
    selection();
  }
  function selection() {
    page=0;
    edits={};
    picked=visible.filter((e,i)=>checks[i].checked);
    el('pmCount').textContent=picked.length+'개 선택 / '+visible.length+'개';
    el('pmNote').textContent=picked.length===1?'한 개를 선택해 단일 일정 포스터로 표시해요.':
      '처음에는 종료·취소·출장·개인 일정과 휴무를 제외해요. 모집 중만 선택하면 마감 임박도 포함돼요.';
    if(!picked.length) el('pmNote').textContent='이미지와 안내문에 넣을 일정을 선택해 주세요.';
    el('pmTitle').placeholder=autoTitle();
    buildText();
    draw();
  }
  function autoTitle() {
    return picked.length===1?picked[0].title:number(month)+'월 다이빙 일정';
  }
  const title = () => el('pmTitle').value.trim() || autoTitle();
  function changeMonth(next) {
    if(next===month) return;
    if(!allowChange(true)){el('pmMonth').value=month;return;}
    setMonth(next);
  }
  el('pmMonth').onchange=e=>changeMonth(e.target.value);
  el('pmPrev').onclick=()=>changeMonth(shift(month,-1));
  el('pmNext').onclick=()=>changeMonth(shift(month,1));
  for(const [id,filter] of [['pmAll',()=>true],['pmOpenOnly',e=>defaults(e)&&openStatus(e)],['pmNone',()=>false]]) {
    el(id).onclick=()=>{
      if(!allowChange())return;
      checks.forEach((c,i)=>c.checked=filter(visible[i]));
      selection();
    };
  }

  // Manual edits are separate for each channel and never written to events.
  function buildText() {
    source=picked.length?window.DSPromoCopy({month,events:picked,title:title(),
      lead:el('pmLead').value,calendarURL:publicURL(month),
      kakaoURL:'https://pf.kakao.com/_sxaxmfK/chat',cafeURL:'https://cafe.naver.com/divesolution'}):{};
    showText();
  }
  function showText() {
    buttons('pmChannels','channel',channel);
    el('pmSubjectRow').hidden=channel!=='cafe';
    el('pmBody').value=current(channel);
    el('pmSubject').value=current('subject');
    el('pmBody').disabled=el('pmSubject').disabled=!picked.length;
    el('pmCopy').textContent={cafe:'본문 복사',instagram:'캡션 복사',kakao:'메시지 복사'}[channel];
    countText();
  }
  function countText() {
    const body=el('pmBody').value;
    const changed=channel in edits || (channel==='cafe' && 'subject' in edits);
    el('pmLength').textContent=[...body].length.toLocaleString('ko-KR')+'자'+(changed?' · 직접 수정':'');
    el('pmCopy').disabled=!body.trim();
    el('pmCopySubject').disabled=!el('pmSubject').value.trim();
    el('pmRegenerate').disabled=!changed;
    el('pmCopyNote').textContent=changed?
      '직접 수정한 문구는 제목과 소개를 바꿔도 유지돼요. 문구 초기화로 새로 만들 수 있어요.':
      '내용을 편집하고 복사해 직접 게시하세요. 새로고침하거나 로그아웃하면 편집 내용이 사라져요.';
  }
  for(const b of el('pmChannels').querySelectorAll('button')) b.onclick=()=>{channel=b.dataset.channel;showText();};
  for(const id of ['pmSubject','pmBody']) el(id).oninput=()=>{
    const key=id==='pmSubject'?'subject':channel, value=el(id).value;
    if(value===source[key]) delete edits[key]; else edits[key]=value;
    countText();
  };
  el('pmRegenerate').onclick=()=>{
    if(!confirm('이 채널에서 직접 수정한 문구를 초기화할까요?'))return;
    delete edits[channel];
    if(channel==='cafe') delete edits.subject;
    showText();
  };
  async function copy(value, field) {
    try {
      await navigator.clipboard.writeText(value);
      notice('복사했어요. 원하는 곳에 붙여넣으세요.');
    }catch{
      if(!field){prompt('아래 일정 링크를 복사하세요.',value);return;}
      field.focus(); field.select(); field.setSelectionRange(0,value.length);
      notice('선택한 내용을 직접 복사해 주세요.');
    }
  }
  el('pmLink').onclick=()=>copy(publicURL(month));
  el('pmCopy').onclick=()=>copy(el('pmBody').value,el('pmBody'));
  el('pmCopySubject').onclick=()=>copy(el('pmSubject').value,el('pmSubject'));
  for(const id of ['pmTitle','pmLead']) el(id).oninput=()=>{buildText();draw();};

  function image(url) {
    return new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>resolve(img);img.onerror=reject;img.src=url;
    });
  }
  function clearOwn() {
    if(ownURL) URL.revokeObjectURL(ownURL);
    ownURL=null;
    el('pmOwn').style.backgroundImage='';
    el('pmOwn').classList.remove('has-photo');
    el('pmOwn').textContent='＋ 내 사진';
    el('pmFile').value='';
  }
  async function choosePhoto(key,file) {
    const token=++photoToken;
    const inputURL=file?URL.createObjectURL(file):photos[key];
    photo=null;
    draw();
    try {
      const [brand,picture]=await Promise.all([logo||image('images/diving-solution-logo.png'),image(inputURL)]);
      if(token!==photoToken){if(file)URL.revokeObjectURL(inputURL);return;}
      logo=brand;photo=picture;
      clearOwn();
      if(file){
        ownURL=inputURL;
        el('pmOwn').style.backgroundImage='url("'+ownURL+'")';
        el('pmOwn').classList.add('has-photo');
        el('pmOwn').textContent='사진 변경';
      }
      el('pmCrop').value=key==='reef'?20:key==='diver'?37:50;
      buttons('pmPhotos','photo',key);
      el('pmOwn').setAttribute('aria-pressed',String(key==='own'));
      el('pmPhotoNote').textContent='선택한 사진은 이 기기에서만 사용해요.';
      draw();
    }catch{
      if(file) URL.revokeObjectURL(inputURL);
      if(token!==photoToken)return;
      el('pmPhotoNote').textContent='사진을 불러오지 못했어요. 다른 JPG 또는 PNG 사진을 선택해 주세요.';
      el('pmEmpty').textContent='사진을 다시 선택해 주세요.';
      el('pmFile').value='';
    }
  }
  for(const b of el('pmPhotos').querySelectorAll('button[data-photo]')) b.onclick=()=>choosePhoto(b.dataset.photo);
  el('pmOwn').onclick=()=>{el('pmFile').value='';el('pmFile').click();};
  el('pmFile').onchange=e=>{const f=e.target.files[0];if(f)choosePhoto('own',f);};
  el('pmCrop').oninput=()=>draw();
  el('pmResetStyle').onclick=()=>{
    el('pmTitle').value=el('pmLead').value='';
    buildText();choosePhoto('reef');
  };

  function model() {
    const size=presets[format];
    const pageCount=Math.max(1,Math.ceil(picked.length/size.capacity));
    return {...size,format,month,events:picked,title:title(),lead:el('pmLead').value.trim(),
      crop:Number(el('pmCrop').value)/100,photo,logo,page,pageCount};
  }
  function draw() {
    if(panel.hidden)return;
    const m=model();
    const ready=!!(picked.length && logo && photo);
    const canvas=el('pmCanvas');
    buttons('pmFormats','format',format);
    el('pmSize').textContent=m.width+' × '+m.height+' px';
    el('pmPager').hidden=el('pmZip').hidden=m.pageCount<2;
    el('pmBefore').disabled=page===0;
    el('pmAfter').disabled=page===m.pageCount-1;
    el('pmPage').textContent=(page+1)+' / '+m.pageCount;
    el('pmTrim').hidden=true;
    el('pmSave').textContent=m.pageCount>1?'현재 장 PNG 저장':'PNG 저장';
    el('pmZip').disabled=el('pmSave').disabled=!ready || working;
    el('pmEmpty').hidden=ready;
    el('pmEmpty').textContent=picked.length?'이미지를 준비하고 있어요.':'홍보할 일정을 선택해 주세요.';
    canvas.hidden=!ready;
    if(!ready)return;
    try {
      el('pmTrim').hidden=!window.DSPromoRender(canvas,m);
      canvas.setAttribute('aria-label',m.title+' · '+m.label+' 미리보기 '+(page+1)+'/'+m.pageCount);
    } catch(error) {
      console.error('홍보 이미지 생성 실패',error);
      canvas.hidden=true;
      el('pmEmpty').hidden=false;
      el('pmEmpty').textContent='이미지를 만들지 못했어요. 새로고침 후 다시 시도해 주세요.';
      el('pmZip').disabled=el('pmSave').disabled=true;
    }
  }
  for(const b of el('pmFormats').querySelectorAll('button')) {
    b.onclick=()=>{format=b.dataset.format;page=0;draw();};
  }
  el('pmBefore').onclick=()=>{if(page>0){page--;draw();}};
  el('pmAfter').onclick=()=>{if(page+1<model().pageCount){page++;draw();}};

  function download(blob,name) {
    const a=document.createElement('a');
    const url=URL.createObjectURL(blob);
    a.href=url;a.download=name;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function png(canvas) {
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'));
  }
  async function save(all) {
    if(working || !picked.length || !logo || !photo)return;
    const snapshot=model(), token=generation;
    const dest='DS-'+month+'-'+format;
    const name=i=>dest+(snapshot.pageCount>1?'-'+two(i+1):'')+'.png';
    working=true;
    el('pmSave').disabled=el('pmZip').disabled=true;
    try {
      if(!all) {
        const blob=await png(el('pmCanvas'));
        if(generation===token)download(blob,name(snapshot.page));
      } else {
        const files=[], canvas=document.createElement('canvas');
        for(let i=0;i<snapshot.pageCount;i++) {
          if(generation!==token)return;
          el('pmZip').textContent='저장 중 '+(i+1)+' / '+snapshot.pageCount;
          window.DSPromoRender(canvas,{...snapshot,page:i});
          const blob=await png(canvas);
          files.push({name:name(i),data:new Uint8Array(await blob.arrayBuffer())});
        }
        canvas.width=canvas.height=1;
        if(generation===token)download(window.DSPromoZip(files),dest+'.zip');
      }
    }catch{notice('저장하지 못했어요. 현재 장을 PNG로 다시 저장해 주세요.');}
    finally{
      working=false;
      el('pmZip').textContent='전체 ZIP 저장';
      draw();
    }
  }
  el('pmSave').onclick=()=>save(false);
  el('pmZip').onclick=()=>save(true);

  function initialMonth() {
    const now=today(), here=now.slice(0,7);
    const next=events.find(e=>defaults(e) && e.end_date>=now);
    return next && next.start_date.slice(0,7)>here?next.start_date.slice(0,7):here;
  }
  function open(single) {
    if(!authenticated || !panel.hidden)return;
    if(single && !allowChange(true))return;
    oldScroll=window.scrollY;
    backFocus=document.activeElement;
    panel.hidden=false;
    el('adminView').classList.add('promo-mode');
    if(!month || single)setMonth(single?single.start_date.slice(0,7):initialMonth(),single);
    if(!photo)choosePhoto('reef');
    else draw();
    if(document.fonts)document.fonts.ready.then(draw);
    if(location.hash!=='#promo')history.replaceState(null,'','#promo');
    el('promoHeading').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function close() {
    panel.hidden=true;
    el('adminView').classList.remove('promo-mode');
    el('pmToast').hidden=true;
    if(location.hash==='#promo')history.replaceState(null,'',location.pathname+location.search);
    backFocus?.focus?.({preventScroll:true});
    window.scrollTo(0,oldScroll);
  }
  el('promoOpen').onclick=()=>open();
  el('promoBack').onclick=close;
  window.addEventListener('hashchange',()=>{
    if(location.hash==='#promo')open();
    else if(!panel.hidden)close();
  });
  window.DSPromo={
    open,
    load(rows) {
      const first=!authenticated;
      authenticated=true;
      el('promoOpen').disabled=false;
      events=normalized(rows);
      if(month) {
        const before=visible;
        const fresh=events.filter(e=>e.start_date.slice(0,7)<=month && e.end_date.slice(0,7)>=month);
        if(JSON.stringify(before)!==JSON.stringify(fresh)) {
          const old=edits;
          setMonth(month,null,true);
          if(Object.keys(old).length && picked.length){
            edits=old;
            showText();
            el('pmCopyNote').textContent='등록 일정이 변경됐어요. 직접 수정한 문구는 유지했으니 게시 전 날짜와 내용을 확인해 주세요.';
          }
        }else fillMonths();
      }
      if(first && location.hash==='#promo')open();
    },
    reset() {
      if(!panel.hidden)close();
      authenticated=false;
      generation++;photoToken++;
      el('promoOpen').disabled=true;
      clearOwn();
      source={};edits={};events=[];visible=[];picked=[];checks=[];
      month='';channel='cafe';format='square';photo=logo=null;page=0;
      for(const id of ['pmTitle','pmLead','pmBody','pmSubject'])el(id).value='';
      el('pmCanvas').width=1;
      el('pmMonth').replaceChildren();el('pmEvents').replaceChildren();
    }
  };
})();
