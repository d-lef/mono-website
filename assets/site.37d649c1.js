/* mono website: first-screen background, the demo, download by OS, blog filter, language switch. */
(function(){
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ═════ first screen: a calm waveform of two voices taking turns, flowing right to left like a recording.
     Scrolling adds a little energy and speeds the flow; on desktop it also leans towards the mouse.
     On phones it sits full width behind the wordmark at low contrast, as a horizon. ═════ */
  var hero=document.querySelector('.hero[data-fx]');
  if(hero){(function(){
    var cv=hero.querySelector('canvas'),ctx=cv.getContext('2d'),wm=hero.querySelector('.wm');
    var W=0,H=0,dpr=1,narrow=false,step=7,bw=3,n=0,cy=0,maxH=0;
    var fc=0,mx=-9999,my=-9999,tx=-9999,ty=-9999,energy=0,lastY=window.scrollY,raf=0,inView=false,last=0,acc=0,rgb='120,120,120',alpha=.3;
    var buf=[],shade=[];
    /* a tiny speech generator: syllables in phrases, phrases in turns, two voices */
    var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
    var voice=0,phrasesLeft=2,sylLeft=0,segT=0,segLen=0,segAmp=0,mode='pause',level=0;
    function nextSeg(){
      if(mode==='syl'){mode='gap';segLen=40+rnd()*90;segAmp=0;return}
      if(sylLeft>0){mode='syl';sylLeft--;segLen=110+rnd()*200;segAmp=(voice?.45:.62)+rnd()*(voice?.35:.38);return}
      if(--phrasesLeft<=0){voice=1-voice;phrasesLeft=1+Math.floor(rnd()*3)}
      mode='pause';segLen=(phrasesLeft?260:520)+rnd()*500;segAmp=0;sylLeft=3+Math.floor(rnd()*6);
    }
    function sample(ms){
      segT+=ms;while(segT>=segLen){segT-=segLen;nextSeg()}
      var target=mode==='syl'?segAmp*Math.sin(Math.PI*Math.min(1,segT/segLen)):0;
      level+=(target-level)*.45;
      return {a:.06+level*(.82+rnd()*.18),v:voice};
    }
    function readColor(){var v=getComputedStyle(hero).getPropertyValue('--fx').split(',');rgb=v.slice(0,3).join(',');alpha=parseFloat(v[3])}
    function size(){
      var r=hero.getBoundingClientRect();if(!r.width)return;
      dpr=Math.min(window.devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
      narrow=W<600;step=narrow?5:7;bw=narrow?2:3;n=Math.ceil(W/step)+2;
      if(narrow){var w=wm.getBoundingClientRect();cy=w.top-r.top+w.height*.62;maxH=Math.min(70,H*.09)}else{cy=H/2;maxH=Math.min(150,H*.18)}
      while(buf.length<n){var s0=sample(60);buf.unshift(s0.a);shade.unshift(s0.v)}
      if(buf.length>n){buf=buf.slice(-n);shade=shade.slice(-n)}
    }
    if(window.matchMedia('(pointer: fine)').matches){
      hero.addEventListener('pointermove',function(e){var r=hero.getBoundingClientRect();tx=e.clientX-r.left;ty=e.clientY-r.top;if(mx<-999){mx=tx;my=ty}});
      hero.addEventListener('pointerleave',function(){tx=-9999;ty=-9999});
    }
    window.addEventListener('scroll',function(){var y=window.scrollY;energy=Math.min(.8,energy+Math.abs(y-lastY)/900);lastY=y},{passive:true});
    function fade(x){var inner=Math.min(340,W*.24),outer=inner+220,dx=Math.abs(x-W/2);if(dx<inner)return 0;if(dx<outer){var t=(dx-inner)/(outer-inner);return t*t}return 1}
    function draw(){
      ctx.clearRect(0,0,W,H);
      /* the bar field slides left by a sub-pixel offset each frame; a bar is recycled when it has moved one full step */
      var off=acc/70*step,lift=energy*.25;
      for(var i=0;i<n;i++){
        var x=i*step-off,f;if(x<-bw)continue;
        /* phone: low contrast everywhere (about a tenth of the ink), softened at the edges; desktop: clear behind the wordmark */
        if(narrow){var e=Math.max(0,Math.min(1,Math.min(x,W-x)/40));f=.34*e;if(f<.005)continue}else{f=fade(x);if(f<.01)continue}
        var amp=buf[i]+lift;
        if(mx>-999){var d=Math.hypot(x-mx,cy-my);if(d<300)amp+=(1-d/300)*.25}
        var h=Math.max(1.5,Math.min(1,amp)*maxH);
        ctx.fillStyle='rgba('+rgb+','+(alpha*f*(shade[i]?.8:1)).toFixed(3)+')';
        ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,cy-h,bw,h*2,1);else ctx.rect(x,cy-h,bw,h*2);ctx.fill();
      }
    }
    function frame(now){
      raf=0;if(!inView)return;
      var dt=last?Math.min(64,now-last):16;last=now;
      mx+=(tx-mx)*.12;my+=(ty-my)*.12;if(tx<-999){mx=-9999;my=-9999}
      /* one bar per 70 ms of "sound"; scrolling makes it flow faster */
      acc+=dt*(1+energy*2.5);
      while(acc>=70){acc-=70;var s1=sample(70);buf.push(s1.a);shade.push(s1.v);buf.shift();shade.shift()}
      energy*=Math.pow(.96,dt/16.7);
      if(++fc===30)console.log('mono wave ok');
      draw();raf=requestAnimationFrame(frame);
    }
    function kick(){size();readColor();draw();if(!reduce&&!raf&&inView){last=0;raf=requestAnimationFrame(frame)}}
    new IntersectionObserver(function(es){inView=es[0].isIntersecting;kick()}).observe(hero);
    window.addEventListener('resize',kick);
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){readColor();draw()});
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(kick);
    kick();
  })()}

  /* ═════ the demo: one timeline, driven by time, so clicks can never stack animations ═════ */
  var root=document.querySelector('[data-demo]');
  if(root){(function(){
    var demo=root.querySelector('.demo'),screen=demo.querySelector('.screen'),slot=root.querySelector('.dslot');
    var cfg=JSON.parse(root.querySelector('script[type="application/json"]').textContent);
    var stepBtns=[].slice.call(root.querySelectorAll('.steps button')),srcBtns=[].slice.call(root.querySelectorAll('.srcs button'));
    var capA=root.querySelector('.caps .a'),capB=root.querySelector('.caps .b'),capFlip=false;
    var noteEl=demo.querySelector('.js-note');
    var tEls=[].slice.call(demo.querySelectorAll('.js-t'));
    /* step → scenes, in ms */
    var STEPS=[
      [{c:'on-call',d:1500},{c:'on-call pill-any pill-found',d:2400}],
      [{c:'on-call pill-any pill-rec',d:3200}],
      [{c:'on-call pill-any pill-rec pill-notes',d:3800,type:1}],
      [{c:'pill-any pill-saved',d:2000},{c:'pill-any pill-ready',d:1400},{c:'on-app',d:5600}],
      [{c:'on-app ask',d:6200}]
    ];
    var scenes=[],stepStart=[],stepEnd=[],T=0;
    STEPS.forEach(function(st,i){stepStart[i]=T;st.forEach(function(s){s.step=i;s.t0=T;T+=s.d;scenes.push(s)});stepEnd[i]=T});
    var recStart=stepStart[1];
    var t=0,src='video',cur=-1,curStep=-1,visible=false,raf=0,last=0;

    function fmt(s){var m=Math.floor(s/60),x=s%60;return (m<10?'0':'')+m+':'+(x<10?'0':'')+x}
    function sceneAt(time){for(var i=scenes.length-1;i>=0;i--)if(time>=scenes[i].t0)return i;return 0}
    function caption(text){
      var on=capFlip?capA:capB,off=capFlip?capB:capA;
      on.textContent=text;on.style.opacity='1';on.removeAttribute('aria-hidden');off.style.opacity='0';off.setAttribute('aria-hidden','true');capFlip=!capFlip;
    }
    function setSrc(s){
      src=s;demo.dataset.src=s;var D=cfg.src[s];
      demo.querySelectorAll('.js-title').forEach(function(e){e.textContent=D.title});
      demo.querySelector('.js-saved').textContent=D.saved;
      demo.querySelector('.js-found').textContent=D.found;
      demo.querySelectorAll('.js-app').forEach(function(e){e.textContent=D.app});
      srcBtns.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.src===s?'true':'false')});
      cur=-1;
    }
    function render(){
      var i=sceneAt(t),S=scenes[i],within=t-S.t0;
      if(i!==cur){
        demo.className='demo'+(demo.classList.contains('narrow')?' narrow':'')+' '+S.c;
        cur=i;
      }
      if(S.step!==curStep){curStep=S.step;caption(cfg.captions[curStep])}
      /* the note types itself, character by character, from the clock */
      var D=cfg.src[src],note=D.note;
      if(S.type){noteEl.textContent=note.slice(0,Math.max(0,Math.floor((within-300)/60)))}
      else if(S.step<2){noteEl.textContent=''}
      /* the call clock */
      var secs=D.t+Math.max(0,Math.floor((Math.min(t,stepStart[3])-recStart)/1000));
      var txt=fmt(secs);tEls.forEach(function(e){if(e.textContent!==txt)e.textContent=txt});
      /* the step bar reflects the state */
      stepBtns.forEach(function(b,k){
        var fill=k<S.step?1:k>S.step?0:Math.min(1,(t-stepStart[k])/(stepEnd[k]-stepStart[k]));
        b.firstChild.firstChild.style.transform='scaleX('+fill.toFixed(4)+')';
        if(k===S.step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
      });
    }
    function loop(now){
      raf=0;if(!visible||reduce)return;
      var dt=last?Math.min(100,now-last):16;last=now;t+=dt;
      if(t>=T){t=0;setSrc(src==='video'?'msg':'video')}
      render();raf=requestAnimationFrame(loop);
    }
    function play(){if(!raf&&visible&&!reduce){last=0;raf=requestAnimationFrame(loop)}}
    function jumpTo(step){
      /* one timeline: moving to a step only moves the time; nothing else is started */
      t=reduce?stepEnd[step]-1:stepStart[step];
      render();play();
    }
    stepBtns.forEach(function(b,k){b.addEventListener('click',function(){jumpTo(k)})});
    srcBtns.forEach(function(b){b.addEventListener('click',function(){if(b.dataset.src!==src)setSrc(b.dataset.src);jumpTo(0)})});

    function fit(){
      var w=slot.clientWidth;if(!w)return;
      var narrow=w<600,dw=narrow?420:1040,dh=narrow?540:620,k=Math.min(w/dw,narrow?1.15:1.5);
      /* every screen size: the whole band (switch, screen, steps, caption) fits the smallest visible height (100svh) */
      var rest=band.querySelector('.in').offsetHeight-demo.offsetHeight,svh=svhProbe.offsetHeight||window.innerHeight;
      k=Math.max(narrow?.55:.4,Math.min(k,(svh-rest-2)/dh));
      demo.classList.toggle('narrow',narrow);
      screen.style.setProperty('--k',k);screen.style.left=((w-dw*k)/2)+'px';
      demo.style.height=(dh*k)+'px';
    }
    var band=demo.closest('.night'),svhProbe=document.createElement('div');
    svhProbe.style.cssText='position:fixed;top:0;left:-9px;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none';document.body.appendChild(svhProbe);
    new ResizeObserver(fit).observe(slot);window.addEventListener('resize',fit);fit();fit();
    setSrc('video');
    if(reduce){t=stepEnd[3]-1}
    render();
    new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible)play()},{threshold:.2}).observe(slot);
  })()}

  /* ═════ features: a selector on wide screens (auto-advances until clicked), an accordion on phones ═════ */
  var feat=document.querySelector('[data-feat]');
  if(feat){(function(){
    var items=[].slice.call(feat.querySelectorAll('.flist > li')),cur=0,timer=0,held=false,seen=false;
    function accordion(){return getComputedStyle(items[0].querySelector('.fp')).position==='static'}
    function show(k,open){
      items.forEach(function(li,i){var on=i===k&&open!==false;li.classList.toggle('on',on);li.querySelector('.ft').setAttribute('aria-expanded',on?'true':'false')});
      cur=k;
    }
    function tick(){if(held||!seen||reduce||accordion())return;show((cur+1)%items.length)}
    function arm(){clearInterval(timer);timer=setInterval(tick,6000)}
    items.forEach(function(li,i){li.querySelector('.ft').addEventListener('click',function(){
      held=true;clearInterval(timer);
      if(accordion())show(i,!li.classList.contains('on'));else show(i);
    })});
    new IntersectionObserver(function(es){seen=es[0].isIntersecting;if(seen&&!held)arm();else clearInterval(timer)},{threshold:.35}).observe(feat);
  })()}

  /* ═════ feature visuals: each moves by itself while its feature is open, until the visitor touches it ═════ */
  document.querySelectorAll('.fv').forEach(function(fv){
    var li=fv.closest('li'),held=false,btns=[].slice.call(fv.querySelectorAll('.vt button'));
    function open(){return !reduce&&li.classList.contains('on')}
    function set(v){fv.dataset.v=v;btns.forEach(function(b,i){b.setAttribute('aria-pressed',i==v?'true':'false')})}
    btns.forEach(function(b,i){b.addEventListener('click',function(){held=true;set(i);if(fv.onpick)fv.onpick(i)})});

    if(fv.classList.contains('v-any-app')){
      var apps=[].slice.call(fv.querySelectorAll('.ap')),card=fv.querySelector('.card b'),tpl=card.textContent.replace(apps[0].textContent,'{app}'),k=0;
      function pickApp(j){k=j;apps.forEach(function(a,i){a.classList.toggle('on',i===k);a.setAttribute('aria-pressed',i===k?'true':'false')});
        var last=k===apps.length-1;fv.classList.toggle('skipping',last);if(!last)card.textContent=tpl.replace('{app}',apps[k].textContent)}
      apps.forEach(function(a,i){a.addEventListener('click',function(){held=true;pickApp(i)})});
      pickApp(0);
      setInterval(function(){if(!open()||held)return;pickApp((k+1)%apps.length)},1600);
      return;
    }
    if(fv.classList.contains('v-audio-switch')){
      var bars=fv.querySelector('.bars'),dev=fv.querySelector('.js-dev'),clk=fv.querySelector('.js-c'),cur=0,n=0,sec=18*60+40,t=0,MAX=60;
      var lastMk=null,lastN=-99;function mark(i){if(lastMk&&lastMk.parentNode&&n-lastN<8)lastMk.remove();lastN=n;var m=document.createElement('span');lastMk=m;m.className='mk'+(n>MAX*0.7?' r':'');m.style.left=(n/MAX*100)+'%';m.innerHTML='<span></span>';m.firstChild.textContent=btns[i].textContent;bars.appendChild(m)}
      fv.onpick=function(i){if(i===cur)return;cur=i;dev.textContent=btns[i].textContent;mark(i)};
      setInterval(function(){
        if(!open())return;
        if(n>=MAX){bars.innerHTML='';n=0;lastMk=null;lastN=-99}
        var b=document.createElement('i');b.className='d'+cur;b.style.setProperty('--h',(22+Math.abs(Math.sin(n*1.7)*0.6+Math.sin(n*0.43)*0.4)*70)+'%');bars.appendChild(b);n++;
        if(++t%4===0){sec++;clk.textContent=Math.floor(sec/60)+':'+('0'+sec%60).slice(-2)}
        if(!held&&n%20===0){var nx=(cur+1)%btns.length;set(nx);fv.onpick(nx)}
      },250);
      return;
    }
    if(fv.classList.contains('v-ai')){
      var dds=[].slice.call(fv.querySelectorAll('.dd')),note=fv.querySelector('.js-note'),plan=[[0,0,0],[1,1,1],[0,3,4]],p=0;
      function pick(dd,val){dd.dataset.v=val;[].forEach.call(dd.querySelectorAll('li[data-v]'),function(li){var on=li.dataset.v===String(val);li.setAttribute('aria-selected',on);if(on)dd.querySelector('.ddv').textContent=li.textContent})}
      function upd(){var used=[];dds.forEach(function(d){if(d.dataset.v!=='0'){var o=d.querySelector('.ddv').textContent.split(' · ')[0];if(used.indexOf(o)<0)used.push(o)}});
        note.textContent=used.length?note.dataset.online.replace('{list}',used.join(', ')):note.dataset.local}
      function shut(dd){var m=dd.querySelector('.ddm'),b=dd.querySelector('.ddb');if(m.hidden)return;m.hidden=true;b.setAttribute('aria-expanded','false')}
      function items(dd){return [].slice.call(dd.querySelectorAll('li[data-v]'))}
      function mark(dd,i){var it=items(dd);it.forEach(function(li,k){li.classList.toggle('act',k===i)});dd._a=i}
      dds.forEach(function(dd){
        var b=dd.querySelector('.ddb'),m=dd.querySelector('.ddm');
        function show(){dds.forEach(function(o){if(o!==dd)shut(o)});held=true;m.hidden=false;b.setAttribute('aria-expanded','true');var box=fv.getBoundingClientRect(),r=b.getBoundingClientRect();dd.classList.toggle('up',box.bottom-r.bottom<m.offsetHeight+10&&r.top-box.top>box.bottom-r.bottom);mark(dd,items(dd).findIndex(function(li){return li.dataset.v===dd.dataset.v}))}
        b.addEventListener('click',function(){m.hidden?show():shut(dd)});
        m.addEventListener('click',function(e){var li=e.target.closest('li[data-v]');if(!li)return;pick(dd,li.dataset.v);upd();shut(dd);b.focus()});
        dd.addEventListener('keydown',function(e){var it=items(dd);
          if(m.hidden){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();show()}return}
          if(e.key==='Escape'){e.preventDefault();shut(dd);b.focus()}
          else if(e.key==='ArrowDown'){e.preventDefault();mark(dd,Math.min(it.length-1,(dd._a||0)+1))}
          else if(e.key==='ArrowUp'){e.preventDefault();mark(dd,Math.max(0,(dd._a||0)-1))}
          else if(e.key==='Enter'||e.key===' '){e.preventDefault();var li=it[dd._a||0];pick(dd,li.dataset.v);upd();shut(dd);b.focus()}
          else if(e.key==='Tab')shut(dd)});
      });
      document.addEventListener('click',function(e){dds.forEach(function(dd){if(!dd.contains(e.target))shut(dd)})});
      setInterval(function(){if(held||!open())return;p=(p+1)%plan.length;dds.forEach(function(d,i){pick(d,plan[p][i])});upd()},3200);
      return;
    }
    if(btns.length)setInterval(function(){if(held||!open())return;set((+fv.dataset.v+1)%btns.length)},3200);
  });

  /* ═════ Windows download: say what Windows will show, while the download starts ═════ */
  var wd=document.getElementById('windlg');
  if(wd&&wd.showModal)document.querySelectorAll('a[href$=".exe"]').forEach(function(a){a.addEventListener('click',function(){if(!/\.exe$/.test(a.href))return;setTimeout(function(){try{wd.showModal()}catch(e){}},400)})});

  /* ═════ download: guess the visitor's computer ═════ */
  var ua=navigator.userAgent||'',mobile=document.documentElement.classList.contains('touchonly');
  if(mobile)document.querySelectorAll('[data-os-label]').forEach(function(a){if(a.dataset.mob)a.textContent=a.dataset.mob});
  var os=mobile?'':(/Macintosh|Mac OS X/.test(ua)?'mac':(/Windows/.test(ua)?'win':''));
  document.querySelectorAll('[data-os-label]').forEach(function(a){if(os&&a.dataset[os])a.textContent=a.dataset[os]});
  if(os==='mac')document.querySelectorAll('[data-dlmain]').forEach(function(m){m.textContent=m.dataset.mac;m.href=m.dataset.macHref});
  if(os==='mac'){document.querySelectorAll('.dlrow').forEach(function(r){var b=r.children;if(b.length<2)return;b[0].classList.replace('primary','quiet');b[1].classList.replace('quiet','primary');r.insertBefore(b[1],b[0])})}

  /* ═════ forms: the send button stays off until every field is filled in (no browser bubbles) ═════ */
  function gate(f){var b=f.querySelector('button[type=submit],button:not([type])');function u(){if(!f._busy)b.disabled=!f.checkValidity()}
    f.addEventListener('input',u);f.addEventListener('change',u);u();return u}
  document.querySelectorAll('[data-sendlink],[data-stuform]').forEach(function(f){f._gate=gate(f)});

  /* ═════ phones: email me the link (never blocks: any failure still shows the sent state) ═════ */
  document.querySelectorAll('[data-sendlink]').forEach(function(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();if(!f.checkValidity())return;
      var q=new URLSearchParams(location.search),d={email:f.email.value.trim(),name:f.elements['name'].value.trim(),source:'phone_link',page:location.pathname,
        lang:document.documentElement.lang||'',visitor_id:window.maVid||'',screen_width:screen.width||0,referrer:'',session_id:''};
      /* for the CRM: where they came from (the landing referrer the counter kept, else this page's) and the counter's session */
      try{var SS=sessionStorage,rf=SS.getItem('_ma_ref');d.referrer=rf!==null?rf:(/^https?:\/\/(www\.)?[^/]*mono-ai\.uk/.test(document.referrer)?'':document.referrer);d.session_id=SS.getItem('_ma_sid')||''}catch(x){d.referrer=document.referrer||''}
      var mu=window.maUtm||{};Object.keys(mu).forEach(function(k){if(mu[k])d[k]=mu[k]});
      q.forEach(function(v,k){if(/^utm_/.test(k))d[k]=v});
      var btn=f.querySelector('button'),done=false;btn.disabled=true;
      function ok(){if(done)return;done=true;f.hidden=true;var s=f.parentNode.querySelector('.sent');s.hidden=false}
      track('send_link_submit',null,'email_captured',{label:'phone_link'});
      setTimeout(ok,4000);
      try{fetch(f.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d),keepalive:true}).then(function(r){if(!r.ok)console.warn('send-desktop-link:',r.status);ok()},function(err){console.warn('send-desktop-link:',err);ok()})}catch(err){console.warn('send-desktop-link:',err);ok()}
    });
  });

  /* ═════ student discount: same request and states as the live site (POST name, school, email, session_id; success only on {ok:true}) ═════ */
  var stu=document.getElementById('student');
  if(stu&&stu.showModal){
    var sf=stu.querySelector('[data-stuform]'),ss=sf.querySelector('.stustatus'),sb=sf.querySelector('button[type=submit]');
    document.querySelectorAll('[data-student]').forEach(function(b){b.addEventListener('click',function(){ss.textContent='';sf._busy=false;sf._gate();stu.showModal()})});
    stu.querySelector('[data-stuclose]').addEventListener('click',function(){stu.close()});
    stu.addEventListener('click',function(e){if(e.target===stu)stu.close()});
    sf.addEventListener('submit',function(e){
      e.preventDefault();if(!sf.checkValidity())return;
      var d={name:sf.elements['name'].value.trim(),school:sf.school.value.trim(),email:sf.email.value.trim(),session_id:''};
      d.session_id=window.maVid||'';
      sf._busy=true;sb.disabled=true;ss.textContent=sf.dataset.sending;track('student_discount_submit');
      fetch('https://t.mono-ai.uk/api/send-student-discount',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)})
        .then(function(r){return r.json()})
        .then(function(data){
          if(data&&data.ok){track('student_discount_sent',null,'student_email_captured',{label:'student'});ss.textContent=sf.dataset.sent;sf.reset();sf._busy=false;sf._gate();setTimeout(function(){stu.close()},3000)}
          else{ss.textContent=sf.dataset.error;sf._busy=false;sf._gate()}
        })
        .catch(function(){ss.textContent=sf.dataset.error;sf._busy=false;sf._gate()});
    });
  }

  /* ═════ in-page jumps: the target section's top edge lands exactly at the top of the visible area ═════ */
  document.addEventListener('click',function(e){
    var a=e.target.closest('a[href*="#"]');if(!a||a.pathname!==location.pathname||!a.hash)return;
    var t=document.getElementById(a.hash.slice(1));if(!t)return;
    e.preventDefault();t.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    history.replaceState(null,'',a.hash);
  });

  /* ═════ blog: category filter ═════ */
  var bc=document.getElementById('bcat');
  if(bc)bc.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    bc.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
    document.querySelectorAll('[data-cat]').forEach(function(c){c.style.display=(!b.dataset.c||c.dataset.cat===b.dataset.c)?'':'none'});
  });

  /* ═════ language switch: remember the choice; close the list on outside click ═════ */
  document.querySelectorAll('.langpick a').forEach(function(a){a.addEventListener('click',function(){try{localStorage.setItem('mono-lang',a.dataset.lang)}catch(e){}if(a.dataset.lang!==document.documentElement.lang)track('language_switch',{from:document.documentElement.lang,to:a.dataset.lang})})});
  document.addEventListener('click',function(e){document.querySelectorAll('.langpick[open]').forEach(function(d){if(!d.contains(e.target))d.removeAttribute('open')})});
  /* ═════ analytics: funnel events to our counter (window.ma, same names as the old site) and to PostHog ═════ */
  function track(ph,props,maName,maProps){
    try{var P=window.maPH||window.posthog;if(P&&P.capture)P.capture(ph,Object.assign({label:label},props||{}),{send_instantly:true})}catch(e){}
    try{if(maName&&typeof window.ma==='function')window.ma(maName,Object.assign({label:label},maProps||{}))}catch(e){}
  }
  var bare=location.pathname.replace(/^\/(de|es|fr|ru|zh)(?=\/|$)/,'')||'/';
  var label=bare==='/'?'homepage':(/^\/blog\//.test(bare)?'blog':bare.replace(/^\//,'').replace(/\.html$/,''));
  // downloads: any GitHub release link (home, thank-you page, blog)
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href*="mono-releases/releases"]');if(!a)return;
    var pf=/\.exe$/.test(a.href)?'windows':(/intel/.test(a.href)?'mac-intel':(/silicon|arm/.test(a.href)?'mac-silicon':'other'));
    track('download_click',{platform:pf},'download_click',{platform:pf});
  },true);
  // buy: count it, and carry both ids to Polar so the order joins the visit. A Polar checkout link keeps only
  // reference_id and utm_* (copied to the order's metadata); metadata[...] in the URL is dropped, which is why the
  // old site's metadata[visitor_id] never reached an order. So: reference_id = <our visitor id>.<PostHog distinct id>
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href*="buy.polar.sh"]');if(!a)return;
    track('buy_click',{value:50,currency:'usd'},'buy_click',{value:50});
    try{
      var u=new URL(a.href),vid='',ph='';
      vid=window.maVid||'';
      try{var P=window.maPH||window.posthog;ph=(P&&P.__loaded&&P.get_distinct_id())||'';if(!/^[A-Za-z0-9-]{8,64}$/.test(ph))ph=''}catch(x){}
      if(vid||ph)u.searchParams.set('reference_id',vid+'.'+ph);
      ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(function(k){var v=(window.maUtm||{})[k];if(v)u.searchParams.set(k,v)});
      a.href=u.toString();
    }catch(x){}
  },true);
  // pricing: the download-and-buy section seen (once a page)
  var dls=document.getElementById('download');
  if(dls&&'IntersectionObserver' in window){var io=new IntersectionObserver(function(es){if(es.some(function(x){return x.isIntersecting})){io.disconnect();track('pricing_view',null,'view_pricing')}},{threshold:.35});io.observe(dls)}

})();

// theme picker: auto (system) / light / dark, remembered; the head script applies it before first paint
(function(){var r=document.documentElement;function mark(){var cur=r.getAttribute('data-theme')||'auto';document.querySelectorAll('[data-theme-set]').forEach(function(b){if(b.dataset.themeSet===cur)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})}
document.querySelectorAll('[data-theme-set]').forEach(function(b){b.addEventListener('click',function(){var t=b.dataset.themeSet;if(t==='auto'){r.removeAttribute('data-theme');try{localStorage.removeItem('mono-theme')}catch(e){}}else{r.setAttribute('data-theme',t);try{localStorage.setItem('mono-theme',t)}catch(e){}}mark();var d=b.closest('details');if(d)d.open=false;try{if(window.posthog&&posthog.capture)(window.maPH||posthog).capture('theme_switch',{to:t})}catch(e){}})});mark()})();

// pulling past the end of the page shows the root colour: match the footer there, the page everywhere else
(function(){var f=document.querySelector('.foot'),r=document.documentElement;if(!f||!window.IntersectionObserver)return;
new IntersectionObserver(function(e){r.classList.toggle('at-end',e[e.length-1].isIntersecting)}).observe(f)})();
