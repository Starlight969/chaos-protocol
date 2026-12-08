import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const distDirectory = path.join(root, 'dist');

const BUDGETS = Object.freeze({
  totalBytes: 3_500_000,
  largestJsBytes: 1_800_000,
  largestCssBytes: 150_000
});

function collectFiles(directory, output = []) {
  if (!fs.existsSync(directory)) {
    return output;
  }

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      collectFiles(absolutePath, output);
    } else {
      output.push(absolutePath);
    }
  }

  return output;
}

function formatBytes(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

if (!fs.existsSync(distDirectory)) {
  console.error('CHAOS PROTOCOL size check failed: dist/ does not exist. Run "vite build" first.');
  process.exit(1);
}

const files = collectFiles(distDirectory);
const failures = [];

let totalBytes = 0;
let largestJsBytes = 0;
let largestJsFile = null;
let largestCssBytes = 0;
let largestCssFile = null;

for (const absolutePath of files) {
  const { size } = fs.statSync(absolutePath);
  const relativePath = path.relative(root, absolutePath);

  totalBytes += size;

  if (absolutePath.endsWith('.js') && size > largestJsBytes) {
    largestJsBytes = size;
    largestJsFile = relativePath;
  }

  if (absolutePath.endsWith('.css') && size > largestCssBytes) {
    largestCssBytes = size;
    largestCssFile = relativePath;
  }
}

if (totalBytes > BUDGETS.totalBytes) {
  failures.push(
    `Total dist size ${formatBytes(totalBytes)} exceeds budget ${formatBytes(BUDGETS.totalBytes)}.`
  );
}

if (largestJsBytes > BUDGETS.largestJsBytes) {
  failures.push(
    `Largest JS bundle ${largestJsFile} is ${formatBytes(largestJsBytes)}, exceeds budget ${formatBytes(BUDGETS.largestJsBytes)}.`
  );
}

if (largestCssBytes > BUDGETS.largestCssBytes) {
  failures.push(
    `Largest CSS file ${largestCssFile} is ${formatBytes(largestCssBytes)}, exceeds budget ${formatBytes(BUDGETS.largestCssBytes)}.`
  );
}

if (failures.length > 0) {
  console.error('\nCHAOS PROTOCOL build size check failed:\n');

  for (const failure of failures) {
    console.error(`- ${failure}`);
  }

  console.error('');
  process.exit(1);
}

console.log(
  `CHAOS PROTOCOL build size check passed. Total: ${formatBytes(totalBytes)}, largest JS: ${largestJsFile ?? 'none'} (${formatBytes(largestJsBytes)}).`
);
