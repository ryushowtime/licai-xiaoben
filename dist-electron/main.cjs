"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// electron/main.ts
var import_electron = require("electron");
var import_path = __toESM(require("path"), 1);
var import_http = __toESM(require("http"), 1);
var mainWindow = null;
function createServer(dir, port) {
  return new Promise((resolve) => {
    const server2 = import_http.default.createServer((req, res) => {
      let filePath = import_path.default.join(dir, req.url === "/" ? "index.html" : req.url);
      const ext = import_path.default.extname(filePath);
      const contentTypes = {
        ".html": "text/html",
        ".js": "application/javascript",
        ".css": "text/css",
        ".png": "image/png",
        ".svg": "image/svg+xml",
        ".json": "application/json"
      };
      const contentType = contentTypes[ext] || "text/plain";
      require("fs").readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        res.writeHead(200, { "Content-Type": contentType });
        res.end(data);
      });
    });
    server2.listen(port, () => {
      const actualPort = server2.address()?.port || port;
      resolve({ server: server2, port: actualPort });
    });
    server2.on("error", () => {
      server2.listen(0, () => {
        const actualPort = server2.address()?.port || port;
        resolve({ server: server2, port: actualPort });
      });
    });
  });
}
var server = null;
function createWindow(port) {
  import_electron.session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
    const url = details.url;
    if (url.includes("eastmoney.com") || url.includes("fund.eastmoney.com")) {
      details.requestHeaders["Referer"] = "https://fund.eastmoney.com/";
      details.requestHeaders["Origin"] = "https://fund.eastmoney.com";
    }
    callback({ cancel: false, requestHeaders: details.requestHeaders });
  });
  mainWindow = new import_electron.BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: "\u7406\u8D22\u5C0F\u672C\u672C",
    icon: import_path.default.join(__dirname, "../dist/icon-512.png"),
    webPreferences: {
      preload: import_path.default.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    import_electron.shell.openExternal(url);
    return { action: "deny" };
  });
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadURL(`http://localhost:${port}`);
  }
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
import_electron.app.whenReady().then(async () => {
  const distPath = import_path.default.join(__dirname, "../dist");
  const { server: httpServer, port } = await createServer(distPath, 3847);
  server = httpServer;
  createWindow(port);
});
import_electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    import_electron.app.quit();
  }
  if (server) {
    server.close();
  }
});
import_electron.app.on("activate", () => {
  if (mainWindow === null) {
    createWindow();
  }
});
