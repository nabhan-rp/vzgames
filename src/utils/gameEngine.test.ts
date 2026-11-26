import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSandboxedGameDocument,
  resolveGameDestination,
  resolveIncomingHost,
  sanitizeSafeUrl,
  validateGameSlug,
} from './routingEngine';
import {
  buildWordSearchPuzzle,
  evaluateWordGuess,
  hasMoves2048,
  matchWordSearchSelection,
  moveBoard2048,
  validateSudokuGrid,
} from './puzzleEngines';
import {
  ADMIN_OWNER_EMAIL,
  DEFAULT_AUTH0_DOMAIN,
  DEFAULT_GAMES_CLIENT_ID,
  isStandaloneGameSubdomainHost,
  isVerifiedAdminOwner,
  resolveAuth0Config,
} from './authAccess';

test('routingEngine keeps mini-games on games.vz.gay and routes standalone games to *.game.vz.gay', () => {
  const mini = resolveGameDestination({ slug: 'kata-nusantara', routingKind: 'mini' });
  assert.equal(mini.leavesPortalSubdomain, false);
  assert.equal(mini.displayHost, 'games.vz.gay/play/kata-nusantara');
  assert.equal(mini.productionUrl, 'https://games.vz.gay/play/kata-nusantara');

  const standalone = resolveGameDestination({ slug: 'inkframeflipbook', routingKind: 'standalone' });
  assert.equal(standalone.leavesPortalSubdomain, true);
  assert.equal(standalone.displayHost, 'inkframeflipbook.game.vz.gay');
  assert.equal(standalone.productionUrl, 'https://inkframeflipbook.game.vz.gay');
});

test('resolveIncomingHost differentiates games.vz.gay portal from *.game.vz.gay standalone games', () => {
  const portal = resolveIncomingHost('games.vz.gay');
  assert.equal(portal.mode, 'portal');
  assert.equal(portal.gameSlug, null);

  const gameHost = resolveIncomingHost('caturklasik.game.vz.gay');
  assert.equal(gameHost.mode, 'standalone_game');
  assert.equal(gameHost.gameSlug, 'caturklasik');

  const overrideHost = resolveIncomingHost('localhost:3000', 'kuiswawasan.game.vz.gay');
  assert.equal(overrideHost.mode, 'standalone_game');
  assert.equal(overrideHost.gameSlug, 'kuiswawasan');

  // Deep multi-level subdomain should safely fall back to portal
  const nested = resolveIncomingHost('a.b.game.vz.gay');
  assert.equal(nested.mode, 'portal');
});

test('validateGameSlug blocks reserved slugs, invalid chars, and duplicates', () => {
  assert.equal(validateGameSlug('admin').valid, false);
  assert.equal(validateGameSlug('games').valid, false);
  assert.equal(validateGameSlug('ab').valid, false);
  assert.equal(validateGameSlug('kata-nusantara', ['kata-nusantara']).valid, false);
  assert.equal(validateGameSlug('kata-nusantara', ['kata-nusantara'], 'kata-nusantara').valid, true);
  assert.equal(validateGameSlug('Arcade Bintang 99').normalized, 'arcade-bintang-99');
  assert.equal(validateGameSlug('Arcade Bintang 99').valid, true);
});

test('sanitizeSafeUrl blocks javascript/data URIs and buildSandboxedGameDocument injects CSP', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeSafeUrl('data:text/html,<b>hi</b>'), null);
  assert.equal(sanitizeSafeUrl('https://inkframeflipbook.game.vz.gay'), 'https://inkframeflipbook.game.vz.gay/');

  const html = buildSandboxedGameDocument({
    title: 'Test <Game>',
    html: '<div id="app">Hi</div>',
    css: 'body { color: red; }</style><script>alert(1)</script>',
    js: 'console.log("</script>")',
  });
  assert.ok(html.includes('Content-Security-Policy'));
  assert.ok(html.includes('Test &lt;Game&gt;'));
  assert.ok(!html.includes('color: red; }</style><script>'));
});

test('evaluateWordGuess accurately scores exact, present, and duplicate letters', () => {
  assert.deepEqual(evaluateWordGuess('KARYA', 'KARYA'), [
    'correct',
    'correct',
    'correct',
    'correct',
    'correct',
  ]);
  // Target: BATIK (one A at index 1). Guess: AAXXX -> index 1 is exact 'correct', index 0 is 'absent'
  assert.deepEqual(evaluateWordGuess('AAXXX', 'BATIK'), [
    'absent',
    'correct',
    'absent',
    'absent',
    'absent',
  ]);
  // Target: BATIK (one A at index 1). Guess: AXXAX -> first A 'present', second A 'absent'
  assert.deepEqual(evaluateWordGuess('AXXAX', 'BATIK'), [
    'present',
    'absent',
    'absent',
    'absent',
    'absent',
  ]);
});

test('moveBoard2048 merges pairs once per move and detects game-over state', () => {
  const board = [
    [2, 2, 2, 2],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const res = moveBoard2048(board, 'left');
  assert.deepEqual(res.board[0], [4, 4, 0, 0]);
  assert.equal(res.gained, 8);
  assert.equal(res.moved, true);

  const locked = [
    [2, 4, 8, 16],
    [32, 64, 128, 256],
    [2, 4, 8, 16],
    [32, 64, 128, 256],
  ];
  assert.equal(hasMoves2048(locked), false);
});

test('validateSudokuGrid detects row/col/box conflicts and solved 6x6 board', () => {
  const solved6x6 = [
    [1, 2, 3, 4, 5, 6],
    [4, 5, 6, 1, 2, 3],
    [2, 3, 1, 5, 6, 4],
    [5, 6, 4, 2, 3, 1],
    [3, 1, 2, 6, 4, 5],
    [6, 4, 5, 3, 1, 2],
  ];
  const validRes = validateSudokuGrid(solved6x6);
  assert.equal(validRes.isSolved, true);
  assert.equal(validRes.conflicts.size, 0);

  const broken = solved6x6.map((r) => [...r]);
  broken[0][0] = 2;
  const badRes = validateSudokuGrid(broken);
  assert.equal(badRes.isSolved, false);
  assert.ok(badRes.conflicts.has('0-0'));
});

test('buildWordSearchPuzzle places words deterministically and matches selection endpoints', () => {
  const puzzle = buildWordSearchPuzzle(['BATIK', 'DAMAI', 'PULAU'], 9, 101);
  assert.equal(puzzle.placed.length, 3);
  const first = puzzle.placed[0];
  const start = first.cells[0];
  const end = first.cells[first.cells.length - 1];
  const matched = matchWordSearchSelection(start, end, puzzle.placed);
  assert.equal(matched?.word, first.word);
});

test('isVerifiedAdminOwner grants access strictly to Auth0 verified ADMIN_OWNER_EMAIL and rejects preview/others', () => {
  // Valid Auth0 Universal Login (including Google social login via Auth0) with owner email
  assert.equal(
    isVerifiedAdminOwner({
      auth0Configured: true,
      auth0Authenticated: true,
      provider: 'auth0',
      email: 'NabhanRafliPratama.id@gmail.com',
      emailVerified: true,
    }),
    true
  );

  // Rejects local preview session even if user types the exact admin email
  assert.equal(
    isVerifiedAdminOwner({
      auth0Configured: false,
      auth0Authenticated: false,
      provider: 'local-preview',
      email: ADMIN_OWNER_EMAIL,
      emailVerified: true,
    }),
    false
  );
  assert.equal(
    isVerifiedAdminOwner({
      auth0Configured: true,
      auth0Authenticated: true,
      provider: 'local-preview',
      email: ADMIN_OWNER_EMAIL,
      emailVerified: true,
    }),
    false
  );

  // Rejects other Auth0 users and unverified email claims
  assert.equal(
    isVerifiedAdminOwner({
      auth0Configured: true,
      auth0Authenticated: true,
      provider: 'auth0',
      email: 'other@vz.gay',
      emailVerified: true,
    }),
    false
  );
  assert.equal(
    isVerifiedAdminOwner({
      auth0Configured: true,
      auth0Authenticated: true,
      provider: 'auth0',
      email: ADMIN_OWNER_EMAIL,
      emailVerified: false,
    }),
    false
  );
});

test('resolveAuth0Config defaults to accounts.vz.gay and public VZ Games SPA clientId, and detects *.game.vz.gay', () => {
  const cfg = resolveAuth0Config({});
  assert.equal(cfg.domain, DEFAULT_AUTH0_DOMAIN);
  assert.equal(cfg.clientId, DEFAULT_GAMES_CLIENT_ID);
  assert.equal(cfg.redirectUri, 'https://games.vz.gay');

  const custom = resolveAuth0Config({
    VITE_AUTH0_DOMAIN: 'galbay.eu.auth0.com',
    VITE_AUTH0_CLIENT_ID: 'custom-client',
  });
  assert.equal(custom.domain, 'galbay.eu.auth0.com');
  assert.equal(custom.clientId, 'custom-client');

  assert.equal(isStandaloneGameSubdomainHost('inkframeflipbook.game.vz.gay'), true);
  assert.equal(isStandaloneGameSubdomainHost('games.vz.gay'), false);
});
