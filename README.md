# CPU Render, No GPU

**Problem:** you want a cinematic 3D short, but your machine has no GPU.
**Answer, measured:** a stylized Three.js scene renders fine on CPU alone —
it just costs time, not impossibility.

> **Masalah:** ingin video 3D sinematik, tapi mesin tanpa GPU.
> **Jawaban terukur:** scene Three.js stylized bisa dirender CPU saja —
> harganya waktu, bukan mustahil.

## Measured results (4-core VM, ~8 GB RAM, 27 Dec 2026)

| Path | Output | Render time | Ratio |
|---|---|---|---|
| PIL flat illustration, 8 stages | 18 s, 720×1280, 24 fps | ~86 s total pipeline | 4.8× duration |
| Three.js + SwiftShader (software WebGL), 11 techniques | 16 s, 720×1280, 24 fps | ~355 s total (328.7 s capture) | 22× duration |

Three.js per-frame capture cost by technique (720×1280):

| Technique | s/frame |
|---|---|
| before (flat grey) | 0.29 |
| procedural noise | 0.48 |
| bump mapping | 0.47 |
| roughness map | 0.50 |
| ambient occlusion (contact-disc approximation, not GTAO) | 0.50 |
| directional shadow | 0.57 |
| subsurface approximation (emissive wrap) | 0.67 |
| planar reflection | 1.13 |
| fresnel rim | 1.03 |
| distance fog | 1.04 |
| emissive bloom | 1.32 |
| ACES tone mapping | 1.34 |

**Lesson:** don't prompt "make it realistic". Name the technique.
Cheap: ACES, fog, fresnel, bump, noise, roughness. Expensive: planar
reflection (scene renders twice) and bloom. Work cheap → expensive.

## The CPU stack (no new installs)

- **Three.js in headless Chromium** — SwiftShader software WebGL ships with
  Chromium; same shaders as GPU.
- **ffmpeg** — `minterpolate` (render 12 fps → 24), `nlmeans`/`hqdn3d`
  light denoise, lanczos upscale 720 → 1080.
- **Precompute** textures/shadows/AO once, reuse every frame.
- **Skip on CPU:** Real-ESRGAN and RIFE per video frame (too slow);
  use lanczos + minterpolate, or a free GPU tier for those.
- **Honest limit:** photoreal path tracing per frame and large AI video
  models still need a GPU (e.g. Kaggle free tier).

## Run the example

```bash
cd example
npm install puppeteer-core
CHROME_PATH=/path/to/chrome node capture.mjs        # full 384 frames
FRAMES_LIMIT=12 CHROME_PATH=/path/to/chrome node capture.mjs   # quick check
ffmpeg -framerate 24 -i frames/f%04d.png -c:v libx264 -pix_fmt yuv420p out.mp4
```

The scene is an original night food-stall built from primitives, applying
the 11 techniques cumulatively. Three.js vendor files are MIT (see
`example/vendor/`).

## Ringkasan Indonesia

Render CPU tanpa GPU itu bisa untuk scene stylized: Three.js di Chromium
headless (SwiftShader) + ffmpeg. Video 16 detik jadi dalam ±6 menit di VM
4-core. Istilah murah dulu (ACES, fog, fresnel, bump), yang mahal
(reflection, bloom) terakhir dan seperlunya. Batas jujurnya: path tracing
fotoreal per frame tetap butuh GPU.

## License

MIT. Article draft: [ARTICLE.md](ARTICLE.md).
