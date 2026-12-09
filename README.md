# VIE VISUALIZER

An audio-reactive 3D visualizer with 21 worlds, microphone input and a demo mode.

New worlds include Kaleido Vault's honeycomb passage, Ion Reef's luminous crystal
landscape, Mirror Engine's chrome chamber, Neon Weave's layered tubes, and the
iTunes-inspired Sonic Orbit with comet trails, dark spheres and luminous halos.
Event Horizon adds a cinematic black hole, glowing accretion disk, bent light and
an expanding supernova shell. Its lensing and stellar evolution are artistic
approximations designed for real-time rendering.

## Docker

```sh
docker compose up --build -d
```

Open **http://localhost:8080**. The image builds the app with Node.js, then serves only
the production files with Nginx running as a non-root user. Node.js is not needed
in the running container. Port 8080 is bound to this computer's loopback interface.

```sh
docker compose logs -f
docker compose down
```

To use Docker without Compose:

```sh
docker build -t vie-visualizer:local .
docker run --rm -p 127.0.0.1:8080:8080 vie-visualizer:local
```

The microphone and graphics run in the browser on the viewing device. Docker does
not need microphone or GPU access. Microphone input works on localhost; accessing
it from another device requires serving the site over HTTPS and allowing microphone
access in that device's browser.

## Local development

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:8000. Run `npm test` and `npm run build` to check changes.

## GitHub Pages

GitHub Pages can host the production files directly; Docker and Nginx are not
required there. Build with relative asset paths so the app also works under a
repository URL such as `https://username.github.io/repository/`:

```sh
npm ci
npm run build -- --base=./
```

The workflow in `.github/workflows/pages.yml` tests, builds and publishes `dist/`
on pushes to `main`, or when run manually. Select **GitHub Actions** as the Pages
source in the repository settings. Pages provides HTTPS, which allows microphone
input after browser permission.

Project site: https://vichaos.github.io/music-visualizer/

## Controls and a 1080p TV

- **F** or the fullscreen button: fill the display; controls fade when idle.
- **1080p / 720p** beside Pause: choose sharper detail or smoother motion. The
  choice is saved in this browser and is also available in fullscreen.
- **Space**: pause/resume. **← / →**: cycle all worlds. **1–9**: select the first nine.
- **Auto scenes**: each world stays for 20–30 seconds, then waits up to 3 seconds
  for a bass onset. Strong onsets cut directly; other transitions fade for 0.55 seconds.
- **Sensitivity**: adjust the strength of the signal driving the visuals.
- **Automatic colors**: themes follow bass/mid/treble balance and volume, with
  new variations every 12–16 seconds and smooth color fades. The added theme
  holds during silence; Pause freezes it and reduced motion keeps the original palette.
- **Enable microphone**: use live sound instead of the demo signal.

For a Full HD TV connected to this computer, set its display output to 1920×1080,
move the browser onto that display, and enter fullscreen. The default 1080p mode
limits rendering to about 2.07 million pixels, including on Retina/4K screens.
If motion stutters, select 720p (about 0.92 million pixels, 56% fewer). The picture
still fills the screen; controls stay sharp at the display's native resolution.
Both modes preserve aspect ratio, use the display density up to 2× for smaller
views, and retain HDR, bloom and up to 4× multisample anti-aliasing where supported.
Non-16:9 views use the same pixel budget rather than stretching the picture.
Performance depends on the computer and browser doing the rendering.

Inspired by APEXvj and iTunes visualizers; the procedural scenes and implementation are original.
