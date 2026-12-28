#!/usr/bin/env python3
"""Render Masthead Check's supplied s1.png–s21.png storyboard into a launch film."""
from pathlib import Path
import math, subprocess, wave
import numpy as np
import cv2

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT
OUT = ROOT / "dist-video"
OUT.mkdir(exist_ok=True)
W, H, FPS, SCENE_FRAMES, OVERLAP = 1920, 1080, 30, 62, 5
N = 21
TOTAL_FRAMES = N * SCENE_FRAMES - (N - 1) * OVERLAP
DURATION = TOTAL_FRAMES / FPS

def load_scene(i):
    p = ASSETS / f"s{i}.png"
    if not p.exists():
        raise FileNotFoundError(f"Required storyboard frame missing: {p}")
    im = cv2.imread(str(p), cv2.IMREAD_COLOR)
    if im is None:
        raise RuntimeError(f"Could not decode {p}")
    h, w = im.shape[:2]
    scale = max(W / w, H / h)
    nw, nh = int(w * scale + .5), int(h * scale + .5)
    return cv2.resize(im, (nw, nh), interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)

def render_frame(im, t, scene_index):
    h, w = im.shape[:2]
    # Restrained camera drift; the supplied artwork itself is never redrawn.
    z = 1.0 + 0.022 * (0.5 - 0.5 * math.cos(math.pi * t))
    cw, ch = int(W / z), int(H / z)
    travel_x = max(0, w - cw)
    travel_y = max(0, h - ch)
    px = 0.5 + 0.16 * math.sin((scene_index + 1) * 0.71)
    py = 0.5 + 0.10 * math.cos((scene_index + 1) * 0.53)
    x = int(travel_x * min(1, max(0, px + (t - .5) * .08)))
    y = int(travel_y * min(1, max(0, py + (t - .5) * .05)))
    crop = im[y:y+ch, x:x+cw]
    return cv2.resize(crop, (W, H), interpolation=cv2.INTER_LINEAR)

def synth_audio(path):
    sr = 48000
    n = int(DURATION * sr)
    t = np.arange(n, dtype=np.float32) / sr
    audio = np.zeros(n, dtype=np.float32)
    beat = 60.0 / 120.0
    rng = np.random.default_rng(20261228)

    def add(start, sig, gain=1.0):
        a = max(0, int(start * sr)); b = min(n, a + len(sig))
        if b > a: audio[a:b] += sig[:b-a] * gain

    # Warm, restrained electronic groove: kick, clap, hats, bass and a bright pluck motif.
    for k in range(int(DURATION / beat) + 1):
        st = k * beat
        length = int(.22 * sr)
        q = np.arange(length, dtype=np.float32) / sr
        freq = 92 * np.exp(-q * 18) + 42
        phase = 2*np.pi*np.cumsum(freq)/sr
        kick = np.sin(phase) * np.exp(-q*18)
        add(st, kick, .48)
        if k % 4 in (1, 3):
            ln = int(.16 * sr); noise = rng.normal(0, 1, ln).astype(np.float32)
            # Bright filtered-noise clap approximation.
            clap = np.concatenate([noise[:ln//2]*np.exp(-np.arange(ln//2)/(sr*.025)),
                                   noise[ln//2:]*np.exp(-np.arange(ln-ln//2)/(sr*.045))])
            add(st, clap, .095)
        # Offbeat bass pulse, warm low sine with a soft harmonic.
        if k % 2 == 0:
            ln = int(.34 * sr); q2 = np.arange(ln, dtype=np.float32)/sr
            note = [55.0, 65.41, 73.42, 49.0][(k//2) % 4]
            env = np.minimum(1, q2*45) * np.exp(-q2*3.8)
            bass = (np.sin(2*np.pi*note*q2) + .22*np.sin(2*np.pi*note*2*q2))*env
            add(st+.015, bass, .22)
    # Eighth-note closed hats.
    for k in range(int(DURATION / (beat/2)) + 1):
        st = k * beat/2
        ln = int(.045 * sr)
        noise = rng.normal(0, 1, ln).astype(np.float32)
        noise = np.concatenate([[0], np.diff(noise)])
        env = np.exp(-np.arange(ln)/(sr*.012))
        add(st, noise*env, .035)
    # Four-note pluck motif, repeated every two bars.
    scale = [261.63, 329.63, 392.00, 493.88, 392.00, 329.63, 293.66, 392.00]
    for k in range(int(DURATION / beat) + 1):
        st = k * beat + .02
        f = scale[k % len(scale)]
        ln = int(.26 * sr); q = np.arange(ln, dtype=np.float32)/sr
        env = np.exp(-q*12)
        pluck = (np.sin(2*np.pi*f*q) + .32*np.sin(2*np.pi*f*2*q) + .10*np.sin(2*np.pi*f*3*q))*env
        add(st, pluck, .11)
    # Soft transition swishes, timed to each scene change.
    for j in range(1, N):
        st = (j * (SCENE_FRAMES - OVERLAP)) / FPS
        ln = int(.30 * sr)
        q = np.arange(ln, dtype=np.float32)/sr
        noise = rng.normal(0, 1, ln).astype(np.float32)
        noise = np.concatenate([[0], np.diff(noise)])
        env = np.sin(np.pi*np.minimum(1, q/.30))**2
        add(st-.10, noise*env, .045)
    # Gentle fade-in/out and conservative peak limiting.
    fade = int(1.1*sr)
    audio[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
    audio[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
    peak = max(1e-6, float(np.max(np.abs(audio))))
    audio = np.tanh(audio / max(1.0, peak/0.88)) * 0.88
    stereo = np.column_stack([audio, audio]).astype(np.float32)
    pcm = (stereo * 32767).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())

def main():
    scenes = [load_scene(i) for i in range(1, N+1)]
    audio_path = OUT / "masthead-check-original-soundtrack.wav"
    video_path = OUT / "masthead-check-launch-film.mp4"
    synth_audio(audio_path)
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-i", str(audio_path), "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
        "-pix_fmt", "yuv420p", "-r", "60", "-c:a", "aac", "-b:a", "256k",
        "-movflags", "+faststart", "-shortest", str(video_path)
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    try:
        scene_frames = []
        for i, im in enumerate(scenes):
            scene_frames.append([render_frame(im, f / max(1, SCENE_FRAMES-1), i)
                                 for f in range(SCENE_FRAMES)])
        # Crossfade 5 frames at each boundary while keeping the total at ~40 seconds.
        for i in range(N - 1):
            current = scene_frames[i]
            following = scene_frames[i + 1]
            for frame in current[:SCENE_FRAMES-OVERLAP]:
                proc.stdin.write(frame.tobytes())
            for k in range(OVERLAP):
                alpha = (k + 1) / (OVERLAP + 1)
                blended = cv2.addWeighted(current[SCENE_FRAMES-OVERLAP+k], 1-alpha,
                                          following[k], alpha, 0)
                proc.stdin.write(blended.tobytes())
        for frame in scene_frames[-1][OVERLAP:]:
            proc.stdin.write(frame.tobytes())
        proc.stdin.close()
        code = proc.wait()
        if code != 0:
            raise RuntimeError(f"ffmpeg exited with status {code}")
    finally:
        if proc.stdin and not proc.stdin.closed:
            proc.stdin.close()
    print(f"Rendered {video_path} ({TOTAL_FRAMES} source frames, {DURATION:.2f}s, 1920x1080, 60fps output)")
    print(f"Audio: {audio_path}")

if __name__ == "__main__":
    main()
