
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
