const repo = "crankity/inthistown";
const releases = "https://github.com/" + repo + "/releases";

async function latestRelease() {
  const response = await fetch(
    "https://api.github.com/repos/" + repo + "/releases/latest",
    {
      headers: {
        "User-Agent": "Gatehouse-Director",
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(12000),
    },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw Error("GitHub HTTP " + response.status);
  const data = await response.json();
  if (data.draft || data.prerelease || !/^v\d+\.\d+\.\d+$/.test(data.tag_name))
    throw Error("Unexpected release");
  const v = data.tag_name.slice(1);
  for (const name of ["latest.yml", "Gatehouse-Setup-" + v + ".exe"]) {
    if (!data.assets.some((a) => a.name === name && a.state === "uploaded"))
      throw Error("Incomplete release");
  }
  return v;
}

function createUpdates(
  updater,
  version,
  portable,
  notify,
  latest = latestRelease,
) {
  updater.autoDownload = false;
  updater.autoInstallOnAppQuit = false;
  updater.allowPrerelease = false;
  updater.allowDowngrade = false;
  updater.disableDifferentialDownload = portable;
  let status = {
    version,
    action: "check",
    message: portable
      ? "Portable copy. Updates install the desktop edition and keep your settings."
      : "Check GitHub for a newer version.",
  };
  function set(action, message, target = "") {
    status = { version, action, message, target };
    notify(status);
  }
  function fail(e) {
    console.warn("Update failed", e.message);
    set(
      "check",
      "Update failed. Check your connection or open Releases and try again.",
    );
  }
  updater.on("error", fail);
  updater.on("download-progress", (p) => {
    if (status.action === "downloading")
      set(
        "downloading",
        "Downloading " + Math.round(p.percent) + "%",
        status.target,
      );
  });
  return async function run(action) {
    if (
      action !== status.action ||
      !["check", "download", "install"].includes(action)
    )
      return status;
    try {
      if (action === "check") {
        set("checking", "Checking GitHub…");
        const target = await latest();
        if (!target) set("check", "No releases published yet.");
        else {
          const result = await updater.checkForUpdates();
          if (!result || result.updateInfo?.version !== target)
            throw Error("Release metadata mismatch");
          if (result.isUpdateAvailable)
            set(
              "download",
              "Version " +
                target +
                " is available." +
                (portable ? " This installs the desktop edition." : ""),
              target,
            );
          else set("check", "You’re up to date.");
        }
      } else if (action === "download") {
        const target = status.target;
        set("downloading", "Starting download…", target);
        await updater.downloadUpdate();
        set(
          "install",
          "Version " +
            target +
            " is ready. Installing closes both windows. Finish your stream first.",
          target,
        );
      } else {
        set("installing", "Opening installer…");
        updater.quitAndInstall(false, true);
      }
    } catch (e) {
      fail(e);
    }
    return status;
  };
}

function connect(director, base) {
  const { app, ipcMain, shell } = require("electron");
  const send = (s) => {
    if (!director.isDestroyed()) director.webContents.send("update-state", s);
  };
  const run = app.isPackaged
    ? createUpdates(
        require("electron-updater").autoUpdater,
        app.getVersion(),
        !!process.env.PORTABLE_EXECUTABLE_FILE,
        send,
      )
    : () => ({
        version: app.getVersion(),
        action: "source",
        message: "Source edition. Download source updates from Releases.",
      });
  ipcMain.handle("director-update", (event, action) => {
    if (
      event.sender !== director.webContents ||
      event.senderFrame !== director.webContents.mainFrame ||
      event.senderFrame.url !== base + "/"
    )
      throw Error("Director only");
    if (action === "releases") return shell.openExternal(releases);
    return run(action);
  });
}
module.exports = { connect, createUpdates, latestRelease };
