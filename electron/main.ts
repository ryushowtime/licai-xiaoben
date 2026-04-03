import { app, BrowserWindow, shell, session } from 'electron'
import path from 'path'
import http from 'http'

let mainWindow: BrowserWindow | null = null

// Simple static file server with dynamic port
function createServer(dir: string, port: number): Promise<{ server: http.Server; port: number }> {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let filePath = path.join(dir, req.url === '/' ? 'index.html' : req.url)
      const ext = path.extname(filePath)
      const contentTypes: Record<string, string> = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.png': 'image/png',
        '.svg': 'image/svg+xml',
        '.json': 'application/json',
      }
      const contentType = contentTypes[ext] || 'text/plain'

      require('fs').readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404)
          res.end('Not found')
          return
        }
        res.writeHead(200, { 'Content-Type': contentType })
        res.end(data)
      })
    })

    // Try specified port first, fall back to random available port
    server.listen(port, () => {
      const actualPort = server.address()?.port || port
      resolve({ server, port: actualPort })
    })

    server.on('error', () => {
      // Port in use, let system assign one
      server.listen(0, () => {
        const actualPort = server.address()?.port || port
        resolve({ server, port: actualPort })
      })
    })
  })
}

let server: http.Server | null = null

function createWindow(port: number) {
  // Set up request headers for EastMoney API
  session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
    const url = details.url
    if (url.includes('eastmoney.com') || url.includes('fund.eastmoney.com')) {
      details.requestHeaders['Referer'] = 'https://fund.eastmoney.com/'
      details.requestHeaders['Origin'] = 'https://fund.eastmoney.com'
    }
    callback({ cancel: false, requestHeaders: details.requestHeaders })
  })

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: '理财小本本',
    icon: path.join(__dirname, '../dist/icon-512.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadURL(`http://localhost:${port}`)
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(async () => {
  const distPath = path.join(__dirname, '../dist')
  const { server: httpServer, port } = await createServer(distPath, 3847)
  server = httpServer
  createWindow(port)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
  if (server) {
    server.close()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})