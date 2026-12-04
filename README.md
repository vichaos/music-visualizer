# VIE VISUALIZER

An audio-reactive 3D visualizer with 15 worlds, microphone input and a demo mode.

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
- **Space**: pause/resume. **← / →**: cycle all worlds. **1–9**: select the first nine.
- **Auto scenes**: each world stays for 20–30 seconds, then waits up to 3 seconds
  for a bass onset. Strong onsets cut directly; other transitions fade for 0.55 seconds.
- **Sensitivity**: adjust the strength of the signal driving the visuals.
- **Enable microphone**: use live sound instead of the demo signal.

For a Full HD TV connected to this computer, set its display output to 1920×1080,
move the browser onto that display, and enter fullscreen. Rendering follows the
display's pixel density (up to 2×), with up to 4× multisample anti-aliasing where the
GPU supports it. Performance depends on the computer and browser doing the rendering.

Inspired by APEXvj; the procedural scenes and implementation are original.
