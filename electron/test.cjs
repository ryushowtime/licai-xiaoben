const e = require('electron');
console.log('Electron keys:', Object.keys(e).slice(0, 10));
console.log('App:', typeof e.app);
console.log('BrowserWindow:', typeof e.BrowserWindow);