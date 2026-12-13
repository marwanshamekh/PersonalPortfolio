// Builds the site into dist/: obfuscates JS, minifies CSS and HTML, copies assets.
// Source files in the repo stay readable; only the deployed copy is scrambled.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JavaScriptObfuscator from 'javascript-obfuscator';
import CleanCSS from 'clean-css';
import { minify as minifyHtml } from 'html-minifier-terser';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const obfuscatorOptions = {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.5,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.2,
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,
  selfDefending: true,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 6,
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 0.8,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  transformObjectKeys: true,
  unicodeEscapeSequence: false,
  disableConsoleOutput: true,
  sourceMap: false
};

async function copyDir(from, to) {
  await fs.mkdir(to, { recursive: true });
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(src, dest);
    else await fs.copyFile(src, dest);
  }
}

async function write(rel, content) {
  const file = path.join(dist, rel);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content);
}

async function build() {
  await fs.rm(dist, { recursive: true, force: true });
  await fs.mkdir(dist, { recursive: true });

  // Assets and third-party files are copied as they are
  await copyDir(path.join(root, 'assets'), path.join(dist, 'assets'));
  await copyDir(path.join(root, 'js', 'vendor'), path.join(dist, 'js', 'vendor'));

  // Our own JavaScript: obfuscated
  for (const rel of ['js/main.js', 'js/theme.js', 'js/buddy.js']) {
    const code = await fs.readFile(path.join(root, rel), 'utf8');
    const options = rel.endsWith('theme.js')
      ? { ...obfuscatorOptions, controlFlowFlattening: false, deadCodeInjection: false, selfDefending: false }
      : obfuscatorOptions;
    const result = JavaScriptObfuscator.obfuscate(code, options).getObfuscatedCode();
    await write(rel, result);
  }

  // CSS: minified (comments and formatting removed)
  const cleaner = new CleanCSS({ level: 2 });
  for (const rel of ['css/style.css', 'css/responsive.css', 'css/buddy.css', 'css/vendor/lenis.css']) {
    const css = await fs.readFile(path.join(root, rel), 'utf8');
    const out = cleaner.minify(css);
    if (out.errors.length) throw new Error(`${rel}: ${out.errors.join(', ')}`);
    await write(rel, out.styles);
  }

  // HTML: minified, comments removed
  const html = await fs.readFile(path.join(root, 'index.html'), 'utf8');
  const minHtml = await minifyHtml(html, {
    collapseWhitespace: true,
    conservativeCollapse: true,
    removeComments: true,
    removeRedundantAttributes: true,
    removeScriptTypeAttributes: true,
    removeStyleLinkTypeAttributes: true,
    useShortDoctype: true,
    minifyCSS: true,
    minifyJS: false,
    sortAttributes: true,
    sortClassName: false
  });
  await write('index.html', minHtml);

  console.log('Build complete: dist/');
}

build().catch((error) => {
  console.error(error);
  process.exit(1);
});
