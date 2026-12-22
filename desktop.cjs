const { app, BrowserWindow, screen, dialog } = require("electron");
const fs = require("node:fs"),
  path = require("node:path");
const checking = process.argv.includes("--smoke-test");
const dataDir = path.join(
  app.getPath("appData"),
  checking
    ? "Bucktown-Fixed-Test"
    : app.isPackaged
      ? "Bucktown Desktop"
      : "Bucktown Editor",
);
// Keep settings for users who already ran the original desktop or editor.
const previous = path.join(
  app.getPath("appData"),
  app.isPackaged ? "Gatehouse Desktop" : "Gatehouse Editor",
);
app.setPath(
  "userData",
  !checking && !fs.existsSync(dataDir) && fs.existsSync(previous)
    ? previous
    : dataDir,
);
let director,
  game,
  bridge,
  closing = false;
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (director) {
      director.show();
      director.focus();
    }
  });
  app.on("before-quit", () => {
    closing = true;
    bridge?.stop();
  });
  app.on("window-all-closed", () => app.quit());
  app
    .whenReady()
    .then(async () => {
      const port = checking ? 48934 : app.isPackaged ? 48933 : 48932;
      const base = "http://127.0.0.1:" + port;
      process.env.BUCKTOWN_PORT = String(port);
      process.env.BUCKTOWN_PROFILE = app.getPath("userData");
      bridge = require("./server.cjs");
      await bridge.ready;
      const bounds = screen.getPrimaryDisplay().workArea;
      let h = Math.min(968, bounds.height - 65),
        w = Math.round((h * 9) / 16),
        panelWidth = Math.min(490, Math.max(404, bounds.width - w - 65));
      let x = Math.floor(bounds.x + (bounds.width - w - panelWidth - 32) / 2),
        y = Math.floor(bounds.y + (bounds.height - h - 40) / 2);
      function make(title, width, left) {
        let win = new BrowserWindow({
          title,
          x: left,
          y,
          width,
          height: h,
          useContentSize: true,
          minWidth: title === "Bucktown Director" ? 385 : 235,
          minHeight: 420,
          show: false,
          backgroundColor: "#172239",
          autoHideMenuBar: true,
          webPreferences: {
            nodeIntegration: false,
            preload:
              title === "Bucktown Director"
                ? path.join(__dirname, "preload.cjs")
                : undefined,
            sandbox: true,
            contextIsolation: true,
            backgroundThrottling: false,
          },
        });
        win.setMenu(null);
        win.webContents.on("will-navigate", (e, url) => {
          if (!url.startsWith(base + "/")) e.preventDefault();
        });
        win.webContents.setWindowOpenHandler(({ url }) => {
          if (url === base + "/?feed") {
            game.show();
            game.focus();
          }
          return { action: "deny" };
        });
        return win;
      }
      game = make("Bucktown Game", w, x);
      director = make("Bucktown Director", panelWidth, x + w + 22);
      require("./updates.cjs").connect(director, base);
      game.on("close", (e) => {
        if (!closing) {
          e.preventDefault();
          game.hide();
        }
      });
      director.on("closed", () => {
        closing = true;
        app.quit();
      });
      await Promise.all([
        game.loadURL(base + "/?feed"),
        director.loadURL(base + "/"),
      ]);
      if (!checking) {
        game.show();
        director.show();
        return;
      }
      const folder = path.join(dataDir, "checks");
      fs.mkdirSync(folder, { recursive: true });
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const click = (id) =>
        director.webContents.executeJavaScript(
          "document.getElementById('" + id + "').click()",
        );
      const shot = async (win, id) =>
        fs.writeFileSync(
          path.join(folder, id + ".png"),
          (await win.webContents.capturePage()).toPNG(),
        );
      await wait(2400);
      if (
        await director.webContents.executeJavaScript(
          "document.querySelector('#demo').textContent==='Start demo'",
        )
      )
        await click("demo");
      await wait(2000);
      await shot(director, "director");
      const inspect = (code) => director.webContents.executeJavaScript(code);
      const panel = await inspect(
        "document.querySelector('#updateAction').getBoundingClientRect().height>0 && !document.body.innerText.toLowerCase().includes('freebuff')",
      );
      if (app.isPackaged && !panel)
        throw Error("Director update controls missing");
      const updates = await inspect(
        process.argv.includes("--test-update-check")
          ? "bucktownUpdates.run('check')"
          : "bucktownUpdates.run('status')",
      );
      await inspect("document.querySelector('#voices').open=true");
      await wait(350);
      await shot(director, "voices");
      await inspect("document.querySelector('#voices').open=false");
      await inspect("document.querySelector('.giftChoice').click()");
      const icons = await inspect(
        "Promise.all([...document.querySelectorAll('#giftOptions img')].map(i=>i.decode())).then(a=>a.length)",
      );
      await wait(300);
      await shot(director, "picker");
      await click("closeGifts");
      await inspect(
        "document.querySelector('#maps').scrollIntoView({block:'center'})",
      );
      await wait(300);
      await shot(director, "mappings");
      for (let n = 0; n < 3; n++) {
        if (n) {
          await click("next");
          await wait(3500);
        }
        await shot(game, "town" + n);
      }
      await director.webContents.executeJavaScript(
        "document.querySelector('[title=\"Test gift\"]').click()",
      );
      const feedCheck = (code) => game.webContents.executeJavaScript(code);
      async function waitForScene(condition) {
        for (let i = 0; i < 100; i++) {
          if (await feedCheck(condition)) return;
          await wait(100);
        }
        throw Error("Timed out waiting for scene: " + condition);
      }
      const cleanCut =
        "document.querySelector('main').classList.contains('cinema') && [...document.querySelectorAll('main > :not(canvas):not(#flash):not(#wipe)')].every(o=>o.getClientRects().length===0)";
      const playing =
        "!document.querySelector('main').classList.contains('cinema') && document.querySelector('header').getClientRects().length>0";
      await waitForScene(cleanCut);
      await wait(1850);
      await shot(game, "launch");
      await waitForScene(
        playing +
          " && document.getElementById('town').textContent==='Luna Base'",
      );
      await shot(game, "moon");
      await click("reset");
      await inspect("window.testGift(['TikTok Universe','Nuke',6])");
      await waitForScene(cleanCut);
      await wait(2150);
      await shot(game, "impact");
      await waitForScene(playing);

      await click("demo");
      await wait(1300);
      const stopped = await game.webContents.executeJavaScript(
        "document.querySelector('#card').hidden",
      );
      const voice = await director.webContents.executeJavaScript(
        "fetch('/voice',{method:'POST',headers:{'X-Bucktown':'1'},body:JSON.stringify({cop:true,line:'Hello there!'})}).then(r=>r.headers.get('content-type'))",
      );
      fs.writeFileSync(
        path.join(folder, "result.json"),
        JSON.stringify({
          stopped,
          voice,
          updates,
          icons,
          packaged: app.isPackaged,
        }),
      );
      app.quit();
    })
    .catch((e) => {
      if (checking) fs.writeFileSync(path.join(dataDir, "error.txt"), e.stack);
      else dialog.showErrorBox("Bucktown startup", e.message);
      app.exit(1);
    });
}
