/* Hero: one painted wall, lit live. Sun, shadows, chalk, cracks and wet paint are all computed in the shader;
   nothing here is a photo of a real project. */
(function () {
  "use strict";
  var hero = document.querySelector(".sunwall"); if (!hero) { return; }
  var box = hero.querySelector(".sw-pic"), cv = box.querySelector("canvas"), brush = box.querySelector(".sw-brush"),
    say = box.querySelector(".sw-say"), step = box.querySelector(".sw-step"), again = box.querySelector(".sw-again"), cta = hero.querySelector(".sw-cta");
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, dbg = /[?&]sw=([\d.]+)/.exec(location.search);
  /* the chat tabs wait until the hero has been passed, so they never cover the wall or the buttons */
  if ("IntersectionObserver" in window) { var on = {}, wt = new IntersectionObserver(function (en) { en.forEach(function (x) { on[x.target.className.split(" ")[0]] = x.isIntersecting; }); document.documentElement.classList.toggle("hero-on", Object.keys(on).some(function (k) { return on[k]; })); }, { threshold: 0.2 }); wt.observe(hero); [].forEach.call(document.querySelectorAll(".wc,.ask"), function (n) { wt.observe(n); }); }
  var gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) { return; }
  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var NOISE = "precision highp float;\n" +
    "float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    "vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+7.7));}" +
    "float vn(vec2 p,vec2 r){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);" +
    "return mix(mix(h1(mod(i,r)),h1(mod(i+vec2(1,0),r)),f.x),mix(h1(mod(i+vec2(0,1),r)),h1(mod(i+1.,r)),f.x),f.y);}" +
    "float fb(vec2 p,vec2 r){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p,r);p*=2.;r*=2.;a*=.5;}return s;}";
  /* one-time bake, 8 boards stacked: r = grain and brush marks, g = when a flake lets go, b = chalk blotches, a = hairline cracks */
  var BAKE = NOISE +
    "uniform vec2 res;" +
    "float cell(vec2 p,vec2 r){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=h2(mod(i+g,r));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b){b=d;}}return b-a;}" +
    "void main(){vec2 u=gl_FragCoord.xy/res;" +
    "vec2 w=vec2(fb(u*vec2(6.,24.),vec2(6.,24.)),fb(u*vec2(5.,20.)+9.,vec2(5.,20.)))-.5;" +
    "float gr=fb(u*vec2(7.,190.)+vec2(0.,w.x*7.),vec2(7.,190.));float br=vn(u*vec2(5.,420.),vec2(5.,420.));" +
    "float g=clamp(gr*.72+br*.28,0.,1.);" +
    "float c1=cell(u*vec2(22.,64.)+w*2.6,vec2(22.,64.));float c2=cell(u*vec2(46.,150.)+w*4.,vec2(46.,150.));" +
    "float cr=min(c1*1.5,c2*2.2);" +
    "float pt=fb(u*vec2(9.,30.)+w,vec2(9.,30.));float big=fb(u*vec2(4.,9.)+3.,vec2(4.,9.));" +
    "float t=fract(u.y*8.);float edge=smoothstep(.30,.0,t)*.24+smoothstep(.86,1.,t)*.08;" +
    "float fl=clamp((pt*.62+big*.62-.36)*1.35+cr*.10+gr*.16-edge,0.,1.);" +
    "float bl=fb(u*vec2(6.,14.)+w*2.,vec2(6.,14.));" +
    "gl_FragColor=vec4(g,fl,bl,clamp(cr*2.4,0.,1.));}";
  var FS = NOISE +
    "uniform sampler2D T,P;uniform vec2 R;uniform float H,age,time,glow,seed;uniform vec3 S;uniform vec2 sun;uniform vec3 sc;" +
    "const float L=6.;" +
    "float W;" +
    "float bx(vec2 p,vec2 a,vec2 b,float e){vec2 d=min(p-a,b-p);return smoothstep(0.,e,min(d.x,d.y));}" +
    /* window sits against the right side: wx = distance from its left casing */
    "vec4 win(vec2 p){float x=p.x-(W-WX);vec2 q=vec2(x,p.y);float cas=bx(q,vec2(0.,9.),vec2(60.,60.),.10);float op=bx(q,vec2(4.2,13.2),vec2(60.,60.),.10);float sill=bx(q,vec2(-1.4,9.6),vec2(60.,12.4),.16);float m=max(bx(q,vec2(18.6,12.),vec2(20.,60.),.12),bx(q,vec2(4.,29.),vec2(60.,30.6),.12));float fr=1.-bx(q,vec2(5.6,14.6),vec2(60.,60.),.10);return vec4(cas,op,sill,max(m,fr));}" +
    "float macro(vec2 p,out float mt){vec4 w=win(p);float y=p.y/L,t=fract(y);float h=mix(.62,.10,smoothstep(0.03,1.,t))*smoothstep(0.,.035,t);" +
    "float b=floor(y);float j=abs(p.x-(h1(vec2(b,3.))*70.+4.));h-=.22*smoothstep(.07,.02,j);mt=0.;" +
    "if(w.x>.0){h=mix(h,1.05,w.x);mt=w.x>.5?1.:0.;}if(w.y>0.){h=mix(h,mix(-1.4,-.55,w.w),w.y);mt=w.y>.5?(w.w>.5?1.:2.):mt;}if(w.z>0.){h=mix(h,2.3,w.z);mt=w.z>.5?1.:mt;}return h;}" +
    "vec4 tx(vec2 p,float mt){float b=floor(p.y/L);vec2 u=mt>.5?vec2(p.y/48.+.31,p.x/48.):vec2(p.x/48.+h1(vec2(b,1.)),p.y/48.);return texture2D(T,u);}" +
    "void main(){vec2 p=gl_FragCoord.xy/R.y*H;W=R.x/R.y*H;float mt,m2;float px=H/R.y;float h=macro(p,mt);" +
    "vec2 e=vec2(max(.05,px),0.);float hx=macro(p+e.xy,m2)-h,hy=macro(p+e.yx,m2)-h;" +
    "vec4 t=tx(p,mt),ta=tx(p+e.xy,mt),tb=tx(p+e.yx,mt);vec4 pm=texture2D(P,gl_FragCoord.xy/R);float pr=smoothstep(.25,.75,pm.r+(t.x-.5)*.35);" +
    /* wear: flakes open where g < limit. trim holds a little longer */
    "float k=age*(mt>.5?.86:1.);float lim=mix(-.12,.335,smoothstep(.45,1.,k));float ew=.022;" +
    "float fa=smoothstep(lim-ew,lim+ew,t.y),fx=smoothstep(lim-ew,lim+ew,ta.y),fy=smoothstep(lim-ew,lim+ew,tb.y);" +
    "float ck=smoothstep(.34,.95,k);float cw=.30*ck;float hair=smoothstep(cw+.10,cw*.45,t.w)*ck*step(.02,cw);" +
    "float keep=1.-pr;fa=mix(1.,fa,keep);fx=mix(1.,fx,keep);fy=mix(1.,fy,keep);hair*=keep;" +
    "float gA=mix(.026,.13,1.-fa);vec3 n=vec3(-hx/e.x,-hy/e.x,1.);n.xy=clamp(n.xy,-2.6,2.6);" +
    "n.xy-=vec2(ta.x-t.x,tb.x-t.x)*gA/e.x*1.6;n.xy-=vec2(fx-fa,fy-fa)*.13/e.x;n.xy-=(vec2(ta.w-t.w,tb.w-t.w))*hair*.05/e.x;" +
    "n=normalize(n);" +
    /* sun shadow: march through the wall relief, then the eave and a branch */
    "vec3 l=S;float sh=1.;float len=2.9/max(l.z,.12);float dz=h1(gl_FragCoord.xy+seed)*.5+.5;" +
    "for(int i=0;i<26;i++){float d=(float(i)+dz)/26.;d*=d;vec3 q=vec3(p,h+.02)+l*len*d;float m9;float hh=macro(q.xy,m9);sh=min(sh,1.-smoothstep(0.,.10+.25*d,hh-q.z));if(sh<.02)break;}" +
    "float ev=H+9.-11.*l.y/max(l.z,.1);sh*=smoothstep(.0,-1.6,p.y-ev);" +
    "vec2 bp=(p-vec2(W*.30,H*.62)+l.xy/max(l.z,.3)*15.)/15.;bp.x+=.03*sin(time*1.3+p.y*.1);float lf=0.;" +
    "for(int i=0;i<2;i++){float f=float(i);vec2 q=bp*(2.3+f*1.5)+f*5.+vec2(.05*sin(time*1.7+f),0.);vec2 c=floor(q),r=fract(q)-.5;vec2 o=h2(c+f*17.)-.5;r-=o*.5;float a=o.x*5.;r=vec2(r.x*cos(a)-r.y*sin(a),r.x*sin(a)+r.y*cos(a));lf=max(lf,smoothstep(.11,-.10,length(r*vec2(1.,2.1))-.26)*step(.36,h1(c+3.3)));}" +
    "float reg=smoothstep(1.55,.35,length(bp*vec2(.62,1.)-vec2(.0,.12)));sh*=1.-.62*lf*reg;" +
    "float ao=1.;float ty=fract(p.y/L);if(mt<.5){ao=mix(.42,1.,smoothstep(1.,.86,ty))*mix(.9,1.,smoothstep(0.,.1,ty));}vec4 ww=win(p);vec4 w1=win(p+vec2(.9,0.)),w2=win(p+vec2(0.,1.6));if(mt<.5)ao*=1.-.42*max(w1.x,w2.z);if(mt>.5&&ww.z<.5)ao*=1.-.62*w2.z;" +
    /* paint */
    "vec3 fresh=mt>.5?vec3(.83,.80,.72):vec3(.009,.066,.051);vec3 dull=mt>.5?vec3(.70,.68,.62):vec3(.20,.31,.265);" +
    "float fd=smoothstep(0.,.62,k);float ch=smoothstep(.16,.8,k);float blot=smoothstep(.30,.72,t.z);" +
    "vec3 a=mix(fresh,mix(fresh,dull,.72),fd*(.72+.28*blot));a=mix(a,vec3(.58,.64,.59),ch*(.08+.36*blot)*(mt>.5?.4:1.));" +
    "float run=fb(vec2(p.x*.9,p.y*.05),vec2(400.));a*=1.-.22*ch*smoothstep(.52,.75,run);" +
    "a*=.90+.20*t.x;a=mix(a,fresh*(.9+.2*t.x),pr);" +
    "vec3 wood=mix(vec3(.23,.18,.135),vec3(.50,.43,.35),smoothstep(.25,.72,t.x));wood*=.82+.36*blot;" +
    "vec3 alb=mix(wood,a,fa);alb=mix(alb,vec3(.055,.045,.04),hair*fa*.85);" +
    "float wet=pr*pm.g;" +
    "float nl=max(dot(n,l),0.);vec3 sky=vec3(.30,.42,.62)*.62;vec3 bounce=vec3(.42,.34,.24)*.34*(.55-.45*n.y);" +
    "vec3 c=alb*(sc*nl*sh*2.55+(sky*(.75+.35*n.y)+bounce)*ao*(.55+.45*glow));" +
    "vec3 hv=normalize(l+vec3(0.,0.,1.));float gls=mix(mix(26.,6.,fd),90.,wet);float sp=pow(max(dot(n,hv),0.),gls)*mix(mix(.10,.012,fd),.55,wet)*fa;c+=sc*sp*sh*2.2;c+=vec3(.35,.5,.75)*wet*.05*max(0.,1.+n.y*3.)*ao;" +
    /* glass: the sun itself is only ever seen here, racing across the panes */
    "if(mt>1.5){vec2 q=vec2(p.x-(W-WX),p.y);vec2 r=q+vec2(vn(q*.12,vec2(99.)),vn(q*.1+4.,vec2(99.)))*1.6;float y=r.y/H;vec3 g=mix(vec3(.60,.76,.92),vec3(.07,.24,.60),smoothstep(.2,1.05,y));float cl=fb(r*vec2(.05,.12)+vec2(time*.02,0.),vec2(300.));g=mix(g,vec3(1.),smoothstep(.52,.8,cl)*.75);" +
    "float tl=.34+.10*fb(vec2(r.x*.22,2.),vec2(99.))+.05*vn(vec2(r.x*1.3,3.),vec2(99.));g=mix(vec3(.025,.05,.04)*(1.+vn(r*2.,vec2(200.))),g,smoothstep(-.012,.012,y-tl));" +
    "g*=.35+.65*glow;vec2 d=(r-vec2(sun.x*WX,sun.y*H));float s=length(d);g+=sc*(7.*smoothstep(1.15,.75,s)+1.9*exp(-s*.75)+.30*exp(-s*.11));" +
    "g=mix(g*.86,vec3(.015,.02,.025),.16);float is=smoothstep(.9,.0,min(q.x-5.6,q.y-14.6));c=g*(1.-.4*is);}" +
    /* heat: glare pours in from the sun's side */
    "vec2 sv=gl_FragCoord.xy/R;float gx=length((sv-vec2(.5+l.x*.75,1.12))*vec2(R.x/R.y,1.));c+=sc*vec3(1.,.86,.62)*.16*exp(-gx*3.2)*glow;" +
    "c*=1.02;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h1(gl_FragCoord.xy+seed)-.5)*.012;gl_FragColor=vec4(c,1.);}";
  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(o)); } return o; }
  function prog(f) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { throw new Error("link"); } return p; }
  function tex(w, h, d, rep) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rep); return t; }
  var main, U = {}, T, P, N = 1024, H = 46;
  try {
    var bp = prog(BAKE); main = prog(FS.replace(/WX/g, "27."));
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    T = tex(N, N, null, gl.REPEAT); var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T, 0);
    gl.viewport(0, 0, N, N); gl.useProgram(bp); gl.uniform2f(gl.getUniformLocation(bp, "res"), N, N); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, T); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    P = tex(1, 1, new Uint8Array(4), gl.CLAMP_TO_EDGE);
    gl.useProgram(main); "T,P,R,H,age,time,glow,seed,S,sun,sc".split(",").forEach(function (n) { U[n] = gl.getUniformLocation(main, n); }); gl.uniform1i(U.T, 0); gl.uniform1i(U.P, 1);
  } catch (e) { if (dbg) { console.log(String(e)); } return; }

  /* paint mask: red = protected, green = still wet */
  var MW = 320, MH = 240, mc = document.createElement("canvas"), mg = mc.getContext("2d"), hits = new Uint8Array(24 * 16), nHit = 0, dirty = true;
  mc.width = MW; mc.height = MH;
  function wipe() { mg.globalAlpha = 1; mg.fillStyle = "#000"; mg.fillRect(0, 0, MW, MH); hits.fill(0); nHit = 0; dirty = true; }
  function dab(x0, y0, x1, y1) {
    var bw = 0.27 * MH, n = 26, i, ax = x0 * MW, ay = y0 * MH, bx = x1 * MW, by = y1 * MH, sx = box.clientWidth / box.clientHeight * MH / MW;
    mg.lineCap = "round"; mg.strokeStyle = "rgb(255,255,0)"; mg.lineWidth = bw * 0.84; mg.beginPath(); mg.moveTo(ax, ay); mg.lineTo(bx + 0.01, by); mg.stroke();
    for (i = 0; i < n; i++) { var o = (i / (n - 1) - 0.5) * bw, wob = Math.sin(i * 12.9) * 3; mg.strokeStyle = "rgba(255,255,0," + (0.55 + 0.45 * Math.abs(Math.sin(i * 7.1))) + ")"; mg.lineWidth = 2 + 2.2 * Math.abs(Math.sin(i * 3.3)); mg.beginPath(); mg.moveTo(ax + wob, ay + o); mg.lineTo(bx + wob, by + o); mg.stroke(); }
    for (i = 0; i <= 8; i++) { var cx = x0 + (x1 - x0) * i / 8, cy = y0 + (y1 - y0) * i / 8, c = Math.floor(cx * 24), r0 = Math.floor((cy - 0.1) * 16), r1 = Math.floor((cy + 0.1) * 16); for (var r = r0; r <= r1; r++) { if (c >= 0 && c < 24 && r >= 0 && r < 16 && !hits[r * 24 + c]) { hits[r * 24 + c] = 1; nHit++; } } }
    dirty = true; return sx;
  }
  var dpr = 1, W0 = 0, H0 = 0, q = 1;
  function size() { W0 = box.clientWidth; H0 = box.clientHeight; dpr = Math.min(1.6, devicePixelRatio || 1) * q; var w = Math.round(W0 * dpr), h = Math.round(H0 * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  var day = 0.16, age = 0, tm = 0, mode = "age", t0 = 0, last = 0, raf = 0, seen = true, bx = 0.2, by = 0.7, tx = bx, ty = by, lx = null, ly = null, held = false, mine = false, fill = 0, slow = 0, frames = 0, DUR = 9.5, DAYS = 5;
  function ease(x) { return x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x); }
  function render() {
    size(); if (!W0) { return; }
    H = W0 / H0 < 1.25 ? 46 : Math.max(36, 46 - (W0 / H0 - 1.25) * 9);
    var d = day % 1, up = Math.sin(Math.PI * Math.min(1, Math.max(0, d))), az = (d - 0.5) * 2.15, el = 0.10 + 0.98 * up;
    var l = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)]; l[2] = Math.max(l[2], 0.16); var m = Math.hypot(l[0], l[1], l[2]);
    var g = ease(up * 3.2), warm = 1 - ease(up * 1.7);
    gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(main);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, P);
    if (dirty) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mc); dirty = false; }
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.H, H); gl.uniform1f(U.age, age); gl.uniform1f(U.time, tm); gl.uniform1f(U.glow, g); gl.uniform1f(U.seed, (tm * 7) % 1);
    gl.uniform3f(U.S, l[0] / m, l[1] / m, l[2] / m); gl.uniform2f(U.sun, 0.05 + d * 1.05, 0.40 + 0.46 * up); var s = 0.12 + 0.88 * g; gl.uniform3f(U.sc, s * 1.06, s * (0.98 - 0.32 * warm), s * (0.88 - 0.55 * warm)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  var STEPS = [[0, "Fresh coat"], [0.14, "Fading"], [0.40, "Chalking"], [0.68, "Cracking and peeling"]], cur = -1;
  function label() {
    var i, k = 0; if (mode === "done") { k = 9; } else if (mode === "paint") { k = 8; } else { for (i = 0; i < 4; i++) { if (age >= STEPS[i][0]) { k = i; } } }
    if (k === cur) { return; } cur = k;
    step.textContent = k === 9 ? "Protected" : k === 8 ? "Your turn" : STEPS[k][1];
    say.textContent = k === 9 ? "Wash, scrape, seal, prime, two full coats." : k === 8 ? "Drag the brush across the wall" : "High-altitude sun, sped up";
    box.classList.toggle("is-paint", k === 8); again.hidden = k !== 9;
  }
  function place() { brush.style.transform = "translate(" + (bx * W0).toFixed(1) + "px," + (by * H0).toFixed(1) + "px)"; }
  function finish() {
    mode = "done"; q = 1; fill = 0.001; label();
    if (cta) { cta.textContent = cta.getAttribute("data-after"); }
    var sel = document.getElementById("home-s"); if (sel && !sel.dataset.touched) { sel.value = "Exterior"; }
    try { gtag("event", "hero_wall_painted"); } catch (e) { /* analytics is optional */ }
  }
  function frame(t) {
    raf = 0; if (!seen || document.hidden) { return; }
    var dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000)); if (last && mode === "age") { frames++; if (t - last > 34) { slow++; } if (frames === 24 && slow > 14 && q > 0.6) { q *= 0.72; frames = slow = 0; } } last = t; tm += dt;
    if (mode === "age") {
      t0 += dt; var x = Math.min(1, t0 / DUR); age = Math.pow(ease(x * 0.94 + 0.03), 0.92); if (x >= 1) { age = 1; }
      day = 0.17 + x * DAYS + 0.05 * Math.sin(x * 9); day = 0.17 + (DAYS + 0.19) * (x < 1 ? 1 - Math.pow(1 - x, 1.5) : 1);
      if (x >= 1) { mode = "paint"; t0 = 0; box.classList.add("on"); bx = tx = -0.12; by = ty = 0.40; }
    } else if (mode === "paint") {
      t0 += dt; day += (0.36 - day % 1) * Math.min(1, dt);
      if (!held && !mine && t0 < 2.2) { var e = ease((t0 - 0.2) / 1.5); tx = -0.12 + 0.62 * e; ty = 0.40 + 0.025 * Math.sin(e * 5); move(true, dt); } else { move(held, dt); }
      if (nHit > 24 * 16 * 0.44) { finish(); }
    } else if (fill > 0 && fill < 1) { fill = Math.min(1, fill + dt * 0.75); var y = (Math.floor(fill * 7) + 0.5) / 7, u = fill * 7 % 1; if (Math.floor(fill * 7) % 2) { u = 1 - u; } dab(Math.max(0, u - 0.25), y, Math.min(1, u + 0.25), y); if (fill >= 1) { mg.globalAlpha = 1; mg.fillStyle = "rgb(255,255,0)"; mg.fillRect(0, 0, MW, MH); dirty = true; box.classList.remove("on"); } }
    else if (fill >= 1) { fill += dt; if (fill < 7) { mg.fillStyle = "rgb(255," + Math.round(255 * Math.max(0.12, 1 - (fill - 1) / 6)) + ",0)"; mg.fillRect(0, 0, MW, MH); dirty = true; } day += dt * 0.012; if (day % 1 > 0.8) { day -= 0.6; } }
    label(); render();
    if (mode === "paint" && !held && t0 > 6 && Math.abs(tx - bx) < 0.001 && frames % 1) { return; }
    raf = requestAnimationFrame(frame);
  }
  function move(down, dt) { var k = 1 - Math.exp(-dt * 16); bx += (tx - bx) * k; by += (ty - by) * k; if (down) { if (lx !== null) { dab(lx, ly, bx, by); } lx = bx; ly = by; } else { lx = null; } place(); }
  function go() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function pos(e) { var r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
  box.addEventListener("pointerdown", function (e) {
    if (e.target.closest("button,a") || mode === "done") { return; }
    if (mode === "age") { age = Math.max(age, 0.8); t0 = 2; mode = "paint"; box.classList.add("on"); if (age < 1) { age = 1; } }
    var p = pos(e); held = mine = true; tx = p[0]; ty = p[1]; bx = tx; by = ty; lx = bx; ly = by; dab(bx - 0.01, by, bx + 0.01, by); place(); try { box.setPointerCapture(e.pointerId); } catch (z) { /* fine */ } go();
  });
  box.addEventListener("dragstart", function (e) { e.preventDefault(); });
  box.addEventListener("pointermove", function (e) { if (mode !== "paint") { return; } if (held || (e.pointerType === "mouse" && t0 > 2.2)) { var p = pos(e); tx = p[0]; ty = p[1]; if (held) { dab(bx, by, tx, ty); bx = lx = tx; by = ly = ty; place(); go(); } else { mine = true; } } });
  ["pointerup", "pointercancel"].forEach(function (n) { box.addEventListener(n, function () { held = false; lx = null; }); });
  brush.addEventListener("keydown", function (e) {
    var d = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]; if (mode !== "paint") { return; }
    if (d) { e.preventDefault(); mine = true; var ox = tx, oy = ty; tx = Math.max(0, Math.min(1, tx + d[0])); ty = Math.max(0.04, Math.min(0.96, ty + d[1])); dab(ox, oy, tx, ty); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); finish(); }
  });
  again.addEventListener("click", function () { wipe(); mine = false; age = 0; t0 = 0; fill = 0; lx = null; mode = "age"; box.classList.remove("on"); label(); go(); step.focus && box.focus({ preventScroll: true }); });
  var sel = document.getElementById("home-s"); if (sel) { sel.addEventListener("change", function () { sel.dataset.touched = "1"; }); }
  document.addEventListener("visibilitychange", go);
  if ("IntersectionObserver" in window) { new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (dbg) { seen = false; } if (seen) { go(); } }, { threshold: 0.05 }).observe(box); }
  addEventListener("resize", function () { if (!raf) { render(); place(); } });
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); seen = false; cv.style.opacity = 0; });
  wipe();
  if (dbg) { mode = "dbg"; seen = false; age = +dbg[1]; var dd = /day=([\d.]+)/.exec(location.search); day = dd ? +dd[1] : 0.3; if (/mask/.test(location.search)) { dab(0, 0.3, 0.7, 0.33); dab(0.1, 0.52, 0.6, 0.5); } render(); cv.style.opacity = 1; label(); return; }
  if (calm) { age = 1; day = 0.36; mode = "paint"; t0 = 9; bx = tx = 0.3; by = ty = 0.42; dab(0, 0.42, 0.3, 0.42); label(); render(); place(); box.classList.add("on"); cv.style.opacity = 1; go(); return; }
  label(); render(); cv.style.opacity = 1; go();
})();
