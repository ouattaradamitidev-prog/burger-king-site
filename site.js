/* Burger King Abidjan, démo éducative, version 2.
   scrollcraft.js gère le scroll ; ici : l'assemblage, le composeur, la carte et le bon. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var KEY = 'bk-demo-2', store = { get: function () { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { return {} } }, set: function (v) { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch (e) { } } };

  /* couches, en fractions de la largeur du burger : w largeur, sink enfoncement, t épaisseur */
  var ING = {
    bottom:  { n: 'Pain',       w: 1.00, sink: 0,    t: .205, s: 'toasté côté mie' },
    pickle:  { n: 'Cornichons', w: .84,  sink: .03,  t: .045, s: 'pour le croquant', d: 'Croquants, un peu acides.' },
    patty:   { n: 'Bœuf',       w: 1.03, sink: .05,  t: .185, s: 'saisi à la flamme', d: 'Le steak grillé. Un, deux, trois.' },
    cheese:  { n: 'Cheddar',    w: 1.05, sink: .155, t: .03,  s: 'il fond déjà', d: 'Il fond sur ce qu’il trouve.' },
    bacon:   { n: 'Bacon',      w: 1.05, sink: .07,  t: .055, s: 'bien grillé', d: 'Fumé, grillé, cassant.' },
    onion:   { n: 'Oignon',     w: .95,  sink: .04,  t: .05,  s: 'rouge et cru', d: 'Rouge, en rondelles.' },
    tomato:  { n: 'Tomate',     w: .98,  sink: .04,  t: .075, s: 'deux tranches', d: 'Deux belles tranches.' },
    lettuce: { n: 'Salade',     w: 1.12, sink: .10,  t: .10,  s: 'elle dépasse, exprès', d: 'Frisée, elle dépasse exprès.' },
    top:     { n: 'Pain',       w: 1.02, sink: .03,  t: .44,  s: 'et le couvercle' }
  };
  var layer = function (k) { var i = new Image(); i.src = 'assets/i-' + k + '.webp'; i.alt = ''; i.decoding = 'async'; i.draggable = false; i.dataset.k = k; i.style.width = ING[k].w * 100 + '%'; i.style.left = (1 - ING[k].w) * 50 + '%'; return i; };
  var levels = function (a) { var y = 0; return a.map(function (k) { var at = y - ING[k].sink; y += ING[k].t; return at; }); };
  var total = function (a) { return a.reduce(function (s, k) { return s + ING[k].t; }, .05); };

  /* un seul éclair à la fois, jamais deux rapprochés */
  var lastFlash = -9999;
  function eclair(name) {
    var e = $('[data-eclair="' + name + '"]'), t = performance.now();
    if (calm.matches || !e || !e.animate || t - lastFlash < 1200) return;
    lastFlash = t; e.animate([{ opacity: .9 }, { opacity: .65, offset: .1 }, { opacity: 0 }], { duration: 600, easing: 'cubic-bezier(.2,.7,.3,1)' });
  }

  /* ---------------------------------------------- état et bon ---- */
  var PICKS = ['patty', 'cheese', 'bacon', 'lettuce', 'tomato', 'onion', 'pickle'], MAX = 9, START = ['patty', 'cheese', 'lettuce'];
  var valid = function (a) { return Array.isArray(a) ? a.filter(function (k) { return PICKS.indexOf(k) > -1; }).slice(0, MAX) : null; };
  var saved = store.get(), mine = valid(saved.mine) || START.slice();
  var items = Array.isArray(saved.items) ? saved.items.filter(function (i) { return i && typeof i.n === 'string' && i.q > 0; }).map(function (i) { return { n: i.n.slice(0, 40), q: Math.min(20, i.q | 0), k: valid(i.k) }; }) : [];
  var save = function () { store.set({ mine: mine, items: items }); };
  var count = function (k, a) { return a.filter(function (x) { return x === k; }).length; };
  var full = function (a) { return ['bottom'].concat(a, 'top'); };
  function naming(a) {
    var b = count('patty', a), c = count('cheese', a);
    if (!a.length) return 'Le Pain Sec';
    if (b >= 3) return 'Le Yopougon';
    if (a.length >= 7) return 'Le Treichville';
    if (!b) return count('bacon', a) ? 'Le Vridi' : 'Le Jardin';
    if (b === 2) return 'Le Marcory';
    if (count('bacon', a)) return 'Le Cocody';
    if (c >= 2) return 'Le Koumassi';
    if (count('onion', a) && count('pickle', a)) return 'Le Port-Bouët';
    return 'Le Plateau';
  }
  function recipe(a) { var seen = []; a.forEach(function (k) { if (seen.indexOf(k) < 0) seen.push(k); }); return seen.map(function (k) { var c = count(k, a); return ING[k].n.toLowerCase() + (c > 1 ? ' ×' + c : ''); }).join(', '); }

  var small = $('[data-lines]'), big = $('[data-lines-final]'), bonTitle = $('[data-bon-title]'), writing = -1, fresh = null;
  function lines(ul, empty) {
    ul.textContent = '';
    if (!items.length) { ul.appendChild(el('li', 'vide', empty)); return; }
    items.forEach(function (it, i) {
      var li = el('li'), n = el('span', fresh === it ? 'ecrit' : '', (it.q > 1 ? it.q + ' × ' : '') + it.n), b = el('button', '', '−');
      b.type = 'button'; b.setAttribute('aria-label', 'Retirer ' + it.n);
      b.addEventListener('click', function () { if (--it.q < 1) items.splice(i, 1); bon(); var nx = $$('button', ul)[Math.min(i, items.length - 1)]; if (nx) nx.focus(); });
      li.append(n, b); if (it.k) li.appendChild(el('small', '', recipe(it.k) || 'du pain, et c’est tout')); ul.appendChild(li);
    });
  }
  function bon() {
    var q = items.reduce(function (s, i) { return s + i.q; }, 0);
    if (writing < 0) { bonTitle.textContent = 'Ta commande'; lines(small, 'Rien pour l’instant. Compose un burger, ou touche un + sur la carte.'); if (fresh) small.scrollTop = small.scrollHeight; }
    lines(big, 'Ton bon est vide. On y met ton burger ?');
    $('[data-count]').textContent = q; $('[data-bon-open]').setAttribute('aria-label', 'Ton bon, ' + q + (q > 1 ? ' articles' : ' article'));
    $('[data-tampon]').classList.remove('pose');
    stack($('[data-final]'), full(lastBurger()), null); fresh = null; save();
  }
  function lastBurger() { for (var i = items.length - 1; i >= 0; i--) if (items[i].k) return items[i].k; return mine; }
  function add(n, k) {
    var it = items.filter(function (i) { return i.n === n && String(i.k || '') === String(k || ''); })[0];
    if (it) it.q = Math.min(20, it.q + 1); else items.push(it = { n: n, q: 1, k: k || null });
    fresh = it; bon();
  }
  var say = function (b, t) { var o = b.dataset.t || (b.dataset.t = b.textContent); b.textContent = t; clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = o; }, 1300); };

  /* --------------------------------- 2 · le burger se monte au scroll ---- */
  var ORDER = ['bottom', 'pickle', 'patty', 'cheese', 'bacon', 'onion', 'tomato', 'lettuce', 'top'];
  /* départ : x en largeur de scène, y en hauteur d'écran, rotation, échelle */
  var FROM = [[0, .5, -8, 1.05], [-.34, -.25, 26, .85], [.19, .02, -18, 1.1], [-.16, -.50, 18, .9], [.17, -.42, -24, .85], [-.42, -.62, -14, .8], [.20, -.70, 20, .92], [-.13, -.82, -10, 1.08], [.04, -.60, 9, 1.15]];
  var act = $('.monte'), box = $('[data-assembly]'), word = $('[data-word]'), note = $('[data-note]');
  var sheets = ORDER.map(function (k) { var i = layer(k); box.appendChild(i); return i; }), lv = levels(ORDER);
  var vw = innerWidth, vh = innerHeight, bw = 1, lastP = -1, lastI = -2, wide = {};
  var back = function (x) { var c = 1.1, u = x - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
  function assemble(p) {
    var now = -1, phone = vw <= 860;
    sheets.forEach(function (e, i) {
      var k = clamp((p - (.12 + i * .076)) / .13, 0, 1), m = back(k), f = FROM[i], bob = (1 - k) * Math.sin(p * 13 + i * 1.7);
      var rest = -lv[i] * bw, sc = phone ? .85 : .72, tx = f[0] * vw * sc * (1 - m) + bob * 9, ty = rest + (f[1] * vh * (phone ? .8 : 1) - rest * .35) * (1 - m) - bob * 10;
      var q = Math.exp(-Math.pow((p - .862) / .015, 2)) * .07, s = 1 + (f[3] - 1) * (1 - m);
      e.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + (ty * (1 - q)).toFixed(1) + 'px,0) rotate(' + ((f[2] + bob * 5) * (1 - m)).toFixed(2) + 'deg) scale(' + (s * (1 + q * .5)).toFixed(3) + ',' + (s * (1 - q)).toFixed(3) + ')';
      if (k >= .4) now = i;
    });
    var show = p > .858 ? -1 : now;
    if (show !== lastI) {
      lastI = show; word.textContent = show < 0 ? '' : ING[ORDER[show]].n; note.textContent = show < 0 ? '' : ING[ORDER[show]].s;
      if (show >= 0) { fit(word.textContent); if (word.animate) word.parentNode.animate([{ opacity: .15, transform: 'translateY(.5rem)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.23,1,.32,1)' }); }
    }
    write(p > .02 && p < .995 ? now + 1 : -1);
    if (lastP >= 0 && lastP < .862 && p >= .862) eclair('monte');
    lastP = p;
  }
  /* pendant l'assemblage, la cuisine écrit chaque couche sur le bon */
  function write(n) {
    if (n === writing) return;
    var was = writing; writing = n;
    if (n < 0) { bon(); return; }
    if (was < 0) small.textContent = '';
    bonTitle.textContent = 'La recette';
    while (small.children.length > n) small.removeChild(small.lastChild);
    for (var i = small.children.length; i < n; i++) { var li = el('li'); li.appendChild(el('span', 'ecrit', ING[ORDER[i]].n.toLowerCase())); small.appendChild(li); }
    small.scrollTop = small.scrollHeight;
  }
  function fit(w) {
    if (!wide[w]) { word.style.fontSize = '100px'; wide[w] = word.offsetWidth || 200; }
    var phone = vw <= 860, left = word.parentNode.offsetLeft, room = phone ? vw * .8 : box.offsetLeft - left - bw * .12;
    word.style.fontSize = Math.min(room / wide[w] * 100, vh * (phone ? .13 : .34)).toFixed(1) + 'px';
  }

  /* ---------------------------------------- 3 · le client compose ---- */
  var maker = $('[data-maker]'), choices = $('[data-choices]'), state = $('[data-state]'), nameEl = $('[data-name]');
  function stack(host, keys, at) {
    var w = host.offsetWidth; if (!w) return;
    var ls = levels(keys), old = $$('img', host), s = Math.min(1, host.parentNode.clientHeight * .62 / (total(keys) * w));
    while (old.length > keys.length) host.removeChild(old.pop());
    keys.forEach(function (k, i) {
      var n = old[i]; if (!n || n.dataset.k !== k) { var m = layer(k); if (n) host.replaceChild(m, n); else host.appendChild(m); n = m; }
      var y = -ls[i] * w * s, rest = 'translate3d(0,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(3) + ')', from = n.style.transform, T = function (dy, r, a, b) { return 'translate3d(0,' + (y + dy * w) + 'px,0) rotate(' + r + 'deg) scale(' + s * a + ',' + s * b + ')'; };
      n.style.transformOrigin = '50% 100%'; n.style.transform = rest;
      if (at == null || calm.matches || !n.animate) return;
      if (i === at) n.animate([{ transform: T(-.9, -9, 1.05, 1.05), opacity: 0 }, { opacity: 1, offset: .35 }, { transform: T(.02, 0, 1.03, .9), offset: .72 }, { transform: rest }], { duration: 420, easing: 'cubic-bezier(.3,.7,.3,1)' });
      else if (i > at && at > 0) n.animate([{ transform: T(-.42, 5, 1, 1) }, { transform: T(-.46, 4, 1, 1), offset: .5 }, { transform: T(.02, 0, 1.02, .93), offset: .84 }, { transform: rest }], { duration: 560, easing: 'cubic-bezier(.3,.7,.3,1)' });
      else if (from && from !== rest) n.animate([{ transform: from }, { transform: rest }], { duration: 300, easing: 'cubic-bezier(.23,1,.32,1)' });
    });
  }
  PICKS.forEach(function (k) {
    var li = el('li', 'rang'), i = new Image(), tx = el('div'), pas = el('div', 'pas'), less = el('button', 'plus', '−'), out = el('output', '', '0'), more = el('button', 'plus', '+');
    li.dataset.k = k; i.src = 'assets/i-' + k + '.webp'; i.alt = ''; i.loading = 'lazy'; less.type = more.type = 'button';
    less.setAttribute('aria-label', 'Retirer ' + ING[k].n); more.setAttribute('aria-label', 'Ajouter ' + ING[k].n);
    tx.append(el('h3', '', ING[k].n), el('p', '', ING[k].d)); pas.append(less, out, more); li.append(i, tx, pas); choices.appendChild(li);
    more.addEventListener('click', function () { if (mine.length < MAX) { mine.push(k); compose(mine.length); } });
    less.addEventListener('click', function () { var x = mine.lastIndexOf(k); if (x > -1) { mine.splice(x, 1); compose(0); if (less.disabled) more.focus(); } });
  });
  function compose(at) {
    stack(maker, full(mine), at); nameEl.textContent = naming(mine);
    state.textContent = mine.length >= MAX ? 'Neuf étages, c’est le maximum. Ta mâchoire te remercie.' : mine.length ? naming(mine) + ' : ' + recipe(mine) + '.' : 'Rien que du pain pour l’instant. Commence par le bœuf ?';
    $$('.rang', choices).forEach(function (li) { var c = count(li.dataset.k, mine), b = $$('button', li); $('output', li).textContent = c; b[0].disabled = !c; b[1].disabled = mine.length >= MAX; });
    if (!lastBurgerOnBon()) stack($('[data-final]'), full(mine), null); save();
  }
  var lastBurgerOnBon = function () { return items.some(function (i) { return i.k; }); };
  $('[data-reset]').addEventListener('click', function () { mine = START.slice(); compose(null); });
  $('[data-add-burger]').addEventListener('click', function (e) { add(naming(mine), mine.slice()); eclair('compose'); say(e.currentTarget, 'C’est noté'); });

  /* ------------------------------------------------- 5 · la carte ---- */
  var MENU = [['classic', 'Le Classique', 'Bœuf grillé, cheddar, cornichons, salade, tomate.'], ['chicken', 'Le Croustillant', 'Poulet pané, salade, sauce blanche.'], ['smoky', 'Le Fumé', 'Bœuf, bacon, oignons frits, cheddar, sauce barbecue.'], ['fries', 'Les Frites', 'Dorées, salées, à partager. Ou pas.'], ['bissap', 'Le Bissap', 'Hibiscus glacé, feuilles de menthe.'], ['sundae', 'Le Sundae', 'Vanille, chocolat, chantilly.']];
  var menu = $('[data-menu]'), mImg = $('[data-menu-img]'), mCap = $('[data-menu-cap]');
  function pick(i) {
    $$('.rang', menu).forEach(function (r, j) { r.classList.toggle('actif', i === j); $('.rang__nom', r).setAttribute('aria-pressed', i === j); });
    var src = 'assets/c-' + MENU[i][0] + '.webp'; if (mImg.getAttribute('src') === src) return;
    mImg.src = src; mImg.alt = MENU[i][1]; mCap.textContent = MENU[i][1];
    if (!calm.matches && mImg.animate) mImg.animate([{ opacity: .2, transform: 'scale(1.05)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.23,1,.32,1)' });
  }
  MENU.forEach(function (m, i) {
    var li = el('li', 'rang'), b = el('button', 'rang__nom'), plus = el('button', 'plus', '+'); b.type = plus.type = 'button'; plus.setAttribute('aria-label', 'Ajouter ' + m[1]);
    b.append(el('h3', '', m[1]), el('p', '', m[2])); li.append(b, plus); menu.appendChild(li);
    b.addEventListener('click', function () { pick(i); }); li.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pick(i); });
    plus.addEventListener('click', function () { pick(i); add(m[1]); say(plus, '✓'); });
  });
  /* les deux plats que Google Maps signale populaires à Cocody : pas de photo, on n'en a pas de vraie */
  [['King Fusion Toblerone', 'Un dessert glacé, au Toblerone.'], ['Salade au poulet croustillant', 'Du poulet croustillant sur un lit de salade.']].forEach(function (m) {
    var li = el('li', 'rang'), d = el('div'), plus = el('button', 'plus', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'Ajouter ' + m[0]);
    d.append(el('h3', '', m[0]), el('p', '', m[1])); li.append(d, plus); $('[data-pop]').appendChild(li);
    plus.addEventListener('click', function () { add(m[0]); say(plus, '✓'); });
  });
  pick(0); setTimeout(function () { MENU.forEach(function (m) { new Image().src = 'assets/c-' + m[0] + '.webp'; }); }, 2500);

  /* ------------------------------------------- le bon : navigation ---- */
  var panel = $('[data-bon]'), open = $('[data-bon-open]'), links = $$('.bon__nav a'), secs = links.map(function (a) { return $(a.getAttribute('href')); }), end = $('#envoyer'), flows = $$('[data-sc-act="flow"], .fondu'), tagEl = $('.marque'), photo = $('.compose__photo'), choix = $('.compose__choix');
  function nav() {
    var y = scrollY + vh * .45, cur = 0; secs.forEach(function (s, i) { if (s.getBoundingClientRect().top + scrollY <= y) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle('vu', i <= cur); if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    var last = end.getBoundingClientRect().top < vh * .55; panel.classList.toggle('range', vw > 1100 && last); open.classList.toggle('range', last);
    photo.classList.toggle('libre', choix.getBoundingClientRect().bottom - photo.getBoundingClientRect().bottom < 60);
    tagEl.classList.toggle('range', (vw <= 860 && last) || flows.some(function (s) { var r = s.getBoundingClientRect(); return r.top < 90 && r.bottom > 10; }) || secs.some(function (s) { var b = s.getBoundingClientRect().bottom; return s !== end && b > 10 && b < vh - 30; }));
  }
  function sheet(on) {
    panel.classList.toggle('ouvert', on); document.body.classList.toggle('voile', on); open.setAttribute('aria-expanded', on);
    if (on) { panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); $('[data-bon-close]').focus(); } else { panel.removeAttribute('role'); panel.removeAttribute('aria-modal'); }
  }
  open.addEventListener('click', function () { sheet(true); });
  $('[data-bon-close]').addEventListener('click', function () { sheet(false); open.focus(); });
  panel.addEventListener('click', function (e) { if (e.target.closest('a') && vw <= 1100) sheet(false); });
  document.addEventListener('click', function (e) { if (panel.classList.contains('ouvert') && !panel.contains(e.target) && !open.contains(e.target) && document.contains(e.target)) sheet(false); });
  document.addEventListener('keydown', function (e) {
    if (!panel.classList.contains('ouvert')) return;
    if (e.key === 'Escape') { sheet(false); open.focus(); }
    if (e.key === 'Tab') { var f = $$('a,button', panel).filter(function (x) { return x.offsetParent; }), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });

  /* ------------------------------------------------- 8 · envoyer ---- */
  var msg = $('[data-msg]');
  $('[data-form]').addEventListener('submit', function (e) {
    e.preventDefault(); if (!items.length) add(naming(mine), mine.slice());
    msg.textContent = new FormData(e.currentTarget).get('mode') + ', c’est noté. Ceci est une démonstration : rien n’a été envoyé et rien n’est à payer.';
    var t = $('[data-tampon]'); t.classList.remove('pose'); void t.offsetWidth; t.classList.add('pose');
  });
  $('[data-copy]').addEventListener('click', function (e) {
    var b = e.currentTarget, txt = items.length ? items.map(function (i) { return i.q + ' × ' + i.n + (i.k ? ' (' + recipe(i.k) + ')' : ''); }).join('\n') : naming(mine) + ' (' + recipe(mine) + ')';
    var fail = function () { msg.textContent = 'Copie impossible ici. Ton bon : ' + txt.replace(/\n/g, ', ') + '.'; };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { say(b, 'Copié'); }, fail); else fail();
  });

  /* ---------------------------------------- banderoles croisées ---- */
  var RUBANS = {
    orange: ['Grillé à la flamme', 'r-classic', 'Frites dorées', 'r-fries', 'Bissap glacé', 'r-bissap', 'Place au sundae', 'r-sundae'],
    creme: ['Burger', 'logo', 'Miam', 'logo', 'Cocody', 'logo', 'Frites', 'logo', 'Abidjan', 'logo']
  };
  var croise = $('[data-croise]');
  $$('[data-ruban]').forEach(function (piste) {
    /* deux moitiés identiques : la boucle ne se voit pas */
    for (var n = 0; n < 8; n++) RUBANS[piste.dataset.ruban].forEach(function (x, i) {
      if (i % 2) { var im = new Image(); im.src = 'assets/' + x + '.webp'; im.alt = ''; im.className = x; piste.appendChild(im); }
      else piste.appendChild(el('span', '', x));
    });
  });
  new IntersectionObserver(function (e) { croise.classList.toggle('defile', e[0].isIntersecting); }, { rootMargin: '150px' }).observe(croise);
  $$('[data-vide]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); }); });

  /* ------------------------------------------------- heure, boucle ---- */
  function clock() {
    var d = new Date(), f = function (o) { return new Intl.DateTimeFormat('fr-FR', Object.assign({ timeZone: 'Africa/Abidjan' }, o)).format(d); };
    var day = f({ day: '2-digit', month: '2-digit' }), h = f({ hour: '2-digit', minute: '2-digit', hour12: false });
    $$('[data-now]').forEach(function (n) { n.textContent = day + ' · ' + h; }); $('[data-heure]').textContent = h.replace(':', 'h');
    $$('[data-stamp]').forEach(function (n) { n.textContent = day.replace('/', ' ') + " '" + f({ year: '2-digit' }); });
  }
  var running = false, near = false;
  function frame() { if (near) { var p = parseFloat(act.style.getPropertyValue('--sc-p')) || 0; if (p !== lastP) assemble(p); } running = near && !document.hidden; if (running) requestAnimationFrame(frame); }
  function kick() { if (calm.matches) { assemble(1); write(-1); return; } if (!running) { running = true; requestAnimationFrame(frame); } }
  new IntersectionObserver(function (e) { near = e[0].isIntersecting; if (near) kick(); else if (writing >= 0) write(-1); }).observe(act);
  document.addEventListener('visibilitychange', kick);
  var tick = false; addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; nav(); }); } }, { passive: true });
  function measure() { vw = document.documentElement.clientWidth; vh = innerHeight; bw = box.offsetWidth || 1; wide = {}; lastP = -1; lastI = -2; compose(null); stack($('[data-final]'), full(lastBurger()), null); nav(); kick(); cadrer(); reperes(); }

  /* ------------------- l'entrée : à travers le « I » de KING, jusqu'au gril ---- */
  var root = document.documentElement, porte = $('#arrivee'), toile = $('[data-seuil]'), pin = toile.getContext('2d'), VB = [180, 146, 664, 732], I = [413.2, 633];
  var trace = {}; ['haut', 'burger', 'king', 'bas', 'r'].forEach(function (k) { trace[k] = new Path2D($('#lg-' + k).getAttribute('d')); });
  var tw = 1, th = 1, dpr = 1, lb = { s: 1, x: 0, y: 0 }, sp = 0, vu = -1, tourne = false, proche = true, braise = 0, allume = false, pair = false;
  var doux = function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  function cadrer() {
    if (calm.matches) return;
    tw = toile.clientWidth; th = toile.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    toile.width = Math.round(tw * dpr); toile.height = Math.round(th * dpr);
    var phone = tw <= 860, s = Math.min(th * (phone ? .42 : .56) / VB[3], tw * .7 / VB[2]);
    lb = { s: s, x: tw / 2 - (VB[0] + VB[2] / 2) * s, y: th * .43 - (VB[1] + VB[3] / 2) * s };
    vu = -1; entrer();
  }
  function peindre(p) {
    var k = clamp((p - .03) / .35, 0, 1), e = k * k * (2.2 - 1.2 * k), feu = clamp((p - .005) / .13, 0, 1), t = performance.now();
    /* au repos, la braise couve déjà au pied des lettres */
    feu = Math.min(1, feu + (1 - feu) * braise * (.2 + .03 * Math.sin(t / 430) + .018 * Math.sin(t / 170)));
    /* à la fin, le fût du I dépasse l'écran de tous les côtés */
    var s1 = Math.max(tw / 69, th / 140) * 1.06, s = lb.s * Math.pow(s1 / lb.s, e), m = doux(k * 1.5);
    var fx = lb.x + I[0] * lb.s, fy = lb.y + I[1] * lb.s; fx += (tw / 2 - fx) * m; fy += (th / 2 - fy) * m;
    porte.style.setProperty('--fin', doux((p - .78) / .22).toFixed(3)); porte.style.setProperty('--fz', (1.28 - .28 * doux(k)).toFixed(4)); porte.style.setProperty('--voile', doux((k - .7) / .3).toFixed(3));
    document.body.classList.toggle('seuil-on', k < .97);
    toile.style.visibility = k >= 1 ? 'hidden' : 'visible'; if (k >= 1) return;
    pin.setTransform(1, 0, 0, 1, 0, 0); pin.globalCompositeOperation = 'source-over'; pin.fillStyle = '#fdf6e6'; pin.fillRect(0, 0, toile.width, toile.height);
    pin.setTransform(dpr * s, 0, 0, dpr * s, dpr * (fx - I[0] * s), dpr * (fy - I[1] * s));
    pin.fillStyle = '#ff8732'; pin.fill(trace.haut, 'evenodd'); pin.fill(trace.bas, 'evenodd'); pin.fillStyle = '#d62300'; pin.fill(trace.r, 'evenodd');
    if (feu > 0) { pin.globalCompositeOperation = 'destination-out'; pin.fill(trace.burger, 'evenodd'); pin.fill(trace.king, 'evenodd'); pin.globalCompositeOperation = 'source-over'; }
    if (feu < 1) {
      /* le rouge brûle par le bas et laisse voir les flammes */
      var y = 800 - feu * 470, g = pin.createLinearGradient(0, y - 70, 0, y); g.addColorStop(0, '#d62300'); g.addColorStop(.6, '#ff8732'); g.addColorStop(.8, '#ffd27a'); g.addColorStop(1, 'rgba(255,210,122,0)');
      /* au repos, une braise orange derrière les lettres : jamais un coin sombre du gril dans le logo */
      var lueur = .86 * (1 - clamp(p / .07, 0, 1));
      if (feu > 0 && lueur > 0) { var b = pin.createLinearGradient(0, y - 20, 0, 720); b.addColorStop(0, 'rgba(255,170,74,' + lueur + ')'); b.addColorStop(1, 'rgba(240,84,26,' + lueur + ')'); pin.fillStyle = b; pin.fill(trace.burger, 'evenodd'); pin.fill(trace.king, 'evenodd'); }
      pin.fillStyle = feu > 0 ? g : '#d62300'; pin.fill(trace.burger, 'evenodd'); pin.fill(trace.king, 'evenodd');
    }
  }
  function pas() {
    var t = parseFloat(porte.style.getPropertyValue('--sc-p')) || 0; sp += (t - sp) * .18; if (Math.abs(t - sp) < .0004) sp = t;
    if (allume && braise < 1) braise = Math.min(1, braise + .02);
    if (sp !== vu || sp < .14 && braise > 0 && (pair = !pair)) { vu = sp; peindre(sp); }
    tourne = proche && !document.hidden; if (tourne) requestAnimationFrame(pas);
  }
  function entrer() { if (!calm.matches && !tourne) { tourne = true; requestAnimationFrame(pas); } }
  new IntersectionObserver(function (e) { proche = e[0].isIntersecting; if (proche) entrer(); else if (!calm.matches && scrollY > vh) { sp = vu = 1; peindre(1); } }).observe(porte);
  document.addEventListener('visibilitychange', entrer);

  /* ---------------- les sections s'animent avec le défilement, dans les deux sens ---- */
  /* sélecteur, mouvement, fenêtre d'entrée (part d'écran), décalage entre voisins, repère */
  var SCENES = [
    ['.compose__tete .main', 'gauche'], ['.compose__tete .titre', 'mots'], ['.compose__photo .pola', 'pola', .4, 0, '.compose__tete'], ['[data-choices] .rang', 'droite', .18], ['.compose__etat, .compose__acts', 'monte', .18],
    ['.cuisine__tete .titre', 'mots'], ['.cuisine__tete p', 'monte'], ['.cuisine__at, .cuisine__bt, .cuisine__ct', 'monte'],
    ['.carte .cadre > .main', 'gauche'], ['.carte .cadre > .titre', 'mots'], ['.carte__photo .pola', 'pola2', .4, 0, '.carte__in'], ['[data-menu] .rang', 'gauche', .18], ['.pop .titre', 'mots'], ['[data-pop] .rang', 'gauche', .18], ['.carte .petit', 'monte', .15],
    ['.bande__tete .titre', 'mots'], ['.bande__tete p', 'monte'],
    ['.trouver__tete .titre', 'mots'], ['.trouver__tete p', 'monte'], ['.trouver__photo', 'pola2', .4], ['.infos div', 'monte', .2, .05], ['.ailleurs .titre', 'mots'], ['.ailleurs li', 'pop', .16, .025],
    ['.envoyer .grand', 'ticket', .5], ['.envoyer__photo', 'pola2', .4, .12], ['.envoyer__dit .titre', 'mots', .4], ['.modes, .envoyer__acts, .envoyer__msg', 'monte', .25]
  ];
  var acteurs = [], flottants = [], glissants = [], vues = $$('.vue'), nuitEl = $('#nuit'), nuitT = 0, nuitH = 1, ys = scrollY, enCours = false, clavier = false;
  function enMots(h) {
    $$('br', h).forEach(function (b) { b.before(' '); });
    Array.prototype.slice.call(h.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return; var f = document.createDocumentFragment();
      n.textContent.split(/([ \n]+)/).forEach(function (w) { if (!w) return; if (/^[ \n]+$/.test(w)) f.append(' '); else { var o = el('span', 'mot'); o.appendChild(el('span', '', w)); f.appendChild(o); } });
      h.replaceChild(f, n);
    });
    return $$('.mot > span', h);
  }
  /* position dans la page, sans les transformations ; une scène épinglée compte depuis le haut de sa section */
  function haut(n) { var y = 0; while (n && n !== document.body) { if (n.hasAttribute('data-sc-stage')) { n = n.closest('[data-sc-act]'); continue; } y += n.offsetTop; n = n.offsetParent; } return y; }
  if (!calm.matches) {
    SCENES.forEach(function (s) {
      $$(s[0]).forEach(function (e, i, tous) {
        acteurs.push({ e: e, t: s[1], d: s[2] || .28, off: (s[3] || 0) * (s[0] === '.infos div' ? i % 2 : i), ref: s[4] && $(s[4]), apres: s[4] === '.compose__tete', fixe: !!e.closest('[data-sc-stage]') || /^pola/.test(s[1]), w: s[1] === 'mots' ? enMots(e) : null, k: -1, x: -1 });
      });
    });
    $$('.fondu img').forEach(function (i) { flottants.push({ e: i, b: i.parentNode, v: +i.dataset.v, r: +i.dataset.r, r0: +i.dataset.r0 || 0 }); });
    $$('.cuisine figure').forEach(function (f) { glissants.push({ e: $('img', f), b: f }); });
  }
  function reperes() {
    if (calm.matches) return;
    var fin = root.scrollHeight - vh - 8;
    acteurs.forEach(function (a) {
      var r = a.ref || a.e; a.T = haut(r) + (a.apres ? r.offsetHeight : 0); a.H = a.e.offsetHeight;
      a.s1 = Math.min(a.T - vh * (.97 - a.off - a.d), fin); a.s0 = Math.min(a.T - vh * (.97 - a.off), a.s1 - vh * a.d * .6); a.k = a.x = -1;
    });
    flottants.concat(glissants).forEach(function (f) { f.C = haut(f.b) + f.b.offsetHeight / 2; f.L = f.b.offsetHeight / 2 + vh; });
    nuitT = haut(nuitEl); nuitH = nuitEl.offsetHeight; jouer(ys = scrollY);
  }
  var BOUGE = {
    monte: function (e) { return 'translate3d(0,' + 72 * e + 'px,0)'; },
    gauche: function (e) { return 'translate3d(' + -Math.min(110, vw * .15) * e + 'px,0,0)'; },
    /* au téléphone, les lignes viennent de la gauche : le « + » reste à portée de pouce */
    droite: function (e) { return 'translate3d(' + (vw <= 860 ? -vw * .15 : 130) * e + 'px,0,0)'; },
    pola: function (e) { return 'translate3d(' + -50 * e + 'px,' + vh * .28 * e + 'px,0) rotate(' + -16 * e + 'deg)'; },
    pola2: function (e) { return 'translate3d(' + 60 * e + 'px,' + vh * .24 * e + 'px,0) rotate(' + 18 * e + 'deg)'; },
    pop: function (e) { return 'scale(' + (1 - .45 * e) + ') rotate(' + -8 * e + 'deg)'; },
    ticket: function (e) { return 'translate3d(0,' + vh * .42 * e + 'px,0) rotate(' + -9 * e + 'deg)'; }
  };
  function jouer(y) {
    acteurs.forEach(function (a) {
      var k = clamp((y - a.s0) / (a.s1 - a.s0), 0, 1), x = a.fixe ? 0 : clamp((vh * .13 - (a.T + a.H - y)) / (vh * .13), 0, 1);
      if (k === a.k && x === a.x) return; a.k = k; a.x = x;
      var s = a.e.style, e = Math.pow(1 - k, 2.2);
      if (a.w) {
        a.w.forEach(function (w, i) { var q = Math.pow(1 - clamp(k * 1.6 - i * .6 / Math.max(1, a.w.length - 1), 0, 1), 2.4); w.style.transform = q ? 'translate3d(0,' + 112 * q + '%,0) rotate(' + 7 * q + 'deg)' : ''; });
        s.opacity = x ? 1 - x : ''; return;
      }
      s.transform = e ? BOUGE[a.t](e) : x ? 'translate3d(0,' + -26 * x + 'px,0)' : '';
      s.opacity = k < 1 ? Math.min(1, k * (/^(pola|ticket)/.test(a.t) ? 4 : 1.5)) : x ? 1 - x : '';
    });
    flottants.forEach(function (f) { var d = f.C - y - vh / 2; if (Math.abs(d) < f.L) f.e.style.transform = 'translate3d(0,' + (d * f.v).toFixed(1) + 'px,0) rotate(' + (f.r0 + d / vh * f.r).toFixed(2) + 'deg)'; });
    glissants.forEach(function (f) { var d = f.C - y - vh / 2; if (Math.abs(d) < f.L) f.e.style.transform = 'scale(1.16) translate3d(0,' + clamp(d / vh * -6.5, -6.5, 6.5).toFixed(2) + '%,0)'; });
    /* la nuit : les photos se redressent en passant au centre */
    if (y > nuitT - vh && y < nuitT + nuitH) vues.forEach(function (v) { var r = v.getBoundingClientRect(), d = clamp((r.left + r.width / 2) / vw - .5, -1, 1); v.style.transform = 'translate3d(0,' + (Math.abs(d) * 34).toFixed(1) + 'px,0) rotate(' + (d * 7).toFixed(2) + 'deg)'; });
  }
  function suivre() {
    var d = scrollY - ys; ys = Math.abs(d) < .4 || Math.abs(d) > vh * 2 ? scrollY : ys + d * .24; jouer(ys);
    enCours = ys !== scrollY; if (enCours) requestAnimationFrame(suivre);
  }
  if (!calm.matches) {
    addEventListener('scroll', function () { if (!enCours) { enCours = true; requestAnimationFrame(suivre); } }, { passive: true });
    new ResizeObserver(function () { reperes(); }).observe($('main'));
    /* au clavier, on n'arrive jamais sur un bouton encore caché */
    addEventListener('keydown', function () { clavier = true; }, true); addEventListener('pointerdown', function () { clavier = false; }, true);
    $('main').addEventListener('focusin', function (e) {
      if (!clavier) return; var q = e.target.closest('[data-sc-cue]'), acte = q && q.closest('[data-sc-act]');
      if (q) { var c = q.getAttribute('data-sc-cue').split(' ').map(Number); setTimeout(function () { scrollTo({ top: haut(acte) + (acte.offsetHeight - vh) * (c[0] + (c[2] || 0) + c[1] - (c[3] || 0)) / 2, behavior: 'instant' }); }, 0); return; }
      var a = acteurs.filter(function (a) { return a.e.contains(e.target); })[0]; if (a && (a.k < .95 || a.x > .05)) e.target.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  }

  /* ---------------- le chargement : un vrai pourcentage, un vrai burger ---- */
  function charger() {
    var C = $('[data-charge]'), film = $('[data-film]'), petit = matchMedia('(pointer: coarse)').matches || matchMedia('(max-width: 860px)').matches, url = film.getAttribute(petit ? 'data-film-mobile' : 'data-film');
    var brancher = function (u) { film.setAttribute('data-sc-src', u); film.setAttribute('data-sc-src-mobile', u); dispatchEvent(new Event('scroll')); };
    if (calm.matches) { C.remove(); return; }
    var N = $('[data-charge-num]'), nb = $('b', N), mot = $('[data-charge-mot]'), pile = $('[data-charge-pile]'), logo = $('[data-charge-logo]'), creme = $('[data-charge-creme]'), papier = $('[data-charge-papier]');
    var dessous = [$('main'), $('.marque'), $('.bon'), $('.bonbtn'), $('.skip')], part = { film: 0, img: 0, font: 0 }, presse = false, t0 = performance.now();
    dessous.forEach(function (d) { d.inert = true; });
    var bloque = function (e) { if (e.type !== 'keydown' || /^(Arrow|Page|Home|End| $)/.test(e.key) && !(e.key === ' ' && e.target.closest('button'))) e.preventDefault(); }, G = ['wheel', 'touchmove', 'keydown'];
    G.forEach(function (n) { addEventListener(n, bloque, { passive: false }); });
    for (var r = 0; r < 9; r++) papier.appendChild(el('p', 'titre', ['Burger · Frites · Miam · ', 'Flamme · Cheddar · Encore · ', 'Cocody · Bacon · Sundae · '][r % 3].repeat(5)));

    /* ce qu'on attend vraiment : le film du gril, les couches du burger, les polices */
    fetch(url).then(function (x) {
      if (!x.ok || !x.body) throw 0; var tout = +x.headers.get('content-length') || 6e6, lu = 0, bouts = [], lec = x.body.getReader();
      return (function suite() { return lec.read().then(function (m) { if (m.done) return new Blob(bouts, { type: 'video/mp4' }); bouts.push(m.value); lu += m.value.length; part.film = Math.min(.99, lu / tout); return suite(); }); })();
    }).then(function (b) { part.film = 1; brancher(URL.createObjectURL(b)); }, function () { part.film = 1; brancher(url); });
    var K = ['bottom', 'patty', 'cheese', 'bacon', 'tomato', 'lettuce', 'top'], QUAND = [.02, .18, .34, .5, .66, .82, 2], ims = K.map(function (k) { var i = layer(k); i.style.opacity = 0; pile.appendChild(i); return i; });
    ims.forEach(function (i) { i.decode().catch(function () { }).then(function () { part.img += 1 / K.length; }); });
    var pret = function () { part.font = 1; C.classList.add('police'); }; Promise.all(['860 20px Archivo', '400 20px Yellowtail'].map(function (f) { return document.fonts.load(f); })).then(pret, pret);

    var bw2 = 652 * lb.s * .95, niv = levels(K), bas = lb.y + 876 * lb.s;
    pile.style.cssText = 'width:' + bw2 + 'px;left:' + (tw - bw2) / 2 + 'px;top:' + bas + 'px';
    logo.style.cssText = 'left:' + (lb.x + VB[0] * lb.s) + 'px;top:' + (lb.y + VB[1] * lb.s) + 'px;width:' + VB[2] * lb.s + 'px;height:' + VB[3] * lb.s + 'px';
    function tombe(i) {
      var y = -niv[i] * bw2, R = 'translate3d(0,' + y + 'px,0)', rot = [0, 14, -16, 18, -12, 15, -8][i]; ims[i].style.transform = R; ims[i].style.opacity = 1;
      ims[i].animate([{ transform: 'translate3d(0,' + (y - bas - bw2 * .3) + 'px,0) rotate(' + rot + 'deg)', easing: 'cubic-bezier(.45,0,.85,.6)' }, { transform: R + ' scale(1.07,.84)', offset: .66, easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: R }], { duration: 430 });
      pile.animate([{ transform: 'none' }, { transform: 'scale(1.03,.95)' }, { transform: 'none' }], { duration: 190, delay: 284, easing: 'ease-out' });
    }
    var pose = 0, dit = -1, MOTS = [[0, 'On allume le gril'], [.3, 'On toaste le pain'], [.62, 'On empile']];
    (function suit(t) {
      var reel = part.film * .6 + part.img * .25 + part.font * .15, age = t - t0, q = presse || age > 8000 ? 1 : Math.min(reel > .998 ? 1 : reel, age / 2500);
      q = Math.max(q, +N.dataset.q || 0); N.dataset.q = q; var n = Math.floor(q * 100 + .001); if (nb.textContent !== '' + n) { nb.textContent = n; N.setAttribute('aria-valuenow', n); }
      while (q >= QUAND[pose]) tombe(pose++);
      MOTS.forEach(function (m, i) { if (q >= m[0] && i > dit) { dit = i; mot.textContent = m[1]; } });
      if (q < 1) requestAnimationFrame(suit); else fin();
    })(t0);
    $('[data-charge-saut]').addEventListener('click', function () { presse = true; });

    var att = function (ms) { return new Promise(function (ok) { setTimeout(ok, presse ? 0 : ms); }); };
    async function fin() {
      var milieu = scrollY > vh * .5 || presse;
      if (!milieu) {
        mot.textContent = 'C’est prêt !'; await att(260); tombe(6); await att(290);
        creme.style.visibility = 'visible'; creme.animate([{ clipPath: 'circle(0px at 50% ' + (lb.y + 512 * lb.s) + 'px)' }, { clipPath: 'circle(' + Math.hypot(tw, th) + 'px at 50% ' + (lb.y + 512 * lb.s) + 'px)' }], { duration: 760, easing: 'cubic-bezier(.3,.1,.2,1)' });
        await att(680);
        pile.animate([{ transform: 'none' }, { transform: 'scale(1.16,.46)' }], { duration: 150, easing: 'cubic-bezier(.5,0,1,.6)', fill: 'forwards' }); await att(145);
        pile.style.visibility = 'hidden'; logo.style.visibility = 'visible';
        logo.animate([{ transform: 'scale(1.16,.46)' }, { transform: 'scale(.93,1.09)', offset: .36 }, { transform: 'scale(1.03,.97)', offset: .66 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
        $('#lg-haut').animate([{ transform: 'none' }, { transform: 'translateY(-70px) rotate(-3deg)', offset: .4 }, { transform: 'translateY(6px)', offset: .75 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
        await att(640);
      }
      dessous.forEach(function (d) { d.inert = false; }); G.forEach(function (n) { removeEventListener(n, bloque, { passive: false }); });
      root.classList.remove('charge-on'); root.classList.add('charge-fin');
      if (milieu) await C.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished;
      C.remove(); root.classList.remove('charge-fin'); allume = true;
    }
  }

  ScrollCraft.mount(document.body);
  clock(); setInterval(clock, 20000); bon(); measure(); charger();
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(measure, 120); });
  if (document.fonts) document.fonts.ready.then(measure);
})();
