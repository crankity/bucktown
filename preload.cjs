const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("bucktownUpdates", {
  run: (action) => ipcRenderer.invoke("director-update", action),
  subscribe: (callback) =>
    ipcRenderer.on("update-state", (_, state) => callback(state)),
});
