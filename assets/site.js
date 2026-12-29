
// ---------- Preloader ----------
// Hide it as soon as possible, and NEVER let it get stuck: some mobile
// in-app browsers (Facebook, Instagram, etc.) delay or never fire the
// window 'load' event (e.g. if a remote image/font is slow or blocked),
// so we hide on the earliest available signal AND force-hide with a hard
// timeout no matter what.
(function(){
  let hidden = false;
  function hidePreloader(){
    if(hidden) return;
    hidden = true;
    const el = document.getElementById('preloader');
    if(el) el.classList.add('hide');
  }
  if(document.readyState === 'complete'){
    hidePreloader();
  } else {
    window.addEventListener('load', hidePreloader);
    document.addEventListener('DOMContentLoaded', () => setTimeout(hidePreloader, 300));
  }
  // Hard fallback: whatever else happens, never show the boot screen for
  // more than ~2 seconds.
  setTimeout(hidePreloader, 2000);
})();

// ---------- Mobile off-canvas menu ----------
function toggleMobileMenu(force){
  const menu = document.getElementById('mobile-menu');
  const overlay = document.getElementById('mm-overlay');
  const btn = document.getElementById('mobile-toggle-btn');
  const open = force !== undefined ? force : !menu.classList.contains('open');
  menu.classList.toggle('open', open);
  overlay.classList.toggle('open', open);
  btn.classList.toggle('open', open);
  btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.style.overflow = open ? 'hidden' : '';
}
document.addEventListener('keydown', (e)=>{
  if(e.key === 'Escape') toggleMobileMenu(false);
});

// ---------- Navigation (every page is a real URL) ----------
function mmBack(){ toggleMobileMenu(false); goBack(); }
function goBack(){
  if(document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) history.back();
  else location.href = '/';
}
function scrollToId(id){
  const el = document.getElementById(id);
  if(el) el.scrollIntoView({behavior:'smooth', block:'start'});
}
document.querySelectorAll('#mobile-menu a[href]').forEach(a=> a.addEventListener('click', ()=> toggleMobileMenu(false)));

// ---------- Privacy accordion ----------
function pvToggle(btn){
  const item = btn.closest('.pv-item');
  const wasOpen = item.classList.contains('open');
  item.parentElement.querySelectorAll('.pv-item').forEach(i=>i.classList.remove('open'));
  if(!wasOpen) item.classList.add('open');
}

// ---------- Hero visual: gentle floating cards (no 3D engine needed) ----------
// Cards already float via the .hero-card-float CSS animation; nothing to wire up here.

// ---------- Stats counter on scroll ----------
(function(){
  const nums = document.querySelectorAll('.stat-num');
  const obs = new IntersectionObserver((entries)=>{
    entries.forEach(en=>{
      if(en.isIntersecting){
        const el = en.target;
        const target = parseFloat(el.dataset.target);
        const decimals = parseInt(el.dataset.decimals||'0');
        const suffix = el.dataset.suffix||'';
        let cur = 0;
        const dur = 1400, start = performance.now();
        function step(t){
          const p = Math.min(1, (t-start)/dur);
          cur = target * (1 - Math.pow(1-p, 3));
          el.textContent = cur.toFixed(decimals) + suffix;
          if(p<1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        obs.unobserve(el);
      }
    });
  }, { threshold:0.6 });
  nums.forEach(n=>obs.observe(n));
})();

// ⚠️ CONFIG: paste your deployed Google Apps Script Web App URL here once.
// Both the testimonials carousel (reads reviews) and the CloudMitra chat
// (writes leads + reviews) use this same URL. See Code.gs for the backend.
const SHEET_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbw-_5S13x7CZOqzQHtvwRC6aalVTZvb-Liy8AzOWJbmqQbV9QgxGSv304PYvmnSjVS2/exec';
const SHEET_CONFIGURED = SHEET_WEBHOOK_URL && SHEET_WEBHOOK_URL.indexOf('PASTE_') !== 0;

// ---------- Testimonial carousel (hardcoded slides + live reviews from Google Sheet) ----------
(function(){
  const wrap = document.querySelector('.test-wrap');
  if(!wrap) return;
  const dotsWrap = document.querySelector('.test-dots');
  let slides = Array.from(document.querySelectorAll('.test-slide'));
  let idx = 0, timer = null;

  function buildStars(pct){
    return `<div class="stars-wrap"><span class="stars"><span class="stars-back">★★★★★</span><span class="stars-front" style="width:${pct}%">★★★★★</span></span><span class="rating-num">${(pct/20).toFixed(1)}/5</span></div>`;
  }

  function makeSlideFromReview(r){
    const el = document.createElement('div');
    el.className = 'test-slide';
    const pct = Math.min(100, Math.max(0, (r.rating/5)*100));
    const roleParts = [r.service, r.city].filter(Boolean).join(' · ');
    const quote = (r.review && String(r.review).trim()) ? String(r.review).trim() : 'Thanks CLOUDBROTHERSTECH for the great service.';
    el.innerHTML = `${buildStars(pct)}<p class="test-quote">"${escapeHtml(quote)}"</p><div class="test-name">${escapeHtml(r.name || 'Verified customer')}</div><div class="test-role">${escapeHtml(roleParts || 'Verified customer')}</div>`;
    return el;
  }

  function escapeHtml(s){
    return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function rebuildDots(){
    dotsWrap.innerHTML = '';
    slides.forEach((_,i)=>{
      const b = document.createElement('button');
      if(i===idx) b.classList.add('active');
      b.addEventListener('click', ()=> show(i));
      dotsWrap.appendChild(b);
    });
  }

  function show(i){
    slides[idx].classList.remove('active');
    dotsWrap.children[idx].classList.remove('active');
    idx = i;
    slides[idx].classList.add('active');
    dotsWrap.children[idx].classList.add('active');
  }

  function startAuto(){
    if(timer) clearInterval(timer);
    timer = setInterval(()=> show((idx+1)%slides.length), 3600);
  }

  rebuildDots();
  startAuto();

  // Fetch live customer reviews (4★ and 5★) from the Google Sheet backend
  // and weave them into the carousel alongside the seeded testimonials.
  if(SHEET_CONFIGURED){
    fetch(SHEET_WEBHOOK_URL + '?action=reviews')
      .then(r => r.json())
      .then(data => {
        if(!data || !data.reviews || !data.reviews.length) return;
        data.reviews.forEach(r => {
          const el = makeSlideFromReview(r);
          wrap.insertBefore(el, dotsWrap);
        });
        slides = Array.from(document.querySelectorAll('.test-slide'));
        rebuildDots();
        startAuto();
      })
      .catch(()=>{ /* silently keep the seeded testimonials if the fetch fails */ });
  }
})();

// ---------- CloudMitra chat (lead flow + standalone review flow + knowledge assistant, Google Sheets backend) ----------
(function(){
  const panel = document.getElementById('cm-panel');
  const body = document.getElementById('cm-body');
  const optsWrap = document.getElementById('cm-options');
  const input = document.getElementById('cm-input');
  const sendBtn = document.getElementById('cm-send');

  function sendToSheet(payload){
    if(SHEET_CONFIGURED) window.cbtSend(payload);        // enhance.js: retries until the sheet takes it
  }

  window.cmToggle = function(force){
    const open = force !== undefined ? force : !panel.classList.contains('open');
    panel.classList.toggle('open', open);
    if(open && !state.started){ state.started = true; showMainMenu(); }
  };
  document.getElementById('cm-orb').addEventListener('click', ()=> cmToggle());

  // ----- lead-capture steps (become one row in the "Customers" sheet) -----
  const leadSteps = [
    { key:'name', q:'Namaste! Main CloudMitra hoon — CLOUDBROTHERSTECH ka assistant. Shuru karne se pehle, kya aap apna naam bata sakte hain?' },
    { key:'phone', q:'Dhanyavaad. Kripya apna phone number share karein, taaki hamari team aapse sampark kar sake.' },
    { key:'email', q:'Agar chahein to apna email bhi bata dein, updates ke liye (optional — "skip" likh sakte hain).', skippable:true },
    { key:'city', q:'Aap kis city se hain?' },
    { key:'service', q:'Hum aapki kis service mein sahayata kar sakte hain?', options:['Door-to-Door IT','IT Maintenance / AMC','Physical Server','Virtual Server','Refurbished','Full Setup','Security','CCTV','AI Automation','Website / App','Wedding Planning','BPO Support','Manpower Supply'] },
    { key:'budget', q:'Agar comfortable ho to rough budget range bata dein — isse behtar plan banane mein madad milegi (optional).', skippable:true },
    { key:'time', q:'Callback ke liye kaunsa time suvidhajanak rahega?' },
    { key:'message', q:'Koi khaas requirement ya sawaal ho to bataiye. (optional)', skippable:true }
  ];

  // ----- standalone review steps (for a visitor who just wants to rate/review us) -----
  const reviewSteps = [
    { key:'name', q:'Bahut khoob! Review ke liye pehle apna naam bata dein (ya "skip" karke anonymous rahein).', skippable:true },
    { key:'phone', q:'Aap apna phone number bhi share kar sakte hain, taaki zaroorat padne par hamari team aapse sampark kar sake (optional).', skippable:true },
    { key:'city', q:'Aap kis city se hain? (optional)', skippable:true },
    { key:'service', q:'Kis service ke liye review de rahe hain?', options:['Door-to-Door IT','IT Maintenance / AMC','Physical Server','Virtual Server','Refurbished','Full Setup','Security','CCTV','AI Automation','Website / App','Wedding Planning','BPO Support','Manpower Supply'], skippable:true }
  ];

  const state = { started:false, mode:'menu', li:0, ri:0, leadData:{}, reviewData:{}, feedbackAsked:false, pendingRating:null, pendingLead:null };

  function addMsg(text, who){
    const d = document.createElement('div');
    d.className = 'cm-msg ' + who;
    d.textContent = text;
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
  }
  function showTyping(){
    const t = document.createElement('div');
    t.className = 'cm-typing'; t.id = 'cm-typing-el';
    t.innerHTML = '<span></span><span></span><span></span>';
    body.appendChild(t);
    body.scrollTop = body.scrollHeight;
  }
  function hideTyping(){
    const t = document.getElementById('cm-typing-el');
    if(t) t.remove();
  }
  function botSay(text, delay){
    showTyping();
    setTimeout(()=>{ hideTyping(); addMsg(text, 'bot'); }, delay || 420);
  }
  function clearOptions(){ optsWrap.innerHTML = ''; }
  function addOpt(label, onClick){
    const b = document.createElement('button');
    b.className = 'cm-opt'; b.textContent = label;
    b.onclick = onClick;
    optsWrap.appendChild(b);
    return b;
  }
  function addStarOpts(onPick){
    ['⭐ 1','⭐⭐ 2','⭐⭐⭐ 3','⭐⭐⭐⭐ 4','⭐⭐⭐⭐⭐ 5'].forEach((label, idx)=>{
      addOpt(label, ()=> onPick(idx+1, label));
    });
  }

  // ----- main menu: shown the first time the widget opens, and reachable again any time -----
  function showMainMenu(){
    state.mode = 'menu';
    clearOptions();
    addMsg('Namaste! 🙏 Main CloudMitra hoon, CLOUDBROTHERSTECH ka digital assistant. Main aapki servers, security, CCTV ya kisi bhi IT zaroorat mein madad kar sakta hoon. Bataiye, aaj main aapke liye kya kar sakta hoon?', 'bot');
    addOpt('📞 Callback chahiye', startLeadFlow);
    addOpt('⭐ Review dena hai', startReviewFlow);
    addOpt('❓ Kuch poochna hai', ()=> switchToQna());
  }

  function renderStepOptions(step, handler){
    clearOptions();
    if(step.options){
      step.options.forEach(o=> addOpt(o, ()=> handler(o)));
    }
    if(step.skippable){
      addOpt('Skip', ()=> handler(''));
    }
    // always let the visitor jump to open Q&A
    addOpt('❓ Mujhe kuch poochna hai', ()=> switchToQna());
  }

  // ---------- Lead-capture flow ----------
  function startLeadFlow(){
    state.mode = 'lead'; state.li = 0; state.leadData = {};
    clearOptions();
    addMsg(leadSteps[0].q, 'bot');
    renderStepOptions(leadSteps[0], handleLeadAnswer);
  }

  function handleLeadAnswer(val){
    const step = leadSteps[state.li];
    if(val) addMsg(val, 'user');
    state.leadData[step.key] = val;
    state.li++;
    clearOptions();
    if(state.li < leadSteps.length){
      const next = leadSteps[state.li];
      setTimeout(()=>{ addMsg(next.q, 'bot'); renderStepOptions(next, handleLeadAnswer); }, 350);
    } else {
      setTimeout(finishLead, 350);
    }
  }

  function finishLead(){
    const d = state.leadData;
    const summary = `Naam: ${d.name||'-'}\nPhone: ${d.phone||'-'}\nCity: ${d.city||'-'}\nService: ${d.service||'-'}`;
    addMsg(summary, 'bot');
    setTimeout(()=>{
      addMsg(`Dhanyavaad ${d.name||''}. Aapki details hamein mil gayi hain. Hamari team aapko aapke diye gaye time par callback karegi. Is beech agar koi sawaal ho to mujhse zaroor poochiye.`, 'bot');
      const lead = { type:'customer', ...d, timestamp: new Date().toISOString() };
      try{
        const existing = JSON.parse(localStorage.getItem('cloudmitra_leads')||'[]');
        existing.push(lead);
        localStorage.setItem('cloudmitra_leads', JSON.stringify(existing));
      }catch(e){}
      sendToSheet(lead); // one row per customer — matched/created by phone on the backend
      setTimeout(()=> askFeedback(d), 1200);
    }, 500);
  }

  // ---------- Inline star-rating prompt right after a lead is captured ----------
  // Linked back to the same customer by phone, so rating + review text land in
  // the SAME sheet row as the lead details instead of a separate row.
  function askFeedback(leadData){
    if(state.feedbackAsked) return;
    state.feedbackAsked = true;
    addMsg('Ek chhota sawaal — is baatcheet ka aapka anubhav kaisa raha? Aapki rai humare liye keemti hai.', 'bot');
    clearOptions();
    addStarOpts((rating, label)=>{
      addMsg(label, 'user');
      clearOptions();
      addMsg('Chaahein to ek chhota comment bhi likh dijiye apne review ke saath (ya "skip" karein).', 'bot');
      state.mode = 'inline-review-text';
      state.pendingRating = rating;
      state.pendingLead = leadData || {};
      addOpt('Skip', ()=> submitInlineReview(''));
    });
    addOpt('Abhi skip karein', ()=>{ clearOptions(); switchToQna(true); });
  }
  function submitInlineReview(text){
    const d = state.pendingLead || {};
    const rating = state.pendingRating;
    const fb = {
      type:'review', rating, review:text||'',
      name: d.name||'', phone: d.phone||'', city: d.city||'', service: d.service||'',
      timestamp: new Date().toISOString()
    };
    try{
      const existing = JSON.parse(localStorage.getItem('cloudmitra_feedback')||'[]');
      existing.push(fb);
      localStorage.setItem('cloudmitra_feedback', JSON.stringify(existing));
    }catch(e){}
    sendToSheet(fb);
    clearOptions();
    if(rating >= 4){
      botSay('Shukriya — aapka feedback humare liye motivating hai.', 500);
    } else {
      botSay('Aapki honest rai ke liye shukriya — hum aur behtar karne ki koshish karenge.', 500);
    }
    setTimeout(()=> switchToQna(true), 1400);
  }

  // ---------- Standalone review flow — reachable any time from the main menu, ----------
  // ---------- from Q&A, or by asking about "review" directly ----------
  function startReviewFlow(){
    state.mode = 'review'; state.ri = 0; state.reviewData = {};
    clearOptions();
    addMsg(reviewSteps[0].q, 'bot');
    renderStepOptions(reviewSteps[0], handleReviewAnswer);
  }
  function handleReviewAnswer(val){
    const step = reviewSteps[state.ri];
    if(val) addMsg(val, 'user');
    state.reviewData[step.key] = val;
    state.ri++;
    clearOptions();
    if(state.ri < reviewSteps.length){
      const next = reviewSteps[state.ri];
      setTimeout(()=>{ addMsg(next.q, 'bot'); renderStepOptions(next, handleReviewAnswer); }, 350);
    } else {
      setTimeout(askReviewRating, 350);
    }
  }
  function askReviewRating(){
    addMsg('Ab bas ek star rating dijiye —', 'bot');
    clearOptions();
    addStarOpts((rating, label)=>{
      addMsg(label, 'user');
      state.reviewData.rating = rating;
      clearOptions();
      addMsg('Kuch likhna chahenge apne experience ke baare mein? (optional — "skip" bhi kar sakte hain)', 'bot');
      state.mode = 'review-text';
      addOpt('Skip', ()=> finishReview(''));
    });
  }
  function finishReview(text){
    const d = state.reviewData;
    const review = { type:'review', ...d, review:text||'', timestamp: new Date().toISOString() };
    try{
      const existing = JSON.parse(localStorage.getItem('cloudmitra_feedback')||'[]');
      existing.push(review);
      localStorage.setItem('cloudmitra_feedback', JSON.stringify(existing));
    }catch(e){}
    sendToSheet(review); // matched by phone into an existing row, else its own new row
    clearOptions();
    addMsg(`Shukriya ${d.name||''}! Aapka review save ho gaya hai.`, 'bot');
    setTimeout(()=> switchToQna(true), 1000);
  }

  // ---------- Open Q&A / general knowledge mode ----------
  function switchToQna(silent){
    state.mode = 'qna';
    clearOptions();
    if(!silent){
      addMsg('Bilkul. CLOUDBROTHERSTECH ki kisi bhi service, pricing, warranty ya support ke baare mein poochiye — main jaldi se jawab dunga.', 'bot');
    } else {
      botSay('Waise, main sirf lead form tak limited nahi hoon — server, security, CCTV, AI automation, ya kisi bhi general sawaal ke baare mein bhi poochiye. Review dena ho to "review" bhi likh sakte hain.', 600);
    }
    ['Pricing kya hai?','Warranty kitni hai?','Support kab milta hai?','SantaPDFTools kya hai?'].forEach(q=>{
      addOpt(q, ()=>{ addMsg(q, 'user'); respondToQuestion(q); });
    });
  }

  // Knowledge base: everything CloudMitra should know about CLOUDBROTHERSTECH,
  // written the way a well-trained, friendly-but-professional support person
  // would explain it — never mentioning internal systems, databases, or how
  // the chat itself works under the hood.
  const KB = [
    { k:['door to door','door-to-door','doorstep','door step','ghar par','ghar pe','ghar aa','home service','home visit','at home'], a:'🚪 Haan, hum door-to-door IT service dete hain (Jhansi aur aas-paas). Engineer aapke ghar, shop ya office aakar computer/laptop, Wi-Fi, CCTV, printer aur software ke kaam karta hai. Apna naam, number aur address bataiye, team visit ka time tay karegi.' },
    { k:['maintenance','maintainance','mentenance','amc','repair','it service','kharab','servicing'], a:'🛠️ Haan, hum IT Service & Maintenance dete hain: computer, laptop, printer, network, server aur CCTV. Ek baar ki repair bhi, aur saalana AMC bhi. Apna naam, number aur devices ki jaankari bataiye, team quote degi.' },
    { k:[' hi ',' hii ',' hello ',' hey ','namaste','namaskar'], a:'Namaste! 😊 Main CloudMitra hoon, CLOUDBROTHERSTECH ka apna assistant. Cloud aur physical servers, network security, CCTV, AI automation ya kuch aur — jo bhi poochna ho, bejhijhak poochiye. Seedha callback chahiye to bhi bata dijiye.' },
    { k:['about','company kya','who are you','aap kaun','cloudbrothers kya','brand'], a:'CLOUDBROTHERSTECH ek pan-India cloud aur IT infrastructure company hai — hum businesses ko servers (physical aur virtual), network security, CCTV surveillance aur AI-based automation, sab ek hi chhat ke neeche dete hain. 500+ businesses hum par bharosa karte hain, aur hamari pehchaan hai: hardware jo aap khud own karte hain, security jo default se on hoti hai, aur ek support team jo phone uthati hai. Hum apna free tool platform bhi chalate hain — SantaPDFTools.com.' },
    { k:['services','service kya','kya karte','what do you','offer','sab kuch','kya kya'], a:'Yeh raha hamara poora spectrum:\n🚪 Door-to-Door IT Service — ghar aur office par\n🛠️ IT Service & Maintenance (AMC)\n☁️ Cloud Server Supply & Setup\n♻️ Refurbished Solutions (laptops/desktops/servers)\n🖥️ New System Setup (naya office/branch)\n🗄️ Physical RAC Servers — 2 saal warranty ke saath\n🧩 Virtual Servers — VPS / dedicated / shared\n🛡️ Network Security — firewall, VPN, encryption\n📹 CCTV & Camera Installation\n🤖 AI Automation & Auto Reporting (Google Sheets)\n🎧 BPO & Customer Support (voice, chat, email, back-office)\n👷 Manpower Supply Service (security, housekeeping, BPO calling staff, field & warehouse staff, any post)\n📄 SantaPDFTools.com — 70+ free tools\nBataiye, kis par detail chahiye?' },
    { k:['physical vs','vs cloud','difference','konsa better','kaunsa','which is better','which one','physical ya','cloud ya'], a:'Seedha farak samjha deta hoon:\n• Physical server — hardware poori tarah aapka apna, steady/heavy load ke liye best, on-premise control, koi monthly hosting bill nahi.\n• Virtual/cloud server — kam upfront cost, traffic ke saath minutes mein scale up/down, jaldi go-live.\nChhota ya tezi se badhta business ho to virtual se shuru karna aasaan rehta hai. Agar fixed heavy load hai ya data on-site rakhna zaroori hai, to physical sahi rahega. Aapka use-case bata dijiye, main sahi combo suggest karwa dunga.' },
    { k:['cloud server','cloud','hosting','host'], a:'Cloud Server Supply & Setup mein hum aapke exact workload aur budget ke hisaab se sourcing, configuration aur go-live — sab handle karte hain. Billing software, ERP, website ya secure file storage, sab ke liye sahi size ka server milta hai, aur business badhe to seamless scale-up bhi ho jaata hai. 24×7 monitoring aur 99.99% uptime SLA ke saath.' },
    { k:['physical','rac','rack','on-premise','on premise','apna server','own server'], a:'Physical RAC Servers poori tarah aapka owned hardware hote hain — na vendor lock-in, na leasing ki confusion. Sourcing se lekar rack mounting, cabling aur install tak sab kuch hamari team sambhalti hai, aur 2 saal ki comprehensive hardware warranty saath mein milti hai. Yeh un businesses ke liye best hai jo apna data on-site rakhna chahte hain ya predictable, one-time cost prefer karte hain.' },
    { k:['virtual','vps','dedicated','shared'], a:'Virtual Servers mein hum VPS, dedicated aur shared — teeno options ek hi roof ke neeche offer karte hain. Traffic kam ho ya achanak spike aa jaaye, resources minutes mein scale up ya down ho jaate hain — 24×7 monitoring ke saath, bina kisi manual intervention ke. E-commerce, SaaS, dev/test environments ya seasonal-demand businesses ke liye best fit.' },
    { k:['brand','dell','hp',' hp ','lenovo','geonix','lapcare','zebronics','kaunsa brand','which brand','laptop brand','computer brand'], a:'Hum sabhi major brands ke systems provide kar sakte hain — Dell, HP, Lenovo, Geonix, Lapcare, Zebronics aur inke jaisi doosri trusted brands bhi. Naye ho ya refurbished, aapki jo bhi preference ho, hum us brand mein arrange kar dete hain. Koi specific brand chahiye to bata dijiye, main note kar leta hoon.' },
    { k:['refurbish','capex','purana','second hand','upgrade','emi'], a:'Refurbished Solutions se aap laptops, desktops ya servers upgrade kar sakte hain bina bade capex ke — poora plan ya partial, jo aapke budget mein fit baithe. Har device performance-tested aur verified hota hai, aur invoicing se warranty documentation tak sab paperwork hamari team karti hai. Aksar 60% tak lower cost par same reliable performance milta hai.' },
    { k:['new system','new office','naya office','branch','nayi shop','setup'], a:'New System Setup mein naye office ya branch ke liye hardware, software, networking aur security — sab ek saath, ek hi timeline par ready hoti hai. Security firewall aur access control default se configure hote hain, aur go-live ke baad bhi support included rehta hai — taaki launch day se hi aapki team sirf kaam ki soche.' },
    { k:['bpo','customer support','call center','call centre','chat support','email support','outsourc','back office','back-office','voice support','agent','agents'], a:'BPO & Customer Support mein aap bas apna process, SOPs aur quality standard bata dijiye — hum sahi logon ko hire karte hain, unhe aapke workflow par train karte hain, aur ek extension of your office ki tarah operate karte hain. Voice (inbound/outbound), chat, email support aur back-office operations (data entry, order processing, follow-ups) — sab cover hota hai, aapki zaroorat ke hisaab se team scale bhi hoti hai.' },
    { k:['manpower','staff supply','staffing','security guard','housekeeping','labour','labor','contract staff','workforce','field staff','warehouse staff','calling staff','tele-calling','telecalling','international calling','it support staff','technical staff','non-technical','non technical'], a:'Manpower Supply Service mein hum skilled aur unskilled workforce — security guards, housekeeping staff, warehouse labour, BPO/domestic/international calling staff, technical IT support staff, non-technical staff, office aur field staff, ya koi bhi aur post ho — background-verified aur ready-to-deploy supply karte hain. Daily, monthly ya long-term contract basis par flexible staffing milti hai, aur payroll, ESI/PF aur statutory compliance ka poora bojh hamari team uthati hai.' },
    { k:['security','firewall','vpn','encrypt','hack','virus','ransomware','safe','secure'], a:'Network Security mein firewall, VPN aur end-to-end encryption har setup mein default se configure hote hain — koi optional add-on nahi, ek baseline standard. Multiple branches ho ya remote staff, sabko ek hi secure VPN network se jodte hain, aur 24×7 real-time threat monitoring rehti hai taaki koi bhi breach kabhi surprise na bane.' },
    { k:['cctv','camera','surveillance','nvr','dvr','watch remotely'], a:'CCTV & Camera Setup mein site survey se lekar camera mounting, cabling aur mobile/laptop se remote viewing — sab end-to-end ek hi visit mein complete hota hai. Dukaan, office, factory ya warehouse — kahin bhi ho, aap apni jagah kahin se bhi live dekh sakte hain, aur footage NVR/DVR mein securely store hoti hai.' },
    { k:[' ai ','automation','automate','google sheet','sheets','excel','report','web app'], a:'AI Automation & Auto Reporting mein hum custom web apps aur AI-driven workflows design karte hain jo reports seedha Google Sheets mein real-time auto-generate karte hain — manual data entry poori tarah khatam. Billing, sales, inventory ya logistics — jahan bhi rozana ghanton ka data entry ho raha hai, wahan automation la kar hum woh time wapas aapke business ke liye free karte hain. Ownership 100% aapki rehti hai, koi third-party lock-in nahi.' },
    { k:['santa','pdf','free tool','image tool','compress','merge'], a:'SantaPDFTools.com hamara apna banaya hua platform hai — 70+ PDF, image aur AI tools, free tools, zyadatar browser mein hi chalte hain, installation zaroori nahi. Yeh CLOUDBROTHERSTECH ki hi team ne end-to-end banaya hai. Aap seedha santapdftools.com par ja kar try kar sakte hain.' },
    { k:['price','pricing','cost','kitna','rate','budget','quote','paisa','charges','kimat'], a:'Pricing poori tarah aapki zaroorat par depend karti hai — server type, size aur security level ke hisaab se. Sabse achhi baat: transparent quote usi din mil jaata hai, koi chhupi hui fees nahi. Agar chahein to main abhi callback details note kar leta hoon aur team aapko exact pricing bata degi.' },
    { k:['warranty','guarantee'], a:'Physical RAC servers par 2 saal ki comprehensive hardware warranty milti hai. Virtual aur cloud services SLA-backed hain — 99.99% uptime target ke saath. Refurbished hardware bhi verified aur tested hota hai before delivery.' },
    { k:['support','24x7','24×7','monitor','downtime','uptime','sla','emergency','problem'], a:'24×7 monitoring aur support milta hai, aur jo engineer aapka setup karta hai wahi call uthata hai — koi call-center script nahi. Isi wajah se uptime SLA 99.99% rakha ja paata hai, kyunki zyadatar issues aapko notice hone se pehle hi resolve ho jaate hain.' },
    { k:['address','location','kahan','where','office','sadar','khatu','pata','visit','pin','shop'], a:'📍 Hamare 2 addresses hain, dono Jhansi mein:\n1) Sadar Bazar, Near Khatu Shyam Temple, Jhansi – 284001\n2) Near Chawla Hospital, Chitrakoot Colony, Sipri Bazar, Jhansi – 284003\nHum pan-India kaam karte hain — major cities mein onsite engineers, baaki jagah remote support available hai.' },
    { k:['phone','number','call','contact','email','whatsapp','sampark'], a:'Sabse tez tareeka: yahin chat mein "callback" likh dijiye — naam, number aur zaroorat bata dijiye, hamari team usi din sampark karegi. Email support@cloudbrotherstech.in par bhi kar sakte hain. Aap seedha Jhansi mein Sipri Bazar ya Sadar Bazar wale hamare address par bhi visit kar sakte hain.' },
    { k:['founder','ceo','owner','malik',' md ','sagar','aniket'], a:'CLOUDBROTHERSTECH ke Founder & CEO Sagar Singh hain aur Managing Director Aniket Srivastava. Poori team About page par dekh sakte hain.' },
    { k:['team','staff'], a:'Founder & CEO Sagar Singh aur Managing Director Aniket Srivastava ke saath Management team mein Ram Namdev (Management & Controller Head), Abhishek Thakur (Network Security & CCTV Head), Jatin Singh (Digital Marketing Head & Event Manager) aur Deepak Mishra (Tender Head & Analyst) hain. Gaurav Pathak Client Acquisition Manager hain. Poori team About page par hai.' },
    { k:['website','web site','webpage','app banwa','mobile app','android','ios','digital marketing','marketing','social media','seo','branding','logo'], a:'Website, Android/iOS app, digital marketing, social media management aur brand design — sab hum karte hain. Hamare live projects Projects page par dekh sakte hain. Quote chahiye to "callback" likh dijiye.' },
    { k:['wedding','shaadi','shadi','invitation','card','video invite','decoration','catering','photo editing','video editing'], a:'Weddings & Creative Studio mein wedding planning, invitation cards, WhatsApp invitation videos, photo & video editing, decoration aur catering — sab ek hi team se. Designs Instagram par @weddinginvitations_56 par dekhiye. Quote ke liye "callback" likh dijiye.' },
    { k:['project','portfolio','kaam dikhao','previous work','demo','billing software','pos','crm','inventory software','whatsapp automation'], a:'Hamne billing & POS apps, inventory systems, WhatsApp automation, dashboards aur web platforms banaye hain. Saare projects yahan dekhiye: cloudbrotherstech.in/projects/' },
    { k:['process','how it works','kaise','steps','kitna time','timeline','kitne din'], a:'Hamara process seedha aur predictable hai:\n1️⃣ Assess — aapka workload, budget aur timeline samajhte hain\n2️⃣ Propose — clear plan aur pricing upfront\n3️⃣ Install — hardware, software, networking aur security, onsite ya remote\n4️⃣ Support — 24×7 monitoring, seedha us team se jisne setup kiya\nExact timeline project ke size par depend karti hai — callback ke baad team confirm kar degi.' },
    { k:['why','kyun','trust','experience','clients','kitne clients','500'], a:'500+ businesses ne hum par bharosa kiya hai — kyunki hum hardware ka full ownership dete hain, security by default rehti hai, 24×7 monitoring hoti hai, aur baat seedhi us engineer se hoti hai jisne setup kiya, na ki kisi call-center se. Hamare clients ke reviews homepage par dekh sakte hain.' },
    { k:['city','delhi','mumbai','pune','lucknow','kanpur','agra','gwalior','jaipur','onsite','remote','pan india'], a:'Hum pan-India kaam karte hain — major cities mein onsite engineers milte hain, baaki jagah bhi utni hi tez remote support. Aap kis city se hain? Bataiye, main team ko note kar dunga taaki sahi engineer assign ho sake.' },
    { k:['refund','cancel','terms'], a:'Refund ya cancellation ke exact terms project aur service ke hisaab se thode alag ho sakte hain, isliye team se seedha baat karna sabse behtar rahega. "Callback" likh dijiye, main aapki details note kar leta hoon aur team jaldi hi sampark karegi.' },
    { k:['what is vpn','vpn kya'], a:'VPN aapke internet connection ko encrypt karke ek private, secure tunnel bana deta hai — isse branches ya remote staff office jitni hi surakshit tarike se company network use kar sakte hain, kahin se bhi.' },
    { k:['what is firewall','firewall kya'], a:'Firewall network ki ek suraksha deewar ki tarah kaam karta hai — yeh tay karta hai kaunsa traffic andar-bahar aa-ja sakta hai aur suspicious ya malicious traffic ko shuru mein hi rok deta hai.' },
    { k:['what is cloud','cloud kya','cloud computing'], a:'Cloud computing mein aap apna data aur software apne khud ke computer ki jagah internet par bane powerful, secure servers par chalate hain — matlab aap kahin se bhi access kar sakte hain, aur mehenga hardware khareedne ki zaroorat bhi nahi padti.' },
    { k:['thank','thanks','shukriya','dhanyavaad'], a:'Aapka shukriya! 🙏 Kuch aur poochna ho — chahe pricing ho, koi service ho ya kuch bhi — main yahin hoon, bejhijhak poochiye.' },
    { k:['registered','registration','udyam','msme','gst','legal','genuine','authentic','fraud','trust worthy','licensed','license'], a:'Haan, bilkul — CLOUDBROTHERSTECH ek registered business hai (Udyam Registration No. UDYAM-UP-39-0075636). Hum ek fully compliant, genuine business hain — har order ke saath proper invoicing aur documentation milta hai, koi cash-only ya undocumented dealing nahi.' }
  ];

  function findAnswer(text){
    const t = ' ' + text.toLowerCase() + ' ';
    let best = null, score = 0;
    for(const it of KB){
      let s = 0;
      for(const kw of it.k){ if(t.includes(kw)) s += kw.length > 4 ? 2 : 1; }
      if(s > score){ score = s; best = it; }
    }
    return score ? best.a : null;
  }

  function respondToQuestion(text){
    clearOptions();
    const lower = text.toLowerCase();
    if(lower.includes('review') || lower.includes('rating') || lower.includes('feedback')){
      startReviewFlow();
      return;
    }
    const ans = findAnswer(text);
    if(ans){
      botSay(ans, 550);
    } else {
      botSay('Achha sawaal hai — iska sabse sahi aur poora jawab hamari expert team de paayegi. Chahein to naam aur number bata dijiye, team jald hi aapse sampark karegi.', 600);
    }
    setTimeout(()=>{
      addOpt('❓ Aur sawaal poochna hai', ()=> switchToQna(true));
      addOpt('⭐ Review dena hai', startReviewFlow);
      addOpt('📞 Callback chahiye', startLeadFlow);
    }, 700);
  }

  function submitInput(){
    const val = input.value.trim();
    if(!val) return;
    input.value = '';

    if(state.mode === 'qna'){
      addMsg(val, 'user');
      respondToQuestion(val);
      return;
    }
    if(state.mode === 'lead'){
      const step = leadSteps[state.li];
      if(!step){ addMsg(val, 'user'); respondToQuestion(val); return; }
      if(!val && !step.skippable) return;
      handleLeadAnswer(val);
      return;
    }
    if(state.mode === 'review'){
      const step = reviewSteps[state.ri];
      if(!step){ addMsg(val, 'user'); respondToQuestion(val); return; }
      if(!val && !step.skippable) return;
      handleReviewAnswer(val);
      return;
    }
    if(state.mode === 'review-text'){
      addMsg(val, 'user');
      clearOptions();
      finishReview(val);
      return;
    }
    if(state.mode === 'inline-review-text'){
      addMsg(val, 'user');
      clearOptions();
      submitInlineReview(val);
      return;
    }
    // menu or anything else -> treat free text as a question
    addMsg(val, 'user');
    respondToQuestion(val);
  }
  sendBtn.addEventListener('click', submitInput);
  input.addEventListener('keydown', (e)=>{ if(e.key==='Enter') submitInput(); });
})();
// ===== UPGRADE LAYER JS =====
(function(){
  // auto year
  const y = document.getElementById('ft-year'); if(y) y.textContent = new Date().getFullYear();

  // scroll progress + header hide/show + back-to-top
  const bar = document.createElement('div'); bar.id = 'scroll-progress'; document.body.appendChild(bar);
  const top = document.createElement('button'); top.id = 'to-top'; top.setAttribute('aria-label','Back to top'); top.textContent = '↑';
  top.onclick = ()=> window.scrollTo({top:0, behavior:'smooth'}); document.body.appendChild(top);
  const header = document.querySelector('header'); let last = scrollY, tick = false;
  addEventListener('scroll', ()=>{
    if(tick) return; tick = true;
    requestAnimationFrame(()=>{
      const yy = scrollY, d = document.documentElement, max = d.scrollHeight - d.clientHeight;
      bar.style.width = (max > 0 ? yy/max*100 : 0) + '%';
      header.classList.toggle('scrolled', yy > 12);
      header.classList.toggle('hide-nav', yy > last && yy > 140);
      top.classList.toggle('show', yy > 500);
      last = yy; tick = false;
    });
  }, {passive:true});

  // spotlight follows cursor on cards
  document.addEventListener('mousemove', e=>{
    const c = e.target.closest && e.target.closest('.svc-card,.gallery-card,.team-card,.founder-quote-card');
    if(!c) return; const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });

  // 3D tilt on the category cards — the image tilts toward the cursor, like it's floating
  document.querySelectorAll('.cat-card').forEach(card=>{
    const media = card.querySelector('.cat-media');
    if(!media) return;
    card.addEventListener('mousemove', e=>{
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `translateY(-10px) rotateX(${(-py*6).toFixed(2)}deg) rotateY(${(px*6).toFixed(2)}deg)`;
      media.style.transform = `translateZ(30px) scale(1.04)`;
    });
    card.addEventListener('mouseleave', ()=>{
      card.style.transform = '';
      media.style.transform = '';
    });
  });

  // section heading underline draws in when visible
  const hio = new IntersectionObserver(es=>es.forEach(x=>{ if(x.isIntersecting){ x.target.classList.add('draw'); hio.unobserve(x.target);} }), {threshold:.6});
  document.querySelectorAll('.section-head h2').forEach(h=>hio.observe(h));

  // CloudMitra teaser bubble
  const tip = document.createElement('div'); tip.id = 'cm-tip'; tip.textContent = 'Kuch poochna hai? Main CloudMitra hoon.'; document.body.appendChild(tip);
  const orb = document.getElementById('cm-orb'); let seen = false;
  orb.addEventListener('click', ()=>{ seen = true; tip.classList.remove('on'); });
  setTimeout(()=>{ if(!seen) tip.classList.add('on'); }, 8000);
  setTimeout(()=> tip.classList.remove('on'), 16000);
})();

// ===== DARK THEME + LIGHTNING =====
(function(){
  const root = document.documentElement;
  const btn = document.getElementById('theme-toggle');
  const meta = document.querySelector('meta[name="theme-color"]');

  const bg = document.querySelector('.bg-field');

  // twinkling star field — only visible in dark mode, purely decorative
  const stars = document.createElement('div');
  stars.className = 'star-field';
  let starsHtml = '';
  for(let i=0;i<70;i++){
    const top = (Math.random()*100).toFixed(2);
    const left = (Math.random()*100).toFixed(2);
    const size = (Math.random()*1.6+1).toFixed(2);
    const delay = (Math.random()*4).toFixed(2);
    const dur = (3+Math.random()*3).toFixed(2);
    starsHtml += `<i style="top:${top}%;left:${left}%;width:${size}px;height:${size}px;animation-delay:${delay}s;animation-duration:${dur}s;"></i>`;
  }
  stars.innerHTML = starsHtml;
  if(bg) bg.insertAdjacentElement('afterend', stars);

  const ICON_BOLT = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="#3DA8FF"/></svg>';
  const ICON_SUN = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="4.2" fill="#BFE4FF"/><g stroke="#8ED1FF" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2.4M12 19.1v2.4M21.5 12h-2.4M4.9 12H2.5M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7M18.4 18.4l-1.7-1.7M7.3 7.3 5.6 5.6"/></g></svg>';
  function apply(t){
    root.setAttribute('data-theme', t);
    if(btn) btn.innerHTML = t === 'dark' ? ICON_SUN : ICON_BOLT;
    if(meta) meta.setAttribute('content', t === 'dark' ? '#15161B' : '#101A33');
    try{ localStorage.setItem('cbt-theme', t); }catch(e){}
  }
  window.toggleTheme = function(){
    apply(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  };
  apply(root.getAttribute('data-theme') || 'light');
})();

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

// ===== STORM SKY (dark mode) =====
// Clouds live only in the upper part of the screen. A small WebGL shader draws them,
// so they roll and change shape all the time and light up from inside when lightning
// strikes. Bolts are drawn on a 2D canvas over them.
(function(){
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bg = document.querySelector('.bg-field');
  if(!bg) return;

  const wrap = document.createElement('div');
  wrap.id = 'storm'; wrap.setAttribute('aria-hidden', 'true');
  const sky = document.createElement('canvas'), bolts = document.createElement('canvas');
  sky.className = 'storm-sky';
  wrap.append(sky, bolts);
  bg.insertAdjacentElement('afterend', wrap);
  const flash = document.createElement('div');
  flash.id = 'site-flash'; flash.setAttribute('aria-hidden', 'true');
  document.body.appendChild(flash);

  const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';
  const FRAG = `
precision highp float;
uniform vec2 uRes;       // canvas size in pixels
uniform float uTime;
uniform vec3 uFlash;     // x (0..1 across), y (0..1 down), power

uniform sampler2D uNoise;
// smooth 3D noise from one small texture: far cheaper than computing it per pixel
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  vec2 uv = i.xy + vec2(37.0, 17.0) * i.z + f.xy;
  vec2 v = texture2D(uNoise, (uv + 0.5) / 256.0).rg;
  return mix(v.x, v.y, f.z);
}
// each octave is turned so the noise grid never shows
const mat3 ROT = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);
float fbm6(vec3 p){ float s = 0.0, a = 0.5; for(int i = 0; i < 6; i++){ s += a * noise(p); p = ROT * p * 2.03; a *= 0.52; } return s; }
float fbm4(vec3 p){ float s = 0.0, a = 0.5; for(int i = 0; i < 4; i++){ s += a * noise(p); p = ROT * p * 2.03; a *= 0.52; } return s; }

// where a point of the sky falls inside the moving 3D noise
vec3 place(vec2 p, float t, float drift, float z){
  vec3 q = vec3(p.x + t * drift, p.y * 1.55, z + t * 0.030);
  q.xy += (vec2(noise(q * 2.1 + vec3(0.0, 0.0, t * 0.02)), noise(q * 2.1 + vec3(7.3, 2.1, 4.4))) - 0.5) * 0.17;
  return q * 3.1;
}

void main(){
  vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);       // y grows downward
  float y01 = frag.y / uRes.y;
  float unit = max(uRes.y, uRes.x * 0.34);
  vec2 p = frag / unit;
  float cover = 1.0 - y01;                                          // solid overhead, broken lower down
  float tail = smoothstep(1.0, 0.80, y01);

  // far deck: smaller, slower, dimmer
  float ff = fbm4(place(p * 1.8 + vec2(3.1, 0.4), uTime, 0.020, 7.0));
  float aFar = smoothstep(0.0, 0.26, ff + cover * 0.46 - 0.66) * tail * 0.85;
  vec3 colFar = mix(vec3(0.085, 0.100, 0.155), vec3(0.190, 0.225, 0.325), smoothstep(0.30, 0.66, ff));

  // near deck: big rolling masses, moonlit from the upper left
  vec3 q = place(p, uTime, 0.040, 0.0);
  float f = fbm6(q);
  float soft = fbm4(q);
  float toLight = fbm4(place(p - vec2(0.040, 0.065), uTime, 0.040, 0.0));
  // small cauliflower heads give the cotton texture
  float puff = 1.0 - abs(noise(q * 6.5) * 2.0 - 1.0);
  puff = 0.65 * puff + 0.35 * (1.0 - abs(noise(q * 14.0) * 2.0 - 1.0));
  float body = f + cover * 0.54 - 0.72;
  float d = smoothstep(0.0, 0.17, body + (puff - 0.62) * 0.07) * tail;
  float depth = smoothstep(0.08, 0.42, body);
  float light = clamp(0.36 + (soft - toLight) * 2.9 + (f - soft) * 2.4 + (puff - 0.62) * 0.24, 0.0, 1.0);
  vec3 col = mix(vec3(0.040, 0.048, 0.082), vec3(0.205, 0.245, 0.355), light);
  col += vec3(0.20, 0.25, 0.37) * light * light * light;            // moonlit crowns
  col += vec3(0.16, 0.21, 0.33) * (1.0 - depth) * light;            // silver lining on thin edges
  col *= 1.0 - 0.28 * depth * (1.0 - light);                        // heavy dark bellies
  float a = d * 0.98;

  vec3 rgb = col * a + colFar * aFar * (1.0 - a);
  float alpha = a + aFar * (1.0 - a);

  if(uFlash.z > 0.004){
    vec2 away = vec2((frag.x - uFlash.x * uRes.x) / unit, (frag.y - uFlash.y * uRes.y) / unit);
    float near = exp(-dot(away, away) * 5.5);
    float wide = exp(-dot(away, away) * 1.1);
    float mottled = smoothstep(0.34, 0.66, fbm4(q * 1.6 + vec3(0.0, 0.0, uTime * 0.6)));
    vec3 bolt = vec3(0.58, 0.70, 1.0);
    // light scatters inside the cloud: thin edges and crowns burn brightest
    float inside = (near * (0.30 + mottled * 1.25) + wide * 0.34 * mottled) * (0.35 + (1.0 - depth) * 0.75 + light * 0.75);
    rgb += bolt * (1.0 - exp(-inside * 1.1)) * 0.82 * uFlash.z * alpha;   // never burns to flat white
    rgb += vec3(0.25, 0.38, 0.72) * near * uFlash.z * 0.28 * (1.0 - alpha);
    alpha = min(1.0, alpha + near * uFlash.z * 0.22);
  }
  float fade = smoothstep(1.0, 0.78, y01);
  gl_FragColor = vec4(min(rgb, vec3(1.0)) * fade, alpha * fade);
}`;

  let scale = .5, slow = 0, seen = 0;   // clouds are soft: half resolution is plenty
  let gl = null, uni = null, broken = false, frozen = false, painted = false;
  let W = 0, H = 0, skyH = 0, dpr = 1, strike = null, nextAt = 0, raf = 0, lastDraw = 0;

  function setup(){
    const opts = {premultipliedAlpha:true, antialias:false, powerPreference:'low-power'};
    gl = sky.getContext('webgl', Object.assign({failIfMajorPerformanceCaveat:true}, opts));
    if(!gl){                                   // no graphics chip: paint small, still clouds once
      gl = sky.getContext('webgl', opts);
      frozen = true; scale = .2;
    }
    if(!gl){ broken = true; return; }
    const build = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, build(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, build(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog, gl.LINK_STATUS)){ broken = true; return; }   // bolts still work
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    // green holds the red channel shifted by (37,17), which is the next noise "slice"
    const data = new Uint8Array(256 * 256 * 4);
    for(let i = 0; i < 65536; i++) data[i * 4] = Math.random() * 256;
    for(let y = 0; y < 256; y++) for(let x = 0; x < 256; x++) data[(y * 256 + x) * 4 + 1] = data[(((y + 17) & 255) * 256 + ((x + 37) & 255)) * 4];
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    for(const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.REPEAT);
    for(const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    uni = {res: gl.getUniformLocation(prog, 'uRes'), time: gl.getUniformLocation(prog, 'uTime'), flash: gl.getUniformLocation(prog, 'uFlash')};
  }
  sky.addEventListener('webglcontextlost', e => e.preventDefault());
  sky.addEventListener('webglcontextrestored', () => { setup(); size(); });

  function drawSky(now, power){
    if(broken || !gl || (frozen && painted)) return;
    painted = true;
    gl.viewport(0, 0, sky.width, sky.height);
    gl.uniform2f(uni.res, sky.width, sky.height);
    gl.uniform1f(uni.time, (now / 1000) % 3600);
    gl.uniform3f(uni.flash, strike ? strike.ox / W : 0, strike ? strike.oy / skyH : 0, frozen ? 0 : power);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ---------- lightning shape ----------
  const bctx = bolts.getContext('2d');
  function channel(ax, ay, bx, by, rough){
    let pts = [[ax, ay], [bx, by]], off = Math.hypot(bx - ax, by - ay) * rough;
    for(let level = 0; level < 6; level++){
      const out = [pts[0]];
      for(let i = 1; i < pts.length; i++){
        const [x1, y1] = pts[i - 1], [x2, y2] = pts[i], len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const push = (Math.random() - .5) * off;
        out.push([(x1 + x2) / 2 - (y2 - y1) / len * push, (y1 + y2) / 2 + (x2 - x1) / len * push], pts[i]);
      }
      pts = out; off *= .52;
    }
    return pts;
  }
  function tree(ax, ay, bx, by){
    const main = channel(ax, ay, bx, by, .22);
    const paths = [{pts: main, weight: 1}];
    const fork = (from, weight, depth) => {
      const count = depth ? 2 : 5;
      for(let i = 0; i < count; i++){
        const at = Math.floor(from.length * (.12 + Math.random() * .66));
        const [x, y] = from[at], [ex, ey] = from[from.length - 1];
        const angle = Math.atan2(ey - y, ex - x) + (Math.random() < .5 ? -1 : 1) * (.45 + Math.random() * .6);
        const len = Math.hypot(ex - x, ey - y) * (.22 + Math.random() * .3);
        const pts = channel(x, y, x + Math.cos(angle) * len, y + Math.sin(angle) * len, .26);
        paths.push({pts, weight});
        if(!depth) fork(pts, weight * .55, 1);
      }
    };
    fork(main, .42, 0);
    return paths;
  }

  // every strike starts in the clouds, then heads down, down-left, down-right or across
  const KINDS = ['down', 'left', 'right', 'down', 'across', 'sheet'];
  let lastKind = '';
  function newStrike(now){
    let kind = KINDS[Math.floor(Math.random() * KINDS.length)];
    if(kind === lastKind) kind = KINDS[(KINDS.indexOf(kind) + 1) % KINDS.length];
    lastKind = kind;
    const r = Math.random;
    let ox = W * (.1 + r() * .8), oy = H * (.08 + r() * .12), paths = null;
    if(kind === 'down') paths = tree(ox, oy, ox + (r() - .5) * W * .22, H * (.55 + r() * .35));
    if(kind === 'left' || kind === 'right'){
      const dir = kind === 'left' ? -1 : 1;
      ox = W * (dir < 0 ? .45 + r() * .45 : .1 + r() * .45);
      paths = tree(ox, oy, ox + dir * W * (.24 + r() * .22), H * (.34 + r() * .3));
    }
    if(kind === 'across'){                                  // crawls through the cloud deck
      const dir = r() < .5 ? -1 : 1;
      ox = W * (dir < 0 ? .7 : .3);
      paths = tree(ox, oy, ox + dir * W * (.36 + r() * .2), oy + H * (r() - .4) * .12);
    }
    strike = {t0: now, ox, oy, paths};
  }

  // brightness over the life of one strike: a hit, a re-strike, then afterglow
  function envelope(ms){
    if(ms < 0 || ms > 900) return 0;
    const pulse = (at, peak, fall) => ms < at ? 0 : peak * Math.exp(-(ms - at) / fall);
    return Math.min(1, pulse(0, 1, 70) + pulse(170, .85, 130) + pulse(360, .3, 200));
  }

  function drawBolt(power){
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.clearRect(0, 0, W, H);
    if(!strike || !strike.paths || power < .03) return;
    bctx.globalCompositeOperation = 'lighter';
    bctx.lineCap = 'round'; bctx.lineJoin = 'round';
    for(const [width, color, alpha] of [[24, '70,130,255', .09], [10, '110,170,255', .24], [3.6, '190,220,255', .9], [1.5, '255,255,255', 1]]){
      for(const path of strike.paths){
        bctx.lineWidth = width * (.35 + path.weight * .65);
        bctx.strokeStyle = 'rgba(' + color + ',' + (alpha * power * (.35 + path.weight * .65)).toFixed(3) + ')';
        bctx.beginPath();
        path.pts.forEach(([x, y], i) => i ? bctx.lineTo(x, y) : bctx.moveTo(x, y));
        bctx.stroke();
      }
    }
  }

  function render(now){
    const power = strike ? envelope(now - strike.t0) : 0;
    drawSky(now, power);
    drawBolt(power);
    if(strike){
      flash.style.setProperty('--fx', strike.ox + 'px');
      flash.style.setProperty('--fy', strike.oy + 'px');
    }
    flash.style.opacity = (power * .5).toFixed(3);
  }

  function frame(now){
    raf = requestAnimationFrame(frame);
    const busy = strike && now - strike.t0 < 900;
    if(!busy && now - lastDraw < 33) return;            // 30 fps is plenty between strikes
    // if the device cannot keep up, shrink the sky rather than stutter
    if(!busy && lastDraw && seen < 90){
      const gap = now - lastDraw;
      if(gap < 250){ seen++; if(gap > 60) slow++; }     // longer gaps mean a background tab, not a slow device
      if(seen === 90 && slow > 45){ scale = .3; size(); }
    }
    lastDraw = now;
    // one strike at a time, well apart: never more than a few flashes a second
    if(now >= nextAt){ newStrike(now); nextAt = now + 2200 + Math.random() * 3200; }
    render(now);
  }

  function size(){
    W = wrap.clientWidth || innerWidth; H = wrap.clientHeight || innerHeight;
    skyH = sky.clientHeight || H * .64;
    dpr = Math.min(devicePixelRatio || 1, 2);
    sky.width = Math.round(W * scale); sky.height = Math.round(skyH * scale);
    painted = false;                             // resizing clears the canvas
    bolts.width = Math.round(W * dpr); bolts.height = Math.round(H * dpr);
  }

  function stop(){ cancelAnimationFrame(raf); raf = 0; strike = null; flash.style.opacity = 0; }
  function start(){
    if(root.getAttribute('data-theme') !== 'dark' || document.hidden) return stop();
    if(!gl && !broken) setup();                         // built only when dark mode is first used
    size();
    if(still){ strike = null; render(8000); return; }
    if(!raf){ nextAt = performance.now() + 900; raf = requestAnimationFrame(frame); }
  }

  const later = () => setTimeout(start, 30);            // let the page paint first
  new MutationObserver(later).observe(root, {attributes:true, attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange', start);
  let pending = 0;
  addEventListener('resize', () => { clearTimeout(pending); pending = setTimeout(() => { if(gl || broken){ size(); if(still) render(8000); } }, 200); });
  later();
})();
