import { app, BrowserWindow, dialog, ipcMain, safeStorage, shell } from 'electron';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { toCsv } from './core.ts';
import type { Channel } from './core.ts';
import { getChannel, search } from './youtube.ts';

const keyFile = () => join(app.getPath('userData'), 'key.bin');

// The API key is encrypted by the OS and never sent to the renderer.
function readKey(): string {
  if (!existsSync(keyFile())) throw new Error('nokey');
  try {
    return safeStorage.decryptString(readFileSync(keyFile()));
  } catch {
    throw new Error('nokey');
  }
}

// Errors are returned as short codes so the UI can translate them.
function handle(name: string, fn: (...args: any[]) => unknown) {
  ipcMain.handle(name, async (_event, ...args) => {
    try {
      return { ok: true, data: await fn(...args) };
    } catch (error) {
      return { ok: false, error: (error as Error).message };
    }
  });
}

handle('hasKey', () => existsSync(keyFile()));
handle('setKey', (key: string) => {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('storage');
  writeFileSync(keyFile(), safeStorage.encryptString(String(key).trim()));
});
handle('search', (query: string) => search(String(query), readKey()));
handle('channel', (id: string) => getChannel(String(id), readKey()));
handle('export', async (channel: Channel) => {
  const { filePath } = await dialog.showSaveDialog({ defaultPath: 'channel.csv', filters: [{ name: 'CSV', extensions: ['csv'] }] });
  if (filePath) writeFileSync(filePath, toCsv(channel));
});

function createWindow() {
  const window = new BrowserWindow({
    width: 1000, height: 760, minWidth: 640, backgroundColor: '#0f1115', autoHideMenuBar: true,
    webPreferences: { preload: join(import.meta.dirname, 'preload.cjs'), sandbox: true, contextIsolation: true },
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://www.youtube.com/')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (e) => e.preventDefault());
  void window.loadFile(join(import.meta.dirname, '../renderer/index.html'));
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
