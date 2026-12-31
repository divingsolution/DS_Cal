(() => {
  'use strict';

  const line = value => String(value ?? '').replace(/\s+/g, ' ').trim();
  const lines = parts => parts.filter(Boolean).join('\n');
  const blocks = parts => parts.filter(Boolean).join('\n\n');

  function webLink(value) {
    const text = String(value ?? '').trim();
    if (!/^https?:\/\//i.test(text) || /[\u0000-\u001f\u007f]/.test(text)) return '';
    try {
      const url = new URL(text);
      return url.hostname && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }

  function dateRange(event, year) {
    const start = event.start_date;
    const end = event.end_date || start;
    const showYear = start.slice(0, 4) !== year || end.slice(0, 4) !== year;
    function label(iso) {
      const [y, m, d] = iso.split('-').map(Number);
      const day = '일월화수목금토'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
      return (showYear ? y + '.' : '') + m + '/' + d + '(' + day + ')';
    }
    return start === end ? label(start) : label(start) + '–' + label(end);
  }

  function heading(title, year, month) {
    const text = line(title) || '다이빙솔루션 일정 안내';
    if (/\d{4}년|\d{4}[./-]\d{1,2}/.test(text)) return text;
    const monthPattern = new RegExp('(^|[^0-9])(0?' + month + '월)');
    if (monthPattern.test(text)) return text.replace(monthPattern, (_, prefix, m) => prefix + year + '년 ' + m);
    return '[' + year + '년 ' + month + '월] ' + text;
  }

  window.DSPromoCopy = ({ month, events = [], title, lead, calendarURL, kakaoURL, cafeURL }) => {
    const [year, monthNumber] = month.split('-');
    const subject = heading(title, year, Number(monthNumber));
    const intro = String(lead ?? '').trim();
    const calendar = webLink(calendarURL);
    const chat = webLink(kakaoURL);
    const cafeHome = webLink(cafeURL);
    const calendarLine = calendar && '최신 일정과 모집 현황\n' + calendar;
    const chatLine = chat && '카카오톡 문의\n' + chat;
    const rows = events.map(event => {
      const date = dateRange(event, year);
      const name = line(event.title);
      const status = line(event.status);
      const place = line(event.location);
      const category = line(event.category);
      const detail = webLink(event.detail_url);
      const badge = status && '[' + status + ']';
      const info = [date, category, place].filter(Boolean).join(' · ');
      return {
        full: lines([[badge, name].filter(Boolean).join(' '), info, detail && '상세 안내  ' + detail]),
        short: [date, name, badge].filter(Boolean).join(' '),
        caption: lines([[date, badge].filter(Boolean).join('  '), [name, place].filter(Boolean).join(' · ')])
      };
    });

    const cafe = blocks([
      intro || '안녕하세요, 다이빙솔루션입니다.',
      subject,
      ...rows.map(row => row.full),
      calendarLine,
      chat && '궁금한 일정의 날짜와 이름을 알려주시면 자세히 안내해 드릴게요.\n' + chatLine
    ]);
    const kakao = blocks([
      '📅 ' + subject,
      intro,
      lines(rows.map(row => row.short)),
      calendarLine,
      !calendar && cafeHome && '네이버 카페\n' + cafeHome,
      chatLine
    ]);
    const tags = ['#다이빙솔루션', '#스쿠버다이빙', '#대구다이빙'];
    if (events.some(e => /교육|프로과정|강사시험/.test(e.category))) tags.push('#다이빙교육');
    if (events.some(e => /투어/.test(e.category))) tags.push('#다이빙투어');
    const instagram = blocks([
      subject,
      intro,
      ...rows.map(row => row.caption),
      lines([cafeHome && '자세한 일정은 다이빙솔루션 네이버 카페에서 확인해 주세요.', chatLine]),
      tags.join(' ')
    ]);
    return { cafe, kakao, instagram, subject };
  };
})();
