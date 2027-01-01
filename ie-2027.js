(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const dates = el('dates');
  const schedule = (window.IE_SCHEDULE || [])
    .filter(e => e.category === '강사시험' && /^2027-\d\d-\d\d$/.test(e.start_date))
    .sort((a,b) => a.start_date.localeCompare(b.start_date));
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const today = ['year','month','day'].map(k => parts.find(p => p.type === k).value).join('-');
  const choices = new Map();
  const format = e => Number(e.start_date.slice(5,7))+'월 '+Number(e.start_date.slice(8))+'일';
  const draft = el('draft');
  function select(id, jump) {
    const active = choices.get(id);
    for (const item of choices.values()) {
      item.button.setAttribute('aria-pressed', String(item === active));
      item.action.textContent = item === active ? '선택됨' : '선택';
    }
    draft.value = active
      ? '안녕하세요. 2027년 '+format(active.entry)+' '+active.entry.location+' PADI 강사시험을 준비하고 싶습니다. IDC 등록 일정과 준비 사항을 상담할 수 있을까요?'
      : '안녕하세요. PADI 강사시험을 준비하고 싶습니다. 제게 맞는 IDC 교육 일정과 등록 절차를 상담할 수 있을까요?';
    el('feedback').textContent = '';
    if (jump && window.matchMedia('(max-width: 800px)').matches) {
      el('advice').scrollIntoView({block:'start'});
      el('copy').focus({preventScroll:true});
    }
  }
  if (schedule.length) {
    const list = document.createDocumentFragment();
    schedule.forEach((e,i) => {
      const past = e.start_date < today;
      const button = document.createElement('button');
      button.type='button';
      button.className='date-row';
      button.dataset.exam=e.id;
      button.disabled=past;
      button.setAttribute('aria-label',format(e)+' '+e.location+' '+(past?'지난 시험 시작일':'시험 선택'));
      const order = document.createElement('span');
      order.className='order';
      order.textContent=String(i+1).padStart(2,'0');
      const time = document.createElement('time');
      time.dateTime=e.start_date+'T08:00:00+09:00';
      time.textContent=format(e);
      const day = document.createElement('span');
      day.className='day';
      day.textContent='(토)';
      time.append(day);
      const place = document.createElement('span');
      place.className=e.location==='강원'?'place east':'place';
      place.textContent=e.location;
      const action = document.createElement('span');
      action.className='action';
      action.textContent='지난 일정';
      button.append(order,time,place,action);
      if (!past) {
        choices.set(e.id,{entry:e,button,action});
        button.addEventListener('click',() => {
          const key=button.getAttribute('aria-pressed') === 'true'?'':e.id;
          select(key,Boolean(key));
          try {history.replaceState(null,'',location.pathname+location.search+(key?'#'+key:''))} catch {}
        });
      }
      list.append(button);
    });
    dates.replaceChildren(list);
  }
  if (!choices.size) el('instructions').textContent='세부 시험 일정은 PADI 공식 일정표에서 확인해 주세요.';
  const hash = () => location.hash.slice(1);
  select(hash(),false);
  window.addEventListener('hashchange',() => select(hash(),false));
  el('compose').hidden=false;
  el('copy').addEventListener('click',async () => {
    const text=draft.value;
    try {
      await navigator.clipboard.writeText(text);
      if (draft.value===text) el('feedback').textContent='복사했어요. 아래 카카오톡 상담을 열어 붙여 넣어 주세요.';
    } catch {
      draft.focus();draft.select();
      el('feedback').textContent='선택된 문구를 복사해 카카오톡에 붙여 넣어 주세요.';
    }
  });
})();
