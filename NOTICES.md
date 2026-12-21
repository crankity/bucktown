# Third-party notices

The MIT license in this folder covers the original Gatehouse code. External packages, models and fonts retain their own terms. Preserve the notices when sharing builds.

- [Three.js](https://github.com/mrdoob/three.js) r180, MIT. Setup adjusts the import in RoundedBoxGeometry for local use.
- [Nunito](https://github.com/googlefonts/nunito) via Fontsource, SIL Open Font License 1.1.
- [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) ONNX weights and kokoro-js presets, Apache 2.0. Gatehouse changes playback speed and does not modify the weights.
- [Phonemizer](https://github.com/xenova/phonemizer.js), Apache 2.0 wrapper. Underlying [eSpeak NG](https://github.com/espeak-ng/espeak-ng) uses GPLv3 or later. Its original source is available from the linked project. See [phonemizer source](https://registry.npmjs.org/phonemizer/-/phonemizer-1.2.1.tgz) for the exact npm release.
- [ONNX Runtime](https://github.com/microsoft/onnxruntime/tree/v1.21.0), MIT and third-party notices.
- [Playwright Core](https://github.com/microsoft/playwright), Apache 2.0.
- [electron-updater](https://github.com/electron-userland/electron-builder), MIT.
- [Electron](https://github.com/electron/electron), MIT, with Chromium and Node.js notices included by the packager.

The source archive omits private recordings, user profiles, chat data and credentials. Setup retrieves TikTok LIVE gift artwork from TikTok’s CDN using the [gift catalog](https://github.com/antiops/tiktok-trending-data/blob/main/live-gift-details.json). The repository records IDs, URLs and checksums in gifts.json. The Windows builds bundle the images for offline identification. The images and trademarks belong to their respective owners and are outside the MIT license. This project is independent of TikTok and Freebuff.