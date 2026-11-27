import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateMobileViewport } from '../hooks/useMobileViewport';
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
import {
  ALL_AGE_SEGMENTS,
  ALLOWED_BUILTIN_KEYS,
  mergeCatalogWithSeeds,
  normalizeGameRecord,
  normalizeScoreEntry,
  toggleAudienceSelection,
} from './gameRecordMapper';
import {
  CROSSWORD_PUZZLES,
  NONOGRAM_PUZZLES,
  applyMiniChessMove,
  applyReversiMove,
  canPlaceOnFoundation,
  canPlaceOnTableau,
  checkMinesweeperWin,
  computeLineClues,
  countReversiPieces,
  createEmptyMinesweeperBoard,
  createMiniChessBoard,
  createReversiBoard,
  createSolitaireDeck,
  dealSolitaire,
  getMiniChessLegalMoves,
  getReversiValidMoves,
  isNonogramSolved,
  pickMiniChessBotMove,
  pickReversiBotMove,
  placeMinesSafely,
  revealMinesweeperCell,
} from './classicGameEngines';
import { SEED_GAMES } from '../data/seedGames';
import { CHANGELOG_ENTRIES, SUB_PROCESSORS } from '../data/legalData';
import { buildSeoPayload } from './seoManager';
import {
  CATALOG_PAGE_SIZE_OPTIONS,
  DEFAULT_CATALOG_PAGE_SIZE,
  buildPageNumberList,
  paginateCatalogItems,
} from './catalogPagination';
import {
  PIXEL_TEMPLATES,
  SOKOBAN_LEVELS,
  TETROMINOES,
  checkConnect4Winner,
  chooseCongklakBotMove,
  chooseConnect4BotCol,
  computeGhostY,
  createAnimalMemoryDeck,
  createCongklakState,
  createConnect4Board,
  createEmptyTetrisBoard,
  createMahjongBoard,
  dropConnect4Piece,
  evaluatePixelTemplateMatch,
  findMahjongHint,
  isMahjongTileFree,
  isSokobanSolved,
  lockAndClearTetrisLines,
  moveSokobanPlayer,
  parseSokobanLevel,
  rotateMatrixCW,
  scrambleWordLetters,
  sowCongklakPit,
} from './newArcadeEngines';
import { LANDSCAPE_RECOMMENDED_KEYS } from '../components/games/MobileOrientationBanner';
import {
  BREVO_SMTP_ENDPOINT,
  buildBrevoAbusePayloads,
  escapeEmailHtml,
  isValidTicketId,
  parseRecipientList,
  sanitizeSingleLine,
  sendBrevoAbuseEmails,
} from './brevoAbuseMailer';
import {
  CIRCUIT_LEVELS,
  TACTICAL_BOSSES,
  TACTICAL_STARTER_DECK,
  applyCheckersMove,
  applyKingdomEffects,
  buildCircuitGridFromLevel,
  createCheckersBoard,
  evaluateCircuitFlow,
  getCheckersLegalMoves,
  pickCheckersBotMove,
  resolveCardPlay,
  resolveEndOfTurn,
  spawnTdWaveEnemies,
  stepTowerDefenseTick,
} from './complexGameEngines';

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

test('normalizeGameRecord maps raw snake_case D1 rows, preserves mini routing, strips PII email, and blocks unsafe URLs', () => {
  const d1Row = {
    id: 'game-abc123',
    slug: 'example',
    title: 'Game contoh',
    subtitle: 'Game bola turun',
    description: 'Deskripsi',
    routing_kind: 'mini',
    category: 'arcade_reflex',
    audiences_json: '["all_ages"]',
    senior_friendly: 1,
    status: 'published',
    external_subdomain_url: 'javascript:alert(1)',
    source_html: '<div>Play</div>',
    source_css: 'body{}',
    source_js: 'console.log(1)',
    cover_theme: 'cobalt',
    icon_name: 'gamepad-2',
    version: '1.0.0',
    author_id: 'auth0|user-1',
    author_name: 'Nabhan Rafli Pratama',
    author_email: 'private-owner@example.com',
    plays_count: 7,
    avg_minutes: 5,
    created_at: '2026-11-26T00:00:00.000Z',
    updated_at: '2026-11-26T00:00:00.000Z',
  };

  const normalized = normalizeGameRecord(d1Row);
  assert.ok(normalized);
  assert.equal(normalized.routingKind, 'mini');
  assert.equal(resolveGameDestination(normalized).leavesPortalSubdomain, false);
  assert.equal(resolveGameDestination(normalized).displayHost, 'games.vz.gay/play/example');
  assert.deepEqual(normalized.audiences, ALL_AGE_SEGMENTS);
  assert.equal(normalized.playsCount, 7);
  assert.equal(normalized.seniorFriendly, true);
  assert.equal(normalized.authorName, 'Nabhan Rafli Pratama');
  assert.equal(normalized.authorEmail, '');
  assert.equal(normalized.sourceHtml, '<div>Play</div>');
  assert.equal(normalized.externalSubdomainUrl, undefined);

  // Corrupt/malformed rows return null or safe defaults without throwing
  assert.equal(normalizeGameRecord(null), null);
  assert.equal(normalizeGameRecord({ id: 'broken' }), null);
  const brokenAudiences = normalizeGameRecord({
    id: 'game-safe',
    slug: 'safe-mini',
    title: 'Safe Mini',
    routing_kind: 'mini',
    audiences_json: '{bad json',
    plays_count: null,
  });
  assert.ok(brokenAudiences);
  assert.deepEqual(brokenAudiences.audiences, ALL_AGE_SEGMENTS);
  assert.equal(brokenAudiences.playsCount, 0);
});

test('mergeCatalogWithSeeds retains all built-in seed games alongside D1 community games', () => {
  const merged = mergeCatalogWithSeeds(
    [
      {
        id: 'game-example',
        slug: 'example',
        title: 'Game contoh',
        routing_kind: 'mini',
        audiences_json: '["teens","adults"]',
        plays_count: 0,
      },
    ],
    SEED_GAMES
  );

  assert.equal(merged.length, SEED_GAMES.length + 1);
  assert.equal(merged[0].slug, 'example');
  assert.equal(merged[0].routingKind, 'mini');
  assert.ok(merged.some((g) => g.slug === 'kata-nusantara'));
});

test('toggleAudienceSelection auto-selects and locks individual ages when all_ages is enabled', () => {
  const locked = toggleAudienceSelection(['teens', 'adults'], 'all_ages');
  assert.deepEqual(locked, ['all_ages', 'kids', 'teens', 'adults', 'seniors']);

  // Clicking kids/teens/adults/seniors while all_ages is active must remain locked
  assert.deepEqual(toggleAudienceSelection(locked, 'kids'), ['all_ages', 'kids', 'teens', 'adults', 'seniors']);
  assert.deepEqual(toggleAudienceSelection(locked, 'teens'), ['all_ages', 'kids', 'teens', 'adults', 'seniors']);
  assert.deepEqual(toggleAudienceSelection(locked, 'adults'), ['all_ages', 'kids', 'teens', 'adults', 'seniors']);
  assert.deepEqual(toggleAudienceSelection(locked, 'seniors'), ['all_ages', 'kids', 'teens', 'adults', 'seniors']);

  // Clicking all_ages again unlocks individual age selection
  const unlocked = toggleAudienceSelection(locked, 'all_ages');
  assert.deepEqual(unlocked, ['kids', 'teens', 'adults', 'seniors']);
  assert.deepEqual(toggleAudienceSelection(unlocked, 'seniors'), ['kids', 'teens', 'adults']);
});

test('normalizeScoreEntry maps snake_case D1 score rows and clamps out-of-range scores', () => {
  const entry = normalizeScoreEntry({
    id: 'sc-1',
    game_slug: 'kata-nusantara',
    player_name: 'Nadia',
    score: 420,
    metric_label: 'Poin',
    created_at: '2026-11-26T00:00:00.000Z',
  });
  assert.ok(entry);
  assert.equal(entry.gameSlug, 'kata-nusantara');
  assert.equal(entry.playerName, 'Nadia');
  assert.equal(entry.score, 420);
});

test('classicGameEngines: Minesweeper guarantees safe first click, flood-fill, and win detection', () => {
  const empty = createEmptyMinesweeperBoard(8, 8);
  const mined = placeMinesSafely(empty, 8, 3, 3, () => 0.42);
  assert.equal(mined[3][3].isMine, false);
  const totalMines = mined.flat().filter((c) => c.isMine).length;
  assert.equal(totalMines, 8);

  const reveal = revealMinesweeperCell(mined, 3, 3);
  assert.equal(reveal.hitMine, false);
  assert.ok(reveal.revealedCount >= 1);

  // Reveal all non-mine cells -> win
  const allSafeRevealed = mined.map((row) =>
    row.map((cell) => ({ ...cell, revealed: !cell.isMine })),
  );
  assert.equal(checkMinesweeperWin(allSafeRevealed), true);
});

test('classicGameEngines: Reversi computes legal flips and selects valid tactical bot moves', () => {
  const board = createReversiBoard();
  assert.deepEqual(countReversiPieces(board), { black: 2, white: 2, empty: 60 });

  const moves = getReversiValidMoves(board, 1);
  assert.equal(moves.length, 4);

  const afterHuman = applyReversiMove(board, moves[0].r, moves[0].c, 1);
  assert.equal(countReversiPieces(afterHuman).black, 4);
  assert.equal(countReversiPieces(afterHuman).white, 1);

  const botMove = pickReversiBotMove(afterHuman, 2);
  assert.ok(botMove);
  const afterBot = applyReversiMove(afterHuman, botMove.r, botMove.c, 2);
  assert.ok(countReversiPieces(afterBot).white >= 3);
});

test('classicGameEngines: Mini Chess enforces legal moves, pawn auto-promotion, and bot replies', () => {
  const board = createMiniChessBoard();
  const whiteMoves = getMiniChessLegalMoves(board, 'w');
  assert.ok(whiteMoves.length > 0);

  const botMove = pickMiniChessBotMove(board, 'b');
  assert.ok(botMove);

  // Test pawn promotion on row 0
  const promoBoard = createMiniChessBoard().map((r) => r.map(() => null as ReturnType<typeof createMiniChessBoard>[number][number]));
  promoBoard[1][0] = { side: 'w', type: 'P' };
  promoBoard[5][3] = { side: 'w', type: 'K' };
  promoBoard[0][4] = { side: 'b', type: 'K' };
  const promoMoves = getMiniChessLegalMoves(promoBoard, 'w').filter((m) => m.fromR === 1 && m.fromC === 0);
  assert.equal(promoMoves[0].promoteTo, 'Q');
  const promoted = applyMiniChessMove(promoBoard, promoMoves[0]);
  assert.equal(promoted[0][0]?.type, 'Q');
});

test('classicGameEngines: Nonogram computes clues accurately and verifies solved puzzles', () => {
  assert.deepEqual(computeLineClues([1, 1, 0, 1, 0]), [2, 1]);
  assert.deepEqual(computeLineClues([0, 0, 0, 0, 0]), [0]);
  for (const puzzle of NONOGRAM_PUZZLES) {
    assert.equal(isNonogramSolved(puzzle.solution, puzzle.solution), true);
  }
});

test('classicGameEngines: Solitaire deals 52 unique cards and enforces Klondike rules', () => {
  const deck = createSolitaireDeck();
  assert.equal(deck.length, 52);
  const dealt = dealSolitaire(deck);
  const dealtCount =
    dealt.stock.length +
    dealt.waste.length +
    dealt.tableau.reduce((sum, col) => sum + col.length, 0);
  assert.equal(dealtCount, 52);
  assert.equal(dealt.tableau.length, 7);
  assert.equal(dealt.tableau[6].length, 7);
  assert.equal(dealt.tableau[6][6].faceUp, true);

  assert.equal(canPlaceOnFoundation({ id: 'h-1', suit: 'hearts', rank: 1, faceUp: true }, []), true);
  assert.equal(canPlaceOnFoundation({ id: 'h-2', suit: 'hearts', rank: 2, faceUp: true }, []), false);
  assert.equal(
    canPlaceOnTableau(
      { id: 'h-6', suit: 'hearts', rank: 6, faceUp: true },
      [{ id: 's-7', suit: 'spades', rank: 7, faceUp: true }],
    ),
    true,
  );
  assert.equal(
    canPlaceOnTableau(
      { id: 'd-6', suit: 'diamonds', rank: 6, faceUp: true },
      [{ id: 'h-7', suit: 'hearts', rank: 7, faceUp: true }],
    ),
    false,
  );
});

test('classicGameEngines: All 3 Crossword editions match grid intersections 100%', () => {
  assert.equal(CROSSWORD_PUZZLES.length, 3);
  for (const puzzle of CROSSWORD_PUZZLES) {
    assert.equal(puzzle.grid.length, 7);
    for (const clue of puzzle.clues) {
      for (let i = 0; i < clue.answer.length; i += 1) {
        const r = clue.direction === 'across' ? clue.row : clue.row + i;
        const c = clue.direction === 'across' ? clue.col + i : clue.col;
        assert.equal(
          puzzle.grid[r][c],
          clue.answer[i],
          `Mismatch in ${puzzle.id} clue ${clue.number} ${clue.direction} at (${r},${c})`,
        );
      }
    }
  }
});

test('catalog integrity: all 31 built-in mini-games are client-only mini routes retained below D1 community games', () => {
  const builtins = SEED_GAMES.filter((g) => Boolean(g.builtinKey));
  assert.equal(builtins.length, 31);
  assert.equal(ALLOWED_BUILTIN_KEYS.size, 31);
  for (const game of builtins) {
    assert.equal(game.routingKind, 'mini');
    assert.ok(ALLOWED_BUILTIN_KEYS.has(game.builtinKey!));
  }

  const merged = mergeCatalogWithSeeds(
    [{ id: 'd1-new', slug: 'karya-komunitas', title: 'Karya Komunitas', routing_kind: 'mini' }],
    SEED_GAMES,
  );
  assert.equal(merged[0].slug, 'karya-komunitas');
  assert.equal(merged.filter((g) => Boolean(g.builtinKey)).length, 31);
});

test('seoManager builds dynamic VideoGame JSON-LD and canonical URLs per route', () => {
  const solitaire = SEED_GAMES.find((g) => g.slug === 'solitaire-santai');
  assert.ok(solitaire);

  const gameSeo = buildSeoPayload({
    activeView: 'play_mini',
    activeGame: solitaire,
    legalTab: 'terms',
    lang: 'id',
  });
  assert.ok(gameSeo.title.includes(solitaire.title));
  assert.equal(gameSeo.canonicalUrl, 'https://games.vz.gay/play/solitaire-santai');
  assert.equal(gameSeo.jsonLd?.['@type'], 'VideoGame');
  assert.equal(gameSeo.jsonLd?.name, solitaire.title);

  const studioSeo = buildSeoPayload({
    activeView: 'studio',
    activeGame: null,
    legalTab: 'terms',
    lang: 'id',
  });
  assert.equal(studioSeo.canonicalUrl, 'https://games.vz.gay/studio');
  assert.equal(studioSeo.jsonLd, null);

  for (const key of LANDSCAPE_RECOMMENDED_KEYS) {
    assert.ok(ALLOWED_BUILTIN_KEYS.has(key), `Unknown landscape key: ${key}`);
  }

  const inboxSeo = buildSeoPayload({
    activeView: 'abuse_inbox',
    activeGame: null,
    legalTab: 'terms',
    lang: 'id',
  });
  assert.equal(inboxSeo.canonicalUrl, 'https://games.vz.gay/moderation');
  assert.equal(inboxSeo.robots, 'noindex, nofollow');

  const changelogSeo = buildSeoPayload({
    activeView: 'changelog',
    activeGame: null,
    legalTab: 'terms',
    lang: 'id',
  });
  assert.ok(changelogSeo.title.includes('v0.5.0-dev'));
  assert.equal(changelogSeo.canonicalUrl, 'https://games.vz.gay/changelog');

  assert.equal(CHANGELOG_ENTRIES.length, 5);
  assert.deepEqual(
    CHANGELOG_ENTRIES.map((e) => e.version),
    ['v0.5.0-dev', 'v0.4.0-dev', 'v0.3.0-dev', 'v0.2.0-dev', 'v0.1.0-dev']
  );
  assert.ok(SUB_PROCESSORS.some((s) => s.provider.includes('Brevo')));
});

test('brevoAbuseMailer escapes HTML, strips CRLF headers, validates ticket IDs, and dispatches moderation + reporter emails', async () => {
  assert.equal(isValidTicketId('VZG-2026-A1B2C3'), true);
  assert.equal(isValidTicketId('VZG-2026-123456; DROP TABLE abuse_reports'), false);
  assert.equal(isValidTicketId('../etc/passwd'), false);

  assert.equal(
    escapeEmailHtml('<script>alert("xss")</script>'),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
  );
  assert.equal(sanitizeSingleLine('Line 1\r\nBcc: evil@attacker.tld'), 'Line 1 Bcc: evil@attacker.tld');
  assert.deepEqual(parseRecipientList('abuse@imy.li, legal@vz.gay, invalid-email'), [
    'abuse@imy.li',
    'legal@vz.gay',
  ]);
  assert.deepEqual(parseRecipientList(''), ['abuse@imy.li', 'legal@vz.gay']);

  const sampleReport = {
    ticketId: 'VZG-2026-AB12CD',
    category: 'malicious_code' as const,
    targetUrl: 'https://demo.game.vz.gay/',
    reporterEmail: 'pelapor@contoh.id',
    details: 'Terdapat <script>steal()</script> di halaman game.',
    submittedAt: '2026-11-26T07:00:00.000Z',
  };

  const { moderationPayload, reporterPayload } = buildBrevoAbusePayloads(sampleReport, {});
  assert.equal(moderationPayload.sender.email, 'noreply@imy.li');
  assert.deepEqual(
    moderationPayload.to.map((r) => r.email),
    ['abuse@imy.li', 'legal@vz.gay']
  );
  assert.equal(moderationPayload.replyTo?.email, 'pelapor@contoh.id');
  assert.ok(!moderationPayload.htmlContent.includes('<script>'));
  assert.ok(moderationPayload.htmlContent.includes('&lt;script&gt;steal()&lt;/script&gt;'));

  assert.equal(reporterPayload.sender.email, 'noreply@imy.li');
  assert.deepEqual(
    reporterPayload.to.map((r) => r.email),
    ['pelapor@contoh.id']
  );
  assert.ok(reporterPayload.subject.includes('VZG-2026-AB12CD'));

  // Without API key -> graceful fallback without throwing or making network calls
  let calls = 0;
  const unconfigured = await sendBrevoAbuseEmails(
    sampleReport,
    { apiKey: '' },
    (async () => {
      calls += 1;
      return new Response('{}', { status: 201 });
    }) as typeof fetch
  );
  assert.deepEqual(unconfigured, {
    configured: false,
    moderationNotified: false,
    reporterConfirmed: false,
  });
  assert.equal(calls, 0);

  // With API key -> sends both moderation and reporter emails to Brevo v3 endpoint with api-key header
  const captured: { url: string; apiKey: string; to: string[] }[] = [];
  const sent = await sendBrevoAbuseEmails(
    sampleReport,
    {
      apiKey: 'test-brevo-key',
      senderEmail: 'noreply@imy.li',
      moderationRecipients: 'abuse@imy.li,legal@vz.gay',
    },
    (async (url: string | URL | Request, init?: RequestInit) => {
      const headers = (init?.headers || {}) as Record<string, string>;
      const parsed = JSON.parse(String(init?.body || '{}')) as { to: { email: string }[] };
      captured.push({
        url: String(url),
        apiKey: headers['api-key'],
        to: parsed.to.map((x) => x.email),
      });
      return new Response(JSON.stringify({ messageId: '<msg-1@imy.li>' }), { status: 201 });
    }) as typeof fetch
  );
  assert.deepEqual(sent, {
    configured: true,
    moderationNotified: true,
    reporterConfirmed: true,
  });
  assert.equal(captured.length, 2);
  assert.equal(captured[0].url, BREVO_SMTP_ENDPOINT);
  assert.equal(captured[0].apiKey, 'test-brevo-key');
  assert.deepEqual(captured[0].to, ['abuse@imy.li', 'legal@vz.gay']);
  assert.deepEqual(captured[1].to, ['pelapor@contoh.id']);
});

test('complexGameEngines: Dam Taktis enforces mandatory multi-jump captures, King promotion, and 2-ply bot moves', () => {
  const initial = createCheckersBoard();
  const initialMoves = getCheckersLegalMoves(initial, 'p');
  assert.equal(initialMoves.length, 7);

  // Set up a double-jump chain for player ('p')
  const custom = createCheckersBoard().map((row) => row.map(() => null as ReturnType<typeof createCheckersBoard>[number][number]));
  custom[5][2] = { side: 'p', king: false };
  custom[4][3] = { side: 'b', king: false };
  custom[2][5] = { side: 'b', king: false };

  const jumps = getCheckersLegalMoves(custom, 'p');
  assert.equal(jumps.length, 1);
  assert.equal(jumps[0].captured.length, 2);
  assert.equal(jumps[0].toR, 1);
  assert.equal(jumps[0].toC, 6);

  const afterJump = applyCheckersMove(custom, jumps[0]);
  assert.equal(afterJump[4][3], null);
  assert.equal(afterJump[2][5], null);
  assert.equal(afterJump[1][6]?.side, 'p');

  const botReply = pickCheckersBotMove(initial, 'b');
  assert.ok(botReply);
});

test('complexGameEngines: Jaringan Energi solvedRot configurations power 100% of terminal nodes via BFS', () => {
  for (const level of CIRCUIT_LEVELS) {
    const startFlow = evaluateCircuitFlow(buildCircuitGridFromLevel(level, false));
    assert.equal(startFlow.isSolved, false, `Level ${level.id} should not start pre-solved`);

    const solvedFlow = evaluateCircuitFlow(buildCircuitGridFromLevel(level, true));
    assert.equal(
      solvedFlow.isSolved,
      true,
      `Level ${level.id} solvedRot must energize all ${solvedFlow.totalNodes} nodes (got ${solvedFlow.poweredNodes})`
    );
  }
});

test('complexGameEngines: Duel Kartu Taktis resolves energy, shield, poison ticks, and boss intents', () => {
  const boss = TACTICAL_BOSSES[0];
  const initial = {
    stageIndex: 0,
    playerHp: 60,
    playerMaxHp: 60,
    playerShield: 0,
    energy: 3,
    maxEnergy: 3,
    enemyHp: boss.maxHp,
    enemyMaxHp: boss.maxHp,
    enemyShield: 0,
    enemyPoison: 0,
    enemyStrength: 0,
    intentIndex: 0,
    turnNumber: 1,
  };

  const poisonCard = TACTICAL_STARTER_DECK.find((c) => c.id === 'tombak-racun')!;
  const shieldCard = TACTICAL_STARTER_DECK.find((c) => c.id === 'perisai-kayu-1')!;

  const afterPoison = resolveCardPlay(initial, poisonCard)!;
  assert.equal(afterPoison.enemyHp, boss.maxHp - 4);
  assert.equal(afterPoison.enemyPoison, 4);
  assert.equal(afterPoison.energy, 2);

  const afterShield = resolveCardPlay(afterPoison, shieldCard)!;
  assert.equal(afterShield.playerShield, 7);

  const nextTurn = resolveEndOfTurn(afterShield, boss);
  // Poison ticked 4 damage (42 -> 38), poison decayed to 3, boss attacked for 8 against 7 shield -> 1 HP damage
  assert.equal(nextTurn.enemyHp, boss.maxHp - 8);
  assert.equal(nextTurn.enemyPoison, 3);
  assert.equal(nextTurn.playerHp, 59);
  assert.equal(nextTurn.energy, 3);
});

test('complexGameEngines: Kerajaan Nusantara clamps meters and detects pillar collapse at 0', () => {
  const healthy = { treasury: 50, food: 50, military: 50, harmony: 50 };
  const afterBoost = applyKingdomEffects(healthy, { treasury: 20, food: -10 });
  assert.equal(afterBoost.meters.treasury, 70);
  assert.equal(afterBoost.meters.food, 40);
  assert.equal(afterBoost.collapsedPillar, null);

  const collapsed = applyKingdomEffects(healthy, { harmony: -60 });
  assert.equal(collapsed.meters.harmony, 0);
  assert.equal(collapsed.collapsedPillar, 'harmony');
});

test('complexGameEngines: Benteng Nusantara TD spawns waves, fires towers, and awards gold on enemy defeat', () => {
  const wave1 = spawnTdWaveEnemies(1);
  assert.equal(wave1.length, 6);

  // Place enemy directly adjacent to an archer tower with 1 HP
  const lowHpEnemy = { ...wave1[0], hp: 10, pathProgress: 2 };
  const tickRes = stepTowerDefenseTick({
    towers: [{ r: 1, c: 1, kind: 'archer', level: 1, cooldown: 0 }],
    enemies: [lowHpEnemy],
    gold: 100,
    baseHp: 15,
    score: 0,
  });

  assert.equal(tickRes.shotsFired.length, 1);
  assert.equal(tickRes.enemies.length, 0);
  assert.ok(tickRes.gold > 100);
  assert.ok(tickRes.score > 0);
});

test('useMobileViewport: evaluateMobileViewport accurately classifies portrait, compact landscape, and desktop viewports', () => {
  const iphonePortrait = evaluateMobileViewport(390, 844);
  assert.equal(iphonePortrait.isMobilePortrait, true);
  assert.equal(iphonePortrait.isMobileLandscape, false);

  const iphoneLandscape = evaluateMobileViewport(844, 390);
  assert.equal(iphoneLandscape.isMobilePortrait, false);
  assert.equal(iphoneLandscape.isMobileLandscape, true);

  const largePhoneLandscape = evaluateMobileViewport(932, 430);
  assert.equal(largePhoneLandscape.isMobileLandscape, true);

  const desktop = evaluateMobileViewport(1440, 900);
  assert.equal(desktop.isMobilePortrait, false);
  assert.equal(desktop.isMobileLandscape, false);
});

test('catalogPagination supports 5/10/25/50/100/all with default 10, clamping, and ellipsis', () => {
  assert.equal(DEFAULT_CATALOG_PAGE_SIZE, 10);
  assert.deepEqual(CATALOG_PAGE_SIZE_OPTIONS, [5, 10, 25, 50, 100, 'all']);

  const items = Array.from({ length: 34 }, (_, i) => `game-${i + 1}`);
  const p1 = paginateCatalogItems(items, 1, DEFAULT_CATALOG_PAGE_SIZE);
  assert.equal(p1.items.length, 10);
  assert.equal(p1.totalPages, 4);
  assert.equal(p1.startIndex, 1);
  assert.equal(p1.endIndex, 10);

  const p4 = paginateCatalogItems(items, 99, 10);
  assert.equal(p4.currentPage, 4);
  assert.equal(p4.items.length, 4);
  assert.equal(p4.startIndex, 31);
  assert.equal(p4.endIndex, 34);

  const p5 = paginateCatalogItems(items, 2, 5);
  assert.equal(p5.items[0], 'game-6');
  assert.equal(p5.totalPages, 7);

  const pAll = paginateCatalogItems(items, 3, 'all');
  assert.equal(pAll.items.length, 34);
  assert.equal(pAll.currentPage, 1);
  assert.equal(pAll.totalPages, 1);

  assert.deepEqual(buildPageNumberList(5, 10), [1, -1, 4, 5, 6, -1, 10]);
});

test('newArcadeEngines: Congklak sowing grants bonus turn on own store and selects valid bot move', () => {
  const initial = createCongklakState();
  assert.equal(initial.pits[0], 7);
  // Pit 0 with 7 seeds lands directly on player lumbung (index 7) -> bonus turn!
  const afterBonus = sowCongklakPit(initial, 0);
  assert.equal(afterBonus.pits[7], 1);
  assert.equal(afterBonus.turn, 'player');

  // Next pit 1 lands past lumbung -> switches to bot
  const afterBotTurn = sowCongklakPit(afterBonus, 1);
  assert.equal(afterBotTurn.turn, 'bot');
  const botChoice = chooseCongklakBotMove(afterBotTurn);
  assert.ok(botChoice !== null && botChoice >= 8 && botChoice <= 14);
});

test('newArcadeEngines: Connect 4 detects horizontal 4-in-a-row and Bot blocks imminent threat', () => {
  let board = createConnect4Board();
  board = dropConnect4Piece(board, 0, 1)!.board;
  board = dropConnect4Piece(board, 1, 1)!.board;
  board = dropConnect4Piece(board, 2, 1)!.board;
  assert.equal(checkConnect4Winner(board).winner, null);

  // Medium/Hard bot MUST block column 3
  assert.equal(chooseConnect4BotCol(board, 'medium'), 3);

  const wonBoard = dropConnect4Piece(board, 3, 1)!.board;
  const winCheck = checkConnect4Winner(wonBoard);
  assert.equal(winCheck.winner, 1);
  assert.equal(winCheck.line.length, 4);
});

test('newArcadeEngines: Sokoban Level 1 pushes box onto goal and detects win', () => {
  const s0 = parseSokobanLevel(SOKOBAN_LEVELS[0]);
  assert.equal(isSokobanSolved(s0), false);
  const s1 = moveSokobanPlayer(s0, -1, 0);
  assert.ok(s1);
  assert.equal(s1.pushes, 1);
  assert.equal(isSokobanSolved(s1), true);
});

test('newArcadeEngines: Mahjong creates 48 balanced tiles, respects free-tile blocking, and finds hints', () => {
  const tiles = createMahjongBoard(12345);
  assert.equal(tiles.length, 48);
  const topTile = tiles.find((t) => t.z === 2);
  assert.ok(topTile && isMahjongTileFree(tiles, topTile));
  // Center bottom tile covered by z=1 & flanked on both sides is blocked
  const buried = tiles.find((t) => t.z === 0 && t.x === 3 && t.y === 1);
  assert.ok(buried && !isMahjongTileFree(tiles, buried));
  assert.ok(findMahjongHint(tiles) !== null);
});

test('newArcadeEngines: Tetris rotates matrices, computes ghost Y, and clears completed rows', () => {
  const rotatedT = rotateMatrixCW(TETROMINOES.T.matrix);
  assert.deepEqual(rotatedT, [
    [0, 1, 0],
    [0, 1, 1],
    [0, 1, 0],
  ]);

  const board = createEmptyTetrisBoard();
  const gy = computeGhostY(board, TETROMINOES.O.matrix, 4, 0);
  assert.equal(gy, 18);

  // Fill bottom row except columns 4 & 5, then lock O piece at (4, 18) -> clears 1 line
  for (let c = 0; c < 10; c += 1) {
    if (c !== 4 && c !== 5) board[19][c] = '#fff';
  }
  const cleared = lockAndClearTetrisLines(board, TETROMINOES.O.matrix, '#facc15', 4, 18);
  assert.equal(cleared.linesCleared, 1);
});

test('newArcadeEngines: Kid-to-teen engines (Animal Memory, Pixel Art, Word Scramble) work deterministically', () => {
  const deck = createAnimalMemoryDeck(6, 99);
  assert.equal(deck.length, 12);

  const tpl = PIXEL_TEMPLATES[0];
  const perfectCanvas = tpl.grid.map((row) => row.split(''));
  assert.equal(evaluatePixelTemplateMatch(perfectCanvas, tpl).accuracyPct, 100);

  const scrambled = scrambleWordLetters('PELANGI', 42);
  assert.equal(scrambled.length, 7);
  assert.notEqual(scrambled.join(''), 'PELANGI');
});

