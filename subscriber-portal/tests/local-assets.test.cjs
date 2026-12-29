const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

for (const extension of ['.ts', '.tsx']) {
  require.extensions[extension] = (mod, filename) => {
    mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: {
        jsx: ts.JsxEmit.ReactJSX,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText, filename);
  };
}

const root = path.join(__dirname, '..');
const assets = require('../src/lib/localAssets.ts');
const oldLoad = Module._load;
let GuestAvatar;
try {
  Module._load = function (name, ...args) {
    if (name === '@/lib/localAssets') return assets;
    return oldLoad.call(this, name, ...args);
  };
  GuestAvatar = require('../src/components/hotel/GuestAvatar.tsx').default;
} finally {
  Module._load = oldLoad;
}
const { GET } = require('../src/app/api/tiles/[z]/[x]/[y]/route.ts');

test('legacy preset avatars resolve locally; uploaded photos remain unchanged', () => {
  const presets = [
    '1534528741775-53994a69daeb', '1507003211169-0a1dd7228f2d',
    '1494790108377-be9c29b29330', '1500648767791-00dcc994a43e',
  ];
  for (const [i, id] of presets.entries()) {
    const legacy = `https://images.unsplash.com/photo-${id}?w=150&q=80`;
    assert.equal(assets.resolveProfileAvatar(legacy), assets.PROFILE_AVATARS[i]);
  }
  assert.equal(assets.resolveProfileAvatar('/uploads/user-photo.png'), '/uploads/user-photo.png');
  assert.equal(assets.resolveProfileAvatar('data:image/png;base64,abc'), 'data:image/png;base64,abc');
  assert.equal(assets.resolveProfileAvatar('https://example.com/own-photo.png'), 'https://example.com/own-photo.png');
  assert.equal(assets.resolveProfileAvatar('https://ui-avatars.com/api/?name=Private+Guest'), '');
  assert.equal(assets.resolveProductImage('https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'), assets.PRODUCT_PLACEHOLDER);
  assert.equal(assets.resolveStorefrontImage('https://images.unsplash.com/photo-1578575437130-527eed3abbec'), assets.STOREFRONT_PLACEHOLDER);
  assert.equal(assets.resolveProductImage('/uploads/product.png'), '/uploads/product.png');
});

test('guest initials render without an image request; actual photo is retained', () => {
  for (const photoUrl of [undefined, '', 'https://ui-avatars.com/api/?name=Guest']) {
    const fallback = renderToStaticMarkup(React.createElement(GuestAvatar, {
      photoUrl, name: 'Guest Test', initials: 'GT',
    }));
    assert.ok(fallback.includes('GT'));
    assert.doesNotMatch(fallback, /<img\b|https?:\/\//);
  }
  const photo = renderToStaticMarkup(React.createElement(GuestAvatar, {
    photoUrl: '/uploads/guest.png', name: 'Guest Test', initials: 'GT',
  }));
  assert.match(photo, /<img[^>]*src="\/uploads\/guest.png"/);
});

test('local PNG assets exist and map clients share the internal tile route', () => {
  for (const asset of [
    ...assets.PROFILE_AVATARS, assets.PRODUCT_PLACEHOLDER,
    assets.STOREFRONT_PLACEHOLDER, ...Object.values(assets.MAP_MARKER_ASSETS),
  ]) {
    const file = fs.readFileSync(path.join(root, 'public', asset));
    assert.ok(file.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])));
  }
  assert.equal(assets.MAP_TILE_URL, '/api/tiles/{z}/{x}/{y}.png');
  for (const filename of [
    'src/components/MapView.tsx', 'src/components/MapModal.tsx',
    'src/components/BranchMap.tsx', 'src/app/hrm/absensi/titik-absensi/page.tsx',
  ]) {
    const source = fs.readFileSync(path.join(root, filename), 'utf8');
    if (filename.includes('titik-absensi')) assert.match(source, /ATTENDANCE_MAP_TILES/);
    else assert.match(source, /tileLayer\(MAP_TILE_URL/);
    assert.match(source, /leaflet\/dist\/leaflet\.css/);
    assert.doesNotMatch(source, /https?:\/\/[^'"\s]*(?:unpkg\.com|tile\.openstreetmap\.org)/);
  }
  const { satellite, normal, contour, roads } = assets.ATTENDANCE_MAP_TILES;
  assert.equal(normal.url, assets.MAP_TILE_URL);
  assert.equal(satellite.url, `${assets.MAP_TILE_URL}?layer=satellite`);
  assert.equal(contour.url, `${assets.MAP_TILE_URL}?layer=contour-lines`);
  assert.equal(roads.url, `${assets.MAP_TILE_URL}?layer=roads`);
  assert.ok(satellite.options.zIndex < contour.options.zIndex && contour.options.zIndex < roads.options.zIndex);
});

test('no application-hardcoded external avatar or image CDN URLs remain', () => {
  function check(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) check(file);
      else if (/\.(?:ts|tsx|css|js|jsx)$/.test(file)) {
        assert.doesNotMatch(fs.readFileSync(file, 'utf8'),
          /https?:\/\/(?:unpkg\.com|images\.unsplash\.com|ui-avatars\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)/,
          file);
      }
    }
  }
  check(path.join(root, 'src'));
});

test('tile proxy validates bounds, uses existing tiles, deduplicates misses and refuses invalid data', async () => {
  const png = fs.readFileSync(path.join(root, 'public', assets.MAP_MARKER_ASSETS.iconUrl));
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'anvieo-tiles-'));
  const cwd = process.cwd();
  const originalFetch = global.fetch;
  let fetchCount = 0;
  const get = (z, x, y, query = '') => GET(new Request(`http://localhost/api/tiles${query}`), { params: Promise.resolve({z, x, y}) });
  try {
    process.chdir(temp);
    fs.mkdirSync('public/tiles/2/1', { recursive: true });
    fs.writeFileSync('public/tiles/2/1/1.png', png);
    global.fetch = async (url) => {
      fetchCount++;
      assert.equal(url, 'https://tile.openstreetmap.org/2/1/2.png');
      await new Promise(resolve => setTimeout(resolve, 20));
      return new Response(png, { headers: {'Content-Type':'image/png'} });
    };
    for (const coords of [['20','1','1'],['2','4','1'],['2','1','../2'],['-1','0','0'],['2','1','1.png.foo']]) {
      assert.equal((await get(...coords)).status, 400);
    }
    const local = await get('2','1','1.png');
    assert.equal(local.status, 200);
    assert.ok(Buffer.from(await local.arrayBuffer()).equals(png));
    assert.equal(fetchCount, 0);
    const responses = await Promise.all([get('2','1','2.png'), get('2','1','2')]);
    assert.ok(responses.every(r => r.status === 200));
    assert.equal(fetchCount, 1);
    assert.ok(fs.readFileSync('public/tiles/2/1/2.png').equals(png));
    assert.equal((await get('2','1','2')).status, 200);
    assert.equal(fetchCount, 1);
    // Satellite: row before column at the source, JPEG, never stored on disk.
    const jpeg = Buffer.concat([Buffer.from([255, 216, 255, 224]), Buffer.alloc(20)]);
    let requested;
    global.fetch = async (url) => { requested = url; return new Response(jpeg); };
    const satellite = await get('2','1','3','?layer=satellite');
    assert.equal(satellite.headers.get('Content-Type'), 'image/jpeg');
    assert.match(requested, /World_Imagery\/MapServer\/tile\/2\/3\/1\?/);
    assert.deepEqual(fs.readdirSync('public/tiles'), ['2']);
    // Contour tiles are stored apart from the street map.
    global.fetch = async (url) => { requested = url; return new Response(png); };
    assert.equal((await get('2','1','3','?layer=contour')).status, 200);
    assert.equal(requested, 'https://tile.opentopomap.org/2/1/3.png');
    assert.ok(fs.existsSync('public/tiles/contour/2/1/3.png'));
    assert.equal((await get('2','1','3','?layer=../x')).status, 400);
    global.fetch = async () => {
      fetchCount++;
      return new Response('not a tile');
    };
    const failure = await get('2','1','3');
    assert.equal(failure.status, 502);
    assert.equal(failure.headers.get('Cache-Control'), 'no-store');
    assert.equal(fs.existsSync('public/tiles/2/1/3.png'), false);
  } finally {
    process.chdir(cwd);
    global.fetch = originalFetch;
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test('contour proxy renders only contour lines on a transparent tile', async (t) => {
  const { PbfWriter } = await import('pbf');
  const tile = new PbfWriter();
  function writeLayer({ name, geometry }, layer) {
    layer.writeStringField(1, name);
    layer.writeMessage(2, (commands, feature) => {
      feature.writeVarintField(3, 2);
      feature.writePackedVarint(4, commands);
    }, geometry);
    layer.writeVarintField(5, 4096);
    layer.writeVarintField(15, 2);
  }
  tile.writeMessage(3, writeLayer, { name: 'Contour', geometry: [9, 20, 40, 10, 60, 40] });
  tile.writeMessage(3, writeLayer, { name: 'Road', geometry: [9, 200, 400, 10, 600, 400] });
  const bytes = tile.finish();
  const fetch = t.mock.method(global, 'fetch', async () => new Response(bytes));
  const get = () => GET(new Request('http://localhost/api/tiles?layer=contour-lines'), {
    params: Promise.resolve({ z: '17', x: '104719', y: '68021.png' }),
  });

  const result = await get();
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('Content-Type'), 'image/svg+xml');
  assert.match(fetch.mock.calls[0].arguments[0], /World_Contours_v2\/VectorTileServer\/tile\/17\/68021\/104719\.pbf$/);
  const svg = await result.text();
  assert.match(svg, /<path d="M10 20 L40 40" fill="none"/);
  assert.doesNotMatch(svg, /M100 200|<rect/);

  fetch.mock.mockImplementation(async () => new Response(null, { status: 404 }));
  const blank = await get();
  assert.equal(blank.status, 200);
  assert.match(await blank.text(), /<path d=""/);
});
