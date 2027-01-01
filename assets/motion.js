/* Motion for the home page. Without this file, or with reduced motion on, the page is complete and still. */
(() => {
  const all = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const coral = ['#ff7f5c', '#ff9a7c', '#e2b566', '#f1e8d8'];
  let sparks;
  const root = document.documentElement, still = () => root.classList.contains('still');

  /* The visitor's own on and off switch, in the footer */
  const knob = document.querySelector('.switch'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  knob.hidden = calm; knob.setAttribute('aria-checked', !still());
  knob.addEventListener('click', () => {
    const on = still();
    root.classList.toggle('still', !on); knob.setAttribute('aria-checked', on); knob.classList.add('used');
    try { localStorage.setItem('motion', on ? 'on' : 'off'); } catch {}
    if (on) start();
  });
  if (!still() && !calm) start();

  function start() {
  if (root.classList.contains('motion')) return;
  root.classList.add('motion');

  /* Run once, when an element comes into view */
  const seen = (els, run, amount = .3) => {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { io.unobserve(e.target); run(e.target); }
    }), { threshold: amount });
    els.forEach(el => io.observe(el));
  };

  /* Kinetic titles: words slide up one after another */
  const split = h => {
    let n = 0;
    const texts = [], walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) texts.push(walk.currentNode);
    texts.forEach(t => t.replaceWith(...t.data.split(/(\s+)/).filter(Boolean).map(part => {
      if (!part.trim()) return part;
      const outer = document.createElement('span'), inner = document.createElement('span');
      outer.className = 'word'; inner.textContent = part; inner.style.setProperty('--n', n++);
      outer.append(inner); return outer;
    })));
  };
  const titles = all('section h2');
  titles.forEach(split);
  seen(titles, h => h.classList.add('in'));

  /* Pop in */
  const pops = all('.gains li, .plan, .build, .or, .both, .steps li');
  pops.forEach(el => { el.classList.add('pop'); el.style.setProperty('--n', [...el.parentNode.children].indexOf(el) % (el.matches('.steps li') ? 6 : 3)); });
  seen(pops, el => {
    el.classList.add('in');
    if (el.matches('.steps li:last-child')) setTimeout(() => { const b = el.getBoundingClientRect(); burst(b.left + 31, b.top + 31, 26); }, 800);
  }, .15);

  /* Count up */
  const count = el => {
    const node = el.firstChild, text = node.data, end = +text.replace(/\D/g, '');
    if (end < 2) return;
    const start = performance.now(), show = v => { node.data = text.replace(/[\d,]+/, v.toLocaleString('en-US')); };
    const tick = now => {
      const p = Math.min(1, (now - start) / 1100);
      show(Math.round(end * (1 - (1 - p) ** 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    el.style.minWidth = el.matches('.price') ? '' : el.offsetWidth + 'px';
    requestAnimationFrame(tick);
  };
  seen(all('.hero .facts strong, .price, .from strong'), count, .6);

  /* Typing line: goes through the list once, then rests */
  const typed = document.querySelector('.typed b');
  if (typed) (async () => {
    const rest = typed.textContent, words = ['your inbox.', 'your follow-ups.', 'your reports.', 'your website.', rest];
    typed.textContent = ''; typed.parentNode.classList.add('typing');
    await wait(1500);
    for (const word of words) {
      if (still()) { typed.textContent = rest; break; }
      for (let i = 1; i <= word.length; i++) { typed.textContent = word.slice(0, i); await wait(48); }
      if (word === rest) break;
      await wait(1150);
      for (let i = word.length; i >= 0; i--) { typed.textContent = word.slice(0, i); await wait(22); }
    }
    await wait(1800); typed.parentNode.classList.remove('typing');
  })();

  /* Burst: sparks from the main buttons and the last step */
  sparks = burst;
  function burst(x, y, amount = 16) {
    if (still() || y < 80) return;
    for (let i = 0; i < amount; i++) {
      const s = document.createElement('i'), a = Math.PI * 2 * i / amount, d = 44 + Math.random() * 46;
      s.className = 'spark'; s.style.cssText = `left:${x}px;top:${y}px;background:${coral[i % 4]}`;
      document.body.append(s);
      s.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(0)` }],
        { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => s.remove();
    }
  }
  all('.btn:not(.glass, .quiet) svg').forEach(icon => icon.parentNode.addEventListener('pointerenter', () => {
    const b = icon.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, 12);
  }));

  /* Particles: slow dust in the light, only while it is on screen */
  all('.hero, .close').forEach(box => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.className = 'dust'; c.ariaHidden = 'true'; box.append(c);
    let w, h, on = false; const k = Math.min(devicePixelRatio, 1.5);
    const dots = Array.from({ length: innerWidth < 860 ? 20 : 44 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: .8 + Math.random() * 2.2, v: .1 + Math.random() * .3, s: Math.random() * 7, c: coral[i % 3] }));
    new ResizeObserver(() => { w = box.clientWidth; h = box.clientHeight; c.width = w * k; c.height = h * k; }).observe(box);
    const draw = t => {
      if (!on) return;
      if (still()) { setTimeout(() => requestAnimationFrame(draw), 500); return; }
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.y -= d.v / h; if (d.y < -.02) d.y = 1.02;
        g.globalAlpha = .28 + .3 * Math.sin(t / 1400 + d.s); g.fillStyle = d.c;
        g.beginPath(); g.arc(d.x * w + Math.sin(t / 2600 + d.s) * 16, d.y * h, d.r, 0, 7); g.fill();
      }
      requestAnimationFrame(draw);
    };
    new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(draw); }).observe(box);
  });

  /* Magnetic buttons: the button leans to the cursor, its label leans further */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) all('.btn:not(.plan .btn, .build .btn)').forEach(btn => {
    const label = document.createElement('span'); label.className = 'label';
    const text = [...btn.childNodes].find(n => n.nodeType === 3); text.replaceWith(label); label.append(text);
    btn.addEventListener('pointermove', e => {
      if (still()) return;
      const b = btn.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      btn.style.setProperty('--x', x * 14 + 'px'); btn.style.setProperty('--y', y * 10 + 'px');
    });
    btn.addEventListener('pointerleave', () => { btn.style.removeProperty('--x'); btn.style.removeProperty('--y'); });
  });

  /* Solid 3D: price cards tilt toward the cursor */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) all('.plan, .build').forEach(card => {
    card.addEventListener('pointermove', e => {
      if (still()) return;
      const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      card.style.transform = `perspective(900px) rotateX(${-y * 5}deg) rotateY(${x * 7}deg)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });

  /* Menu pill: glides to the section on screen; its front edge moves first */
  const menu = document.querySelector('.links'), links = all('a', menu), pill = document.createElement('i');
  let current = null, left = 0; pill.className = 'pill'; menu.prepend(pill);
  const glide = a => {
    links.forEach(l => l.classList.toggle('on', l === a)); pill.classList.toggle('on', !!a);
    if (!a) return;
    pill.classList.toggle('back', a.offsetLeft < left); left = a.offsetLeft;
    pill.style.left = left + 'px'; pill.style.right = menu.clientWidth - left - a.offsetWidth + 'px';
  };
  links.forEach(a => { ['pointerenter', 'focus', 'click'].forEach(t => a.addEventListener(t, () => glide(a))); a.addEventListener('blur', () => glide(current)); });
  menu.addEventListener('pointerleave', () => glide(current)); addEventListener('resize', () => glide(current));
  const spy = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { current = links.find(a => a.hash === '#' + e.target.id) || null; glide(current); }
  }), { rootMargin: '-45% 0px -54% 0px' });
  all('.hero, main section').forEach(s => spy.observe(s));
  }

  /* Phones: the booking button stays in reach between the first and last sections */
  const dock = document.querySelector('.dock'), ends = new Set();
  const edge = new IntersectionObserver(entries => {
    entries.forEach(e => ends[e.isIntersecting ? 'add' : 'delete'](e.target)); dock.classList.toggle('up', !ends.size); dock.inert = !!ends.size;
  });
  all('.hero, .close, .foot').forEach(el => edge.observe(el));

  /* Hold to copy: fills while held, drains back and says so if let go early */
  const hold = document.querySelector('.hold');
  if (hold && navigator.clipboard) {
    const say = hold.querySelector('span'), first = say.textContent; let timer, held = false; hold.hidden = false;
    const copy = () => navigator.clipboard.writeText(hold.dataset.copy).then(() => { say.textContent = 'Email copied'; const b = hold.getBoundingClientRect(); if (root.classList.contains('motion')) sparks(b.left + b.width / 2, b.top + b.height / 2, 24); }, () => { say.textContent = hold.dataset.copy; })
      .then(() => { hold.classList.add('done'); setTimeout(() => { hold.classList.remove('done', 'down'); say.textContent = first; }, 2600); });
    const down = () => { if (held || hold.matches('.done')) return; say.textContent = first; held = true; hold.classList.add('down'); timer = setTimeout(copy, 900); };
    const up = () => { if (!held) return; held = false; clearTimeout(timer); if (!hold.matches('.done') && say.textContent === first) { hold.classList.remove('down'); say.textContent = 'Keep holding'; setTimeout(() => { if (say.textContent === 'Keep holding') say.textContent = first; }, 1400); } };
    hold.addEventListener('pointerdown', down); ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(t => hold.addEventListener(t, up));
    hold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); down(); } }); hold.addEventListener('keyup', up);
    hold.addEventListener('contextmenu', e => e.preventDefault());
    hold.addEventListener('click', e => { if (e.detail === 0) copy(); });
  }
})();
