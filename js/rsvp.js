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

  const SEAL = `<svg class="seal" viewBox="0 0 80 80" aria-hidden="true"><path d="M40 4 C52 2 60 10 68 14 C76 22 78 30 76 40 C78 52 72 62 64 68 C56 76 46 78 38 76 C26 78 16 72 10 64 C2 56 2 44 4 36 C2 26 10 16 18 10 C24 4 32 4 40 4Z" fill="#C0262D" fill-opacity=".82" stroke="#8B1E1E" stroke-width="1.6"/><circle cx="40" cy="40" r="23" fill="none" stroke="#8B1E1E" stroke-width="1.4" opacity=".7"/><g transform="translate(37 52) scale(.3)" fill="none" stroke="#F2EDE3" stroke-width="5" stroke-linecap="round"><path d="M-34 -18 C-28 -56 0 -82 34 -80 C54 -78 66 -64 70 -48 C58 -56 44 -55 37 -44 C30 -34 32 -26 36 -18"/><path d="M-44 0 C-46 -11 -42 -18 -34 -19 L38 -19 C46 -18 48 -9 46 0 C26 5 -24 5 -44 0 Z"/><circle cx="73" cy="-43" r="10"/></g></svg>`;

  /* the place card standing on the table (lives in the 3D world) */
  function cardHTML() {
    return `<section class="placecard" aria-labelledby="rq">
      <p class="pc-k">reserved for</p>
      <div class="pc-name" aria-live="polite"><span class="nm"></span><span class="veil"></span>${SEAL}</div>
      <h3 class="rq" id="rq">${esc(R.question)}</h3>
      <div class="pcs">
        <button class="pcbtn yes" type="button" data-a="1">${esc(R.yesLabel)}</button>
        <button class="pcbtn no" type="button" data-a="0">${esc(R.noLabel)}</button>
      </div>
      <p class="rmsg" role="status"></p>
      ${R.deadline ? `<p class="rdead">${esc(R.deadline)}</p>` : ''}
    </section>`;
  }
  /* the little name sheet that slides up (flat, so typing is easy on phones) */
  function sheetHTML() {
    return `<div class="sheet" hidden><form class="rform" novalidate>
      <p class="sh-k"></p>
      <label for="rname" class="sr">Your first name</label>
      <input id="rname" name="name" type="text" autocomplete="given-name" maxlength="40" placeholder="${esc(R.namePlaceholder)}" required>
      <div class="sh-row"><button type="button" class="soft cancel">Cancel</button><button type="submit" class="soft send">Send</button></div>
      <p class="sh-err" role="alert"></p>
      ${token() ? '' : '<p class="rtest">Test mode: replies are not being saved yet.</p>'}
    </form></div>`;
  }

  function wire(card, sheet, hooks) {
    const form = sheet.querySelector('form'), input = form.querySelector('input'), send = form.querySelector('.send'),
      err = form.querySelector('.sh-err'), msg = card.querySelector('.rmsg'), nm = card.querySelector('.nm'),
      veil = card.querySelector('.veil'), seal = card.querySelector('.seal'), btns = card.querySelectorAll('.pcbtn');
    let attending = null;
    const prev = store.get(); if (prev && prev.name) input.value = prev.name;
    const close = () => { sheet.hidden = true; input.blur(); hooks.sheet && hooks.sheet(false); };
    btns.forEach(b => b.addEventListener('click', () => {
      attending = b.dataset.a === '1';
      form.querySelector('.sh-k').textContent = attending ? R.yesLabel : R.noLabel;
      err.textContent = ''; sheet.hidden = false; hooks.sheet && hooks.sheet(true);
      setTimeout(() => input.focus({ preventScroll: true }), 60);
    }));
    form.querySelector('.cancel').addEventListener('click', close);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const name = cleanName(input.value);
      if (!name) { err.textContent = 'Please write your name.'; input.focus(); return; }
      send.disabled = true; send.textContent = 'Sending…'; err.textContent = '';
      try {
        await save(name, attending);
        store.set({ name, attending });
        close();
        card.querySelector('.pcs').style.display = 'none'; card.querySelector('.rq').style.display = 'none';
        if (attending) { nm.textContent = name; msg.textContent = ''; seal.style.opacity = 0; hooks.writeName(veil, seal, () => { msg.textContent = R.yesDone; }); }
        else { nm.textContent = ''; msg.textContent = R.noMessage; }
        hooks.done(name, attending);
      } catch (x) {
        console.error(x);
        err.textContent = "Sorry, that didn't send. Please check your signal and try again, or just tell us on WhatsApp.";
      } finally { send.disabled = false; send.textContent = 'Send'; }
    });
  }

  // a fresh, blank place card (used by "Start again")
  function reset(card) {
    card.querySelector('.pcs').style.display = ''; card.querySelector('.rq').style.display = '';
    card.querySelector('.nm').textContent = ''; card.querySelector('.seal').style.opacity = 0;
    const m = card.querySelector('.rmsg'); m.textContent = '';
    try { localStorage.removeItem('seat-rsvp'); } catch (e) { }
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

  window.RSVP = { cardHTML, sheetHTML, wire, reset, ics, store, slugify, SEAL };
})();
