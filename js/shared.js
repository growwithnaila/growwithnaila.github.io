// Used by every page: sending a form, and loading the newest version of the page.
(() => {
  const $ = (id) => document.getElementById(id);
  // The first form on the page carries the sending address, the key and Naila's email.
  const keys = document.querySelector('[data-send-to]');
  const check = (input, problem) => {
    $(`${input.id}-error`).textContent = problem;
    problem ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
    return !problem;
  };

  // Every form checks, sends and falls back in the same way. Without a sending address they write an email for the visitor to send.
  const wire = (el, id, { subject, message, ready, sent, changed, needs = {}, from = 'Your website' }) => {
    const part = (name) => $(`${id}${name}`);
    const say = (words) => (part('status').textContent = words);
    const checkName = () => check(part('name'), part('name').value.trim() ? '' : 'Add your name so I know who is asking.');
    const checkEmail = () =>
      check(part('email'), /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(part('email').value.trim()) ? '' : 'Add your email so I can reply, like you@company.com.');
    // Any other field that has to be filled in on this form, with the words to show when it is empty.
    const checkMore = (name) => check(part(name), part(name).value.trim() ? '' : needs[name]);
    const offer = (answers, note) => {
      part('message-text').value = message(answers);
      part('mail').href = `mailto:${keys.dataset.email}?subject=${encodeURIComponent(subject(answers))}&body=${encodeURIComponent(part('message-text').value)}`;
      part('message').hidden = false;
      say(note);
    };

    el.addEventListener('input', (e) => {
      if (e.target === part('message-text')) return;
      changed();
      say('');
      part('message').hidden = true;
      if (e.target.getAttribute('aria-invalid')) (e.target === part('name') ? checkName : e.target === part('email') ? checkEmail : () => checkMore(e.target.name))();
    });

    el.addEventListener('submit', async (e) => {
      e.preventDefault();
      const wrong = [['name', checkName()], ['email', checkEmail()], ...Object.keys(needs).map((name) => [name, checkMore(name)])].find(([, ok]) => !ok);
      if (wrong) {
        part(wrong[0]).focus();
        return;
      }
      const answers = Object.fromEntries(new FormData(el));
      const url = keys.dataset.sendTo;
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
            from_name: from,
            ...(keys.dataset.key && { access_key: keys.dataset.key }),
          }),
        });
        const result = await reply.json();
        if (!reply.ok || result.success === false) throw new Error(reply.status);
        el.reset();
        changed();
        say(sent);
      } catch {
        offer(answers, `That did not send. Open it in your email, or copy it and send it to ${keys.dataset.email}.`);
      }
      button.disabled = false;
    });

    part('copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(part('message-text').value);
        say(`Copied. Send it to ${keys.dataset.email}.`);
      } catch {
        part('message-text').select();
        say(`Your message is selected. Copy it and send it to ${keys.dataset.email}.`);
      }
    });
    changed();
  };
  window.site = { wire };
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
