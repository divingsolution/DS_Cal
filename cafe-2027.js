// Cafe announcements verified on 2027-01-01. Live calendar records take precedence.
window.DS_CAFE_EVENTS = [
  ['01-04','01-08','국내투어','제주 다이빙','제주도',1906,['제주'],'평일 제주 다이빙 일정입니다.'],
  ['01-09','01-09','교육','PADI 오픈워터다이버','서울 잠실수영장',1909,['오픈워터','잠실'],'잠실수영장 오전·오후 연습 안내는 카페에서 확인하세요.'],
  ['01-23','01-31','해외투어','몰디브 리브어보드','몰디브',1639,['몰디브'],'몰디브 센트럴 아톨 리브어보드입니다.','마감'],
  ['02-19','02-24','해외투어','필리핀 세부 막탄 다이빙','필리핀 세부 막탄',1859,['세부','막탄','cebu','mactan'],'2월 19일 출발, 24일 귀국 일정입니다. 참가 가능 여부는 담당 강사에게 문의해 주세요.'],
  ['07-12','07-20','해외투어','인도네시아 데라완 다이빙','인도네시아 데라완',1840,['데라완','마라투아','derawan'],'데라완 투어 세부 일정과 잔여 자리는 카페에서 확인하세요.'],
  ['08-25','08-30','해외투어','인도네시아 발리 다이빙','인도네시아 발리',1920,['발리','bali'],'인천 출발 · 6일 중 다이빙 3일, 총 7~8회 예정. 전용 보트로 누사페니다·뚤람벤·길리를 방문합니다.']
].map(([start,end,category,title,location,article,aliases,description,status])=>({
  id:'cafe-'+article,start_date:'2027-'+start,end_date:'2027-'+end,category,title,location,aliases,description,
  status:status||'참가 문의', detail_url:'https://cafe.naver.com/divesolution/'+article, reference:true
}));
