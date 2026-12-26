![SpudCut](img/banner.png)

# SpudCut  (beta)

**For the potato people** 🥔

[فارسی](README.fa.md)

A free, lightweight video editor that runs in your browser, made for hobby YouTubers. No account, no watermark. Your videos are never uploaded; everything stays on your device.

## Where it works
- **Laptop and Android:** a recent **Chrome** only. Other browsers may not work.
- **iPhone:** iOS 16.4 or newer. **Experimental**: it worked on the 11 Pro Max and 13 Pro Max (no full screen). Export failed on a 7 Plus (iOS 15.8). The iPhone 8 Plus, our target, is not tested yet.
- Hold your phone sideways.

## Running it
- **Windows:** double-click `start.bat`. A black window opens (keep it open) and the app appears in your browser.
- **Android over USB (for testing):** `phone.bat`.
- **Web link:** open it, then choose "Install" or "Add to Home Screen" in the browser menu. After the first visit it also opens offline. On iPhone, "Add to Home Screen" also gives you the SpudCut icon and name.

Double-clicking `index.html` does **not** work.

## Quick start
1. Import a video or sound.
2. Cut and arrange it on the timeline (the bottom bar).
3. Export → pick the quality → start → save.

A tutorial opens the first time, and there's a ❔ next to each section. You can skip it or step back.

## Features
- **Cutting:** ✂ or Ctrl+B to split, drag a clip's edge to trim, Delete to remove, Shift+Delete to remove and close the gap, Ctrl+D to duplicate, Space to play.
- **Undo / redo** (Ctrl+Z / Ctrl+Y) and autosave.
- **Multiple tracks** for video, audio and text. Higher tracks show on top (two pictures at once at most).
- **Picture:** resize, move, crop, picture-in-picture, green screen.
- **Motion:** keyframes, presets, rotate, flip, stretch, anchor point, curved path, colored background.
- **Audio:** volume, mute, fade, detach audio, ducking (music gets quieter while you talk), voice recording (needs a mic), silence removal.
- **Speed** (0.25x to 4x, with an option to keep the voice unchanged), freeze frame, transitions, crossfade.
- **Text** with a few styles.
- **Auto subtitles** (Whisper) and a **translator**. Persian and the translator are experimental.
- **Built-in converter:** files the browser can't read (AVI, WMV, FLV, AC3 audio and so on) are converted on your device.
- **Text commands**, color themes, settings.
- **💖 Support:** the maker's wallet addresses with a copy button.

## Text commands
The app has no AI of its own. You carry messages between it and a chatbot (such as Claude):
1. Write what you want.
2. Optional: take a snapshot of the current frame.
3. Copy the text (and the picture, if you took one) into the chat.
4. Paste the whole answer back, read the list of actions and run it. One undo reverts it.

## Export
- MP4, 720p or 1080p, 24/30/60 fps (never above your source), 16:9 or 9:16.
- Lower quality means a smaller file. The estimated size is shown before you start.
- On a weak phone, use 720p.

## Subtitle and translation models
They download from the internet the first time. For a manual download on Windows: `download-models.bat` and `download-translator.bat`. More in `models/README.txt`.

## Good to know
- **Don't clear SpudCut's browser data**, or your project is gone.
- Temporary files clean themselves up; there's also a 🧹 button.
- On iOS 16, ogg, opus and flac audio can't be read.

## Stuck?
Press 🩺, copy the report and send it to the maker with a screenshot.

## Hosting it
Put the whole app folder (with `bench` and `tour`, without model files) on any https host.

## Licenses
SpudCut's code is open source (GPL-3.0, see `LICENSE`). The translation model is for non-commercial use only. Details: `THIRD-PARTY.md`.
mediabunny and aac-encoder (MPL-2.0) · FAAD2 (GPL-2.0) · mpg123-decoder (MIT, LGPL-2.1) · transformers.js (Apache-2.0) · ONNX Runtime and Whisper (MIT) · NLLB (CC-BY-NC 4.0)

## Who made it
- **Kasra**: idea, decisions, testing and heart attacks.
- **Claude** (AI by Anthropic): wrote the code.

## Official SpudCut
- Official app: https://kasramoayedi5-potato.github.io/spudcut/
- Official code: https://github.com/kasramoayedi5-Potato/spudcut
- Donate, **ONLY** to these addresses:
  - Ethereum / BNB Smart Chain (and Arbitrum, Base, Optimism): `0x21f8bc609F7d26dC76E91b058e92eeC68558fdA3`
  - Solana: `HNjJ5pc9KmgxghmaTq4LQJ1pzUYuTADhweTbWyhBmVfn`

Anything with a different wallet address is not official.

The code is GPL-3.0. The **SpudCut name and logo are not**: you may fork the code, but give your version a different name and logo. (I'd still love it if you used mine. It comes with a potato. Yours probably doesn't. 🥔)
