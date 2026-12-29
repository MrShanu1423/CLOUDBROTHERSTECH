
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

  // ---------- sending to the Google Sheet (quote form and CloudMitra) ----------
  // A lead is kept on the visitor's device until the sheet script answers "ok",
  // so a network blip cannot lose it. The script matches leads by phone number,
  // so sending the same one again updates its row instead of adding another.
  const OUTBOX = 'cbt-outbox', WEEK = 7 * 864e5, sending = new Set();
  const queued = () => { try{ return JSON.parse(localStorage.getItem(OUTBOX) || '[]'); }catch(e){ return []; } };
  const keep = list => { try{ localStorage.setItem(OUTBOX, JSON.stringify(list.slice(-10))); }catch(e){} };

  async function post(payload){
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
    try{
      // text/plain keeps this a "simple" request, which Apps Script answers with CORS headers
      const res = await fetch(SHEET_WEBHOOK_URL, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
                                                  body:JSON.stringify(payload), signal:stop.signal});
      return (await res.json()).status === 'ok';
    }catch(e){ return false; }
    finally{ clearTimeout(timer); }
  }

  async function deliver(item){
    if(sending.has(item.id)) return false;
    sending.add(item.id);
    let ok = false;
    for(const wait of [0, 1500, 4000]){
      if(wait) await new Promise(r => setTimeout(r, wait));
      if((ok = await post(item.payload))) break;
    }
    sending.delete(item.id);
    if(ok){
      keep(queued().filter(q => q.id !== item.id));
      dispatchEvent(new CustomEvent('cbt-sent', {detail:item.payload}));
    }
    return ok;
  }

  // resolves true only when the sheet has really taken it
  window.cbtSend = function(payload){
    if(payload.type === 'review') return post(payload);          // reviews are append-only: never repeat them
    const item = {id:Date.now() + '-' + Math.random().toString(36).slice(2), at:Date.now(), payload};
    keep(queued().filter(q => q.payload.phone !== payload.phone || sending.has(q.id)).concat(item));
    return deliver(item);
  };

  function flush(){
    const fresh = queued().filter(q => Date.now() - q.at < WEEK);
    keep(fresh);
    fresh.forEach(deliver);
  }
  addEventListener('online', flush);
  setTimeout(flush, 2500);

  // ---------- quote form ----------
  document.querySelectorAll('.quote-form').forEach(form=>{
    const note = form.querySelector('.form-note');
    const button = form.querySelector('button[type="submit"]');
    let waiting = null;                                          // phone number not delivered yet
    function say(text, cls){ note.textContent = text; note.className = 'form-note full ' + cls; }
    function done(){ waiting = null; form.reset(); say('Dhanyavaad! Request bhej di gayi hai, hamari team aapko call karegi.', 'ok'); }
    addEventListener('cbt-sent', e => { if(waiting && e.detail.phone === waiting) done(); });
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
      const ok = await window.cbtSend({type:'customer', name, phone, city:f.city.value.trim(), service:f.service.value,
                                       message:f.message.value.trim(), timestamp:new Date().toISOString()});
      button.disabled = false;
      if(ok) return done();
      waiting = phone;
      say('Abhi bhej nahi paye. Aapki request save kar li hai; internet theek hote hi, ya site dobara kholne par, apne aap chali jayegi. Jaldi ho to support@cloudbrotherstech.in par mail kijiye.', 'err');
    });
  });
})();

// ===== HIGH-MOTION LAYER =====
(function(){
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // illustrations only run while they are on screen
  const arts = document.querySelectorAll('.page.active .art');
  if('IntersectionObserver' in window){
    const watch = new IntersectionObserver(es=>es.forEach(en=>{
      const run = en.isIntersecting && !still;
      en.target.classList.toggle('paused', !run);
      if(en.target.pauseAnimations) run ? en.target.unpauseAnimations() : en.target.pauseAnimations();
    }));
    arts.forEach(a=>watch.observe(a));
  }
  if(still) return;

  // headline, word by word
  const h1 = document.querySelector('.page.active h1');
  if(h1){
    let n = 0;
    // a custom tag, not a span: headline span styles must not apply
    const word = t=>{ const s = document.createElement('cbt-w'); s.className = 'w'; s.style.setProperty('--n', n++); s.textContent = t; return s; };
    [...h1.childNodes].forEach(node=>{
      if(node.nodeType === 3){
        const bits = node.textContent.split(/(\s+)/).filter(Boolean).map(b=> /^\s+$/.test(b) ? document.createTextNode(b) : word(b));
        node.replaceWith(...bits);
      } else if(node.tagName !== 'BR'){
        node.classList.add('w'); node.style.setProperty('--n', n++);
      }
    });
  }

  // hero numbers count up
  document.querySelectorAll('.hero-note b').forEach(b=>{
    const m = b.textContent.match(/^(\d+)([+×].*)$/);
    if(!m) return;
    const end = +m[1], t0 = performance.now();
    (function step(t){
      const p = Math.min(1, Math.max(0, (t - t0) / 1600));
      b.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + m[2];
      if(p < 1) requestAnimationFrame(step);
    })(t0);
  });

  if(!fine) return;

  const glow = document.createElement('div');
  glow.id = 'cursor-glow'; glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);
  addEventListener('pointermove', e=>{ glow.style.translate = e.clientX + 'px ' + e.clientY + 'px'; glow.classList.add('on'); }, {passive:true});
  document.addEventListener('mouseleave', ()=> glow.classList.remove('on'));

  document.querySelectorAll('.work-card,.team-card,.rel-card').forEach(card=>{
    card.addEventListener('mousemove', e=>{
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.classList.add('tilting');
      card.style.transform = 'perspective(900px) rotateX(' + (-y * 7).toFixed(2) + 'deg) rotateY(' + (x * 7).toFixed(2) + 'deg)';
    });
    card.addEventListener('mouseleave', ()=>{ card.style.transform = ''; card.classList.remove('tilting'); });
  });
})();

// ===== IT maintenance: problem picker, and pause animations off screen =====
(function(){
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if('IntersectionObserver' in window){
    const io = new IntersectionObserver(list => list.forEach(e => e.target.classList.toggle('mx-live', e.isIntersecting)), {rootMargin:'80px'});
    document.querySelectorAll('.mx').forEach(el => { el.classList.add('mx-watch'); io.observe(el); });
  }
  document.querySelectorAll('.mx-picker').forEach(box => {
    const chips = [...box.querySelectorAll('.mx-chip')], panels = [...box.querySelectorAll('.mx-panel')];
    let current = 0, timer = 0, chosen = still;
    const show = i => {
      current = i;
      chips.forEach((c, n) => c.setAttribute('aria-pressed', n === i));
      panels.forEach((p, n) => p.classList.toggle('on', n === i));
    };
    box.classList.add('mx-on');
    show(0);
    chips.forEach((c, i) => c.addEventListener('click', () => { chosen = true; clearInterval(timer); show(i); }));
    // tour the problems until the visitor picks one, touches the panel or looks away
    if('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if(e.isIntersecting && !chosen) timer = setInterval(() => show((current + 1) % panels.length), 4000);
    }, {threshold:.3}).observe(box);
    ['pointerenter', 'focusin'].forEach(type => box.addEventListener(type, () => { chosen = true; clearInterval(timer); }));
    box.querySelectorAll('.mx-fix').forEach(a => a.addEventListener('click', () => {
      const field = document.querySelector('.quote-form textarea[name="message"]');
      if(field) field.value = a.dataset.msg;
    }));
  });
})();
