// main.js
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

// Prevent multiple instances from overwriting localStorage / IndexedDB save data
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
    app.quit();
} else {
    // Allow WebAudio / BGM playback without Chromium autoplay gesture blocking
    app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

    // Remove default application menu (saves memory & avoids Alt-key menu popups)
    Menu.setApplicationMenu(null);

    let mainWindow = null;

    function createWindow() {
        mainWindow = new BrowserWindow({
            width: 1280,
            height: 720,
            show: false,
            backgroundColor: '#000000',
            icon: path.join(__dirname, 'Game/Locks/Red.png'),
            title: 'Kinky Dungeon {{VERSION}} - 非官方抢鲜体验版',
            webPreferences: {
                // Game runs purely in browser context; disabling Node in renderer speeds up startup
                // and avoids module/exports collisions with UMD libs (fflate.js, zip-full.min.js)
                nodeIntegration: false,
                contextIsolation: true,
                // Required for file:// fetch() of TextureAtlas, sfx.pack, CSVs, and saveworker.js
                webSecurity: false,
                spellcheck: false
            }
        });

        mainWindow.on('page-title-updated', (evt) => {
            evt.preventDefault();
        });

        // Show maximized only after first paint to eliminate startup white flash
        mainWindow.once('ready-to-show', () => {
            mainWindow.maximize();
            mainWindow.show();
        });

        // Open external http/https links in the system browser instead of a raw Electron popup
        mainWindow.webContents.setWindowOpenHandler(({ url }) => {
            if (/^https?:\/\//i.test(url)) {
                shell.openExternal(url);
            }
            return { action: 'deny' };
        });

        // Lightweight F11 (fullscreen) and F12 (DevTools) shortcuts after removing default menu
        mainWindow.webContents.on('before-input-event', (event, input) => {
            if (input.type !== 'keyDown') return;
            if (input.key === 'F11') {
                mainWindow.setFullScreen(!mainWindow.isFullScreen());
                event.preventDefault();
            } else if (input.key === 'F12') {
                mainWindow.webContents.toggleDevTools();
                event.preventDefault();
            }
        });

        mainWindow.on('closed', () => {
            mainWindow = null;
        });

        mainWindow.loadFile('index.html');
    }

    app.on('second-instance', () => {
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.focus();
        }
    });

    app.whenReady().then(() => {
        createWindow();

        app.on('activate', () => {
            if (BrowserWindow.getAllWindows().length === 0) createWindow();
        });
    });

    app.on('window-all-closed', () => {
        if (process.platform !== 'darwin') app.quit();
    });
}
