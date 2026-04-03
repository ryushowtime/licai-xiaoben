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
console.error("[MAIN] App starting, __dirname:", __dirname);
var mainWindow = null;
function createWindow() {
  console.error("[MAIN] Creating window");
  try {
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
    console.error("[MAIN] BrowserWindow created successfully");
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      import_electron.shell.openExternal(url);
      return { action: "deny" };
    });
    if (process.env.VITE_DEV_SERVER_URL) {
      mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    } else {
      mainWindow.loadFile(import_path.default.join(__dirname, "../dist/index.html"));
    }
    console.error("[MAIN] loadFile/loadURL called");
  } catch (err) {
    console.error("[MAIN] Error creating window:", err);
  }
}
import_electron.app.whenReady().then(() => {
  console.error("[MAIN] App ready");
  createWindow();
}).catch((err) => {
  console.error("[MAIN] whenReady error:", err);
});
import_electron.app.on("window-all-closed", () => {
  console.error("[MAIN] window-all-closed");
  if (process.platform !== "darwin") {
    import_electron.app.quit();
  }
});
import_electron.app.on("activate", () => {
  console.error("[MAIN] activate");
  if (mainWindow === null) {
    createWindow();
  }
});
