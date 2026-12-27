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
