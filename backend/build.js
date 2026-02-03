/**
 * Bundle backend for delivery (no source code).
 * Output: dist/app.js
 * Run: node build.js (or npm run bundle)
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const rootDir = path.join(__dirname);
const outDir = path.join(rootDir, 'dist');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const pkg = require('./package.json');
const external = Object.keys({ ...pkg.dependencies, ...(pkg.devDependencies || {}) });

esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'app.js')],
  bundle: true,
  platform: 'node',
  target: 'node18',
  outfile: path.join(outDir, 'app.js'),
  external,
}).then(() => {
  console.log('Backend bundle written to dist/app.js');
}).catch((e) => {
  console.error('Bundle failed:', e);
  process.exit(1);
});
