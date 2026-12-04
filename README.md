# Codec Listening Room

This is a static, self-contained listening page. Open `index.html` in a browser; it has no build step, package installation, or external service dependency.

## Compare the audio

1. Choose one of the three SQAM excerpts.
2. Choose the long-window or window-switching custom build.
3. Choose 64, 96, or 128 kb/s.
4. Use the cards to play the original source, Baseline PAM (A), Tonal/noise PAM (B), or the AAC-LC reference where available.

One shared player preserves its playhead when switching conditions and keeps the same volume setting. Files are not individually loudness-normalized. The playback metadata is in `data/audio-manifest.json` with a browser-ready copy at `data/audio-manifest.js`. Prepared sources and all custom MCA/WAV outputs are included under `assets/`; AAC-LC reference M4A/WAV pairs are included for speech and harpsichord. Browser playback uses aligned 16-bit PCM copies in `assets/browser-playback/`; the WAV download links retain the original decoder WAVs.

The custom codec files use the project's MCA container and are not standards-compliant AAC bitstreams. This page is only for listening comparisons.
