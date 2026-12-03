// npm run app — starts Vite (hot reload) and opens RUG LAB as a fullscreen app window.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5173 } });
await server.listen();
const url = server.resolvedUrls.local[0];
server.printUrls();

const pf = process.env.ProgramFiles || 'C:/Program Files';
const pf86 = process.env['ProgramFiles(x86)'] || 'C:/Program Files (x86)';
const local = process.env.LOCALAPPDATA || '';
const edgeCore = join(pf86, 'Microsoft', 'EdgeCore');
const candidates = [
  join(pf86, 'Microsoft/Edge/Application/msedge.exe'),
  join(pf, 'Microsoft/Edge/Application/msedge.exe'),
  ...(existsSync(edgeCore) ? readdirSync(edgeCore).map((v) => join(edgeCore, v, 'msedge.exe')) : []),
  join(pf, 'Google/Chrome/Application/chrome.exe'),
  join(local, 'Google/Chrome/Application/chrome.exe'),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
];
const browser = candidates.find(existsSync);
if (browser) spawn(browser, [`--app=${url}`, '--start-fullscreen', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'], { detached: true, stdio: 'ignore' }).unref();
else console.log('Abra no navegador e clique JOGAR (entra em tela cheia):', url);
