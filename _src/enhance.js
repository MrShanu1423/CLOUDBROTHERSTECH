
// ===== ENHANCE LAYER =====
(function(){
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---------- reveal on scroll, staggered among siblings ----------
  if(!still && 'IntersectionObserver' in window){
    const targets = document.querySelectorAll('.page.active :is(.section-head,.cat-card,.work-card,.svc-card,.svc-inc-card,.svc-step,.team-card,.founder-quote-card,.tl-item,.proc-step,.pv-item,.cta-band,.smart-wrap,.quote-wrap,.rel-card,.stats-grid > div)');
    const io = new IntersectionObserver(entries=>{
      let n = 0;
      entries.forEach(en=>{
        if(!en.isIntersecting) return;
        const el = en.target;
        io.unobserve(el);
        el.style.setProperty('--fxd', Math.min(n++, 6) * 0.08 + 's');
        el.classList.replace('fx-wait', 'fx-in');
        el.addEventListener('animationend', function done(e){
          if(e.target !== el) return;
          el.classList.remove('fx-in');
          el.removeEventListener('animationend', done);
        });
      });
    }, {threshold:0, rootMargin:'0px 0px -5% 0px'});
    targets.forEach(el=>{ el.classList.add('fx-wait'); io.observe(el); });
  }

  // ---------- rotating service line ----------
  const word = document.querySelector('.rotator b');
  if(word && !still){
    const words = word.dataset.words.split('|');
    let w = 0, i = words[0].length, dir = -1;
    (function type(){
      i += dir;
      word.textContent = words[w].slice(0, i);
      let wait = dir > 0 ? 65 : 32;
      if(dir > 0 && i === words[w].length){ dir = -1; wait = 1700; }
      else if(dir < 0 && i === 0){ dir = 1; w = (w+1) % words.length; wait = 250; }
      setTimeout(type, wait);
    })();
  }

  // ---------- hero: network of connected nodes ----------
  const hero = document.querySelector('.page.active :is(.hero, main > section:first-child)');
  if(hero && !still){
    hero.style.isolation = 'isolate';
    const canvas = document.createElement('canvas');
    canvas.id = 'net-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    hero.prepend(canvas);
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, nodes = [], mouse = null, visible = true, raf = 0;
    function size(){
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(80, Math.round(W * H / 14000));
      nodes = Array.from({length:count}, ()=>({x:Math.random()*W, y:Math.random()*H, vx:(Math.random()-.5)*.35, vy:(Math.random()-.5)*.35}));
    }
    function draw(){
      raf = 0;
      if(!visible || document.hidden) return;
      ctx.clearRect(0, 0, W, H);
      const rgb = document.documentElement.getAttribute('data-theme') === 'dark' ? '61,168,255' : '19,104,232';
      nodes.forEach((a, k)=>{
        a.x += a.vx; a.y += a.vy;
        if(a.x < 0 || a.x > W) a.vx *= -1;
        if(a.y < 0 || a.y > H) a.vy *= -1;
        ctx.fillStyle = 'rgba(' + rgb + ',.45)';
        ctx.beginPath(); ctx.arc(a.x, a.y, 1.8, 0, 7); ctx.fill();
        for(let j = k+1; j < nodes.length; j++) link(a, nodes[j], 120, .2, rgb);
        if(mouse) link(a, mouse, 180, .45, rgb);
      });
      raf = requestAnimationFrame(draw);
    }
    function link(a, b, max, alpha, rgb){
      const d = Math.hypot(a.x-b.x, a.y-b.y);
      if(d > max) return;
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (alpha * (1 - d/max)).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    function run(){ if(!raf) raf = requestAnimationFrame(draw); }
    size(); run();
    addEventListener('resize', size);
    document.addEventListener('visibilitychange', run);
    new IntersectionObserver(es=>{ visible = es[0].isIntersecting; if(visible) run(); }).observe(hero);
    const img = hero.querySelector('.hero-visual-img');
    if(finePointer) hero.addEventListener('mousemove', e=>{
      const r = canvas.getBoundingClientRect();
      mouse = {x:e.clientX - r.left, y:e.clientY - r.top};
      if(img){
        img.style.setProperty('--px', ((mouse.x/W - .5) * -18).toFixed(1) + 'px');
        img.style.setProperty('--py', ((mouse.y/H - .5) * -14).toFixed(1) + 'px');
      }
    });
    hero.addEventListener('mouseleave', ()=>{ mouse = null; });
  }

  // ---------- cursor spotlight on project cards, magnetic buttons ----------
  if(finePointer && !still){
    document.querySelectorAll('.work-card').forEach(c=> c.addEventListener('mousemove', e=>{
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
    document.querySelectorAll('.hero-ctas > *, .center-row > *').forEach(b=>{
      b.addEventListener('mousemove', e=>{
        const r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width/2) * .18).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height/2) * .3).toFixed(1) + 'px';
      });
      b.addEventListener('mouseleave', ()=>{ b.style.translate = ''; });
    });
  }

  // ---------- project filters ----------
  document.querySelectorAll('.chips').forEach(bar=>{
    const grid = bar.nextElementSibling;
    bar.addEventListener('click', e=>{
      const chip = e.target.closest('.chip');
      if(!chip) return;
      bar.querySelectorAll('.chip').forEach(c=>{ c.classList.toggle('on', c === chip); c.setAttribute('aria-pressed', c === chip); });
      let n = 0;
      grid.querySelectorAll('.work-card').forEach(card=>{
        const show = chip.dataset.filter === 'all' || card.dataset.cat === chip.dataset.filter;
        card.hidden = !show;
        card.classList.remove('fx-wait', 'fx-in');
        if(show && !still){
          card.style.setProperty('--fxd', Math.min(n++, 8) * 0.05 + 's');
          void card.offsetWidth;
          card.classList.add('fx-in');
        }
      });
    });
  });

  // ---------- quote form -> same Google Sheet as CloudMitra ----------
  document.querySelectorAll('.quote-form').forEach(form=>{
    const note = form.querySelector('.form-note');
    const button = form.querySelector('button[type="submit"]');
    function say(text, cls){ note.textContent = text; note.className = 'form-note full ' + cls; }
    form.addEventListener('submit', async e=>{
      e.preventDefault();
      const f = form.elements;
      if(f.website.value) return;                       // bots fill the hidden field
      const name = f.name.value.trim();
      const phone = f.phone.value.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
      const okPhone = /^[6-9]\d{9}$/.test(phone);
      f.name.classList.toggle('bad', !name);
      f.phone.classList.toggle('bad', !okPhone);
      if(!name || !okPhone){
        say(!name ? 'Apna naam likhiye.' : 'Sahi 10-digit mobile number likhiye.', 'err');
        (!name ? f.name : f.phone).focus();
        return;
      }
      button.disabled = true;
      say('Bhej rahe hain…', '');
      try{
        // Apps Script sends no CORS headers: a resolved request is all we can see.
        await fetch(SHEET_WEBHOOK_URL, {
          method:'POST', mode:'no-cors', headers:{'Content-Type':'text/plain;charset=utf-8'},
          body: JSON.stringify({type:'customer', name, phone, city:f.city.value.trim(), service:f.service.value,
                                message:f.message.value.trim(), timestamp:new Date().toISOString()})
        });
        form.reset();
        say('Dhanyavaad! Request bhej di gayi hai, hamari team aapko call karegi.', 'ok');
      }catch(err){
        say('Request nahi ja payi. Internet check kijiye ya support@cloudbrotherstech.in par mail kijiye.', 'err');
      }
      button.disabled = false;
    });
  });
})();
