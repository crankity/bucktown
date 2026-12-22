# Bucktown

An editable Windows x64 livestream game. The Game window is the vertical broadcast feed. The Director controls the queue, gifts, audio, weather and towns. Closing the Director exits both windows. [See the operating guide](USAGE.txt).

## Connecting TikTok LIVE

For an active public LIVE, enter the channel @username under **TikTok LIVE · Direct** and click **Connect LIVE**. Stop **Preview reader** or **Stop live reader** first if the button is disabled. Direct mode uses the unofficial [TikTok-Live-Connector](https://github.com/zerodytrash/TikTok-Live-Connector) and Euler Stream signing without account cookies. It uses message IDs to filter repeats and prefers larger profile photos when available. Availability depends on TikTok and the signing service.

To use the screen reader instead, disconnect direct mode and preview the Studio crop. The screen reader can see older messages even when the channel is offline.

## Game updates and voices

In the desktop Director, open **Game updates** and choose **Check for updates**. Download a newer stable version when available. **Install & restart** closes the game and Director, so finish streaming first. Updates come from [GitHub Releases](https://github.com/crankity/bucktown/releases). The portable copy switches to the installed Windows edition on its first update. Use the installed shortcut from then on. Both desktop editions share settings. The source editor links to releases and keeps local edits in place.

**Officer & applicant voices** keeps Adam at 1.35× for new profiles. Each car has a character voice. The female drivers use Heart and Bella. The male drivers use Michael and Puck. Change the two lists independently or leave them on **By character**. Voice selection follows the actual car even when the queue changes.

Click a gift picture to search the 22 preset gifts or add a custom name. The game uses TikTok LIVE artwork in the picker and event banner. Custom names without artwork stay text-only. Donut and Doughnut both match the same gift.

Galaxy shows a 4.6-second launch before the Moon timer starts. The Universe event evacuates the town, clears the population and shows the impact, shock waves and crater before the street returns. Both sequences pause the current application and hide all game overlays through the transition. A Rose moves the sender up one place, with a passing shot when traffic is waiting at the booth. Heart Me releases hearts, Money Gun showers the street with bills and Fireworks lights up the night sky. Donut, Umbrella and Confetti also have visual effects. **Clear effects** returns to the regular scene.

## Officer dialogue

Director starts your previously selected local model or an installed `qwen3.5:4b` automatically. Click **Disable local AI** to keep the script active across launches. With Ollama running, open **Local AI (Ollama)**, choose a model under **Available to download**, then click **Download**. Downloads can take several gigabytes. You can cancel or retry. If AI is already running, it switches after the download completes. Otherwise click **Enable local AI**. We tested with `qwen3.5:4b`. Officer Pip listens to each applicant at the gate of a make-believe town, votes on admission based on their actual message and checks the wording against that decision. Recent replies are compared locally to avoid repeats. Live comments require local AI. The game skips entries without a fresh, checked English reply before showing or reading them. The offline demo still has scripted dialogue. Use **Host a round** to put your own question on air and give Pip context for new entries. Plain English filtering is intentionally strict and can miss slang or block legitimate messages. Keep moderating the stream.

## Run the source

Install Node.js 22 or later with npm on Windows x64. Extract the source archive to its own folder and double-click **Start Source.cmd**. The first run needs internet access for npm, Electron and verified Kokoro model files and TikTok gift images. You can also use PowerShell.

```powershell
npm ci --ignore-scripts
node node_modules/electron/install.js
npm run setup
npm test
npm start
```

The editable edition uses port 48932 and its own Bucktown Editor profile. The portable desktop edition uses port 48933 and Bucktown Desktop. Neither uses the original browser version's port. Keep your unchanged copy elsewhere. To experiment independently, make a new folder from the ZIP. Each source checkout on the same Windows account shares the editor profile. Only run one editor at a time.

## Edit and test

| Change | File |
| --- | --- |
| Towns, vehicles, pedestrians, lights, camera | world.js |
| Character voices and gift sequences | applicants.js, effects.js, events.js |
| Demo questions, exit lengths, gift picker, queue, timer | game.js |
| Local verdicts, chat parser, weather phrases, default gifts | rules.js |
| Director and game overlays | index.html, style.css |
| Local neural speech | voice.cjs |
| Desktop windows | desktop.cjs |
| Local services and officer dialogue | server.cjs, officer.cjs |
| Windows chat capture and OCR | native/Capture.cpp, capture.ps1, reader.ps1 |

Restart after editing. Saved mappings override defaults on existing profiles. Use the Director to change them. For local trials, switch off the demo and add a manual entry. The gift preview buttons consume no coins. The quick automated rule checks run with `npm test`. Run `npm run format` to format the JS, HTML and CSS. Do not commit profiles, personal clips, screenshots, or private chat data.

## Rebuild the Windows executables

The included executable already has the compiled background reader. To compile it from source, install Visual Studio Build Tools with Desktop development with C++, the MSVC x64 tools and a Windows 11 SDK with C++/WinRT. Run the setup commands above, then run the following from the project root.

```powershell
.\native\compile.cmd
npm run pack
```

The output includes `build/portable/Bucktown.exe`, a versioned Windows installer, its blockmap and `latest.yml`. Run `node verify-release.cjs` to check the files. These builds are unsigned unless signing is configured. The portable target unpacks itself temporarily on launch. No separate Node.js or npm install is needed for players. Without the optional native DLL, source mode falls back to visible-screen capture. Windows English OCR is required for Studio screen capture only. Minimized Studio windows cannot reliably supply frames. The game itself works offline.

## Publishing policy

Only publish when the owner explicitly requests **push release**. Normal commits, pushes, tags, tests and packaging never trigger publication.

Keep local builds at v0.1.0 until the owner explicitly requests the first release. Each release needs a unique, increasing x.y.z version in package.json and package-lock.json on main. For a subsequent patch, use `npm version patch --no-git-tag-version`, then commit and push the version change. The owner can run **Actions → Publish Bucktown → Run workflow** on main with the exact confirmation `push release`. The workflow builds, tests, verifies the installer and publishes the matching tag and assets. Keep the installer, blockmap and latest.yml together. The desktop updater verifies the download against the published SHA-512 digest. Use the separate portable executable for a fresh portable copy.

## Sharing

The original Bucktown source is MIT-licensed. You may edit, fork and redistribute it with the license notice. See [third-party notices](NOTICES.md) for separate dependencies. The archive includes neither creator recordings nor account data. If distributing your own build, include the notices, verify rights for any added content, and make any required third-party source available.