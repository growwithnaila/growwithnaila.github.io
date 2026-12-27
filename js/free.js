// The free guidance and free banner page.
(() => {
  const $ = (id) => document.getElementById(id);
  const form = $('form');
  const picked = (name) => form.querySelector(`input[name=${name}]:checked`);
  const question = (el) => (el.type === 'radio' ? el.closest('fieldset').querySelector('legend') : form.querySelector(`label[for=${el.id}]`)).textContent;
  const card = $('yours');
  const cardName = $('yours-name');

  // The gift: it shakes, bursts, and shows the result with the form under it. Without this script the form is simply there.
  const gift = $('gift');
  const opened = $('opened');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Parts of the page come to life when they are scrolled into view. Without this script, or with less motion, everything is simply there.
  if (!calm.matches) {
    document.documentElement.classList.add('alive');
    const watch = new IntersectionObserver((seen) => seen.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      watch.unobserve(e.target);
    }), { threshold: 0.35, rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.guide .part, .guide .blank, .top-part > div').forEach((el) => el.classList.add('fill'));
    document.querySelectorAll('.fill, .good li, .ask .six, .gift-spot').forEach((el) => watch.observe(el));
    // The profile card is taller than a phone, so Mini Naila lands when its top part shows.
    new IntersectionObserver(([e], own) => {
      if (!e.isIntersecting) return;
      document.querySelector('.yours').classList.add('in');
      own.disconnect();
    }, { threshold: 0.6 }).observe(document.querySelector('.guide .blank'));
  }
  addEventListener('scroll', () => scrollY > 60 && document.body.classList.add('written'), { passive: true });
  opened.hidden = true;
  gift.addEventListener('click', () => {
    if (gift.classList.contains('shaking')) return;
    gift.classList.add('shaking');
    setTimeout(() => {
      gift.classList.add('open');
      gift.disabled = true;
      $('hint').hidden = true;
      opened.hidden = false;
      $('result').focus({ preventScroll: true });
      setTimeout(() => $('result').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }), calm.matches ? 0 : 900);
    }, calm.matches ? 0 : 700);
  });

  window.site.wire(form, '', {
    from: 'Free banner page',
    needs: { profile: 'Add your LinkedIn link so I can look at it.' },
    subject: (a) => `${form.dataset.subject}: ${a.name}`,
    message: (a) => [
      form.dataset.subject,
      ...['profile', 'work', 'feel', 'colours', 'brand', 'proof']
        .filter((name) => a[name]?.trim())
        .map((name) => `${question(picked(name) || $(name))}\n${a[name].trim()}`),
      `${a.name}\n${a.email}`,
    ].join('\n\n'),
    ready: `Your request is ready. Open it in your email, or copy it and send it to ${form.dataset.email}.`,
    sent: form.dataset.sent,
    // The empty banner above the form follows the answers.
    changed: () => {
      const own = $('colours-0').checked;
      $('brand-field').disabled = $('brand-field').hidden = !own;
      card.dataset.colours = picked('colours').id.slice(-1);
      cardName.textContent = $('name').value.trim() || cardName.dataset.empty;
    },
  });
})();
