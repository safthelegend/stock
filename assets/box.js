/* ============================================================================
   The cardboard mascot — one component for every page
   ----------------------------------------------------------------------------
   The front page's 3D mascot (site.js, createMascotBox) seen head-on, filled
   in kraft cardboard: a wide box, its lid's top face as a strip above a thin
   lid edge, the front tapering slightly towards the floor, chevron eyes and
   an orange smile low on the front. The outline is drawn here from that
   renderer's own camera and box, so the two cannot drift apart: same
   proportions, same face, same lid on its rear hinge.

   Load after assets/site.js (it adds to the same STB global). No build step.

     STB.box(opts)            -> the box's <svg> markup
       acc:   ["tophat", "bowtie", "flag", "hardhat", "beanie", "glasses"]
       open:  true             lid open (and any items show)
       items: ["apple", "milk", "banana"]   food in the open box
       face:  "happy" | "wow" | "lost"
       label: "..."            gives it role="img" and this aria-label;
                               without one it is decorative (aria-hidden)
       flag:  "#hex"           the pennant's colour (school flag)
       tone:  "green"          the logo's green instead of kraft
       cls:   "extra classes"
     STB.boxFace(opts)        -> the same box, small, for avatars and icons
       tone:  "green"          the logo's two colours
       tint: "#hex"            the cardboard colour
       ink:  "#hex"            the outline and eyes (the logo's green: #3B592A)
     STB.initBoxes(root)      fills every [data-box] element:
       data-acc="tophat bowtie" data-open data-items="apple milk"
       data-face="wow" data-label="..." data-flag="#hex" data-tone="green"
       data-face-only data-tint data-ink
     STB.boxFlaps(svg, open)  opens or shuts the lid
     STB.boxBurst(svg)        opens the lid for a moment, then shuts it
     STB.boxHop(svg)          one small hop
     STB.boxSetFace(svg, f)   swap the face: happy, wow or lost
     STB.polishScene(svg)     a process scene (STB.processScene, site.js) with
                              this box in place of its flat one, the community
                              fridge in place of the food bank, and a shirt on
                              the student. Style it inside a .postcard.
     STB.sceneLid(el, key)    plays that box's lid in step with the scene's
                              six-second loop; returns a function that stops it

   Motion (blink, hop, lid, items) stops under prefers-reduced-motion: the
   lid then jumps straight to open or shut. Styles: assets/cardboard.css.
   ========================================================================= */
(function (global) {
  "use strict";
  var STB = global.STB || (global.STB = {});
  var uid = 0;
  var reduced = !!STB.reduced || matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- the front page's box and camera (site.js, BOX) ----------
     Body 1.6 x 1.2 x 1.2, lid 0.08 thick hinged on the rear top edge, camera
     at (0, 0.85, 5.1) looking down at the box with a 35 degree field of view,
     at yaw 0. Points come out in the renderer's pixels on a 600px canvas. */
  var HW = 0.8, HH = 0.6, HD = 0.6, D = 1.2, LT = 0.08;
  var CAM_Y = 0.85, CAM_Z = 5.1, GROUP_Y = -0.45, SIZE = 600;
  var pitch = Math.atan2(CAM_Y, CAM_Z), cp = Math.cos(pitch), sp = Math.sin(pitch);
  var focal = (SIZE / 2) / Math.tan(35 * Math.PI / 360);
  function project(p) {
    var y = p[1] + GROUP_Y - CAM_Y, z = p[2] - CAM_Z;
    var yv = y * cp - z * sp, d = -(y * sp + z * cp);
    return [SIZE / 2 + focal * p[0] / d, SIZE / 2 - focal * yv / d];
  }
  /* A point on the lid, from its hinge space to box space, at angle a. */
  function lidPoint(p, a) {
    var ca = Math.cos(a), sa = Math.sin(a);
    return [p[0], HH + (p[1] * ca + p[2] * sa), -HD + (-p[1] * sa + p[2] * ca)];
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  function poly(q) { return "M" + q.map(function (p) { return f1(p[0]) + " " + f1(p[1]); }).join(" L") + " Z"; }
  function area(q) {
    for (var s = 0, i = 0; i < q.length; i++) { var a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; }
    return s;
  }

  var FRONT = [[-HW, -HH, HD], [HW, -HH, HD], [HW, HH, HD], [-HW, HH, HD]].map(project);   /* bl br tr tl */
  var RIM = [[-HW, HH, -HD], [HW, HH, -HD], [HW, HH, HD], [-HW, HH, HD]].map(project);      /* the opening */
  var FACING = area(FRONT) > 0;
  var LID = {
    front: [[-HW, 0, D], [HW, 0, D], [HW, LT, D], [-HW, LT, D]],
    top: [[-HW, LT, 0], [-HW, LT, D], [HW, LT, D], [HW, LT, 0]],
    under: [[-HW, 0, D], [-HW, 0, 0], [HW, 0, 0], [HW, 0, D]],
    tapeTop: [[-0.12, LT, 0], [-0.12, LT, D], [0.12, LT, D], [0.12, LT, 0]],
    tapeFront: [[-0.12, 0, D], [0.12, 0, D], [0.12, LT, D], [-0.12, LT, D]]
  };
  var OPEN = 40 * Math.PI / 180;   /* the hero opens to 60; 40 keeps the open box compact */
  /* The lid's faces at angle a: the top while it faces the camera, its
     underside once it has turned past, and the front edge always. */
  function lidPaths(a) {
    var q = {}, k;
    for (k in LID) q[k] = LID[k].map(function (p) { return project(lidPoint(p, a)); });
    var topShows = (area(q.top) > 0) === FACING;
    return {
      top: topShows ? poly(q.top) : "", tapeTop: topShows ? poly(q.tapeTop) : "",
      under: topShows ? "" : poly(q.under),
      front: poly(q.front), tapeFront: poly(q.tapeFront)
    };
  }

  /* The face, in the 512-unit space the renderer's face texture uses, laid
     on the front panel exactly as drawFace() lays it. */
  var TL = FRONT[3], TR = FRONT[2], BL = FRONT[0];
  function at(u, v) {
    u /= 512; v /= 512;
    return [TL[0] + u * (TR[0] - TL[0]) + v * (BL[0] - TL[0]), TL[1] + u * (TR[1] - TL[1]) + v * (BL[1] - TL[1])];
  }
  function line(list) { return "M" + list.map(function (p) { var s = at(p[0], p[1]); return f1(s[0]) + " " + f1(s[1]); }).join(" L"); }
  function curve(a, c, b) {
    var A = at(a[0], a[1]), C = at(c[0], c[1]), B = at(b[0], b[1]);
    return "M" + f1(A[0]) + " " + f1(A[1]) + " Q" + f1(C[0]) + " " + f1(C[1]) + " " + f1(B[0]) + " " + f1(B[1]);
  }
  var FACE_W = f1(Math.hypot(TR[0] - TL[0], TR[1] - TL[1]) * 26 / 512);   /* the renderer's stroke ratio */
  var wobble = [];
  for (var wi = 0; wi <= 16; wi++) wobble.push([212 + wi / 16 * 88, 398 + 7 * Math.sin(wi / 16 * Math.PI * 4)]);
  var O = at(256, 392);
  var FACES = {
    happy: {
      eyes: [line([[110, 320], [165, 258], [220, 320]]), line([[292, 320], [347, 258], [402, 320]])],
      mouth: '<path class="bx-smile" d="' + curve([192, 372], [256, 422], [320, 372]) + '"/>'
    },
    wow: {
      eyes: [line([[110, 312], [165, 250], [220, 312]]), line([[292, 312], [347, 250], [402, 312]])],
      mouth: '<ellipse class="bx-o" cx="' + f1(O[0]) + '" cy="' + f1(O[1]) + '" rx="20" ry="24"/>'
    },
    lost: {   /* the site's own worried face: slanted eyes, a wavy mouth */
      eyes: [line([[110, 314], [165, 300], [220, 270]]), line([[292, 270], [347, 300], [402, 314]])],
      mouth: '<path class="bx-smile" d="' + line(wobble) + '"/>'
    }
  };

  /* Contact shadow: the renderer's, from the base's screen footprint. */
  var BASE = [[-HW, -HH, -HD], [HW, -HH, -HD], [HW, -HH, HD], [-HW, -HH, HD]].map(project);
  var bx0 = Math.min.apply(0, BASE.map(function (p) { return p[0]; })), bx1 = Math.max.apply(0, BASE.map(function (p) { return p[0]; }));
  var by0 = Math.min.apply(0, BASE.map(function (p) { return p[1]; })), by1 = Math.max.apply(0, BASE.map(function (p) { return p[1]; }));
  var GROUND = { cx: f1((bx0 + bx1) / 2), cy: f1(by1 - (by1 - by0) * 0.15), rx: f1((bx1 - bx0) * 0.62), ry: f1((by1 - by0) * 0.42) };
  var FOOT = [f1((bx0 + bx1) / 2), f1(by1)];   /* the hop pivots here */

  /* Everything sits in this square whatever the box wears, so boxes drawn
     side by side always come out the same size. The box is 335 x 281 of it,
     centred, with room above for a hat, an open lid or food. */
  var VB = "50 70 500 500";

  var ACC = {
    tophat:
      '<g class="bx-acc bx-acc-tophat">' +
        '<ellipse class="bx-ink-fill" cx="300" cy="262" rx="88" ry="13"/>' +
        '<path class="bx-ink-fill" d="M250 262 L256 144 Q256 134 266 134 H334 Q344 134 344 144 L350 262 Z"/>' +
        '<path class="bx-band" d="M253 212 H347 L348.5 238 H251.5 Z"/>' +
        '<path class="bx-shine" d="M270 150 V198"/>' +
      '</g>',
    hardhat:
      '<g class="bx-acc bx-acc-hardhat">' +
        '<path class="bx-hat-y" d="M216 262 Q216 172 300 172 Q384 172 384 262 Z"/>' +
        '<path class="bx-line" d="M300 174 V260 M268 182 Q258 216 258 260 M332 182 Q342 216 342 260"/>' +
        '<path class="bx-hat-y" d="M188 260 H412 Q420 280 400 280 H200 Q180 280 188 260 Z"/>' +
      '</g>',
    beanie:
      '<g class="bx-acc bx-acc-beanie">' +
        '<path class="bx-green" d="M222 258 Q222 172 300 172 Q378 172 378 258 Z"/>' +
        '<rect class="bx-green-2" x="212" y="238" width="176" height="34" rx="12"/>' +
        '<path class="bx-rib" d="M230 245 V265 M248 245 V265 M266 245 V265 M284 245 V265 M302 245 V265 M320 245 V265 M338 245 V265 M356 245 V265 M372 245 V265"/>' +
        '<circle class="bx-band" cx="300" cy="164" r="19"/>' +
      '</g>',
    glasses:
      '<g class="bx-acc bx-acc-glasses">' +
        '<circle class="bx-lens" cx="244" cy="414" r="48"/><circle class="bx-lens" cx="364" cy="414" r="48"/>' +
        '<path class="bx-line" d="M292 410 Q304 396 316 410 M196 406 L140 390 M412 406 L462 390"/>' +
      '</g>',
    bowtie:
      '<g class="bx-acc bx-acc-bowtie">' +
        '<path class="bx-band" d="M300 502 L264 486 Q256 502 264 518 Z"/>' +
        '<path class="bx-band" d="M300 502 L336 486 Q344 502 336 518 Z"/>' +
        '<rect class="bx-band-2" x="289" y="491" width="22" height="22" rx="6"/>' +
      '</g>',
    flag:
      '<g class="bx-acc bx-acc-flag">' +
        '<path class="bx-arm" d="M466 430 Q494 424 506 396"/>' +
        '<path class="bx-pole" d="M510 522 V150"/>' +
        '<path class="bx-pennant" d="M514 154 L544 170 L514 186 Z" style="fill:var(--bx-flag, #2E5A22)"/>' +
        '<circle class="bx-band" cx="510" cy="146" r="7"/>' +
      '</g>'
  };
  /* Food in an open box, drawn where it rests once popped out; shut, it sits
     lower, hidden behind the front panel (cardboard.css). */
  var ITEMS = {
    apple:
      '<g class="bx-item" style="--d:0ms">' +
        '<path class="bx-stem" d="M232 184 Q234 168 240 160"/>' +
        '<path class="bx-leaf" d="M238 170 Q256 152 272 164 Q256 180 238 170 Z"/>' +
        '<path class="bx-apple" d="M232 184 C208 166 182 186 186 214 C190 242 214 254 232 244 C250 254 274 242 278 214 C282 186 256 166 232 184 Z"/>' +
        '<path class="bx-shine" d="M206 202 Q200 214 204 226"/>' +
      '</g>',
    milk:
      '<g class="bx-item" style="--d:110ms">' +
        '<path class="bx-milk" d="M274 166 L288 146 H312 L326 166 V266 H274 Z"/>' +
        '<path class="bx-line" d="M274 166 H326 M288 146 L300 166 L312 146"/>' +
        '<rect class="bx-milk-band" x="274" y="196" width="52" height="22"/>' +
      '</g>',
    banana:
      '<g class="bx-item" style="--d:220ms">' +
        '<path class="bx-banana" d="M340 252 C380 244 404 210 400 166 Q412 162 416 170 C424 218 392 264 344 266 Q330 260 340 252 Z"/>' +
        '<path class="bx-stem" d="M400 166 L398 154"/>' +
      '</g>'
  };
  var POP_LINES = '<g class="bx-pops"><path d="M176 172 Q164 188 168 206"/><path d="M188 146 L178 136"/>' +
    '<path d="M430 162 Q444 178 440 198"/><path d="M414 140 L424 130"/></g>';

  function list(v) { return Array.isArray(v) ? v : String(v || "").split(/[\s,]+/).filter(Boolean); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  function a11y(label) {
    return label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true" focusable="false"';
  }
  function lidMarkup(a) {
    var L = lidPaths(a);
    return '<g class="bx-lid">' +
      '<path class="bx-under" d="' + L.under + '"/>' +
      '<path class="bx-top" d="' + L.top + '"/><path class="bx-tape" d="' + L.tapeTop + '"/>' +
      '<path class="bx-lid-edge" d="' + L.front + '"/><path class="bx-tape" d="' + L.tapeFront + '"/></g>';
  }

  /* "green" -> " bx-tone-green"; anything else adds nothing */
  function tone(t) { return t === "green" ? " bx-tone-green" : ""; }

  function box(opts) {
    opts = opts || {};
    var id = "bx" + (++uid), acc = list(opts.acc), items = list(opts.items);
    var face = FACES[opts.face] || FACES.happy;
    var blink = (-Math.random() * 5).toFixed(2) + "s";
    var has = function (k) { return acc.indexOf(k) > -1; };
    var style = "--bx-foot:" + FOOT[0] + "px " + FOOT[1] + "px;" + (opts.flag ? "--bx-flag:" + esc(opts.flag) + ";" : "");
    return '<svg class="bx' + tone(opts.tone) + (opts.cls ? " " + opts.cls : "") + '" viewBox="' + VB + '" xmlns="http://www.w3.org/2000/svg"' +
      a11y(opts.label) + ' data-open="' + (opts.open ? "true" : "false") + '" style="' + style + '">' +
      '<defs>' +
        '<radialGradient id="' + id + 'g"><stop offset="0" class="bx-g0"/><stop offset="0.55" class="bx-g0"/><stop offset="1" class="bx-g1"/></radialGradient>' +
        '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0.5" class="bx-shade-0"/><stop offset="1" class="bx-shade-1"/></linearGradient>' +
      '</defs>' +
      '<ellipse class="bx-ground" cx="' + GROUND.cx + '" cy="' + GROUND.cy + '" rx="' + GROUND.rx + '" ry="' + GROUND.ry + '" fill="url(#' + id + 'g)"/>' +
      '<g class="bx-body">' +
        (has("flag") ? ACC.flag : "") +
        '<path class="bx-hole" d="' + poly(RIM) + '"/>' +
        lidMarkup(opts.open ? OPEN : 0) +
        (items.length ? '<g class="bx-items">' + items.map(function (k) { return ITEMS[k] || ""; }).join("") + POP_LINES + '</g>' : "") +
        '<path class="bx-front" d="' + poly(FRONT) + '"/>' +
        '<path class="bx-shade" d="' + poly(FRONT) + '" fill="url(#' + id + 'f)"/>' +
        '<g class="bx-face">' +
          '<g class="bx-eyes" style="animation-delay:' + blink + '"><path d="' + face.eyes[0] + '"/><path d="' + face.eyes[1] + '"/></g>' +
          face.mouth +
        '</g>' +
        ["glasses", "bowtie", "tophat", "hardhat", "beanie"].filter(has).map(function (k) { return ACC[k]; }).join("") +
      '</g></svg>';
  }

  /* The same box, small: the shut lid, the front and the face, with strokes
     thickened so it still reads at 20px. For avatars, bullets and icons. */
  var MINI = (function () {
    var L = lidPaths(0), x0 = FRONT[3][0] - 2, s = 44 / (FRONT[2][0] - FRONT[3][0] + 4);
    var top = project(lidPoint([0, LT, 0], 0))[1], y0 = top - (48 / s - (FRONT[0][1] - top)) / 2;
    return '<g transform="scale(' + s.toFixed(5) + ') translate(' + f1(-x0 + 2 / s) + ' ' + f1(-y0) + ')">' +
      '<path class="bxm-lid" d="' + L.top + '"/><path class="bxm-lid bxm-lid-shade" d="' + L.top + '"/>' +
      '<path class="bxm-body" d="' + L.front + '"/>' +
      '<path class="bxm-body" d="' + poly(FRONT) + '"/>' +
      '<g class="bxm-eyes"><path d="' + FACES.happy.eyes[0] + '"/><path d="' + FACES.happy.eyes[1] + '"/></g>' +
      '<path class="bxm-smile" d="' + curve([192, 372], [256, 422], [320, 372]) + '"/></g>';
  })();
  function boxFace(opts) {
    opts = opts || {};
    var css = (opts.tint ? "--bx-tint:" + esc(opts.tint) + ";" : "") + (opts.ink ? "--bx-ink:" + esc(opts.ink) + ";" : "");
    var tint = css ? ' style="' + css + '"' : "";
    return '<svg class="bx-mini' + tone(opts.tone) + (opts.cls ? " " + opts.cls : "") + '" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"' +
      a11y(opts.label) + tint + '>' + MINI + '</svg>';
  }

  function initBoxes(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll("[data-box]"), function (el) {
      if (el.dataset.boxInit) return;
      el.dataset.boxInit = "1";
      var label = el.getAttribute("data-label"), t = el.getAttribute("data-tone");
      el.innerHTML = el.hasAttribute("data-face-only")
        ? boxFace({ tint: el.getAttribute("data-tint"), ink: el.getAttribute("data-ink"), tone: t, label: label })
        : box({ tone: t,
            acc: el.getAttribute("data-acc"), items: el.getAttribute("data-items"),
            open: el.hasAttribute("data-open"), face: el.getAttribute("data-face") || undefined,
            flag: el.getAttribute("data-flag"), label: label, cls: el.getAttribute("data-box-class") || ""
          });
    });
  }

  function svgOf(el) { return !el ? null : el.tagName && el.tagName.toLowerCase() === "svg" ? el : el.querySelector("svg.bx"); }

  /* The lid swings on its hinge: each frame re-projects it at the next angle,
     overshooting a touch on the way open. Reduced motion: straight there. */
  var lidState = typeof WeakMap === "function" ? new WeakMap() : null;
  function setLid(s, a) {
    var L = lidPaths(a), g = s.querySelector(".bx-lid");
    if (!g) return;
    var p = g.children;
    p[0].setAttribute("d", L.under); p[1].setAttribute("d", L.top); p[2].setAttribute("d", L.tapeTop);
    p[3].setAttribute("d", L.front); p[4].setAttribute("d", L.tapeFront);
  }
  function swingLid(s, open) {
    var st = (lidState && lidState.get(s)) || { a: s.getAttribute("data-open") === "true" ? OPEN : 0, raf: 0 };
    var from = st.a, to = open ? OPEN : 0, t0 = performance.now(), ms = open ? 560 : 380;
    cancelAnimationFrame(st.raf);
    if (reduced || from === to) { st.a = to; setLid(s, to); if (lidState) lidState.set(s, st); return; }
    function ease(t) { return open ? 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2) : t * t * (3 - 2 * t); }
    (function step(now) {
      var t = Math.min(1, (now - t0) / ms);
      st.a = from + (to - from) * ease(t);
      setLid(s, st.a);
      if (t < 1) st.raf = requestAnimationFrame(step); else st.a = to;
    })(t0);
    if (lidState) lidState.set(s, st);
  }
  function boxFlaps(el, open) {
    var s = svgOf(el);
    if (!s) return;
    s.setAttribute("data-open", open ? "true" : "false");
    swingLid(s, !!open);
  }
  var bursts = typeof WeakMap === "function" ? new WeakMap() : null;
  function boxBurst(el, ms) {
    var s = svgOf(el);
    if (!s || reduced) return;
    if (bursts && bursts.get(s)) clearTimeout(bursts.get(s));
    boxFlaps(s, true);
    var t = setTimeout(function () { boxFlaps(s, false); }, ms || 2400);
    if (bursts) bursts.set(s, t);
  }
  function boxHop(el) {
    var s = svgOf(el);
    if (!s || reduced) return;
    s.classList.remove("is-hop");
    void s.getBoundingClientRect();
    s.classList.add("is-hop");
  }

  /* Swap the face on a box that's already drawn (happy, wow or lost). The
     eyes keep their blink timing. */
  function boxSetFace(el, name) {
    var s = svgOf(el), face = FACES[name];
    if (!s || !face) return;
    var g = s.querySelector(".bx-face"), eyes = g && g.querySelector(".bx-eyes");
    if (!g || !eyes) return;
    eyes.children[0].setAttribute("d", face.eyes[0]);
    eyes.children[1].setAttribute("d", face.eyes[1]);
    Array.prototype.slice.call(g.children).forEach(function (n) { if (n !== eyes) g.removeChild(n); });
    g.insertAdjacentHTML("beforeend", face.mouth);
    s.setAttribute("data-face", name);
  }

  /* ---------- the process scenes, polished ----------
     The scenes' flat outline box becomes this box (same place, same size) in
     the logo's green, and the food bank becomes the community fridge from
     the Tracking cover. */
  var FRIDGE = '<svg class="sc-fridge" x="172" y="46" width="58" height="89.6" viewBox="0 0 110 170" overflow="visible">' +
    '<path d="M14 34 V168 M96 34 V168" fill="none" stroke="#2B170A" stroke-width="5"/> <path d="M3 36 L55 12 L107 36 Z" fill="#CB9152" stroke="#2B170A" stroke-width="4"/> <rect x="25" y="46" width="60" height="122" rx="8" fill="#EAF2DE" stroke="#2B170A" stroke-width="4"/> <path d="M25 90 H85" fill="none" stroke="#2B170A" stroke-width="3.5"/> <path d="M75 58 V78 M75 102 V128" fill="none" stroke="#2B170A" stroke-width="5"/> <path d="M49 148 C40 141 35 137 35 131 C35 126 39 123 43 123 C45.5 123 47.6 124.4 49 126.6 C50.4 124.4 52.5 123 55 123 C59 123 63 126 63 131 C63 137 58 141 49 148 Z" fill="#E8871E" stroke="#2B170A" stroke-width="3"/></svg>';
  var masks = 0;
  function polishScene(scene) {
    if (!scene) return;
    Array.prototype.forEach.call(scene.querySelectorAll('svg[viewBox="0 0 300 260"]'), function (host) {
      var x = +host.getAttribute("x"), y = +host.getAttribute("y"), w = +host.getAttribute("width");
      /* the flat box's body runs x 20 to 280 and ends at y 220 of its 300 x 260
         drawing; this box's front is 0.1656 to 0.8344 of its square and ends
         at 0.9144 */
      var x0 = x + w * 20 / 300, x1 = x + w * 280 / 300, foot = y + w * 220 / 300;
      var S = (x1 - x0) / 0.6688, bx = x0 - 0.1656 * S, by = foot - 0.9144 * S;
      host.insertAdjacentHTML("afterend", box({ tone: "green", cls: "sc-bx" }));
      var b = host.nextElementSibling;
      b.setAttribute("x", bx.toFixed(1)); b.setAttribute("y", by.toFixed(1));
      b.setAttribute("width", S.toFixed(1)); b.setAttribute("height", S.toFixed(1));
      b.style.width = S.toFixed(1) + "px"; b.style.height = S.toFixed(1) + "px";
      host.remove();
      /* Food that goes into the box is drawn over it, so the open lid can't
         hide it, and masked out where it passes the front panel, so it
         drops in. */
      var food = scene.querySelectorAll(".sc-apple, .sc-banana, .sc-ice"), group = b.closest(".sc-box");
      if (food.length && group) {
        var id = "scFood" + (++masks), k = S / 500;
        var fx0 = bx + (132.8 - 50) * k, fx1 = bx + (467.2 - 50) * k, fy0 = by + (289.7 - 70) * k;
        group.insertAdjacentHTML("afterend",
          '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-40" y="-60" width="320" height="260">' +
          '<rect x="-40" y="-60" width="320" height="260" fill="#fff"/>' +
          '<rect x="' + (fx0 - 1).toFixed(1) + '" y="' + fy0.toFixed(1) + '" width="' + (fx1 - fx0 + 2).toFixed(1) + '" height="120" fill="#000"/></mask>' +
          '<g mask="url(#' + id + ')"></g>');
        var into = group.nextElementSibling.nextElementSibling;
        Array.prototype.forEach.call(food, function (f) { into.appendChild(f); });
      }
    });
    var bank = scene.querySelector(".sc-bank");
    if (bank) bank.innerHTML = FRIDGE;
    var body = scene.querySelector(".sc-walker path.limb:not(.leg)");
    if (body) body.outerHTML = '<path class="sc-shirt" d="M33.5 113 L34.3 98.5 Q35 93.6 40 93.6 Q45 93.6 45.7 98.5 L46.5 113 Z"/>';
  }

  /* The lid opens while the food goes in (collect, pack), and to cheer on
     the post scene: [open at, shut at] in ms of the scene's 6 s loop. */
  var SCENE_LID = { collect: [500, 3600], pack: [650, 2650], post: [2500, 4300] };
  function sceneLid(el, key) {
    var b = el && el.querySelector(".sc-bx"), t = SCENE_LID[key], ids = [];
    if (b) boxFlaps(b, false);
    if (!b || !t || reduced) return function () {};
    (function loop() {
      ids = [setTimeout(function () { boxFlaps(b, true); }, t[0]),
             setTimeout(function () { boxFlaps(b, false); }, t[1]),
             setTimeout(loop, 6000)];
    })();
    return function () { ids.forEach(clearTimeout); boxFlaps(b, false); };
  }

  STB.box = box;
  STB.boxSetFace = boxSetFace;
  STB.boxFace = boxFace;
  STB.initBoxes = initBoxes;
  STB.boxFlaps = boxFlaps;
  STB.boxBurst = boxBurst;
  STB.boxHop = boxHop;
  STB.polishScene = polishScene;
  STB.sceneLid = sceneLid;
  initBoxes(document);
})(window);
