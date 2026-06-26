# Auralux Studio

First edition of a two-phase local browser app for song mixing and mastering.

Working brand: Auralux Studio.

Tagline: Powered by Mgosi Music.

## Open the app

Open `index.html` in a browser. No install step is required.

## What it does

- Phase 1: uploads a vocal stem and beat stem.
- Phase 1: optionally loads a mix reference track for vocal/beat balance and tone guidance.
- Phase 1: lets you shape vocal level, beat level, vocal polish, and beat warmth.
- Phase 1: renders and exports a mixed WAV.
- Phase 2: uses the finished mix as the mastering input.
- Phase 2: optionally loads a master reference track for final loudness and tone guidance.
- Phase 2: lets you shape master energy, air, release target, and style notes.
- Phase 2: renders and exports a mastered WAV.
- Includes two visual modes: Dark Pro and Titanium.
- Shows a studio background and demo session placeholder before user audio is loaded.
- Opens with a 4-second branded loading screen using the full studio background.
- Draws waveform previews and estimates peak, approximate loudness, dynamics, and stereo width.

## First-edition limits

This is an MVP mixing/mastering assistant, not a replacement for a professional DAW. The loudness reading is an approximation rather than a full ITU-R BS.1770 LUFS implementation, and true peak detection is represented by sample peak in this version. Reference songs must be uploaded by the user in this edition; the app does not fetch commercial songs automatically.

Good next upgrades:

- Add real LUFS and true-peak metering.
- Add real A/B loudness matching against the uploaded reference.
- Add timing alignment between vocal and beat stems.
- Add more stem slots for drums, bass, music, adlibs, and backgrounds.
- Add reference-track matching.
- Add user accounts and saved mastering presets.
- Add an agent backend that can call deeper analysis tools.
