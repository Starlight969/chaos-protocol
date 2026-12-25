import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

test('index.html renders an accessible phone warning board before loading the app', () => {
  const html = read('index.html');
  assert.ok(html.includes('id="mobile-warning"'));
  assert.ok(html.includes('role="dialog"'));
  assert.ok(html.includes('BEST PLAYED ON DESKTOP'));
  assert.ok(html.includes('id="mobile-warning-dismiss"'));
  assert.ok(html.includes('CONTINUE ANYWAY'));
  assert.ok(html.includes('isPhoneDevice()'));
  assert.ok(html.indexOf('id="mobile-warning"') < html.indexOf('src="./src/main.js"'));
});

test('main.css styles the mobile warning board with reduced-motion guards', () => {
  const css = read('src/styles/main.css');
  assert.ok(css.includes('.mobile-warning'));
  assert.ok(css.includes('.mobile-warning-card'));
  assert.ok(css.includes('.mobile-warning-accent'));
  assert.ok(css.includes('.mobile-warning-button'));
  assert.ok(css.includes('.mobile-warning[hidden]'));
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
});
