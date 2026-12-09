# DECEMBER IN NEW YORK
*A personal adventure, December edition.* A small pixel-art / ASCII adventure game that is a birthday gift for **Earrings** (turning 18 on **12 December**).

It is plain HTML, CSS and JavaScript. No build step, no server, no frameworks, no keys. Progress is saved in the browser (localStorage).

You can try it right now by double-clicking `index.html`. (Everything works from a file. Photos and music need the files you add, see below.)

---

## 1. Put it online with GitHub Pages

1. Create a GitHub account if you do not have one, then click **New repository**.
2. Name it anything, for example `december-in-new-york`. Set it to **Public** (free GitHub Pages needs a public repository) and click **Create repository**.
3. On the empty repository page click **uploading an existing file**.
4. Drag in **the contents of this folder** (`index.html`, `styles/`, `scripts/`, `scenes/`, `data/`, `assets/`, `README.md`). `index.html` must be at the top level of the repository, not inside another folder. Click **Commit changes**.
5. Open the repository **Settings**, then **Pages** in the left menu.
6. Under **Build and deployment**, set **Source** to **Deploy from a branch**. Choose branch **main** and folder **/ (root)**, then **Save**.
7. Wait one to two minutes and refresh the Pages screen. It shows the address, which looks like `https://YOUR-NAME.github.io/december-in-new-york/`.
8. Open that address on the iPad. Every path in the game is relative, so it works under the `/december-in-new-york/` subpath.

Updating later: open a file on GitHub, click the pencil, edit, and **Commit changes**. The site updates in a minute or two. On the iPad, pull down to refresh, or close and reopen the tab if you still see the old version.

**Add to Home Screen (recommended on the iPad):** open the address in Safari, tap Share, then **Add to Home Screen**. It then opens full screen like an app.

---

## 2. What YOU need to add

Nothing is invented for you. Anything unfinished is shown in the game with a dashed outline and `[EDIT ...]` text so you can spot it.

| What | Where | Notes |
|---|---|---|
| **The birthday letter** | `data/birthday.js`, the `letter` field | Write between the backticks. Blank lines make paragraphs. `**bold**`, `*italic*` and `---` (a divider) work. |
| **Photos / screenshots** | `assets/photos/` | File names are set in `data/memories.js`: `newspaper.jpg`, `sushi.jpg`, `present-photo.jpg`. Use other names if you like, then change the path. |
| **Captions for those photos** | `data/memories.js` | `caption` and optional `location` per photo. |
| **Telephone-booth message** | `data/jokes.js`, `phoneBooth` | Optional voice note: put an audio file in `assets/audio/` and set `phoneBoothVoiceNote`. |
| **Diner window message** | `data/jokes.js`, `diner` | Shown when she taps the diner on 42nd Street. |
| **Funny message on the sushi receipt** | `data/jokes.js`, `receiptMessage` | |
| **Inside joke inside the second present** | `data/jokes.js`, `presentJoke` | |
| **Fortune cookie text** | `data/jokes.js`, `fortune` | |
| **Note inside the third present** | `data/birthday.js`, `presents`, entry `p3`, `text` | |
| **Music** | `assets/audio/` and `data/tracks.js` | See section 4. |

Optional: `data/jokes.js` also has `nicknames`, `insideJokes`, `sharedMemories` and `references` lists that you can fill in for your own reference.

The game still plays without any of this. Placeholders just show where your content goes.

---

## 3. Customising

### The letter
Open `data/birthday.js`, find `letter:` and replace everything between the backticks. When the first line still starts with `[EDIT` the game draws the letter with a dashed outline, which disappears once you write your own text.

### Photos
1. Copy the picture into `assets/photos/`.
2. Open `data/memories.js` and add or edit an entry:
   ```js
   { id: 'us-01', image: 'assets/photos/us-01.jpg', caption: 'Your caption', location: 'Optional place', reveal: 'polaroid', scene: 'street' }
   ```
3. The first present uses the memory called `present-photo`. The newspaper stand uses `newspaper`. The sushi receipt uses `sushi-memory`. Memories she finds are also pinned on the rooftop.

### Jokes, notes and the date
- `data/jokes.js` holds the telephone message, receipt message, present joke and fortune.
- `data/birthday.js` holds the name, the date shown on the ticket and opening screen (`dateLine`, `dateShort`), the invitation text, the clue notes that link each place, the name of the restaurant, which third sushi appears (`tamago`, `ebi`, `inari` or `cucumber`), and the closing birthday lines (`reveal`).

### Music
No songs are included, so nothing copyrighted is shipped.
1. Copy your MP3 or M4A files into `assets/audio/`.
2. List them in `data/tracks.js`:
   ```js
   { title: 'Song name', file: 'assets/audio/song.mp3' },
   { title: 'Rainy walk', file: 'assets/audio/rain.mp3', scene: 'street' },
   { title: 'Something soft', file: 'assets/audio/soft.mp3', scene: 'rooftop' }
   ```
   `scene` makes a track the default for one place. A soft song on `rooftop` plays for the finale. `ambient` is an optional quieter alternative.
3. She can switch songs from the jukebox button in the bottom bar.

Rain, subway rumble, restaurant murmur and the rooftop wind are generated live in the browser, so the game has sound even before you add songs. Sound only starts after the first tap or key press (a browser rule).

---

## 4. How to play (for her)

- **Tap or click** things that glow or show corner marks. Hovering is never required.
- **Keyboard:** Tab or arrow keys move between things, **Enter / Space** use them, **Esc** closes a window. **M** map, **J** jukebox, **S** sound, **I** inventory.
- The **map** (top left) shows where she can go. New places unlock as she finds the clues.
- The **bag** (bottom bar) holds what she collects: ticket, bouquet, receipt and three presents. Tap one to look at it again.
- The **gear** has the calm-motion switch and a **Restart** button.
- Progress is saved automatically and survives a refresh.

## 5. Testing without playing through

Add `?dev=<scene>` to the address to jump straight to a place: `subway`, `street`, `florist`, `sushi`, `christmas`, `rooftop`. For example `index.html?dev=rooftop`. This unlocks the whole map. Use **Restart** in the gear menu to clear it. Remove `?dev=` for her.

If you want to wipe the save for a clean first run on the iPad, open the gear menu and choose **Restart**.

---

## 6. Project layout

```
index.html          loads everything, in order
styles/             main.css, scenes.css, animations.css, responsive.css
scripts/            engine: game, renderer (pixel drawing), ascii (flower engine), fx (rain, snow, steam),
                    art (shared scenery), audio, save, ui, inventory, navigation, interactions
scenes/             opening, subway, street, florist, sushi, christmas, rooftop
data/               birthday.js, memories.js, jokes.js, tracks.js   <- the files you edit
assets/             photos/, audio/, sprites/ (app icons) and spare folders for your own art
```

The art is drawn in code (no image files needed), and the flowers are real coloured text characters on a grid, not pictures. You never need to touch `scripts/` or `scenes/` to personalise the game.

## 7. Notes

- Works offline once loaded. Needs a modern Safari, Chrome or Firefox.
- Layout adapts to iPad portrait and landscape, with a larger-touch-target control bar. The page itself never scrolls during play.
- Reduced-motion: if the iPad has "Reduce Motion" on, the game calms itself automatically. It can also be switched from the gear menu.
- If localStorage is blocked (private browsing), the game still plays but will not remember progress.


---

## Version notes (cinematic edition)

- The train station is a fixed picture. The train drives in from off screen only after the ticket has printed, and stops behind the pillars.
- The sushi counter is a mini-game: three dishes, each with two steps (press the rice and slice the fish; remember the order and roll the maki; cook and glaze the third dish). Your stars appear on the receipt.
- The Christmas finale: find all three presents and the tree blazes, a clue appears, and GO plays a cutscene to the rooftop. It also recovers if the page is reloaded after finding the presents.
- Scene changes are cinematic cutscenes (`scripts/cinematic.js`) instead of a dither wipe. Tap anywhere to skip one.
- The envelope on the opening screen is redrawn with folds, a wax seal, a stamp and a rising letter.
- `tools/build_art.py` rebuilds `assets/art/*.js` from the source pictures.

### Art credits

The station and ramen counter pictures were supplied as references by the gift giver. They are the work of their original pixel artists. The counter image has been cropped to remove a watermark: please keep or add credit to the artist (the watermark read as a Weibo handle) if you share the game publicly.

---

## Creator mode (edit text and photos without touching code)

1. Open the game, tap the gear, then tap the small version line at the bottom of Settings five times.
2. Enter the creator password. The panel has three tabs: Text (every line of text), Photos (memories with one or many photos shown as a single photo, photo strip, collage or polaroid fan) and Publish.
3. Edits are saved as a draft on your device and show in the game immediately.
4. Publish writes `data/content.js` and `assets/photos/*` to your GitHub repository in one commit. GitHub Pages updates about a minute later.

One time setup for Publish: GitHub, Settings, Developer settings, Fine grained tokens. Create a token for this repository only with Repository permissions, Contents: Read and write. Paste it into the Publish tab once. It is stored encrypted with your creator password on that device only. Never put it in the code.

No token? Use DOWNLOAD ZIP INSTEAD and unzip it over the repository folder.

Security: the password is stored only as a salted PBKDF2 hash in `data/admin.js` and the panel locks after repeated wrong attempts and after 10 idle minutes. Because the site is static, the lock is a deterrent. The real protection is that changing the live site needs your GitHub token, which is not in the repository. To change the password use CHANGE PASSWORD in the Publish tab, or run `python3 tools/make_admin.py "new passphrase"`.

## What changed in this version
New daytime brick street, postcard invitation, phone call with a decline/answer ring, END CALL, cake cutting, scooter POV, RIDE PLS end card, Platform 9 3/4, redesigned settings, 44 px minimum touch targets.

## v7 additions
- Street is now night time; the walk cutscene is in the rain.
- Pixel art flowers (scripts/flora.js) and a redone flower shop.
- Photobooth (scripts/booth.js, styles/booth.css): tap the diner window, then PHOTOBOOTH. Uses the camera (processed on device only, never uploaded). Face tracking uses the browser FaceDetector if present, else loads the MediaPipe face model from jsdelivr and Google storage on first use (needs internet) with 12 looks: stickers, warps, glitch, halftone, pixelation. One photo at a time (3-2-1 each, tap a photo to retake it), up to four, then MAKE STRIP. SAVE TO DEVICE, shown in the finale with a PHOTOS button. Needs https or localhost (GitHub Pages is fine). Falls back to USE PHOTOS if the camera is blocked.
