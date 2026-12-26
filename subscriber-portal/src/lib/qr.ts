/** Pembuat QR kecil (mode byte, koreksi L, versi 1-9), supaya kunci autentikator tidak dikirim ke layanan luar. */
const DATA = [19, 34, 55, 80, 108, 136, 156, 194, 232];
const ECC = [7, 10, 15, 20, 26, 18, 20, 24, 30];
const BLOCKS = [1, 1, 1, 1, 1, 2, 2, 2, 2];
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];

const EXP: number[] = [];
const LOG: number[] = [];
for (let i = 0, value = 1; i < 255; i++) {
  EXP[i] = value;
  LOG[value] = i;
  value <<= 1;
  if (value & 256) value ^= 0x11d;
}
const multiply = (a: number, b: number) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

function errorCorrection(data: number[], degree: number): number[] {
  let generator = [1];
  for (let i = 0; i < degree; i++) {
    const next = [...generator, 0];
    generator.forEach((value, index) => { next[index + 1] ^= multiply(value, EXP[i]); });
    generator = next;
  }
  const rest = [...data, ...Array<number>(degree).fill(0)];
  data.forEach((_, i) => {
    const factor = rest[i];
    generator.forEach((value, j) => { rest[i + j] ^= multiply(value, factor); });
  });
  return rest.slice(data.length);
}

function bch(value: number, generator: number, bits: number): number {
  const top = 32 - Math.clz32(generator);
  let rest = value << bits;
  while (32 - Math.clz32(rest) >= top) rest ^= generator << (32 - Math.clz32(rest) - top);
  return (value << bits) | rest;
}

const masks: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0, r => r % 2 === 0, (_, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function penalty(grid: boolean[][]): number {
  const size = grid.length;
  let score = 0;
  let dark = 0;
  const lines = [...grid, ...grid.map((_, c) => grid.map(row => row[c]))];
  for (const line of lines) {
    let run = 1;
    for (let i = 1; i <= size; i++) {
      if (i < size && line[i] === line[i - 1]) run++;
      else { if (run >= 5) score += run - 2; run = 1; }
    }
    const text = line.map(Number).join('');
    for (const pattern of ['10111010000', '00001011101']) {
      for (let at = text.indexOf(pattern); at >= 0; at = text.indexOf(pattern, at + 1)) score += 40;
    }
  }
  grid.forEach((row, r) => row.forEach((value, c) => {
    if (value) dark++;
    if (r && c && value === grid[r - 1][c] && value === row[c - 1] && value === grid[r - 1][c - 1]) score += 3;
  }));
  return score + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
}

export function qrMatrix(text: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)];
  const index = DATA.findIndex(capacity => bytes.length + 2 <= capacity);
  if (index < 0) throw new Error('Teks terlalu panjang untuk kode QR.');
  const version = index + 1;
  const size = version * 4 + 17;

  let bits = `0100${bytes.length.toString(2).padStart(8, '0')}${bytes.map(byte => byte.toString(2).padStart(8, '0')).join('')}0000`;
  bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
  const data = bits.match(/.{8}/g)!.map(byte => parseInt(byte, 2));
  for (let i = 0; data.length < DATA[index]; i++) data.push(i % 2 ? 0x11 : 0xec);

  const length = DATA[index] / BLOCKS[index];
  const blocks = Array.from({ length: BLOCKS[index] }, (_, i) => data.slice(i * length, (i + 1) * length));
  const interleave = (parts: number[][]) => parts[0].flatMap((_, i) => parts.map(part => part[i]));
  const stream = [...interleave(blocks), ...interleave(blocks.map(block => errorCorrection(block, ECC[index])))]
    .map(byte => byte.toString(2).padStart(8, '0')).join('');

  const base: (boolean | null)[][] = Array.from({ length: size }, () => Array(size).fill(null));
  const square = (row: number, col: number, radius: number, dark: (distance: number) => boolean) => {
    for (let r = -radius; r <= radius; r++) for (let c = -radius; c <= radius; c++) {
      if (base[row + r]?.[col + c] !== undefined) base[row + r][col + c] = dark(Math.max(Math.abs(r), Math.abs(c)));
    }
  };
  for (const [row, col] of [[3, 3], [3, size - 4], [size - 4, 3]]) square(row, col, 4, distance => distance !== 2 && distance !== 4);
  const last = size - 7;
  for (const row of ALIGN[index]) for (const col of ALIGN[index]) {
    if (!((row === 6 && (col === 6 || col === last)) || (row === last && col === 6))) square(row, col, 2, distance => distance !== 1);
  }
  for (let i = 8; i < size - 8; i++) base[6][i] = base[i][6] = i % 2 === 0;
  if (version >= 7) {
    const info = bch(version, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const row = Math.floor(i / 3);
      const col = size - 11 + (i % 3);
      base[row][col] = base[col][row] = Boolean((info >> i) & 1);
    }
  }

  function withFormat(mask: number): (boolean | null)[][] {
    const grid = base.map(row => [...row]);
    const format = bch((1 << 3) | mask, 0x537, 10) ^ 0x5412;
    for (let i = 0; i < 15; i++) {
      const dark = Boolean((format >> i) & 1);
      if (i < 6) grid[i][8] = dark;
      else if (i < 8) grid[i + 1][8] = dark;
      else grid[size - 15 + i][8] = dark;
      if (i < 8) grid[8][size - 1 - i] = dark;
      else if (i === 8) grid[8][7] = dark;
      else grid[8][14 - i] = dark;
    }
    grid[size - 8][8] = true;
    return grid;
  }

  const candidates = masks.map((mask, number) => {
    const grid = withFormat(number);
    let at = 0;
    let row = size - 1;
    let step = -1;
    for (let right = size - 1; right > 0; right -= 2) {
      if (right === 6) right--;
      for (; row >= 0 && row < size; row += step) {
        for (const col of [right, right - 1]) {
          if (grid[row][col] === null) grid[row][col] = (stream[at++] === '1') !== mask(row, col);
        }
      }
      step = -step;
      row += step;
    }
    return grid as boolean[][];
  });
  return candidates.reduce((best, grid) => (penalty(grid) < penalty(best) ? grid : best));
}
