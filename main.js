const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      contextIsolation: false,
      nodeIntegration: false,
    }
  });

  win.loadFile('index.html');
}

// تشغيل النافذة بعد جهوزية التطبيق
app.whenReady().then(() => {
  createWindow();

  // في حالة macOS
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// إغلاق التطبيق في الأنظمة غير macOS عند غلق كل النوافذ
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
