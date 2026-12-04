import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const servers = new Map();

export async function localGame(checkout, run) {
  if (!servers.has(checkout)) {
    const requireFromCheckout = createRequire(join(checkout, 'package.json'));
    let vite;
    try {
      vite = requireFromCheckout.resolve('vite');
    } catch {
      throw new Error('Esta cópia precisa das dependências do RUG LAB antes de abrir o jogo.');
    }
    const compile = () => run(process.execPath, ['scripts/compile-ink.mjs'], { cwd: checkout, live: true });
    await compile();
    const { createServer } = await import(pathToFileURL(vite).href);
    // Round clones live inside Diretor-RUG-LAB/dados, so a bare "**/Diretor-RUG-LAB/**" glob would
    // deny the clone's own index.html. Anchor the rule to the office folder of this checkout only.
    const office = checkout.replaceAll('\\', '/').replace(/\/$/, '') + '/Diretor-RUG-LAB';
    const server = await createServer({
      root: checkout,
      optimizeDeps: { entries: ['index.html'] },
      server: {
        host: '127.0.0.1',
        port: 5180,
        watch: { ignored: [office + '/**'] },
        fs: { allow: [checkout], deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', office + '/**'] },
      },
    });
    try {
      await server.listen();
      let inkTimer;
      let inkBuild = Promise.resolve();
      server.watcher.on('all', (_event, path) => {
        if (!path.replaceAll('\\', '/').includes('/src/content/dialogue/') || !path.endsWith('.ink')) return;
        clearTimeout(inkTimer);
        inkTimer = setTimeout(() => {
          inkBuild = inkBuild.then(compile).catch(error => {
            console.error('Prévia do jogo: ' + error.message);
          });
        }, 300);
      });
      server.httpServer.once('close', () => clearTimeout(inkTimer));
      servers.set(checkout, server);
    } catch (error) {
      await server.close();
      throw error;
    }
  }
  return servers.get(checkout).resolvedUrls.local[0];
}

export async function openGame(url, storage, variant) {
  const roots = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA];
  const browsers = [
    'BraveSoftware/Brave-Browser/Application/brave.exe',
    'Microsoft/Edge/Application/msedge.exe',
    'Google/Chrome/Application/chrome.exe',
  ];
  const browser = browsers
    .flatMap(executable => roots.filter(Boolean).map(root => join(root, executable)))
    .find(existsSync);
  if (!browser) throw new Error('Brave, Edge ou Chrome não encontrado. Abra este endereço no navegador: ' + url);

  const child = spawn(browser, [
    `--user-data-dir=${join(storage, 'jogo-' + variant)}`,
    `--app=${url}`,
    '--start-fullscreen',
  ], { detached: true, stdio: 'ignore' });
  await new Promise((resolve, reject) => {
    child.once('spawn', resolve);
    child.once('error', reject);
  });
  child.unref();
  console.log('Abertura solicitada: ' + url);
}

export async function closeGameServers() {
  await Promise.all([...servers.values()].map(server => server.close()));
}
