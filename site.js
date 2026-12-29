(() => {
  const zh = document.documentElement.lang === 'zh-Hans';
  const picker = document.querySelector('.months');
  const choices = [...picker.querySelectorAll('button')];
  const plot = document.querySelector('.plot');
  const curve = document.querySelector('#curve');
  const label = document.querySelector('#date');
  let current = choices.findIndex(button => button.getAttribute('aria-pressed') === 'true');

  function showMonth(index, focus = false) {
    current = (index + choices.length) % choices.length;
    const selected = choices[current];
    choices.forEach(button => button.setAttribute('aria-pressed', button === selected));
    const path = 'docs/panels/profile-' + selected.dataset.month + '.png';
    plot.href = curve.src = path;
    label.textContent = selected.dataset.date;
    curve.alt = label.textContent + (zh ? ' · 电子密度剖面' : ' · Electron density profile');
    if (focus) selected.focus();
  }

  picker.hidden = false;
  choices.forEach((button, i) => {
    button.addEventListener('click', () => showMonth(i));
    button.addEventListener('keydown', event => {
      const next = {ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: choices.length - 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      showMonth(next, true);
    });
  });
  for (const [id, delta] of [['left', -1], ['right', 1]]) {
    const button = document.getElementById(id);
    button.hidden = false;
    button.addEventListener('click', () => showMonth(current + delta));
  }
  const otherLanguage = document.querySelector('#switch');
  const month = Number(new URLSearchParams(location.search).get('month'));
  if (Number.isInteger(month) && month >= 1 && month <= 12) showMonth(month - 1);
  otherLanguage.addEventListener('click', () => {
    const target = new URL(otherLanguage.href);
    target.searchParams.set('month', current + 1);
    otherLanguage.href = target.href;
  });

  const dialog = document.querySelector('dialog');
  if (typeof dialog.showModal === 'function') {
    document.querySelectorAll('a.detail').forEach(link => {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        const label = link.getAttribute('aria-label') || link.querySelector('img')?.alt || link.textContent;
        dialog.querySelector('strong').textContent = label;
        const image = dialog.querySelector('img');
        image.alt = label;
        dialog.querySelector('#original').href = image.src = link.href;
        dialog.showModal();
      });
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  }

  document.querySelectorAll('.copy').forEach(button => {
    const label = button.querySelector('span');
    const initial = label.textContent;
    let timer;
    button.hidden = false;
    button.addEventListener('click', async () => {
      const code = button.parentElement.querySelector('code');
      try {
        await navigator.clipboard.writeText(code.textContent);
        label.textContent = zh ? '已复制' : 'Copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        label.textContent = zh ? '已选中，请复制' : 'Selected, copy manually';
      }
      clearTimeout(timer);
      timer = setTimeout(() => { label.textContent = initial; }, 2500);
    });
  });
})();

// Silent, open-captioned film. Native controls remain available without JavaScript.
(() => {
  const $ = s => document.querySelector(s);
  const zh = document.documentElement.lang === 'zh-Hans';
  const say = (en,cn) => zh ? cn : en;
  const movie = $('#movie');
  const question = new URLSearchParams(location.search);
  const link = $('#switch');
  const chapters = Array.from(document.querySelectorAll('button[data-time]'));
  const start = $('#start');
  let current = -1;
  if (movie) {
    movie.controls = false;
    start.hidden = false;
    const mark = () => {
      let next = 0;
      for (let i = 1; i < chapters.length; i++) {
        if (movie.currentTime + 0.03 >= Number(chapters[i].dataset.time)) next = i;
      }
      if (next === current) return;
      current = next;
      chapters.forEach((item, i) => {
        if (i === current) item.setAttribute('aria-current','true');
        else item.removeAttribute('aria-current');
      });
    };
    const bar = $('.transport');
    const toggle = $('#toggle');
    const seek = $('#seek');
    const fullscreen = $('#expand');
    const host = $('.media');
    const prettyTime = seconds => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
    const sync = () => {
      const playing = !movie.paused && !movie.ended;
      toggle.classList.toggle('playing', playing);
      toggle.setAttribute('aria-label',playing ? say('Pause','暂停') : say('Play','播放'));
      $('#elapsed').textContent = prettyTime(movie.currentTime);
      seek.value = movie.currentTime;
      seek.style.setProperty('--played', (movie.currentTime/87*100)+'%');
      seek.setAttribute('aria-valuetext',prettyTime(movie.currentTime)+' / 1:27');
    };
    function showControls(){
      movie.controls = false;
      start.hidden = true;
      bar.hidden = false;
      sync();
    }
    function togglePlayback(){
      if(movie.paused || movie.ended) play(movie.ended ? 0 : undefined, true);
      else movie.pause();
    }
    toggle.addEventListener('click',togglePlayback);
    movie.addEventListener('click',togglePlayback);
    seek.addEventListener('input', () => {movie.currentTime=Math.min(Number(seek.value),86.999); sync();mark();});
    for (const event of ['timeupdate','seeked','pause','play','loadedmetadata']) movie.addEventListener(event, sync);
    function resize(){
      if (document.fullscreenElement) return document.exitFullscreen();
      if (document.webkitFullscreenElement) return document.webkitExitFullscreen();
      if(host.requestFullscreen) return host.requestFullscreen().catch(()=>{if(movie.webkitEnterFullscreen) movie.webkitEnterFullscreen();});
      if(host.webkitRequestFullscreen) return host.webkitRequestFullscreen();
      if(movie.webkitEnterFullscreen) return movie.webkitEnterFullscreen();
    }
    if(!host.requestFullscreen && !host.webkitRequestFullscreen && !movie.webkitEnterFullscreen) fullscreen.hidden = true;
    fullscreen.addEventListener('click',resize);
    const sizeLabel = () => {
      const full = !!(document.fullscreenElement || document.webkitFullscreenElement);
      fullscreen.setAttribute('aria-label',full ? say('Exit full screen','退出全屏') : say('Full screen','全屏'));
      fullscreen.classList.toggle('expanded',full);
    };
    document.addEventListener('fullscreenchange',sizeLabel);
    document.addEventListener('webkitfullscreenchange',sizeLabel);
    host.addEventListener('keydown', e=>{
      if (e.altKey || e.metaKey || e.ctrlKey || e.target===seek || !start.hidden) return;
      const key = e.key.toLowerCase();
      if (key === 'arrowleft' || key === 'arrowright') {
        movie.currentTime=Math.min(86.99,Math.max(0,movie.currentTime+(key==='arrowleft'?-5:5)));
      } else if (key==='f') resize();
      else if (key==='k' || (key===' ' && e.target.tagName!=='BUTTON')) togglePlayback();
      else return;
      e.preventDefault();
    });
    function handleError(){
      showControls();
      if ($('#error-message')) return;
      const error = document.createElement('a');
      error.id = 'error-message';
      error.href = movie.src;
      error.textContent = say('Open the MP4 in a separate tab','在新标签页打开 MP4');
      error.target = '_blank';
      error.rel = 'noopener';
      $('.contents').append(error);
    }
    function play(at, fromChapter){
      showControls();
      if (Number.isFinite(at)) movie.currentTime = at;
      movie.play().catch(e => {
        if (e.name === 'NotSupportedError') handleError();
        if (e.name === 'NotAllowedError') {
          // Browsers in low-power mode can require an additional tap.
          if (movie.currentTime < 0.05) { start.hidden = false; bar.hidden = true; }
          sync();
        }
      });
      if (fromChapter) {
        const bounds = movie.getBoundingClientRect();
        if (bounds.top < 0 || bounds.bottom > innerHeight) movie.scrollIntoView({block:'center'});
      } else toggle.focus({preventScroll:true});
      mark();
    }
    const initial = Number(question.get('t'));
    if (initial > 0 && initial < 87) {
      showControls();
      movie.preload = 'metadata';
      movie.currentTime = initial;
      mark();
    }
    start.addEventListener('click', () => play(0,false));
    movie.addEventListener('error',handleError);
    movie.addEventListener('play',showControls);
    movie.addEventListener('ended', () => {
      sync();
      mark();
    });
    chapters.forEach(item => item.addEventListener('click',() => play(Number(item.dataset.time),true)));
    movie.addEventListener('timeupdate',mark);
    movie.addEventListener('seeked',mark);
    mark();
    // A click on the README play button leads here. A normal visit stays paused.
    if (question.get('play') === '1' && location.hash === '#film') {
      movie.muted = true;
      play(undefined,true);
    }
  }
  let station = question.get('station') || 'puer';
  const stations = Array.from(document.querySelectorAll('button[data-site]'));
  if (!stations.some(s => s.dataset.site === station)) station = 'puer';
  const slider = $('#clock');
  const freq = $('#freq');
  link.addEventListener('click',() => {
    const dest = new URL(link.href);
    if (movie && movie.currentTime > 0 && !movie.ended) dest.searchParams.set('t', movie.currentTime.toFixed(2));
    if (movie && !movie.paused && !movie.ended) dest.searchParams.set('play','1');
    if (slider && slider.value !== '21') dest.searchParams.set('hourstep',slider.value);
    if (freq && freq.value !== '206') dest.searchParams.set('freq',freq.value);
    if (station !== 'puer') dest.searchParams.set('station',station);
    dest.hash = movie && !movie.paused && !movie.ended ? 'film' : location.hash;
    link.href = dest.href;
  });
  if (!slider || typeof forwardProfiles === 'undefined') return;
  const day = $('#sun');
  const x = 51, y = 34, w = 357, h = 178;
  const fmt = n => Number(n).toFixed(2);
  const axis = (min,max,ticks,yMax,subdivisions,yl,xl) => {
    let grid = '';
    for (let j=0;j<=subdivisions;j++){
      const py = y+h-h*j/subdivisions;
      grid += '<path d="M'+x+' '+py+'h'+w+'" stroke="#294559"/><text x="'+(x-9)+'" y="'+(py+4.4)+'" text-anchor="end">'+ Math.round(j*yMax/subdivisions)+'</text>';
    }
    for (const t of ticks) {
      const px = x+w*(t-min)/(max-min);
      grid += '<path d="M'+px+' '+y+'v'+h+'" stroke="#294559"/><text x="'+px+'" y="'+(y+h+20)+'" text-anchor="middle">'+t+'</text>';
    }
    return '<g fill="#c3d9e2" font-size="13">'+grid+
      '<path d="M'+x+' '+y+'v'+h+'h'+w+'" fill="none" stroke="#7b9aaa"/>'+
      '<text x="'+x+'" y="20">'+yl+'</text><text x="'+(x+w/2)+'" y="256" text-anchor="middle">'+xl+'</text></g>';
  };
  const g1 = axis(0,3,[0,.5,1,1.5,2,2.5,3],600,4,say('Altitude (km)','高度（km）'),say('Electron density (10¹²/m³)','电子密度（10¹²/m³）'));
  const g2 = axis(2,16,[2,4,6,8,10,12,14,16],900,6,say('Virtual height (km)','虚高（km）'),say('Frequency (MHz)','频率（MHz）'));
  const mark = (cx,cy,color,tx,ty,label) =>
    '<path d="M'+x+' '+cy+'H'+cx+'V'+(y+h)+'" fill="none" stroke="'+color+'" stroke-opacity=".58" stroke-dasharray="4 4"/>'+
    '<circle cx="'+cx+'" cy="'+cy+'" r="7" fill="'+color+'" opacity=".19"/><circle cx="'+cx+'" cy="'+cy+'" r="3.7" stroke="#f8f5dd" stroke-width="1.1" fill="'+color+'"/>'+
    '<text x="'+tx+'" y="'+ty+'" text-anchor="'+(tx < cx ? 'end':'start')+'" font-size="13.3" font-weight="600" fill="'+color+'" stroke="#071e32" stroke-width="4" paint-order="stroke">'+label+'</text>';
  function draw(){
    const i=+slider.value;
    const [ne,delay,heights,peakH,peakN] = forwardProfiles[station][i];
    const stamp = String(Math.floor(i/2)).padStart(2,'0') + (i%2 ? ':30':':00');
    $('#readout').value=stamp;
    slider.setAttribute('aria-valuetext',stamp+' UTC+8');
    const teal='#70eddc',gold='#ffcb86';
    const pos=Number(freq.value);
    const f=2+.04*pos;
    const maxH=peakH+' km';
    $('#selected-frequency').value=fmt(f);
    freq.setAttribute('aria-valuetext',fmt(f)+' MHz');
    $('#peak').innerHTML = say('Peak at ','峰值高度 ')+ '<b>'+maxH+'</b> &nbsp; · &nbsp; '+ say('Peak density ','峰值密度 ') +'<b>'+fmt(peakN/10000)+'</b> × 10¹²/m³';
    const left = ne.map((n,j)=>(j===0?'M':'L')+fmt(x+w*n/30000)+' '+fmt(y+h-(70+j*2)*h/600)).join('');
    const px=x+w*peakN/30000, py=y+h-h*peakH/600;
    const outline='<path d="'+left+'" stroke="'+gold+'" stroke-width="2.8" fill="none"/>';
    $('#density').innerHTML = g1 + '<path d="'+left+'H'+x+'V'+(y+h-h*70/600)+'Z" fill="'+gold+'" opacity=".08"/>'+outline+mark(px,py,gold,px+(px>x+w-87?-12:12),py-12,maxH);
    const right = delay.map((v,j)=>(j===0||Math.abs(heights[j]-heights[j-1])>160?'M':'L')+fmt(x+w*.04*j/14)+' '+fmt(y+h-h*v/9000)).join('');
    const tinyDots='<path d="'+delay.map((v,j)=>'M'+fmt(x+w*.04*j/14)+' '+fmt(y+h-h*v/9000)+'h0.04').join('')+'" stroke="'+teal+'" stroke-width="2.7" stroke-linecap="round" fill="none"/>';
    const ix=x+w*.04*pos/14;
    let rightMark='';
    const returned = $('#return-info');
    if (pos < delay.length) {
      const iy=y+h-h*delay[pos]/9000;
      const vx = x+w*(f/8.9786628)**2/3;
      const vy = y+h-h*heights[pos]/6000;
      const vh=(delay[pos]/10).toFixed(1)+' km';
      const real=(heights[pos]/10).toFixed(1)+' km';
      const peakNear= Math.abs(px-vx)<80 && Math.abs(py-vy)<50;
      const realty = vy + (peakNear || vy>py+8 ? 20 : -12);
      $('#density').insertAdjacentHTML('beforeend',mark(vx,vy,teal,vx+(vx>x+w-90?-11:11),Math.min(y+h-5,realty),real));
      rightMark = mark(ix,iy,teal,ix+(ix>x+94?-12:12),Math.max(y+12,iy-16),vh);
      returned.innerHTML = say('Reflection height','反射高度')+' <b>'+real+'</b><span>→</span>'+say('Virtual height','回波虚高')+' <b>'+vh+'</b>';
    } else {
      const tx = ix>x+w-155 ? ix-13 : ix+13;
      rightMark = '<path d="M'+ix+' '+y+'v'+h+'" stroke="#73d7cd" stroke-dasharray="3 4"/><text x="'+tx+'" y="'+(y+26)+'" text-anchor="'+(tx<ix?'end':'start')+'" font-size="13.5" fill="'+teal+'">'+say('No return','无回波')+'</text>';
      returned.textContent = say('No echo returns at this frequency. Try a lower frequency.','这个频率下没有回波。试试调低探测频率。');
    }
    $('#ionogram').innerHTML=g2+'<path d="'+right+'" fill="none" stroke="'+teal+'" stroke-width="2.3" stroke-linejoin="round"/><g fill="'+teal+'">'+tinyDots+'</g>'+rightMark;
    stations.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.site===station)));
  }
  let timer = null;
  function stop(){
    if(timer!==null)clearInterval(timer);
    timer=null;
    day.classList.remove('running');
    day.setAttribute('aria-label',say('Animate one day','播放一天的变化'));
  }
  day.addEventListener('click',()=>{
    if (timer!==null){stop();return;}
    day.classList.add('running');
    day.setAttribute('aria-label',say('Pause the animation','暂停变化'));
    let left=48;
    timer=setInterval(()=>{
      slider.value=(+slider.value+1)%48;
      draw();
      if(--left<=0)stop();
    },440);
  });
  stations.forEach(b=>b.addEventListener('click',()=>{station=b.dataset.site;draw();}));
  slider.addEventListener('input',()=>{stop();draw();});
  freq.addEventListener('input',draw);
  const fParam=Number(question.get('freq'));
  if (question.has('freq') && Number.isInteger(fParam) && fParam>=0 && fParam<=350) freq.value=fParam;
  function chooseFrequency(e){
    const chart=$('#ionogram');
    const pt=chart.createSVGPoint();
    pt.x=e.clientX;pt.y=e.clientY;
    const local=pt.matrixTransform(chart.getScreenCTM().inverse());
    freq.value = Math.max(0,Math.min(350, Math.round((local.x-x)/w*350)));
    draw();
  }
  const echoChart = $('#ionogram');
  echoChart.addEventListener('pointerdown',e=>{
    echoChart.setPointerCapture(e.pointerId);
    chooseFrequency(e);
  });
  echoChart.addEventListener('pointermove',e=>{if(echoChart.hasPointerCapture(e.pointerId))chooseFrequency(e);});
  echoChart.addEventListener('pointerup',e=>{if(echoChart.hasPointerCapture(e.pointerId))echoChart.releasePointerCapture(e.pointerId);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  if (question.has('hourstep') && /^([0-9]|[1-3][0-9]|4[0-7])$/.test(question.get('hourstep'))) slider.value=question.get('hourstep');
  draw();
  $('#forward').hidden=false;
})();
