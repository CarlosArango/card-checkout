/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const srcDir = join(__dirname, '..', '..');
const tokensPath = join(__dirname, 'tokens.css');

function readColors(): Map<string, string> {
  const css = readFileSync(tokensPath, 'utf8');
  return new Map(
    [...css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6});/gi)].map((match): [string, string] => [
      match[1] ?? '',
      match[2] ?? '',
    ]),
  );
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const TEXT = 4.5;
const NON_TEXT = 3;

const pairs: Array<[foreground: string, background: string, minimum: number]> = [
  ['ink', 'surface', TEXT],
  ['ink', 'canvas', TEXT],
  ['ink', 'line', TEXT],
  ['ink', 'butter', TEXT],
  ['on-primary', 'primary', TEXT],
  ['on-primary', 'primary-pressed', TEXT],
  ['surface', 'ink', TEXT],
  ['muted', 'surface', TEXT],
  ['muted', 'canvas', TEXT],
  ['muted', 'line', TEXT],
  ['success', 'canvas', TEXT],
  ['error', 'surface', TEXT],
  ['error', 'canvas', TEXT],
  ['line-strong', 'surface', NON_TEXT],
  ['error', 'surface', NON_TEXT],
  ['ink', 'surface', NON_TEXT],
  ['ink', 'canvas', NON_TEXT],
];

describe('tokens', () => {
  const colors = readColors();

  it.each(pairs)('%s on %s meets %d:1', (fg, bg, minimum) => {
    const foreground = colors.get(fg);
    const background = colors.get(bg);
    expect(foreground).toBeDefined();
    expect(background).toBeDefined();
    expect(contrast(foreground!, background!)).toBeGreaterThanOrEqual(minimum);
  });

  it('declares secondary text and input borders that pass on the page', () => {
    expect(contrast(colors.get('muted')!, colors.get('canvas')!)).toBeCloseTo(5.35, 1);
    expect(contrast(colors.get('line-strong')!, colors.get('surface')!)).toBeCloseTo(3.59, 1);
  });

  it('keeps hex colors out of every source file but the tokens file', () => {
    const files = (readdirSync(srcDir, { recursive: true }) as string[])
      .map((file) => join(srcDir, file))
      .filter((file) => /\.(tsx?|css)$/.test(file) && file !== tokensPath);
    const offenders = files.filter((file) => /#[0-9a-f]{3,8}\b/i.test(readFileSync(file, 'utf8')));
    expect(offenders.map((file) => relative(srcDir, file))).toEqual([]);
  });
});
