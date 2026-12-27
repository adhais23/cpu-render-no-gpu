---
title: "No GPU? Render a cinematic 3D short on CPU — measured"
published: false
tags: threejs, webgl, ffmpeg, cpu
---

# No GPU? Render a cinematic 3D short on CPU — measured

Many creators assume a cinematic 3D short needs a GPU, then stop or pay
for a render service. I measured the alternative on a 4-core VM with no GPU.

## Two paths, honest numbers

A flat PIL illustration (8 cumulative stages) produced an 18-second
720×1280 video in ~86 seconds total. A real Three.js scene — night food
stall from primitives, 11 rendering techniques applied cumulatively,
rendered with SwiftShader software WebGL in headless Chromium — produced
16 seconds in ~355 seconds (328.7 s frame capture). Ratio 22× duration.
For a scheduled 15–20 s reel, ~6 minutes is fine.

## Name the technique, not "realistic"

Per-frame capture cost at 720×1280: procedural noise 0.48 s, bump 0.47,
roughness 0.50, AO approximation 0.50, shadow 0.57, subsurface
approximation 0.67, planar reflection 1.13, fresnel 1.03, fog 1.04,
bloom 1.32, ACES 1.34 s/frame.

Cheap techniques are nearly free. Planar reflection doubles cost because
the scene renders twice; bloom adds more. Order of work: cheap first
(ACES + fog), expensive last (reflection, bloom), only where it shows.

## The stack you already have

Three.js + headless Chromium (SwiftShader is built in), ffmpeg
`minterpolate` (render 12 fps, interpolate to 24), `nlmeans` denoise,
lanczos upscale 720→1080, precomputed textures/shadows. Skip Real-ESRGAN
and RIFE on CPU — per-frame AI is too slow; that is free-GPU-tier work.

Honest limit: photoreal path tracing per frame still needs a GPU.
Stylized scenes do not.

Code and full data: https://github.com/adhais23/cpu-render-no-gpu
