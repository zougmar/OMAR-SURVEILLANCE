import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import esbuild from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, '.vercel', 'output');
const funcDir = path.join(output, 'functions', 'api.func');
const parsed = dotenv.config({ path: path.join(root, '.env') }).parsed || {};

function run(args, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn('npm', args, {
      cwd: root,
      env,
      stdio: 'inherit',
      shell: true,
    });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`npm ${args[0]} exited ${code}`));
    });
  });
}

if (!fs.existsSync(path.join(root, 'node_modules', 'vercel', 'dist', 'vc.js')) || !fs.existsSync(path.join(root, 'node_modules', 'bcryptjs', 'index.js'))) {
  await run(['install', 'vercel@69.2.0', 'bcryptjs@2.4.3', '--no-save']);
}

await fs.promises.rm(output, { recursive: true, force: true });
await fs.promises.mkdir(funcDir, { recursive: true });

await run(['run', 'build', '-w', '@omar/web'], {
  ...process.env,
  NODE_ENV: 'production',
  VITE_API_BASE_URL: '',
});

await esbuild.build({
  absWorkingDir: root,
  entryPoints: [path.join(root, 'server', 'src', 'vercel.js')],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  outfile: path.join(funcDir, 'server.mjs'),
  alias: { bcrypt: path.join(root, 'node_modules', 'bcryptjs', 'index.js') },
  banner: {
    js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);",
  },
});

await fs.promises.writeFile(path.join(funcDir, '.vc-config.json'), `${JSON.stringify({
  runtime: 'nodejs22.x',
  handler: 'server.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: true,
  maxDuration: 30,
}, null, 2)}\n`);

await fs.promises.cp(path.join(root, 'apps', 'web', 'dist'), path.join(output, 'static'), { recursive: true });
await fs.promises.rm(path.join(output, 'static', 'vercel.json'), { force: true });
await fs.promises.writeFile(path.join(output, 'config.json'), `${JSON.stringify({
  version: 3,
  routes: [
    { handle: 'filesystem' },
    { src: '/api/(.*)', dest: '/api' },
    { src: '/(.*)', dest: '/index.html' },
  ],
}, null, 2)}\n`);

const built = fs.readFileSync(path.join(output, 'static', 'assets', fs.readdirSync(path.join(output, 'static', 'assets')).find((name) => name.endsWith('.js'))), 'utf8');
if (!built.includes('"/api/v1"') || built.includes('http://localhost:5000')) {
  throw new Error('The dashboard build still points at localhost.');
}

const runtimeKeys = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'JWT_ACCESS_EXPIRES_IN', 'JWT_REFRESH_EXPIRES_IN', 'WEB_URL'];
const deployArgs = ['deploy', '--prebuilt', '--temporary', '--yes', '--env', 'NODE_ENV=production'];
for (const key of runtimeKeys) {
  if (!parsed[key]) throw new Error(`Missing ${key}`);
  deployArgs.push('--env', `${key}=${parsed[key]}`);
}

await new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [path.join(root, 'node_modules', 'vercel', 'dist', 'vc.js'), ...deployArgs], {
    cwd: root,
    env: process.env,
    stdio: 'inherit',
    shell: false,
  });
  child.on('exit', (code) => {
    if (code === 0) resolve();
    else reject(new Error(`vercel deploy exited ${code}`));
  });
});
