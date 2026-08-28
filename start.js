import { spawn, execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

console.log('Building the frontend for production (this takes a few seconds)...');
try {
  execSync(`${npmCmd} run build`, { cwd: path.join(__dirname, 'frontend'), stdio: 'inherit' });
} catch (err) {
  console.error('Failed to build frontend. Is Vite installed?');
  process.exit(1);
}

const spawnProcess = (name, command, args, cwd) => {
  const fullCmd = Array.isArray(args) && args.length > 0 ? `${command} ${args.join(' ')}` : command;
  const child = spawn(fullCmd, { cwd, shell: true, stdio: 'pipe' });

  child.stdout.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean);
    lines.forEach(line => console.log(`[${name}] ${line}`));
  });

  child.stderr.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean);
    lines.forEach(line => console.error(`[${name}] ERR: ${line}`));
  });

  child.on('close', (code) => {
    console.log(`[${name}] Exited with code ${code}`);
  });

  return child;
};

const distIndexFile = path.join(__dirname, 'frontend', 'dist', 'index.html');

console.log('\n===============================================================');
console.log(' Starting NexusEdu Platform (Cross-Platform & IDE Ready)');
console.log('===============================================================');
console.log(' Local URLs:');
console.log('  - Main Full-Stack Application: http://localhost:5000');
console.log('  - Alternative Local Endpoint:  http://127.0.0.1:5000');
console.log(`  - Built Frontend Index File: file:///${distIndexFile.replace(/\\/g, '/')}`);
console.log('===============================================================\n');

// Start backend
const backend = spawnProcess('Backend', npmCmd, ['run', 'dev'], path.join(__dirname, 'backend'));

process.on('SIGINT', () => {
  console.log('\nShutting down all services...');
  backend.kill();
  process.exit(0);
});
