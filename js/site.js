(() => {
  const $ = (id) => document.getElementById(id);
  const page = $('top');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;

  // Whoever scrolls on does not have to wait for the first screen to finish writing.
  addEventListener('scroll', () => scrollY > 60 && page.classList.add('written'), { passive: true });
  document.documentElement.classList.add('js');

  /* Pause and "open all" buttons */
  $('pause').addEventListener('click', (e) => {
    paused = !paused;
    page.classList.toggle('paused', paused);
    e.target.textContent = paused ? 'Play the movement' : 'Pause the movement';
  });

  document.querySelectorAll('[data-more]').forEach((button) => {
    const extras = [$(button.dataset.more)];
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      extras.forEach((el) => {
        el.hidden = !open;
        el.classList.toggle('opened', open);
      });
      button.setAttribute('aria-expanded', open);
      button.textContent = open ? button.dataset.close : button.dataset.open;
    });
  });

  // The recommendations wait until they are on screen, so the first one is seen first. Then they never stop.
  const quotes = document.querySelector('.quotes');
  quotes.classList.add('waiting');
  new IntersectionObserver(([entry], watcher) => {
    if (!entry.isIntersecting) return;
    quotes.classList.remove('waiting');
    watcher.disconnect();
  }, { threshold: 0.2 }).observe(quotes);

  /* A price button picks the matching answer in the questionnaire */
  document.querySelectorAll('[data-choose]').forEach((link) =>
    link.addEventListener('click', () => {
      document.querySelector(`input[name=need][value="${link.dataset.choose}"]`)?.click();
    }));

  /* Growth posts, lead magnets and personal stories */
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const pick = (tab) => tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => pick(tab));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      pick(next);
      next.focus();
    });
  });
  pick(tabs[0]);
  document.querySelectorAll('.card').forEach((card) =>
    card.addEventListener('click', (e) => {
      e.preventDefault();
      pick($(`tab-${card.dataset.kind}`));
      const post = document.querySelector(card.getAttribute('href'));
      post.open = true;
      post.scrollIntoView({ block: 'start' });
      post.querySelector('summary').focus({ preventScroll: true });
    }));

  /* The small logo at the top shows only while a visitor scrolls back up */
  let lastY = scrollY;
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - lastY) < 8) return;
    $('top-logo').classList.toggle('shown', scrollY < lastY && scrollY > innerHeight);
    lastY = scrollY;
  }, { passive: true });

  /* Opens a banner in full */
  const viewer = $('viewer');
  const pieces = [...document.querySelectorAll('#all-banners a[data-open]')];
  let current = 0;
  const show = (i) => {
    current = (i + pieces.length) % pieces.length;
    const piece = pieces[current];
    $('viewer-image').src = piece.href;
    $('viewer-image').alt = `Concept banner for ${piece.dataset.name}`;
    $('viewer-name').textContent = `${piece.dataset.name}.`;
    $('viewer-idea').textContent = `${piece.dataset.idea} A concept, not client work.`;
  };
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-open]');
    if (!link || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    show(pieces.findIndex((p) => p.dataset.open === link.dataset.open));
    viewer.showModal();
  });
  $('viewer-back').addEventListener('click', () => show(current - 1));
  $('viewer-next').addEventListener('click', () => show(current + 1));
  $('viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', (e) => e.target === viewer && viewer.close());
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  /* Questionnaire */
  const form = $('form');
  const picked = (name) => document.querySelector(`input[name=${name}]:checked`);
  const sentence = () => {
    const need = picked('need');
    if (!need.dataset.sentence) return 'Naila, I have a question.';
    const verb = need.value === 'Posts' ? 'feel' : 'feels';
    return `Naila, I need ${need.dataset.sentence} that ${verb} ${picked('feel').dataset.sentence}.`;
  };
  // The full stop is drawn, and stays with the last word.
  const showSentence = () => {
    const words = sentence().slice(0, -1).split(' ');
    const last = document.createElement('span');
    last.className = 'nowrap';
    last.textContent = words.pop();
    last.insertAdjacentHTML('beforeend', '<i class="stop" aria-hidden="true"></i>');
    $('sentence').replaceChildren(`${words.join(' ')} `, last);
    $('detail-label').textContent = picked('need').dataset.ask;
    // A hidden question is also switched off, so its answer is never sent.
    const ask = (id, wanted) => ($(id).disabled = $(id).hidden = !wanted);
    const design = Boolean(picked('need').dataset.design);
    ask('feel-field', picked('need').dataset.sentence);
    ask('colour-field', design);
    ask('brand-field', design && $('colours-0').checked);
    ask('design-field', design);
  };
  const check = (input, problem) => {
    $(`${input.id}-error`).textContent = problem;
    problem ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
    return !problem;
  };

  // Both forms check, send and fall back in the same way. Without a sending address they write an email for the visitor to send.
  const wire = (el, id, { subject, message, ready, sent, changed }) => {
    const part = (name) => $(`${id}${name}`);
    const say = (words) => (part('status').textContent = words);
    const checkName = () => check(part('name'), part('name').value.trim() ? '' : 'Add your name so I know who is asking.');
    const checkEmail = () =>
      check(part('email'), /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(part('email').value.trim()) ? '' : 'Add your email so I can reply, like you@company.com.');
    const offer = (answers, note) => {
      part('message-text').value = message(answers);
      part('mail').href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject(answers))}&body=${encodeURIComponent(part('message-text').value)}`;
      part('message').hidden = false;
      say(note);
    };

    el.addEventListener('input', (e) => {
      if (e.target === part('message-text')) return;
      changed();
      say('');
      part('message').hidden = true;
      if (e.target.getAttribute('aria-invalid')) (e.target === part('name') ? checkName : checkEmail)();
    });

    el.addEventListener('submit', async (e) => {
      e.preventDefault();
      const okName = checkName();
      const okEmail = checkEmail();
      if (!okName || !okEmail) {
        part(okName ? 'email' : 'name').focus();
        return;
      }
      const answers = Object.fromEntries(new FormData(el));
      const url = form.dataset.sendTo;
      if (!url) {
        offer(answers, ready);
        return;
      }
      const button = el.querySelector('[type=submit]');
      button.disabled = true;
      say('Sending…');
      try {
        const reply = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            name: answers.name,
            email: answers.email,
            botcheck: answers.botcheck,
            subject: subject(answers),
            message: message(answers),
            from_name: 'Your website',
            ...(form.dataset.key && { access_key: form.dataset.key }),
          }),
        });
        const result = await reply.json();
        if (!reply.ok || result.success === false) throw new Error(reply.status);
        el.reset();
        changed();
        say(sent);
      } catch {
        offer(answers, `That did not send. Open it in your email, or copy it and send it to ${form.dataset.email}.`);
      }
      button.disabled = false;
    });

    part('copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(part('message-text').value);
        say(`Copied. Send it to ${form.dataset.email}.`);
      } catch {
        part('message-text').select();
        say(`Your message is selected. Copy it and send it to ${form.dataset.email}.`);
      }
    });
    changed();
  };

  const question = (name) => (name === 'colours' ? $('colour-field').querySelector('legend') : name === 'profile' ? { textContent: 'My LinkedIn' } : document.querySelector(`label[for=${name}]`)).textContent;
  wire(form, '', {
    subject: (a) => `${a.need}: ${a.name}`,
    message: (a) => [
      sentence(),
      ...['detail', 'colours', 'brand', 'audience', 'proof', 'profile'].map((name) => a[name]?.trim() && `${question(name)}\n${a[name].trim()}`),
      `${a.name}\n${a.email}`,
    ].filter(Boolean).join('\n\n'),
    ready: `Your message is ready. Open it in your email, or copy it and send it to ${form.dataset.email}.`,
    sent: 'Sent. I will reply to your email.',
    changed: showSentence,
  });

  /* Payment works by request: the visitor sends the plan and the currency, and Naila emails a payment request. Nothing is paid here. */
  const payForm = $('pay-form');
  const payWords = (a) => `Naila, please send me a payment request.\n\nPlan: ${a.plan}\nCurrency: ${a.currency}`;
  wire(payForm, 'pay-', {
    subject: (a) => `New payment request: ${a.plan}`,
    message: (a) => [payWords(a), a.note && `Note: ${a.note}`, `${a.name}\n${a.email}`].filter(Boolean).join('\n\n'),
    ready: payForm.dataset.ready,
    sent: payForm.dataset.sent,
    // Payments from abroad are not open yet. Rupees get a line about the amount, because the prices are in dollars.
    changed: () => ($('pay-rate').textContent = $('currency-2').checked ? $('pay-rate').dataset.text : $('pay-rate').dataset.abroad),
  });
  // Whoever chose a plan above finds it chosen here too.
  document.querySelectorAll('[data-choose]').forEach((link) =>
    link.addEventListener('click', () => (payForm.querySelector(`[data-choice="${link.dataset.choose}"]`).checked = true)));

  /* The number drawn in dots, and Mini Naila, who carries more and more money down the page */
  const mini = $('mini');
  const notes = [...mini.querySelectorAll('.fan img')];
  const fifty = notes.pop();
  const face = mini.querySelector('.face-3d');
  const look = mini.querySelector('.look');
  const canvas = $('dots');
  const docks = [...document.querySelectorAll('[data-dock]')];
  const end = $('end');
  const wrap = document.querySelector('#does .wrap');
  const COLOURS = ['--bubble', '--baby', '--line'].map((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  const FONT = "'Bricolage Grotesque','Arial Black',Arial,sans-serif";
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smooth = (v) => ((v = clamp(v)), v * v * (3 - 2 * v));
  const easeOut = (v) => 1 - Math.pow(1 - clamp(v), 3);
  let g, W, H, dots = [], time = 0, pos = null, pointer = null, raf = 0, price = 0, gathered = 0;

  // Finds where the dots go by drawing the number once off screen.
  const sample = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    g = canvas.getContext('2d');
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const x = off.getContext('2d', { willReadFrequently: true });
    const label = canvas.dataset.text;
    let size = H * 1.22;
    x.font = `800 ${size}px ${FONT}`;
    const wide = x.measureText(label).width;
    if (wide > W * 0.98) size *= (W * 0.98) / wide;
    x.font = `800 ${size}px ${FONT}`;
    const m = x.measureText(label);
    x.textAlign = 'center';
    x.fillText(label, W / 2, (H + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const data = x.getImageData(0, 0, W, H).data;
    const step = W < 600 ? 4.6 : 8.4;
    dots = [];
    for (let y = step / 2, row = 0; y < H; y += step * 0.88, row++) {
      for (let q = row % 2 ? step : step / 2; q < W; q += step) {
        if (data[((y | 0) * W + (q | 0)) * 4 + 3] <= 120) continue;
        const n = Math.random();
        dots.push({
          x: q, y, r: step * (0.3 + n * 0.13), late: Math.random() * 0.5,
          colour: n < 0.1 ? 1 : n > 0.93 ? 2 : 0,
          angle: Math.random() * 6.28, burst: 40 + Math.random() * 150, ox: 0, oy: 0,
        });
      }
    }
  };

  // appear: 0 to 1 as the dots spread out into the number.
  const paint = (appear, live) => {
    if (!g) return;
    g.clearRect(0, 0, W, H);
    for (let c = 0; c < 3; c++) {
      g.fillStyle = COLOURS[c];
      g.beginPath();
      for (const d of dots) {
        if (d.colour !== c) continue;
        const a = easeOut((appear - d.late * 0.6) / 0.7);
        if (a <= 0) continue;
        const arc = Math.sin(a * Math.PI) * d.burst;
        let x = W / 2 + (d.x - W / 2) * a + arc * Math.cos(d.angle);
        let y = d.y * a + arc * Math.sin(d.angle) * 0.6;
        if (live && a === 1) {
          let fx = 0, fy = 0;
          if (pointer) {
            const dx = d.x - pointer.x, dy = d.y - pointer.y, l = Math.hypot(dx, dy) + 0.01;
            if (l < 80) {
              const push = (1 - l / 80) * 34;
              fx = (dx / l) * push;
              fy = (dy / l) * push;
            }
          }
          d.ox += (fx - d.ox) * 0.14;
          d.oy += (fy - d.oy) * 0.14;
          x += d.ox + Math.sin(time * 1.3 + d.angle) * 0.7;
          y += d.oy + Math.cos(time * 1.1 + d.angle * 2) * 0.7;
        }
        const r = d.r * (live ? 0.93 + 0.1 * Math.sin(time * 2 + d.angle * 3) : 1);
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, 6.29);
      }
      g.fill();
    }
  };

  const mix = (from, to, m) => from + (to - from) * m;

  /* The payment scene. Mini Naila stands in chains, breaks free and dances; a click on Pay brings out the money gun.
     free.webp holds 36 frames, 6 across: 0-7 in chains, 8-19 the chain breaks, 20-35 the dance. gun.webp holds 16, 4 across. */
  const freed = $('freed');
  const stage = freed.querySelector('canvas').getContext('2d');
  const act = { name: 'chained', at: 0, wait: 0, drawn: '', pay: false, again: 0 };
  let sheets = null;
  const loadSheets = () => {
    if (sheets) return;
    sheets = ['free', 'gun'].map((name) => Object.assign(new Image(), { src: `assets/mini-naila-${name}-frames.webp` }));
  };
  const draw = (sheet, k) => {
    const image = sheets[sheet], id = `${sheet}-${k}`;
    if (act.drawn === id || !image.complete || !image.naturalWidth) return;
    const w = sheet ? 675 : 495, across = sheet ? 4 : 6;
    stage.clearRect(0, 0, 675, 536);
    stage.drawImage(image, (k % across) * w, Math.floor(k / across) * 536, w, 536, (675 - w) / 2, 0, w, 536);
    act.drawn = id;
    freed.classList.add('playing');
  };
  const begin = (name) => Object.assign(act, { name, at: 0 });
  const play = (dt, box, vh) => {
    if (box.top > vh * 2.5 || box.bottom < -vh) return;
    loadSheets();
    if (!sheets[0].complete) return;
    // Out of sight it goes back into chains, so the story plays again on the next visit.
    if (box.top > vh * 1.2 || box.bottom < -vh * 0.2) {
      begin('chained');
      act.wait = 0;
      act.pay = false;
      freed.classList.remove('broke', 'shoot');
    }
    if (paused && !act.pay) return;
    act.at += dt / 1000;
    if (act.name === 'chained') {
      if (box.top + box.height * 0.75 < vh && box.bottom > 0) act.wait += dt / 1000;
      draw(0, Math.floor(act.at * 4.5) % 8);
      if (act.wait > 2.2 || act.pay) begin('break');
    } else if (act.name === 'break') {
      // It strains slowly, then everything flies apart.
      const k = act.at < 0.9 ? Math.floor(act.at / 0.15) : 6 + Math.floor((act.at - 0.9) * 13);
      if (k >= 6) freed.classList.add('broke');
      if (k < 12) draw(0, 8 + k);
      else if (act.pay) begin('gun');
      else begin('dance');
    } else {
      const gun = act.name === 'gun', loops = gun ? 7 : 9;
      const k = Math.floor(act.at * 13.5);
      if (gun && !act.shot) {
        act.shot = true;
        freed.classList.remove('shoot');
        void freed.offsetWidth;
        freed.classList.add('shoot');
      }
      if (k < loops * 16) draw(gun ? 1 : 0, gun ? k % 16 : 20 + (k % 16));
      else if (gun) act.pay = false;
    }
  };
  $('pay-link').href = '#pay-form';
  $('pay-link').addEventListener('click', (e) => {
    e.preventDefault();
    const openForm = () => {
      payForm.hidden = false;
      // The top of the form comes up under Mini Naila, who is still dancing.
      const top = payForm.getBoundingClientRect().top;
      scrollBy({ top: top - innerHeight * (calm.matches ? 0.1 : 0.4), behavior: calm.matches ? 'instant' : 'smooth' });
      $('pay-form-title').focus({ preventScroll: true });
    };
    if (calm.matches) {
      openForm();
      return;
    }
    loadSheets();
    act.pay = true;
    act.shot = false;
    if (act.name === 'dance' || act.name === 'gun') begin('gun');
    const box = freed.getBoundingClientRect();
    if (box.bottom > innerHeight) scrollBy({ top: Math.min(box.bottom - innerHeight + 16, $('pay-link').getBoundingClientRect().top - 90), behavior: 'smooth' });
    clearTimeout(act.form);
    act.form = setTimeout(openForm, act.name === 'gun' ? 1500 : 3200);
  });

  /* Scenes that move with the scroll. Each gets p, from 0 when it starts to hold the screen to 1 when it lets go. */
  const between = (p, from, to) => smooth((p - from) / (to - from));
  const grow = (el, m, least) => {
    el.style.opacity = clamp(m * 2.5);
    el.style.transform = `scale(${mix(least, 1, m)})`;
  };

  const awake = document.querySelector('.awake');
  const asleep = document.querySelector('.dead');
  const cards = document.querySelectorAll('.profile .sheet-card');
  const steps = [...document.querySelectorAll('.steps li')];
  const flood = document.querySelector('.flood');
  const lastStop = steps.at(-1).querySelector('.stop');
  // Uncovers a layer in a growing circle around a small element.
  const uncover = (layer, around, m) => {
    if (m >= 1) return void (layer.style.clipPath = 'none');
    const box = layer.getBoundingClientRect(), a = around.getBoundingClientRect();
    const x = a.left + a.width / 2 - box.left, y = a.top + a.height / 2 - box.top;
    const far = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
    layer.style.clipPath = `circle(${m * m * far}px at ${x}px ${y}px)`;
  };

  /* One heart multiplies into a loose crowd, then the crowd settles into one full heart and stays there. */
  const hearts = $('hearts');
  const HEART = new Path2D('M0 .9C-.35.62-1 .2-1-.32-1-.66-.75-.88-.46-.88-.26-.88-.09-.77 0-.6.09-.77.26-.88.46-.88.75-.88 1-.66 1-.32 1 .2.35.62 0 .9Z');
  // The same outline as points, to find the places inside it.
  const EDGE = (() => {
    const half = [[0, 0.9, 0.35, 0.62, 1, 0.2, 1, -0.32], [1, -0.32, 1, -0.66, 0.75, -0.88, 0.46, -0.88], [0.46, -0.88, 0.26, -0.88, 0.09, -0.77, 0, -0.6]];
    const right = half.flatMap(([a, b, c, d, e, f, g, h]) => Array.from({ length: 60 }, (_, k) => {
      const t = k / 60, u = 1 - t;
      return [u * u * u * a + 3 * u * u * t * c + 3 * u * t * t * e + t * t * t * g, u * u * u * b + 3 * u * u * t * d + 3 * u * t * t * f + t * t * t * h];
    }));
    return [...right, [0, -0.6], ...right.slice(1).reverse().map(([x, y]) => [-x, y])];
  })();
  // Even rows of places inside the outline, all at least a small heart away from it, sorted from the middle outwards.
  const spots = [];
  for (let row = -8; row < 8; row++) {
    for (let k = -8; k <= 8; k++) {
      const x = (k + (row & 1) / 2) * 0.152, y = row * 0.137 + 0.02;
      let inside = false, near = 9;
      EDGE.forEach(([ax, ay], n) => {
        const [bx, by] = EDGE[(n + 1) % EDGE.length];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
        near = Math.min(near, Math.hypot(ax - x, ay - y));
      });
      if (inside && near > 0.088) spots.push([x, y]);
    }
  }
  spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  const byAngle = (a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]);
  const PLACES = [];
  for (let size = 1; spots.length; size += 6) PLACES.push(spots.splice(0, size).sort(byAngle));
  const LIGHT = ['#FBC6D8', '#FFFFFF', '#FDEBF1'];
  let ink = null, HW, HH, crowd = [], unit = 0, radius = 0;
  const plant = () => {
    HW = hearts.clientWidth;
    HH = hearts.clientHeight;
    if (!HW) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    hearts.width = HW * ratio;
    hearts.height = HH * ratio;
    ink = hearts.getContext('2d');
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    radius = Math.min(HH / 2, HW / 2.2) * 0.96;
    unit = radius * 0.076;
    crowd = [];
    PLACES.forEach((places) => {
      const first = crowd.length;
      // The loose crowd is a spiral. Hearts of one ring go to their places in the order they lie around the middle.
      places.map((_, k) => {
        const n = first + k, r = unit * 1.08 * Math.sqrt(n), a = n * 2.39996;
        return [r * Math.cos(a), r * Math.sin(a), n];
      }).sort(byAngle).forEach(([x, y, n], k) => {
        crowd[n] = { x, y, tx: places[k][0] * radius, ty: places[k][1] * radius, colour: n ? (n * 7) % 10 < 6 ? 0 : (n * 7) % 10 < 9 ? 1 : 2 : 0, beat: (n * 1.7) % 6.28 };
      });
    });
  };
  // spread: 0 to 1 as one heart becomes many. settle: 0 to 1 as they form the big heart.
  const paintHearts = (spread, settle, live) => {
    if (!ink) return;
    ink.clearRect(0, 0, HW, HH);
    const count = Math.pow(crowd.length * 1.6, clamp(spread));
    // The view starts close to the first heart and steps back as the crowd grows.
    const side = Math.min(HH, HW * 0.92);
    const zoom = Math.max(1, Math.min((side * 0.36) / unit, (side * 0.42) / (unit * (1 + 1.08 * Math.sqrt(Math.min(count, crowd.length) - 1)))));
    const whole = smooth((settle - 0.5) / 0.4);
    ink.save();
    ink.translate(HW / 2, HH / 2);
    // The finished heart beats gently as one.
    const beat = live ? 1 + 0.012 * whole * Math.sin(time * 2.6) : 1;
    ink.scale(beat, beat);
    if (whole > 0) {
      ink.save();
      ink.globalAlpha = whole;
      ink.scale(radius, radius);
      ink.fillStyle = COLOURS[0];
      ink.fill(HEART);
      ink.lineWidth = 0.022;
      ink.lineJoin = 'round';
      ink.strokeStyle = COLOURS[2];
      ink.stroke(HEART);
      ink.restore();
    }
    for (let i = Math.min(crowd.length, Math.ceil(count)) - 1; i >= 0; i--) {
      const h = crowd[i], parent = crowd[i >> 1];
      const born = i ? easeOut((count - i) / (i * 0.5 + 0.5)) : 1;
      const m = smooth((settle - (1 - i / crowd.length) * 0.3) / 0.6);
      const s = unit * mix(0.8 * zoom, 0.8, m) * born * (live ? 1 + 0.07 * Math.sin(time * 3.4 + h.beat) * (1 - whole) : 1);
      ink.save();
      ink.translate(mix(mix(parent.x, h.x, born) * zoom, h.tx, m), mix(mix(parent.y, h.y, born) * zoom, h.ty, m));
      ink.scale(s, s);
      ink.fillStyle = COLOURS[h.colour];
      ink.fill(HEART);
      // On the full heart the small ones turn light, so every one of them stays visible.
      if (whole > 0) {
        ink.globalAlpha = whole;
        ink.fillStyle = LIGHT[h.colour];
        ink.fill(HEART);
      }
      ink.restore();
    }
    ink.restore();
  };

  const one = document.querySelector('.one');
  const many = document.querySelector('.many');
  const scenes = {
    wake: (p) => {
      const m = between(p, 0.22, 0.78);
      uncover(awake, asleep.querySelector('svg'), m);
      const tilt = mix(-3, 0, between(p, 0.05, 0.6));
      cards.forEach((card) => (card.style.transform = `rotate(${tilt}deg) scale(${mix(0.9, 1, between(p, 0.1, 0.8))})`));
    },
    method: (p) => {
      grow(steps[0], between(p, 0.02, 0.18), 0.3);
      grow(steps[1], between(p, 0.18, 0.36), 0.3);
      grow(steps[2], between(p, 0.36, 0.56), 0.2);
      uncover(flood, lastStop, between(p, 0.6, 0.86));
      // The words wait until the pink has filled the screen.
      flood.firstElementChild.style.opacity = between(p, 0.8, 0.92);
    },
    spread: (p) => {
      one.style.opacity = 1 - between(p, 0.42, 0.49);
      many.style.opacity = between(p, 0.49, 0.57);
      paintHearts((p - 0.04) / 0.36, clamp((p - 0.42) / 0.38), true);
    },
  };
  const pins = [...document.querySelectorAll('[data-pin]')].map((el) => ({ el, play: scenes[el.dataset.pin], p: null }));
  // Returns how much a scene covers the screen, from 0 to 1, so that Mini Naila can step aside.
  const playPins = (dt, vh) => {
    // The recommendations move across the whole screen, so Mini Naila keeps clear of them too.
    const words = quotes.getBoundingClientRect();
    let covered = Math.min(smooth((vh * 0.9 - words.top) / (vh * 0.2)), smooth((words.bottom - vh * 0.35) / (vh * 0.2)));
    for (const pin of pins) {
      const box = pin.el.getBoundingClientRect();
      if (box.top > vh * 1.2 || box.bottom < -vh * 0.2) {
        pin.p = null;
        continue;
      }
      const goal = clamp(-box.top / (box.height - vh));
      // Follows the scroll with a little softness, so a mouse wheel does not make it jump.
      pin.p = pin.p === null ? goal : pin.p + (goal - pin.p) * (1 - Math.pow(0.82, dt / 16));
      pin.play(pin.p);
      covered = Math.max(covered, Math.min(smooth((vh - box.top) / (vh * 0.4) - 0.6), smooth(box.bottom / (vh * 0.4) - 0.6)));
    }
    return covered;
  };
  const restPins = () => {
    document.querySelectorAll('.awake,.flood,.flood .wrap,.steps li,.sheet-card,.many').forEach((el) => el.removeAttribute('style'));
    paintHearts(1, 1, false);
  };

  const frame = (dt) => {
    const top = page.getBoundingClientRect().top;
    const vh = innerHeight, vw = page.offsetWidth, scroll = -top;
    if (!paused) time += dt / 1000;

    const canvasBox = canvas.getBoundingClientRect();
    // The dots take their time: the number starts once all of it is on screen, and builds for four seconds.
    if (canvasBox.bottom < vh && canvasBox.bottom > 0) gathered = Math.min(1, gathered + dt / 4000);
    else if (canvasBox.top > vh || canvasBox.bottom < 0) gathered = 0;
    if (canvasBox.top < vh * 1.1 && canvasBox.bottom > -100) paint(gathered, true);

    // Every place Mini Naila rests, in page coordinates.
    const stops = docks.map((el) => {
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top - top + b.height / 2, w: b.width, n: +el.dataset.dock };
    });
    let i = 0;
    while (i < stops.length - 1 && scroll >= stops[i + 1].y - vh * 0.95) i++;
    const a = stops[i], b = stops[i + 1];
    // Between two rests it floats beside the text, at the right edge of the screen.
    const small = Math.max(84, Math.min(160, vw * 0.11));
    const margin = parseFloat(getComputedStyle(wrap).paddingRight);
    const edge = { x: Math.min(wrap.getBoundingClientRect().right - margin + small / 2, vw + small / 2 - (vw > 860 ? 36 : 20)), y: scroll + vh * 0.6 };
    const arriving = i ? smooth((scroll - (a.y - vh * 0.95)) / (vh * 0.35)) : 1;
    const leaving = smooth((scroll - (a.y - vh * 0.3)) / (vh * 0.4));
    let away = Math.max(1 - arriving, leaving);
    // On a phone there is no room beside the text, so it fades out and in again instead of crossing it.
    const phone = vw <= 860;
    const seen = phone ? Math.abs(away * 2 - 1) : 1;
    if (phone) away = away > 0.5 ? 1 : 0;
    const from = stops[Math.max(0, i - 1)];
    let n = i && leaving < 1 ? mix(from.n, a.n, arriving) : a.n;
    if (price) n = price;
    // It moves sideways first and down second, so it does not cross the text below.
    const target = { x: mix(a.x, edge.x, smooth(away * 1.9)), y: mix(a.y, edge.y, smooth(away * 1.6 - 0.6)), w: mix(a.w, small, away), n, away, goal: away };
    // Straight after a jump down the page there is nothing to follow, so it starts in place.
    if (!pos || Math.abs(target.y - pos.y) > vh * 1.6 || (phone && target.away !== pos.goal)) pos = { ...target };
    else {
      const ease = 1 - Math.pow(0.84, dt / 16);
      for (const key in target) pos[key] += (target[key] - pos[key]) * (key === 'y' && target.away > 0.98 ? Math.min(1, ease * 1.8) : ease);
    }

    // It leaves just before the last desk, where it reappears to throw the money.
    const endTop = end.getBoundingClientRect().top;
    const gone = smooth((vh * 1.05 - endTop) / (vh * 0.25));
    const float = pos.away;
    // It also steps aside while the payment scene, with its own Mini Naila, is on screen.
    const scene = freed.getBoundingClientRect();
    const inScene = Math.min(smooth((vh - scene.top) / (vh * 0.25)), smooth(scene.bottom / (vh * 0.25)));
    play(dt, scene, vh);
    const covered = playPins(dt, vh);
    // The Mini Naila at the front desk stays there. This one appears beside the text once the visitor scrolls on.
    const leftDesk = i ? 1 : smooth((pos.away - 0.6) / 0.35);
    mini.style.opacity = leftDesk * seen * (1 - gone) * (1 - inScene) * (1 - covered);
    mini.style.transform =
      `translate(${pos.x}px,${pos.y + Math.sin(time * 1.6) * 9 * float}px)` +
      ` rotate(${Math.sin(time * 1.2) * 4 * float}deg) scale(${pos.w / 480})`;
    const whole = Math.floor((pos.n + 2) / 100), rest = pos.n - whole * 100;
    const half = rest > 30 && rest < 70 ? 1 : 0;
    const total = whole + half;
    const turn = (place) => `rotate(${-90 + (place - (total - 1) / 2) * 17 + Math.sin(time * 2 + place) * 1.5}deg)`;
    notes.forEach((note, k) => {
      note.style.opacity = k < whole ? 1 : 0;
      note.style.transform = turn(Math.min(k, Math.max(0, total - 1)));
    });
    fifty.style.opacity = half;
    fifty.style.transform = turn(whole);
    // Smiling at first, thrilled once there is real money.
    face.dataset.mood = pos.n < 320 ? 'hopeful' : 'thrilled';
    const dx = pointer ? pointer.px - pos.x : -1, dy = pointer ? pointer.py + scroll - pos.y : -0.4;
    const l = Math.hypot(dx, dy) || 1, reach = pointer ? Math.min(1, l / 200) * 3.6 : 1.5;
    const was = look.at || [0, 0];
    look.at = [was[0] + ((dx / l) * reach - was[0]) * 0.12, was[1] + ((dy / l) * reach - was[1]) * 0.12];
    look.setAttribute('transform', `translate(${look.at[0]} ${look.at[1]})`);
    if (endTop < vh * 0.55) end.classList.add('on');
    else if (endTop > vh) end.classList.remove('on');
  };

  document.querySelectorAll('[data-price]').forEach((plan) => {
    const show = () => (price = +plan.dataset.price);
    const back = () => (price = 0);
    plan.addEventListener('pointerenter', show);
    plan.addEventListener('pointerleave', back);
    plan.addEventListener('focusin', show);
    plan.addEventListener('focusout', back);
  });

  const run = () => {
    cancelAnimationFrame(raf);
    page.classList.toggle('moving', !calm.matches);
    if (calm.matches) {
      mini.style.opacity = 0;
      paint(1, false);
      restPins();
      return;
    }
    if (document.hidden) return;
    let before = 0;
    const next = (now) => {
      frame(before ? Math.min(50, now - before) : 16);
      before = now;
      raf = requestAnimationFrame(next);
    };
    raf = requestAnimationFrame(next);
  };

  const restart = () => {
    sample();
    plant();
    run();
  };
  new ResizeObserver(() => {
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) restart();
  }).observe(canvas);
  new ResizeObserver(() => {
    if (hearts.clientWidth === HW && hearts.clientHeight === HH) return;
    plant();
    if (calm.matches) paintHearts(1, 1, false);
  }).observe(hearts);
  calm.addEventListener('change', run);
  document.addEventListener('visibilitychange', run);
  page.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const b = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - b.left, y: e.clientY - b.top, px: e.clientX, py: e.clientY };
  });
  page.addEventListener('pointerleave', () => (pointer = null));
  restart();
  document.fonts.load("800 200px 'Bricolage Grotesque'", canvas.dataset.text).then(restart, () => {});
})();

// Browsers keep a saved copy of the page for about ten minutes. If a newer version is online, load it once, while the visitor is still at the top.
const version = document.documentElement.dataset.version;
if (version && performance.getEntriesByType('navigation')[0]?.type !== 'reload') {
  fetch(location.pathname + location.search, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : '')).then((page) => {
    const newest = page.match(/<html[^>]* data-version="(\w+)"/)?.[1];
    if (!newest || newest === version || scrollY > 200) return;
    location.reload();
  }).catch(() => {});
}
