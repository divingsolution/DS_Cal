(() => {
  'use strict';
  const ink='#082e50', secondary='#46667d', sea='#006990';
  const palette={
    '모집중':['#d9f7f0','#006c5f'], '마감임박':['#fff0d6','#9a4500'],
    '취소':['#ffe9ee','#a13755']
  };
  const face='"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  const end=e=>e.end_date||e.start_date;
  const dd=s=>s.slice(8,10);
  const md=s=>Number(s.slice(5,7))+'.'+dd(s);
  const day=s=>'일월화수목금토'[new Date(s+'T00:00:00Z').getUTCDay()];
  const range=(e,fmt)=>fmt(e.start_date)+(end(e)===e.start_date?'':' – '+fmt(end(e)));
  function cropImage(ctx,img,width,height,anchor){
    const iw=img.naturalWidth,ih=img.naturalHeight;
    const scale=Math.max(width/iw,height/ih),sw=width/scale,sh=height/scale;
    ctx.drawImage(img,(iw-sw)*anchor,(ih-sh)*anchor,sw,sh,0,0,width,height);
  }

  // The design uses an 800-unit grid. Only the final pixel density and height vary.
  window.DSPromoRender=(canvas,m)=>{
    canvas.width=m.width;
    canvas.height=m.height;
    const ctx=canvas.getContext('2d');
    const scale=m.width/800;
    ctx.scale(scale,scale);
    ctx.imageSmoothingQuality='high';
    ctx.textBaseline='middle';
    const H=m.height/scale, story=m.format==='story', square=m.format==='square';
    const single=m.events.length===1;
    const from=Math.floor(m.events.length*m.page/m.pageCount);
    const to=Math.floor(m.events.length*(m.page+1)/m.pageCount);
    const rows=m.events.slice(from,to);
    const count=rows.length;
    let trimmed=false;
    function rect(x,y,w,h,color){
      ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
    }
    function font(weight,size){ctx.font=weight+' '+size+'px '+face;}
    const measure=s=>ctx.measureText(s).width;
    function fit(text,x,y,max,size,weight,color=ink,align='center',min=size*.76){
      let label=String(text||'');
      font(weight,size);
      if(measure(label)>max){
        size=Math.max(min,Math.floor(size*max/measure(label)));
        font(weight,size);
      }
      if(measure(label)>max){
        trimmed=true;
        const chars=Array.from(label);
        let lo=0,hi=chars.length;
        while(lo+1<hi){
          const mid=(lo+hi)>>1;
          if(measure(chars.slice(0,mid).join('')+'…')<=max)lo=mid;else hi=mid;
        }
        label=chars.slice(0,lo).join('').trimEnd()+'…';
      }
      ctx.fillStyle=color;ctx.textAlign=align;
      ctx.fillText(label,x,y);
    }
    function badge(label,x,y,w=108,h=43){
      const [bg,fg]=palette[label]||['#edf1f5','#546a7a'];
      ctx.fillStyle=bg;
      ctx.beginPath();
      ctx.arc(x+(w-h)/2,y,h/2,-Math.PI/2,Math.PI/2);
      ctx.arc(x-(w-h)/2,y,h/2,Math.PI/2,Math.PI*1.5);
      ctx.closePath();ctx.fill();
      fit(label,x,y,w-14,Math.round(h*.48),700,fg);
    }
    const hero=(square?300:story?597:398)+(single?85:count===2?38:count>=4?-34:0);
    const footer=H-(square?99:story?252:121);
    rect(0,0,800,H,'#fff');
    cropImage(ctx,m.photo,800,hero,m.crop);
    const shade=ctx.createLinearGradient(0,0,0,hero);
    shade.addColorStop(0,'rgba(1,25,51,.04)');
    shade.addColorStop(.29,'rgba(0,31,61,.19)');
    shade.addColorStop(.75,'rgba(0,27,56,.74)');
    shade.addColorStop(1,'rgba(0,24,50,.95)');
    rect(0,0,800,hero,shade);
    const e=rows[0];
    const heading=m.month.replace('-','.')+'   /   '+(single?(e.category||'DIVING SOLUTION'):'D I V I N G    S O L U T I O N');
    const hasLead=!!m.lead;
    const titleY=hero-(hasLead?110:72)-(story?36:0);
    const eyebrowY=titleY-65;
    font(700,19);
    const space=Math.min(measure(heading)/2,250)+20;
    rect(400-space-42,eyebrowY,42,2,'#57f1e7');
    rect(400+space,eyebrowY,42,2,'#57f1e7');
    ctx.shadowColor='rgba(0,18,43,.45)';ctx.shadowBlur=10;
    fit(heading,400,eyebrowY,500,19,700,'#bcfffa');
    fit(m.title,400,titleY,715,single?58:61,800,'#fff','center',33);
    if(hasLead)fit(m.lead,400,titleY+61,710,25,500,'#fff','center',19);
    ctx.shadowBlur=0;ctx.shadowColor='transparent';
    rect(0,hero,800,4,'#21c6c3');

    if(single){
      const mid=(hero+footer)/2;
      const spacing=Math.min(86,(footer-hero)/4.7);
      const label=s=>md(s)+' ('+day(s)+')';
      const custom=m.title!==e.title;
      badge(e.status,400,mid-spacing*(custom?1.52:1.12),134,49);
      if(custom)fit(e.title,400,mid-spacing*.56,698,31,750);
      fit(range(e,label),400,mid+spacing*(custom ? .41 : .02),706,square?44:50,800,ink);
      fit([e.location,e.category].filter(Boolean).join('   ·   ')||'다이빙솔루션',400,mid+spacing*(custom?1.42:1.13),700,27,600,sea);
    }else{
      const pad=square?12:story?29:17;
      const rowH=(footer-hero-2*pad)/count;
      rows.forEach((row,i)=>{
        const y=hero+pad+rowH*(i+.5);
        if(i)rect(38,Math.round(y-rowH/2),724,1.5,'#d9e7ec');
        const cross=row.start_date.slice(0,7)!==end(row).slice(0,7);
        const height=rowH<98?17:20;
        const date=range(row,cross?md:dd);
        const week=range(row,day);
        fit(date,116,y-height*.72,164,cross?24:33,800,sea,'center',18);
        fit(week,116,y+height*1.07,152,19,600,secondary);
        rect(211,y-24,2,48,'#d7e8ed');
        fit(row.title,238,y-height*.79,390,count===2?34:31,800,ink,'left',23);
        fit([row.category,row.location].filter(Boolean).join('  ·  '),238,y+height*1.16,392,21,500,secondary,'left',17);
        badge(row.status,702,y);
      });
    }
    // A quiet lower margin keeps the contact details clear of Story controls.
    rect(0,footer,800,H-footer,'#eff7fa');
    const fy=footer+(square?49:60);
    const lw=218, lh=lw*m.logo.naturalHeight/m.logo.naturalWidth;
    ctx.globalCompositeOperation='multiply';
    ctx.drawImage(m.logo,40,fy-lh/2,lw,lh);
    ctx.globalCompositeOperation='source-over';
    if(m.pageCount>1)fit((m.page+1)+' / '+m.pageCount,361,fy,105,19,700,sea);
    fit('ds-cal.vercel.app',756,fy-16,300,23,800,ink,'right');
    fit('다이빙솔루션  ·  010-9879-6365',756,fy+17,318,19,600,secondary,'right');
    return trimmed;
  };
})();
