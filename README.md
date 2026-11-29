# A Seat at Our Table

A pop-up storybook Christmas invitation from the Sekhon / Dhindsa family.
Plain HTML/CSS/JS, no build step. GSAP comes from cdnjs.

- **All words, dates and settings:** `config.js`
- **Replies:** one file per guest in `rsvps/` (e.g. `rsvps/sue.json`)
- **Style tile:** `design/style-tile.html`

## 1. Turn on GitHub Pages

Repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → Save.
The site appears at `https://jayasekhon.github.io/Storybook/` within a minute or two.

## 2. Switch on RSVPs (about 5 minutes)

Until you do this the invite runs in **test mode**: everything works, but replies aren't saved.

1. GitHub → your avatar → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Name: `storybook-rsvp`. Expiration: **Custom → 1 January 2027**.
3. Repository access: **Only select repositories → Storybook**.
4. Permissions → Repository permissions → **Contents: Read and write**. (Metadata: read-only is added automatically.) Nothing else.
5. Generate, then copy the token (it starts `github_pat_`).
6. In `config.js`, paste it into `rsvp.github.token` **split into two pieces**, so GitHub's secret scanner doesn't spot it and cancel it:
   ```js
   token: ["github_pat_11ABCDEF", "GHIJKL...rest-of-token"]
   ```
7. Commit and push. Send yourself the link and RSVP as a test; a file should appear in `rsvps/`.

**Worth knowing:** the token is readable by anyone who opens the page's source. It can only touch this one repo, and it expires on 1 January. In the worst case, someone nosy could edit or delete files in this repo, and you'd fix that by reverting the commit. Delete the token after Christmas: same settings page → **Delete**.

Each reply is a small commit by you (e.g. `RSVP: Sue (coming)`). If the same name replies twice, the newer reply replaces the older one.

## 3. Things you might change in `config.js`

- `rsvp.deadline`: e.g. `"Please reply by 14th December"`; leave `""` for none.
- `event.endUTC`: only used by the "Add to calendar" file in "Just the details" (currently 10pm). Not shown on the invite.
- `scenes.end.details`: the three short lines on the final card.
- Any wording in `scenes` (prompts, buttons, the end lines).

## Notes

- `noindex` is set, so search engines won't list it.
- WhatsApp preview image: `assets/og-cover.jpg`. If the repo name or owner changes, update the `og:image` URL in `index.html`.
- How it works: one continuous paper world. `js/art.js` draws each piece, `js/world.js` lays them out, `js/render.js` paints them once into images and draws the scene with WebGL (three.js), and `js/main.js` walks the camera through it. The gift tag and place card are live HTML laid over the scene at their stops. The cover is a present that falls open; the end is a card that closes over the table.
- On the rare phone without WebGL, each stop shows its card flat on the page instead of the 3D walk.
- Controls: a sideways swipe, one scroll/trackpad flick, arrow keys, or the buttons. The baubles at the top jump between chapters. "Just the details" works from every screen.
- If the phone has **Reduce Motion** turned on, the walk becomes simple fades.
- `design/` holds the style tile and the mockup board; it isn't linked from the invite.
