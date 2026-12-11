# Master Implementation Plan: All Things She Loves

An interactive 3D diorama web gift built with Three.js (WebGL2), designed mobile-first with tactile scrapbook storytelling, five clickable 3D keepsakes, an interactive 3D vinyl turntable for her favorite songs, and a microphone-driven 22nd birthday candle finale.

> **Autonomous Build Note:** This plan is structured into sequential **Phases** (no calendar dates). Execute one phase at a time, verifying each phase's acceptance criteria before moving to the next. Real photos and `.mp3` audio files are excluded for now; the architecture uses automatic canvas/SVG placeholders and graceful audio fallbacks so final media can be dropped into `public/` later with zero code changes.

---

## 1. Tech Stack & Directory Architecture

*   **Core Stack:** Vite + Vanilla JavaScript (ES Modules) + Three.js (**WebGL2** for instant, flag-free playback on iOS Safari and Android Chrome).
*   **Styling & Typography:** Plain CSS with CSS custom properties. Pair an editorial serif (`Cormorant Garamond` or `Playfair Display`) for titles and scrapbook notes with a clean sans-serif (`Plus Jakarta Sans`) for minimal controls.
*   **Audio Engine:** Native Web Audio API (`AudioContext` + `AnalyserNode`) for microphone breath detection and subtle synthesized micro-SFX, plus an HTML5 `Audio` controller for the vinyl turntable's 3-track playlist.
*   **Deployment Target:** Static hosting over HTTPS (required for mobile browser microphone access).

### Project Directory Structure
```text
all-things-she-loves/
├── index.html
├── package.json
├── public/
│   ├── images/                  # Follow-up: drop final .jpg photos here later
│   │   ├── miata.jpg
│   │   ├── coffee.jpg
│   │   ├── daisies.jpg
│   │   ├── champy.jpg
│   │   ├── us.jpg
│   │   └── finale.jpg
│   └── audio/                   # Follow-up: drop final .mp3 songs here later
│       ├── intertwine.mp3
│       ├── milkyway.mp3
│       └── peppermint-mocha.mp3
└── src/
    ├── main.js                  # App bootstrap, animation loop, global state
    ├── style.css                # Full-bleed canvas, paper modals, 3D Polaroid flip
    ├── data/
    │   ├── memories.js          # All 5 memory stories, finale letter, camera coords
    │   └── playlist.js          # 3-track vinyl turntable playlist metadata
    ├── scene/
    │   ├── setupScene.js        # WebGL2 renderer, DPR cap, resize & portrait FOV fit
    │   ├── lighting.js          # Daylight-to-twilight smooth interpolator
    │   ├── deskStage.js         # Rounded wooden tabletop, soft shadows, backdrop
    │   ├── cameraRig.js         # Damped OrbitControls + smooth focus lerp
    │   ├── interaction.js       # Drag-safe raycaster & pointer tap detection
    │   └── particles.js         # Daisy petals, cat hearts, music notes, smoke, confetti
    ├── assets/
    │   ├── miata.js             # 1990 Red MX-5 + pop-up headlight wink rig
    │   ├── coffeeSet.js         # Coffee maker + layered iced caramel cup
    │   ├── daisies.js           # Ceramic vase + wind-swayed daisy bouquet
    │   ├── champy.js            # Black cat, green eyes, jelly blue collar
    │   ├── photoFrame.js        # Leaning frame + dynamic photo/placeholder texture
    │   ├── vinylPlayer.js       # Retro wooden turntable, spinning vinyl, tonearm rig
    │   └── birthdayCake.js      # Ivory bento cake, "22" candle, breath-reactive flame
    ├── audio/
    │   ├── micBlowDetector.js   # Low-frequency breath analyzer + hold fallback
    │   ├── musicPlayer.js       # HTML5 Audio manager with missing-file safeguard
    │   └── sfx.js               # Synthesized chime, ice clink, and pop sounds
    └── ui/
        ├── placeholderGen.js    # Generates warm Polaroid canvas/SVG fallbacks
        ├── modal.js             # Scrapbook memory modal + 3D card flip logic
        ├── musicModal.js        # Vinyl song selection modal & playback controls
        ├── hud.js               # Title, minimal bottom switcher, progress counter
        └── finaleOverlay.js     # "Make a wish" trigger, blow meter, finale letter
```

---

## 2. Visual System & Tabletop Coordinate Map

Keep the interface clean, warm, and editorial: sunlit paper tones, soft shadows, generous whitespace, and zero visual clutter.

### Lighting States
| Element | Daylight State (Default) | Twilight Finale State (5 / 5 Unlocked) |
| :--- | :--- | :--- |
| **Scene Background** | `#F6EFEA` (Warm Cream) | `#1B1A26` (Cozy Dusk Indigo) |
| **Key Sun / Moon Light** | `#FFF4E4`, Intensity `2.2` | `#7A86B6`, Intensity `0.45` |
| **Hemisphere Fill** | Sky `#FFF9F2` / Ground `#D8C3B0`, `0.9` | Sky `#2E2D45` / Ground `#18141E`, `0.35` |
| **Accent Lights** | Soft rim light on Champy (`#FFEBD6`) | Flickering `"22"` candle point light (`#FFB35C`) + Miata headlight cones |
| **UI Card Surface** | `#FCF9F5` (Textured Cream Paper) | `#FCF9F5` (Maintains high legibility) |
| **Primary Ink** | `#2B2523` (Warm Espresso) | `#F6EFEA` HUD text on dark canvas |

### Tabletop Spatial Layout
Ground all props on a single rounded-corner warm oak tabletop (`5.2` units wide, `3.4` units deep, top surface at `y = 0`).

| Item ID | Role | Tabletop Position `[x, y, z]` | Focus Target | Focus Camera `[x, y, z]` |
| :--- | :--- | :--- | :--- | :--- |
| **Overview** | Home View | `[0, 0, 0]` | `[0, 0.35, 0]` | Desktop `[0, 3.6, 5.6]` / Mobile `[0, 4.7, 7.2]` |
| `photo` | Memory (1/5) | `[0.0, 0, -1.15]` | `[0.0, 0.55, -1.15]` | `[0.0, 0.85, 0.65]` |
| `coffee` | Memory (2/5) | `[-1.75, 0, -0.55]` | `[-1.75, 0.45, -0.55]` | `[-0.85, 1.05, 1.15]` |
| `daisies` | Memory (3/5) | `[-1.45, 0, 0.75]` | `[-1.45, 0.5, 0.75]` | `[-0.55, 1.15, 2.25]` |
| `champy` | Memory (4/5) | `[1.55, 0, -0.55]` | `[1.55, 0.4, -0.55]` | `[0.65, 0.95, 1.15]` |
| `miata` | Memory (5/5) | `[1.45, 0, 0.75]` | `[1.45, 0.25, 0.75]` | `[0.55, 0.85, 2.25]` |
| `vinyl` | Music Player (Always Active) | `[-0.95, 0, -1.05]` | `[-0.95, 0.3, -1.05]` | `[-0.35, 1.1, 0.55]` |
| `cake` | 22nd Finale (Unlocks at 5/5) | `[0.0, 0, 0.55]` | `[0.0, 0.45, 0.55]` | `[0.0, 1.05, 2.25]` |

---

## 3. Data Schemas (Copy & Playlist)

### `src/data/memories.js`
Use the exact finalized human copy below (no hyphens or em-dashes in the prose):

```javascript
export const MEMORIES = [
  {
    id: 'miata',
    navLabel: 'Miata',
    title: 'The 1990 Red Miata',
    image: '/images/miata.jpg',
    placeholderTint: '#EAD6D1',
    message:
      "You've loved this car ever since I met you. Specifically the 1990 red one, to the point that you even put Miata in your CODM IGN. Whenever I see one with the headlights that pop up, you're always the first person I think of. Hopefully someday we get to see one in real life, or even drive one together.",
    cardBack: 'Our future dream car.',
    target: [1.45, 0.25, 0.75],
    cameraPos: [0.55, 0.85, 2.25],
  },
  {
    id: 'coffee',
    navLabel: 'Coffee',
    title: 'Caramel Macchiato & Salted Caramel',
    image: '/images/coffee.jpg',
    placeholderTint: '#E8DDD0',
    message:
      "Before I met you, I didn't even drink iced coffee. Then we started going out for coffee all the time, and it was always your favorite iced caramel macchiato or salted caramel. Somehow I ended up loving iced coffee too, and honestly, those coffee dates are where I realized how much I love you.",
    cardBack: 'My favorite coffee date, always.',
    target: [-1.75, 0.45, -0.55],
    cameraPos: [-0.85, 1.05, 1.15],
  },
  {
    id: 'daisies',
    navLabel: 'Daisies',
    title: 'Daisies',
    image: '/images/daisies.jpg',
    placeholderTint: '#ECEAD8',
    message:
      "I know there's no complicated reason behind it, you just love daisies because they're cute. Honestly that fits you so well because they're simple, bright, and always make you smile. Here's a little bouquet that will never wilt.",
    cardBack: 'Simple and cute, just like you.',
    target: [-1.45, 0.5, 0.75],
    cameraPos: [-0.55, 1.15, 2.25],
  },
  {
    id: 'champy',
    navLabel: 'Champy',
    title: 'Champy',
    image: '/images/champy.jpg',
    placeholderTint: '#D8E3E8',
    message:
      "Giving you Champy is still one of my favorite things I've ever done. Seeing how much you adore him and treat him like your own baby always makes me smile. He's really lucky to have you as his mom.",
    cardBack: 'Our little boss in his jelly blue collar.',
    target: [1.55, 0.4, -0.55],
    cameraPos: [0.65, 0.95, 1.15],
  },
  {
    id: 'photo',
    navLabel: 'Us',
    title: 'Us',
    image: '/images/us.jpg',
    placeholderTint: '#EFE3DC',
    message:
      "Happy 22nd birthday, beb. Out of everything on this table, you're still my favorite part of every single day. Thank you for all the laughs, the little moments, and just being you. I'm so lucky to have you.",
    cardBack: 'December 15. Happy 22nd, beb. I love you always.',
    target: [0.0, 0.55, -1.15],
    cameraPos: [0.0, 0.85, 0.65],
  },
];

export const FINALE_LETTER = {
  title: 'Happy 22nd Birthday, Beb',
  image: '/images/finale.jpg',
  paragraphs: [
    'Make a wish, beb.',
    'I wanted to make this little space for you because I love paying attention to all the things that make you happy.',
    "I'm so proud of you and everything you've achieved so far. I'm really grateful that I met you. You're genuinely the best person I know.",
    "I love you so much, beb. I love all of you, including every single thing you love. Happy 22nd birthday, and here's to many more together.",
  ],
};
```

### `src/data/playlist.js`
```javascript
export const PLAYLIST = [
  {
    id: 'intertwine',
    title: 'Intertwine',
    artist: 'The Ridleys and Over October',
    src: '/audio/intertwine.mp3',
    vinylColor: '#C86D5C',
  },
  {
    id: 'milkyway',
    title: 'Milkyway',
    artist: 'The Ridleys',
    src: '/audio/milkyway.mp3',
    vinylColor: '#5B6C8F',
  },
  {
    id: 'peppermint-mocha',
    title: 'Peppermint Mocha',
    artist: 'Loop',
    src: '/audio/peppermint-mocha.mp3',
    vinylColor: '#7A9A7E',
  },
];
```

---

## 4. Phase-by-Phase Implementation Plan

### Phase 1: Core Scene, Camera Rig, Placeholder Engine & Scrapbook UI
**Goal:** Establish a fully navigable 3D tabletop with smooth camera transitions, drag-safe clicking, placeholder props, and the complete scrapbook modal experience.

1.  **Project Setup (`index.html`, `package.json`, `src/style.css`):**
    *   Initialize Vite + Three.js (`three`).
    *   Load `Cormorant Garamond` and `Plus Jakarta Sans` from Google Fonts.
    *   Configure full-bleed `<canvas>` (`100vw`, `100dvh`, `touch-action: none`).
2.  **Renderer & Stage (`setupScene.js`, `lighting.js`, `deskStage.js`):**
    *   Initialize `WebGLRenderer` with `antialias: true`, `PCFSoftShadowMap`, `ACESFilmicToneMapping`, and pixel ratio capped at `Math.min(window.devicePixelRatio, 2)`.
    *   Build the rounded oak tabletop (`y = 0`) receiving soft shadows.
    *   Implement `lighting.js` with a smooth `setMode('day' | 'twilight')` lerp controller.
3.  **Camera & Interaction (`cameraRig.js`, `interaction.js`):**
    *   Add damped `OrbitControls` constrained above the tabletop (`maxPolarAngle: Math.PI / 2.15`, `minDistance: 2.2`, `maxDistance: 9.0`).
    *   Auto-adjust home camera distance and FOV when `window.innerWidth / window.innerHeight < 0.85` (portrait mobile).
    *   Implement smooth damped `lerp` for both camera position and orbit target when focusing on an item or returning home.
    *   Build drag-safe raycasting: only trigger item selection on `pointerup` if pointer travel distance from `pointerdown` is `< 8px`.
4.  **Placeholder & Scrapbook UI (`placeholderGen.js`, `modal.js`, `hud.js`):**
    *   Create `placeholderGen.js` to draw warm cream Polaroid placeholders on an offscreen `<canvas>` whenever an image in `public/images/` is missing.
    *   Build `modal.js` with a 3D CSS `rotateY(180deg)` flip button (`Flip card`) showing the `cardBack` note.
    *   Build `hud.js` with the top-left title **"All Things She Loves"**, a minimal bottom switcher (`Miata · Coffee · Daisies · Champy · Us · Vinyl`), and a subtle `X / 5` memory counter.
    *   Temporarily mount simple labeled placeholder meshes for all 7 props to verify every camera focus, modal, and switcher flow.

**Phase 1 Acceptance Criteria:** Clicking any placeholder prop or bottom switcher item smoothly glides the camera to it, opens the corresponding scrapbook modal with a generated Polaroid placeholder, flips the card cleanly, and increments the `X / 5` counter.

---

### Phase 2: Procedural 3D Memory Props & Micro-Animations
**Goal:** Replace the 5 memory placeholder blocks with stylized, tactile procedural 3D models and their signature idle/tap animations.

Each asset module exports `createX()` returning `{ group, update(elapsed, delta), triggerTap() }`.

1.  **1990 Red Miata MX-5 (`miata.js`):**
    *   Stylized miniature die-cast body on a thin acrylic display plinth (`MeshPhysicalMaterial`, `#C81D25`, `clearcoat: 1.0`).
    *   Open cockpit, windshield frame, silver wheels, and two hinged pop-up headlight housings.
    *   *Tap:* Spring-animated single-headlight **Miata wink** + tiny suspension bounce.
    *   *Twilight Mode:* Both headlights pop up and emit soft warm spotlight cones onto the desk.
2.  **Coffee Maker & Iced Caramel Cup (`coffeeSet.js`):**
    *   Compact retro-matte cream espresso machine with portafilter beside a clear iced coffee cup on a cork coaster.
    *   Iced cup includes layered milk/espresso gradient, caramel drizzle accents, translucent floating ice cubes, domed lid, and straw.
    *   *Idle:* Slow vertical bob on the ice cubes.
    *   *Tap:* Mini cup lift + ice jiggle + synthesized ice-clink sound.
3.  **Daisy Bouquet (`daisies.js`):**
    *   Matte off-white fluted ceramic vase with 7 to 9 curved `TubeGeometry` stems, golden-yellow centers, and radially arranged white petals.
    *   *Idle:* Gentle offset sinusoidal breeze sway.
    *   *Tap:* Bounce sway + spawns 4 to 6 fluttering 3D petals via `particles.js`.
4.  **Champy (`champy.js`):**
    *   Curled/seated stylized black cat (`#1A1A1E`, `roughness: 0.65` so rim light defines his silhouette) on a soft cream cushion.
    *   Bright emerald green eyes (`#48D158`) with vertical pupils, pink nose, curved tail, and glossy translucent **jelly blue collar** (`#4BB8F0`, `transmission: 0.45`) with a tiny silver bell.
    *   *Idle:* Chest breathing scale, lazy tail-tip wag, randomized blinks every 3 to 5 seconds.
    *   *Tap:* Ears perk, eyes squint into happy arcs, and 3 floating 3D hearts rise upward.
5.  **Our Picture Frame (`photoFrame.js`):**
    *   Warm walnut/brushed-brass standing frame tilted back 10 degrees with a recessed matte border.
    *   Attempts to load `/images/us.jpg`; automatically binds `placeholderGen.js` `CanvasTexture` if the file is not yet present.
    *   *Tap:* Subtle forward tilt toward the camera.

**Phase 2 Acceptance Criteria:** All 5 props sit cleanly on the tabletop with soft shadows, run smooth 60fps idle loops, and trigger their signature micro-animation and sound effect before opening their modal.

---

### Phase 3: 3D Vinyl Turntable & Song Selection Modal
**Goal:** Build the interactive 3D vinyl record player and its 3-track song selection modal, fully wired for future `.mp3` drop-in.

1.  **3D Vinyl Turntable (`vinylPlayer.js`):**
    *   Retro warm-walnut plinth with brushed-brass feet, matte platter, black grooved vinyl disc with a colored center label (updates dynamically to match the selected track's `vinylColor`), metallic tonearm on a pivot, and a tiny volume knob + power LED.
    *   *Idle (Stopped):* Tonearm rests on its cradle, platter stationary.
    *   *Playing State:* Tonearm smoothly rotates onto the vinyl groove, platter and record spin continuously, power LED glows warm amber, and subtle 3D musical notes drift upward from `particles.js`.
2.  **Audio Controller (`musicPlayer.js`):**
    *   Wraps an HTML5 `Audio` instance linked to `PLAYLIST`.
    *   Supports `playTrack(id)`, `togglePlay()`, `next()`, `prev()`, `setVolume()`, and `pause()`.
    *   **Missing-File Safeguard:** If `/audio/*.mp3` is not yet uploaded (404 / media error), gracefully keep the UI and 3D turntable spinning in "preview mode" and display a quiet, non-intrusive badge inside the modal: *"Audio file not imported yet — ready for .mp3 drop-in"*.
    *   Automatically ducks or pauses music when the user enters the microphone-blowing finale so music does not interfere with breath detection.
3.  **Song Selection Modal (`musicModal.js`):**
    *   Clicking the 3D vinyl turntable (or `Vinyl` in the bottom switcher) glides the camera to the turntable and opens a clean cream-paper **Now Playing** modal.
    *   Displays a CSS spinning mini-vinyl graphic, the 3 selectable tracks (*Intertwine* by The Ridleys and Over October, *Milkyway* by The Ridleys, *Peppermint Mocha* by Loop), Play/Pause toggle, and a clean volume slider.
    *   Keep a tiny floating "Now Playing" pill in the top-right corner when a track is active so she can pause/switch songs anytime without losing her place.

**Phase 3 Acceptance Criteria:** Clicking the 3D vinyl player opens the 3-song modal; selecting any song changes the 3D vinyl center label color, swings the tonearm onto the record, spins the platter, and gracefully handles missing `.mp3` files without console crashes.

---

### Phase 4: 22nd Birthday Cake, Realistic Mic-Blow Detector & Finale
**Goal:** Implement the unlockable twilight transformation, breath-reactive candle flame physics, microphone + hold-to-blow dual input, and the 22nd birthday letter payoff.

1.  **3D Bento Cake & Flame (`birthdayCake.js`):**
    *   Ivory frosted bento cake on a ceramic stand with piped buttercream dots and a sculpted `"22"` candle.
    *   *Locked (0 to 4 memories):* Covered by a subtle translucent glass cloche. Tapping shows a gentle toast: *"Open all 5 memories first (X / 5)"*.
    *   *Unlocked (5 / 5 memories):* Cloche lifts and fades away, `lighting.js` smoothly transitions to Twilight, Miata headlights turn on, and the `"22"` candle ignites with a dual-layer flame mesh and flickering warm `PointLight`.
    *   Expose `setBreath(intensity)` (`0.0` to `1.0`) to bend the flame backward away from the camera, stretch its tip, intensify flicker, and dim the point light proportionally.
2.  **Mic Breath Detector (`micBlowDetector.js`):**
    *   Trigger `AudioContext` + `getUserMedia` strictly inside the **`Make a wish`** button click handler (required for iOS Safari).
    *   Request `{ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }` so mobile browsers do not filter out blowing wind.
    *   Measure low-frequency breath turbulence (80 Hz to 500 Hz bins) + RMS amplitude against a 300ms ambient noise floor.
    *   Accumulate `extinguishProgress` while `blowIntensity > 0.42` (slow decay when paused). Extinguish when sustained for `~0.65s`.
    *   **Hold-to-Blow Fallback:** Provide a quiet **`or press and hold to blow`** button underneath that ramps the exact same `blowIntensity` value from `0` to `1` if mic access is denied or she is in a noisy room.
3.  **Extinguish Payoff & Finale Letter (`finaleOverlay.js`, `particles.js`):**
    *   On extinguish: immediately stop microphone tracks (`track.stop()`), hide the flame, fade the candle light out over `0.3s`, spawn a rising curl of white smoke from the wick, burst pastel confetti across the desk, and after `1.2s` fade in the **Happy 22nd Birthday, Beb** letter modal.
    *   Include a **`Relight candle`** button inside the finale modal so she can replay the candle-blowing moment anytime.

**Phase 4 Acceptance Criteria:** Unlocking all 5 memories automatically shifts the room to twilight and lights the cake. Blowing into the mic (or holding the fallback button) visibly bends the 3D flame in real time, extinguishes it with smoke and confetti, releases the mic stream, and reveals the final birthday letter.

---

### Phase 5: Polish, Mobile QA & Media Drop-In Readiness
**Goal:** Finalize responsiveness, performance, and media-swap ergonomics.

1.  **Synthesized Micro-SFX (`sfx.js`):** Add subtle Web Audio chimes, ice clinks, and soft pops with a mute toggle in the top-right HUD.
2.  **Mobile Portrait & Touch QA:** Verify `100dvh` layout, modal scrollability on small screens, zero accidental clicks during orbit drags, and smooth 60fps performance with `devicePixelRatio` capped at `2`.
3.  **Future Media Drop-In Check:** Confirm that placing the 6 `.jpg` photos into `public/images/` and the 3 `.mp3` tracks into `public/audio/` immediately activates real photos (including on the 3D picture frame) and real music playback with zero code edits.