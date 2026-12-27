// The free guidance and free banner page.
(() => {
  const $ = (id) => document.getElementById(id);
  const form = $('form');
  const picked = (name) => form.querySelector(`input[name=${name}]:checked`);
  const question = (el) => (el.type === 'radio' ? el.closest('fieldset').querySelector('legend') : form.querySelector(`label[for=${el.id}]`)).textContent;
  const card = $('yours');
  const cardName = $('yours-name');

  window.site.wire(form, '', {
    from: 'Free banner page',
    needs: { profile: 'Add your LinkedIn link so I can look at it.' },
    subject: (a) => `${form.dataset.subject}: ${a.name}`,
    message: (a) => [
      form.dataset.subject,
      ...['profile', 'work', 'stuck', 'feel', 'colours', 'brand', 'proof']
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
