/* ============================================================
 * RSVP: place-card buttons, name field, save to rsvps/<name>.json
 * via the GitHub Contents API, wax seal, and the .ics file.
 * ============================================================ */
(function () {
  const C = window.INVITE, R = C.rsvp;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('seat-rsvp') || 'null'); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem('seat-rsvp', JSON.stringify(v)); } catch (e) { } }
  };
  const token = () => ((R.github && R.github.token) || []).join('').trim();

  function cleanName(raw) {
    return String(raw || '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  }
  function slugify(name) {
    let s = name.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    if (!s) { let h = 0; for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0; s = 'guest-' + h.toString(36); }
    return s;
  }
  function b64(str) { const bytes = new TextEncoder().encode(str); let bin = ''; bytes.forEach(b => bin += String.fromCharCode(b)); return btoa(bin); }

  async function save(name, attending) {
    const g = R.github, t = token();
    if (!t) return { demo: true };
    const path = `${g.folder}/${slugify(name)}.json`;
    const url = `https://api.github.com/repos/${g.owner}/${g.repo}/contents/${path}`;
    const headers = { Authorization: `Bearer ${t}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    const record = { name, attending, submittedAt: new Date().toISOString() };
    for (let attempt = 0; attempt < 3; attempt++) {
      let sha;
      const r = await fetch(`${url}?ref=${encodeURIComponent(g.branch)}&t=${Date.now()}`, { headers, cache: 'no-store' });
      if (r.ok) sha = (await r.json()).sha; else if (r.status !== 404) throw new Error('read ' + r.status);
      const body = { message: `RSVP: ${name} (${attending ? 'coming' : 'not coming'})`, content: b64(JSON.stringify(record, null, 2) + '\n'), branch: g.branch };
      if (sha) body.sha = sha;
      const p = await fetch(url, { method: 'PUT', headers, body: JSON.stringify(body) });
      if (p.ok) return { saved: true };
      if (p.status !== 409 && p.status !== 422) throw new Error('write ' + p.status);
    }
    throw new Error('conflict');
  }

  function panelHTML() {
    return `<section class="rsvp" aria-labelledby="rq">
      <div class="pc-name" aria-live="polite"><span class="nm"></span><span class="veil"></span>
        <svg class="seal" viewBox="0 0 80 80" aria-hidden="true"><path d="M40 4 C52 2 60 10 68 14 C76 22 78 30 76 40 C78 52 72 62 64 68 C56 76 46 78 38 76 C26 78 16 72 10 64 C2 56 2 44 4 36 C2 26 10 16 18 10 C24 4 32 4 40 4Z" fill="#C0262D"/><circle cx="40" cy="40" r="25" fill="none" stroke="#8B1E1E" stroke-width="2" opacity=".55"/><g transform="translate(40 46) scale(.32)" fill="#F2EDE3" opacity=".92"><path d="M-36 -18 C-30 -58 0 -86 36 -84 C56 -82 70 -68 74 -50 C62 -58 46 -58 38 -46 C30 -36 32 -26 38 -18 Z"/><path d="M-46 0 C-48 -12 -44 -20 -36 -21 L40 -21 C48 -20 50 -10 48 0 C28 5 -26 5 -46 0 Z"/><circle cx="77" cy="-45" r="11"/></g></svg>
      </div>
      <h3 class="rq" id="rq">${esc(R.question)}</h3>
      <div class="pcs">
        <button class="pcbtn yes" type="button" aria-pressed="false" data-a="1">${esc(R.yesLabel)}</button>
        <button class="pcbtn no" type="button" aria-pressed="false" data-a="0">${esc(R.noLabel)}</button>
      </div>
      <form class="rform" novalidate>
        <label for="rname">Your name</label>
        <input id="rname" name="name" type="text" autocomplete="given-name" maxlength="40" placeholder="${esc(R.namePlaceholder)}" required>
        <button type="submit">Send</button>
      </form>
      <p class="rmsg" role="status"></p>
      ${R.deadline ? `<p class="rdead">${esc(R.deadline)}</p>` : ''}
      ${token() ? '' : '<p class="rtest">Test mode: replies are not being saved yet.</p>'}
    </section>`;
  }

  function wire(root, hooks) {
    const panel = root.querySelector('.rsvp'), form = panel.querySelector('.rform'), input = form.querySelector('input'),
      send = form.querySelector('button'), msg = panel.querySelector('.rmsg'), nm = panel.querySelector('.nm'),
      veil = panel.querySelector('.veil'), seal = panel.querySelector('.seal'), btns = panel.querySelectorAll('.pcbtn');
    let attending = null;
    const prev = store.get(); if (prev && prev.name) input.value = prev.name;

    btns.forEach(b => b.addEventListener('click', () => {
      attending = b.dataset.a === '1';
      btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      form.classList.add('open'); msg.textContent = ''; msg.className = 'rmsg';
      setTimeout(() => input.focus({ preventScroll: true }), 50);
    }));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const name = cleanName(input.value);
      if (!name) { msg.className = 'rmsg err'; msg.textContent = 'Please write your name.'; input.focus(); return; }
      if (attending === null) return;
      send.disabled = true; send.textContent = 'Sending…'; msg.className = 'rmsg'; msg.textContent = '';
      try {
        const res = await save(name, attending);
        store.set({ name, attending });
        form.classList.remove('open'); input.blur();
        panel.querySelector('.pcs').style.display = 'none'; panel.querySelector('.rq').style.display = 'none';
        if (attending) {
          nm.textContent = name; seal.style.opacity = 0;
          hooks.writeName(veil, seal, () => { msg.textContent = R.yesDone; });
        } else {
          nm.textContent = ''; msg.textContent = R.noMessage;
        }
        hooks.done(name, attending);
      } catch (err) {
        console.error(err);
        msg.className = 'rmsg err';
        msg.textContent = "Sorry, that didn't send. Please check your signal and try again, or just tell us on WhatsApp.";
      } finally { send.disabled = false; send.textContent = 'Send'; }
    });
  }

  function ics() {
    const E = C.event, d = s => s.replace(/[-:]/g, '').replace(/\.\d+/, '');
    const fold = s => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const desc = `${E.timeLabel}. ${C.dressCode.heading} ${C.dressCode.detail} ${C.gifts.heading}. ${C.gifts.detail} ${C.gifts.game}`;
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//A Seat at Our Table//Invite//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      `UID:${d(E.startUTC)}-seat-at-our-table`, `DTSTAMP:${d(new Date().toISOString())}`, `DTSTART:${d(E.startUTC)}`, `DTEND:${d(E.endUTC)}`,
      `SUMMARY:${fold(E.calendarTitle)}`, `LOCATION:${fold(E.location)}`, `DESCRIPTION:${fold(desc)}`, 'END:VEVENT', 'END:VCALENDAR'];
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.join('\r\n'));
  }

  window.RSVP = { panelHTML, wire, ics, store, slugify };
})();
