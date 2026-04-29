const { app, BrowserWindow, dialog } = require('electron');
const { spawn, spawnSync } = require('child_process');
const path = require('path');
const http = require('http');
const fs = require('fs');

let mainWindow;
let backendProcess;

// Find Node.js on the system
const findNodePath = () => {
  const possiblePaths = [
    'C:\\Program Files\\nodejs\\node.exe',
    'C:\\Program Files (x86)\\nodejs\\node.exe',
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'nodejs', 'node.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'node', 'node.exe'),
  ];

  // First check if node is in PATH
  try {
    const result = spawnSync('node', ['--version'], { encoding: 'utf8' });
    if (result.status === 0) {
      console.log('Found node in PATH:', result.stdout.trim());
      return 'node';
    }
  } catch (e) {
    console.log('node not in PATH, checking common locations...');
  }

  // Check common install locations
  for (const nodePath of possiblePaths) {
    if (fs.existsSync(nodePath)) {
      console.log('Found node at:', nodePath);
      return nodePath;
    }
  }

  return null;
};

const startBackend = () => {
  const isPackaged = app.isPackaged;

  const backendPath = isPackaged
    ? path.join(process.resourcesPath, 'backend', 'server.js')
    : path.join(__dirname, '../backend/server.js');

  const nodePath = isPackaged ? findNodePath() : 'node';

  console.log('isPackaged:', isPackaged);
  console.log('backendPath:', backendPath);
  console.log('nodePath:', nodePath);

  if (isPackaged && !nodePath) {
    dialog.showErrorBox(
      'Node.js Not Found',
      'Node.js is required to run ZapOs.\n\nPlease install Node.js from https://nodejs.org (LTS version) and restart the app.'
    );
    app.quit();
    return;
  }

  if (!fs.existsSync(backendPath)) {
    dialog.showErrorBox(
      'Backend Not Found',
      `Could not find backend at:\n${backendPath}\n\nPlease reinstall the app.`
    );
    app.quit();
    return;
  }

  const env = {
    ...process.env,
    PORT: '5000',
    NODE_ENV: 'production',
    DATA_DIR: path.join(app.getPath('userData'), 'data'),
  };

  backendProcess = spawn(nodePath, [backendPath], {
    env,
    stdio: 'pipe',
    cwd: isPackaged
      ? path.join(process.resourcesPath, 'backend')
      : path.join(__dirname, '../backend')
  });

  backendProcess.stdout.on('data', (data) => console.log(`Backend: ${data}`));
  backendProcess.stderr.on('data', (data) => console.error(`Backend Error: ${data}`));
  backendProcess.on('error', (err) => dialog.showErrorBox('Backend Start Error', `Failed to start backend:\n${err.message}`));
  backendProcess.on('exit', (code) => console.log(`Backend exited with code: ${code}`));
};

const waitForBackend = (retries = 60) => {
  return new Promise((resolve, reject) => {
    const check = () => {
      http.get('http://localhost:5000/health', (res) => {
        if (res.statusCode === 200) {
          resolve();
        } else if (retries-- > 0) {
          setTimeout(check, 500);
        } else {
          reject(new Error('Backend failed to start'));
        }
      }).on('error', () => {
        if (retries-- > 0) {
          setTimeout(check, 500);
        } else {
          reject(new Error('Backend did not respond in time'));
        }
      });
    };
    setTimeout(check, 3000);
  });
};
const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
    },
    title: 'ZapOs'
  });

  const isPackaged = app.isPackaged;
  
  // When packaged, frontend/dist is copied into resources/
  const indexPath = isPackaged
    ? path.join(process.resourcesPath, 'frontend', 'dist', 'index.html')
    : path.join(__dirname, '../frontend/dist/index.html');

  console.log('Loading frontend from:', indexPath);

  if (!fs.existsSync(indexPath)) {
    dialog.showErrorBox('Frontend Not Found', `Could not find frontend at:\n${indexPath}`);
    app.quit();
    return;
  }

  mainWindow.loadFile(indexPath);
  // mainWindow.webContents.openDevTools();
};
app.whenReady().then(async () => {
  startBackend();
  try {
    await waitForBackend();
    createWindow();
  } catch (err) {
    dialog.showErrorBox(
      'Startup Failed',
      `Could not connect to backend.\n\n${err.message}\n\nPlease restart the app.`
    );
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (backendProcess) backendProcess.kill();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (backendProcess) backendProcess.kill();
});