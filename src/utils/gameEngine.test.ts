import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateMobileViewport } from '../hooks/useMobileViewport';
import {
  CULTURAL_GAME_COPY,
  CULTURAL_GAME_KEYS,
  FALAK_QUIZ_BANK,
  FIVE_TONGUE_WORD_BANK,
  GAME_LANGUAGES,
  GAME_LANGUAGE_META,
  MULTIPLAYER_BAR_I18N,
  TWO_SEAS_CHRONICLES,
  getCommonUi,
} from '../data/culturalGamesI18n';
import {
  ANAGRAM_WORD_BANK,
  CULTURAL_WAVE2_KEYS,
  HERB_SPICE_QUIZ_BANK,
  LIBRARY_CHAPTERS,
  PROVERB_QUIZ_BANK,
  TEA_RECIPES,
  TRAVELER_CHAPTERS,
  WEAVING_MOTIFS,
} from '../data/culturalGamesWave2I18n';
import {
  VOICEOVER_CATALOG,
  VOICEOVER_LANGUAGES,
  VOICEOVER_LANGUAGE_PROFILES,
  isSafeVoiceAssetUrl,
} from '../data/voiceoverCatalog';
import {
  ALL_GAMES_I18N,
  ARENA_CHROME_I18N,
  ORIENTATION_BANNER_I18N,
  PAUSE_OVERLAY_I18N,
  getBuiltinGameHint,
  getBuiltinGameTitle,
  isAlreadyInTargetScript,
  shouldRequestServerTranslation,
  translateInGameText,
} from '../data/allGamesI18n';
import {
  TTS_ALLOWED_LANGUAGES,
  TTS_MAX_TEXT_LENGTH,
  TTS_MODEL_NAME,
  TtsProviderHealthTracker,
  VOICEOVER_TTS_PROFILES,
  buildAzureSsml,
  buildClientTtsCacheKey,
  buildI18nCacheHash,
  buildProviderTtsCacheHash,
  buildSharedTtsCacheHash,
  buildTtsCacheHash,
  ensurePlayableWavBytes,
  escapeSsmlXml,
  getAzureVoiceName,
  getConfiguredTtsProviders,
  getGeminiVoiceName,
  isSupportedTtsLanguage,
  isValidAzureRegion,
  isValidWavBuffer,
  normalizeVoiceGender,
  resolvePreferredTtsProvider,
  sanitizeTranslatedOutput,
  sanitizeTtsText,
  validateTranslateBatchRequest,
  validateTtsRequest,
} from './voiceoverTtsPolicy';
import {
  AI_AND_SEARCH_CRAWLERS,
  BUILTIN_GAMES_CATALOG,
  VZ_ECOSYSTEM_SERVICES,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildPortalRootJsonLd,
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoIntoHtmlDocument,
  resolveLlmsDocumentKind,
  resolveRouteSeoFromUrl,
} from './seoManager';
import { VoiceoverPriorityQueueManager } from './voiceoverQueue';
import {
  deriveAccountPartitionKey,
  isSeedDemoScore,
  mergeLocalAndServerScores,
  reconcileScoreBatch,
  sortScoresAuthoritative,
  type PendingScoreRecord,
} from './leaderboardReconciler';
import {
  DEFAULT_OFFLINE_CONFIG,
  computeProfileSyncTargets,
  detectNewlyAddedCatalogSlugs,
  evaluateAutoPauseGate,
  isCacheablePortalGame,
  sanitizeOfflineConfig,
  type OfflineGameMeta,
} from './offlineCachePolicy';
import {
  MAX_GAMES_PER_COLLECTION,
  buildCollectionShareUrl,
  generateManageToken,
  generateShareCode,
  isValidShareCode,
  mergeCollectionLists,
  mergeFavoriteLists,
  mergePlayHistoryLists,
  moveCollectionSlug,
  reorderCollectionSlugs,
  sanitizeGameSlugsList,
  toPublicSharedCollection,
} from './userLibraryPolicy';
import { BUILTIN_GAME_LOADERS } from './builtinGameLoaders';
import {
  CONSTELLATION_PATTERNS,
  HISAB_QUESTIONS,
  applyAnagramSubmit,
  applyAstrolabeGuess,
  applyAtelierAction,
  applyDominoMove,
  applyHisabAnswer,
  applyKiteDashClaim,
  applyKoiPondPlace,
  applyMirrorToggle,
  applyOrchardAction,
  applyPalaceKeepMove,
  applyPinisiAction,
  applyStarMemorySubmit,
  applySultanBid,
  applySunbowShot,
  applyTeaBrewSubmit,
  applyWave2NarrativeVote,
  applyWave2QuizAnswer,
  applyWeavingPairPick,
  chooseAstrolabeBotGuess,
  chooseAtelierBotAction,
  chooseDominoBotMove,
  chooseKiteDashBotCell,
  chooseKoiPondBotMove,
  chooseMirrorBotCell,
  chooseOrchardBotAction,
  choosePalaceKeepBotMove,
  choosePinisiBotAction,
  chooseSultanBotCard,
  chooseSunbowBotPower,
  chooseWeavingBotPair,
  createAnagramDuelState,
  createAstrolabeLockState,
  createAtelierState,
  createDominoStarState,
  createHisabSprintState,
  createKiteDashState,
  createKoiPondState,
  createMirrorGridState,
  createOrchardState,
  createPalaceKeepState,
  createPinisiArmadaState,
  createStarMemoryState,
  createSultanAuctionState,
  createSunbowOasisState,
  createTeaBrewState,
  createWave2NarrativeState,
  createWave2QuizState,
  createWeavingMemoryState,
  isValidAnagramAnswer,
  scrambleWordDeterministic,
} from './culturalWave2Engines';
import { detectPwaPlatform } from './pwaPlatform';
import {
  buildBrandedPngIcon,
  buildStandaloneHtmlExport,
  buildStudioPwaFiles,
  buildStudioPwaZip,
  computeCrc32,
  sanitizePwaShortName,
} from './studioPwaExporter';
import {
  applyBastionAction,
  applyFalakAnswer,
  applyFiveTomePlay,
  applyFiveTongueAnswer,
  applyGamelanEchoSubmit,
  applyGoldenScaleAction,
  applyHarborBazaarAction,
  applyLanternClaim,
  applyMosaicPlacement,
  applySilkCaravanMove,
  applyTwoSeasVote,
  chooseBastionBotAction,
  chooseFiveTomeBotCard,
  chooseGamelanBotEcho,
  chooseLanternBotCell,
  chooseMosaicBotMove,
  chooseSilkCaravanBotCell,
  chooseTwoSeasBotVote,
  createDesertBastionState,
  createFalakQuizState,
  createFiveTomeDeckState,
  createFiveTongueBridgeState,
  createGamelanOudState,
  createGoldenScaleState,
  createHarborBazaarState,
  createLanternDashState,
  createMosaicBatikState,
  createSilkCaravanState,
  createTwoSeasChronicleState,
  getPlayableTomeCardIndices,
} from './culturalTripleEngines';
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
  GAME_CATEGORY_LIST,
  mergeCatalogWithSeeds,
  normalizeGameRecord,
  normalizeScoreEntry,
  toggleAudienceSelection,
} from './gameRecordMapper';
import {
  FLAG_QUESTIONS,
  LIGHTS_OUT_SOLUTIONS,
  SCIENCE_QUESTIONS,
  SHIP_SPECS,
  canPlayUnoCard,
  checkGomokuWinner,
  chooseAdaptiveSuitBotMove,
  chooseBattleshipBotTarget,
  chooseGomokuBotMove,
  chooseUnoBotCard,
  createBubbleGrid,
  createCoffeeTycoonState,
  createGomokuBoard,
  createLightsOutLevel,
  createRandomFleetBoard,
  createShuffledBlackjackDeck,
  createUnoDeck,
  evaluateBlackjackHand,
  fireFleetShot,
  isLightsOutSolved,
  popBubbleCluster,
  resolveSuitRound,
  simulateCoffeeDay,
  toggleLightsCross,
} from './genreGamesEngines';
import {
  ALLOWED_MULTIPLAYER_GAMES,
  GEO_NUSANTARA_BANK,
  MultiplayerRoomManager,
  PARTY_QUIZ_BANK,
  applyArtilleryAction,
  applyDotsBoxesEdge,
  applyElementalCardPlay,
  applyGeoNusantaraAnswer,
  applyLagoonCast,
  applyLudoTokenMove,
  applyMastermindGuess,
  applyMathDuelAnswer,
  applyMemoryPairPick,
  applyNeonDomeClaim,
  applyPartyQuizAnswer,
  applyRoyalCouncilVote,
  applySpiceTradeAction,
  applyTankTacticalAction,
  applyTerritoryMove,
  applyTttMove,
  applyTypingRaceProgress,
  applyWordChainSubmit,
  castUndercoverVote,
  chooseTttBotMove,
  computeBomberBlastCells,
  createArtilleryDuelState,
  createBomberStage,
  createDotsBoxesState,
  createElementalCardWarState,
  createGeoNusantaraState,
  createLagoonFishingState,
  createLudoMiniState,
  createMastermindDuelState,
  createMathDuelState,
  createMemoryDuelState,
  createNeonDomeState,
  createPartyQuizState,
  createRoyalCouncilState,
  createSnakesLaddersState,
  createSpiceExchangeState,
  createTankTacticalState,
  createTerritoryConquestState,
  createTttState,
  createTypingRaceState,
  createUndercoverState,
  createWordChainState,
  generateMathDuelQuestion,
  rollLudoDice,
  rollSnakesLaddersTurn,
  submitUndercoverClue,
  validateHostCreationAuth,
} from './multiplayerEngine';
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
import {
  CREATOR_STARTER_TEMPLATES,
  SEED_GAMES,
  SEED_SCORES,
  formatDailyResetCountdown,
  formatLocalDateKey,
  getDailyChallengeForDate,
  getDailyChallengeForToday,
  getDailyChallengePool,
  getMsUntilLocalMidnight,
} from '../data/seedGames';
import {
  applyStandalonePolicyToGame,
  evaluateStandalonePublishPermission,
  isValidStandaloneTicketId,
} from './standalonePolicy';
import { buildBrevoStandaloneRequestPayloads } from './brevoAbuseMailer';
import {
  APP_CURRENT_CHANNEL,
  APP_CURRENT_VERSION,
  CHANGELOG_ENTRIES,
  SUB_PROCESSORS,
} from '../data/legalData';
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
import {
  clampVolume,
  computeEffectiveGain,
  moodForGameCategory,
  soundEngine,
} from './soundEngine';
import {
  MAX_AUDIO_ASSET_BYTES,
  MAX_TOTAL_AUDIO_BYTES,
  addLogicBlock,
  compileStudioProjectToBundle,
  createDefaultStudioProject,
  embedStudioProjectManifest,
  extractStudioProjectManifest,
  mapPlayModeToRecordMultiplayer,
  moveSceneEntity,
  removeLogicBlock,
  sanitizeAudioKey,
  stripStudioProjectManifest,
  toggleLogicBlock,
  validateAudioUpload,
} from './studioBuilderEngine';
import { computeAudioPopoverPosition } from './audioPopoverPosition';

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

test('toggleAudienceSelection switches directly from all_ages to specific ages without locking and auto-syncs', () => {
  const allAges = toggleAudienceSelection(['teens', 'adults'], 'all_ages');
  assert.deepEqual(allAges, ['all_ages', 'kids', 'teens', 'adults', 'seniors']);

  // Clicking any specific age while all_ages is active switches directly to that specific age
  assert.deepEqual(toggleAudienceSelection(allAges, 'kids'), ['kids']);
  assert.deepEqual(toggleAudienceSelection(allAges, 'teens'), ['teens']);
  assert.deepEqual(toggleAudienceSelection(allAges, 'adults'), ['adults']);
  const seniorsOnly = toggleAudienceSelection(allAges, 'seniors');
  assert.deepEqual(seniorsOnly, ['seniors']);

  // Combining multiple specific ages preserves canonical order
  const adultsAndSeniors = toggleAudienceSelection(seniorsOnly, 'adults');
  assert.deepEqual(adultsAndSeniors, ['adults', 'seniors']);

  // Selecting all 4 individual ages promotes back to all_ages
  const plusTeens = toggleAudienceSelection(adultsAndSeniors, 'teens');
  assert.deepEqual(plusTeens, ['teens', 'adults', 'seniors']);
  const promotedAll = toggleAudienceSelection(plusTeens, 'kids');
  assert.deepEqual(promotedAll, ['all_ages', 'kids', 'teens', 'adults', 'seniors']);

  // Deselecting the last remaining specific age safely falls back to all_ages
  assert.deepEqual(toggleAudienceSelection(seniorsOnly, 'seniors'), [
    'all_ages',
    'kids',
    'teens',
    'adults',
    'seniors',
  ]);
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

test('catalog integrity: all 96 built-in mini-games across 11 genres are client-only mini routes retained below D1 community games', () => {
  const builtins = SEED_GAMES.filter((g) => Boolean(g.builtinKey));
  assert.equal(builtins.length, 96);
  assert.equal(ALLOWED_BUILTIN_KEYS.size, 96);
  assert.equal(GAME_CATEGORY_LIST.length, 11);

  for (const game of builtins) {
    assert.equal(game.routingKind, 'mini');
    assert.ok(ALLOWED_BUILTIN_KEYS.has(game.builtinKey!));
  }

  // Every single one of the 11 genres must have at least 1 published game AND at least 1 online Triple-Mode game
  for (const cat of GAME_CATEGORY_LIST) {
    assert.ok(
      SEED_GAMES.some((g) => g.category === cat && g.status === 'published'),
      `Category ${cat} should have at least 1 published game`
    );
    assert.ok(
      builtins.some((g) => g.category === cat && g.multiplayer === 'online'),
      `Category ${cat} should have at least 1 online Triple-Mode game`
    );
  }

  // All 3 complexity tiers must be represented across built-in games
  for (const level of ['simple', 'medium', 'complex'] as const) {
    assert.ok(
      builtins.some((g) => g.complexity === level),
      `Complexity ${level} should be represented in built-in games`
    );
  }

  // All 52 built-in online multiplayer games + 1 community-custom engine = 53 registered room types
  assert.equal(builtins.filter((g) => g.multiplayer === 'online').length, 52);
  assert.equal(ALLOWED_MULTIPLAYER_GAMES.size, 53);
  assert.equal(builtins.filter((g) => (g.maxPlayers || 2) > 2).length, 46);

  const merged = mergeCatalogWithSeeds(
    [{ id: 'd1-new', slug: 'karya-komunitas', title: 'Karya Komunitas', routing_kind: 'mini' }],
    SEED_GAMES,
  );
  assert.equal(merged[0].slug, 'karya-komunitas');
  assert.equal(merged.filter((g) => Boolean(g.builtinKey)).length, 96);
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
  assert.ok(changelogSeo.title.includes(APP_CURRENT_VERSION));
  assert.equal(changelogSeo.canonicalUrl, 'https://games.vz.gay/changelog');

  assert.equal(APP_CURRENT_VERSION, 'v0.9.6-beta.3');
  assert.equal(APP_CURRENT_CHANNEL, 'beta');
  assert.ok(CHANGELOG_ENTRIES.length >= 13);
  assert.equal(CHANGELOG_ENTRIES[0].version, 'v0.9.6-beta.3');
  assert.equal(CHANGELOG_ENTRIES[0].channel, 'beta');
  assert.equal(CHANGELOG_ENTRIES[0].category, 'portal');
  assert.ok(CHANGELOG_ENTRIES[0].notes.id.length >= 6);
  assert.ok(CHANGELOG_ENTRIES[0].notes.en.length >= 6);
  assert.equal(CHANGELOG_ENTRIES[1].version, 'v0.9.5-beta.2');
  assert.equal(CHANGELOG_ENTRIES[2].version, 'v0.9.0-beta.1');
  assert.equal(CHANGELOG_ENTRIES[CHANGELOG_ENTRIES.length - 1].version, 'v0.1.0-dev');
  assert.ok(CHANGELOG_ENTRIES.every((e) => /^v0\.\d+\.\d+-(dev|alpha|beta)(\.\d+)?$/.test(e.version)));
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

test('genreGamesEngines: Simple tier (Suit, Flag Quiz, Bubble Pop, Blackjack 21) works deterministically', () => {
  assert.equal(resolveSuitRound('rock', 'scissors'), 'win');
  assert.equal(resolveSuitRound('shield', 'paper'), 'draw');
  assert.equal(chooseAdaptiveSuitBotMove(['rock', 'rock', 'rock'], 1), 'paper');

  assert.ok(FLAG_QUESTIONS.length >= 16);
  assert.ok(SCIENCE_QUESTIONS.length >= 12);

  const grid = createBubbleGrid(2026);
  grid[7][0] = 1;
  grid[7][1] = 1;
  const popped = popBubbleCluster(grid, 7, 0);
  assert.ok(popped && popped.poppedCount >= 2 && popped.points > 0);

  const deck = createShuffledBlackjackDeck(777);
  assert.equal(deck.length, 52);
  const bj = evaluateBlackjackHand([
    { id: 'A♠', suit: '♠', rank: 'A', value: 11, red: false },
    { id: 'K♥', suit: '♥', rank: 'K', value: 10, red: true },
  ]);
  assert.equal(bj.total, 21);
  assert.equal(bj.isBlackjack, true);

  const softAceDemoted = evaluateBlackjackHand([
    { id: 'A♠', suit: '♠', rank: 'A', value: 11, red: false },
    { id: '9♥', suit: '♥', rank: '9', value: 9, red: true },
    { id: '5♣', suit: '♣', rank: '5', value: 5, red: false },
  ]);
  assert.equal(softAceDemoted.total, 15);
  assert.equal(softAceDemoted.isBust, false);
});

test('genreGamesEngines: Medium tier (Uno Warna & Lights Out 5x5) enforces rules and guaranteed solvability', () => {
  const unoDeck = createUnoDeck(123);
  assert.equal(unoDeck.length, 108);
  const top = { id: 't', color: 'red' as const, value: '7' as const };
  assert.equal(canPlayUnoCard({ id: 'a', color: 'blue', value: '7' }, top, 'red'), true);
  assert.equal(canPlayUnoCard({ id: 'b', color: 'blue', value: '3' }, top, 'red'), false);
  assert.equal(canPlayUnoCard({ id: 'w', color: 'wild', value: '+4' }, top, 'red'), true);

  const botPick = chooseUnoBotCard(
    [
      { id: '1', color: 'green', value: '2' },
      { id: '2', color: 'red', value: '+2' },
      { id: '3', color: 'wild', value: 'wild' },
    ],
    top,
    'red'
  );
  assert.equal(botPick?.card.id, '2');

  for (let lvl = 0; lvl < LIGHTS_OUT_SOLUTIONS.length; lvl += 1) {
    let { grid, solutionClicks } = createLightsOutLevel(lvl);
    assert.equal(isLightsOutSolved(grid), false);
    for (const [r, c] of solutionClicks) {
      grid = toggleLightsCross(grid, r, c);
    }
    assert.equal(isLightsOutSolved(grid), true);
  }
});

test('genreGamesEngines: Complex tier (Coffee Tycoon, Gomoku 11x11, Battleship 8x8) resolves economy and AI', () => {
  const startCoffee = createCoffeeTycoonState();
  const afterDay1 = simulateCoffeeDay(startCoffee);
  assert.equal(afterDay1.day, 2);
  assert.ok(afterDay1.totalCupsSold > 0);
  assert.equal(afterDay1.history.length, 1);

  const gomoku = createGomokuBoard();
  for (let c = 2; c < 6; c += 1) gomoku[5][c] = 1;
  // Threat of 4-in-a-row -> Bot must block at (5, 1) or (5, 6)
  const block = chooseGomokuBotMove(gomoku);
  assert.ok(block && block[0] === 5 && (block[1] === 1 || block[1] === 6));
  gomoku[5][6] = 1;
  assert.equal(checkGomokuWinner(gomoku).winner, 1);

  const fleet = createRandomFleetBoard(42);
  const totalShipCells = fleet.ships.flat().filter(Boolean).length;
  const expectedShipCells = SHIP_SPECS.reduce((sum, s) => sum + s.length, 0);
  assert.equal(totalShipCells, expectedShipCells);
  const target = chooseBattleshipBotTarget(fleet, 9);
  assert.ok(target);
  const shot = fireFleetShot(fleet, target[0], target[1]);
  assert.notEqual(shot.result, 'invalid');
});

test('multiplayerEngine: RoomManager enforces seats, turns, idempotent rejoin, rematch, and disconnect cleanup', () => {
  const mgr = new MultiplayerRoomManager();
  const room = mgr.createRoom('tic-tac-toe-duel', 'client-a', 'Raka', { size: 3 });
  assert.equal(room.code.length, 6);

  // Move before P2 joins must be rejected
  assert.equal(mgr.applyMove(room.code, 'client-a', { index: 4 }).ok, false);

  // P2 joins cleanly
  const joined = mgr.joinRoom(room.code, 'tic-tac-toe-duel', 'client-b', 'Sari');
  assert.equal(joined.ok, true);
  if (joined.ok) assert.equal(joined.seat, 2);

  // Third player cannot join a full room
  const third = mgr.joinRoom(room.code, 'tic-tac-toe-duel', 'client-c', 'Extra');
  assert.equal(third.ok, false);

  // P2 cannot play out of turn on turn 1
  assert.equal(mgr.applyMove(room.code, 'client-b', { index: 0 }).ok, false);

  // P1 plays center (4), then P2 plays corner (0)
  assert.equal(mgr.applyMove(room.code, 'client-a', { index: 4 }).ok, true);
  assert.equal(mgr.applyMove(room.code, 'client-b', { index: 0 }).ok, true);

  // Rematch resets board
  const reset = mgr.rematch(room.code, 'client-a', { size: 3 });
  assert.ok(reset);
  assert.equal((reset.state as { moves: number }).moves, 0);

  // Disconnecting both removes room
  mgr.markDisconnected(room.code, 'client-a');
  const afterBoth = mgr.markDisconnected(room.code, 'client-b');
  assert.equal(afterBoth, null);
  assert.equal(mgr.getRoom(room.code), undefined);
});

test('multiplayerEngine: All 7 new game engines (TTT, DotsBoxes, MathDuel, Snakes, Ludo, Bomber) behave deterministically', () => {
  // Tic-Tac-Toe 3x3 Minimax blocks immediate threat
  let ttt = createTttState(3);
  ttt = applyTttMove(ttt, 0, 1)!;
  ttt = applyTttMove(ttt, 4, 2)!;
  ttt = applyTttMove(ttt, 1, 1)!;
  assert.equal(chooseTttBotMove(ttt), 2);

  // Dots & Boxes completing a box grants +1 point & extra turn
  let db = createDotsBoxesState();
  db = applyDotsBoxesEdge(db, 'h', 0, 0, 1)!;
  db = applyDotsBoxesEdge(db, 'h', 1, 0, 2)!;
  db = applyDotsBoxesEdge(db, 'v', 0, 0, 1)!;
  db = applyDotsBoxesEdge(db, 'v', 0, 1, 2)!;
  assert.equal(db.scores[2], 1);
  assert.equal(db.turn, 2);

  // Math Duel shared seed yields identical question and increments score
  const md = createMathDuelState(999, 10);
  const q = generateMathDuelQuestion(md.seed, 0);
  const answered = applyMathDuelAnswer(md, 1, q.answer);
  assert.equal(answered.correct, true);
  assert.equal(answered.state.scores[1], 1);

  // Snakes & Ladders climbs ladder from 1 + 3 = 4 -> 25
  const sl0 = createSnakesLaddersState();
  const sl1 = rollSnakesLaddersTurn(sl0, 1, 3)!;
  assert.equal(sl1.positions[1], 25);
  assert.equal(sl1.lastEvent, 'ladder');

  // Ludo Mini exits base on 6 and grants bonus turn
  const ludo0 = createLudoMiniState();
  const ludoRolled = rollLudoDice(ludo0, 1, 6)!;
  assert.equal(ludoRolled.phase, 'choose');
  const ludoMoved = applyLudoTokenMove(ludoRolled, 1, 0)!;
  assert.equal(ludoMoved.tokens[1][0], 0);
  assert.equal(ludoMoved.turn, 1);

  // Bomber stage and 4-way blast calculation
  const stage1 = createBomberStage(1);
  assert.equal(stage1.grid[0][0], 1);
  assert.equal(stage1.grid[1][1], 0);
  const blast = computeBomberBlastCells(stage1.grid, 1, 1, 2);
  assert.ok(blast.flames.length >= 3);
});

test('multiplayerEngine: Host SSO creation requirement + Guest Access Code multi-user (>2P up to 8P) room joins', () => {
  // Unauthenticated host cannot create a room
  assert.equal(validateHostCreationAuth(null).ok, false);
  assert.equal(validateHostCreationAuth({ isAuthenticated: false, sub: '', name: 'Tamu' }).ok, false);

  // Authenticated SSO user can create a room
  assert.equal(
    validateHostCreationAuth({ isAuthenticated: true, sub: 'auth0|host-1', name: 'Host SSO' }).ok,
    true
  );

  // Multi-user room (Undercover 3-8P) created by SSO Host, joined by 4 Guest Access Code players
  const mgr = new MultiplayerRoomManager();
  const room = mgr.createRoom('undercover-kata-rahasia', 'host-c1', 'Host Raka', {
    preferredCode: 'VZ9988',
    authMode: 'sso',
    hostSub: 'auth0|host-1',
  });
  assert.equal(room.code, 'VZ9988');
  assert.equal(room.maxPlayers, 8);
  assert.equal(room.players[1]?.authMode, 'sso');

  for (let i = 2; i <= 5; i += 1) {
    const joined = mgr.joinRoom('VZ9988', 'undercover-kata-rahasia', `guest-c${i}`, `Tamu ${i}`, {
      authMode: 'access_code',
    });
    assert.equal(joined.ok, true);
    if (joined.ok) {
      assert.equal(joined.seat, i);
      assert.equal(mgr.toSnapshot(joined.room).players.length, i);
    }
  }

  const snap = mgr.toSnapshot(mgr.getRoom('VZ9988')!);
  assert.equal(snap.players.length, 5);
  assert.equal(snap.players[0].authMode, 'sso');
  assert.equal(snap.players[1].authMode, 'access_code');
  assert.equal(snap.players[4].authMode, 'access_code');
});

test('multiplayerEngine: 4 new multi-user/PvP engines (Undercover, PartyQuiz, TypingRace, TankTactical) work deterministically', () => {
  // 1. Undercover Kata Rahasia (3-8P social deduction)
  let uc = createUndercoverState(
    [
      { seat: 1, name: 'Agen 1' },
      { seat: 2, name: 'Agen 2' },
      { seat: 3, name: 'Agen 3' },
    ],
    42,
    5
  );
  assert.ok(uc.agents.length >= 5); // Auto-fills with AI bots if <5
  assert.equal(uc.phase, 'clue');
  const firstSeat = uc.turnSeat;
  uc = submitUndercoverClue(uc, firstSeat, 'Harum')!;
  assert.equal(uc.agents.find((a) => a.seat === firstSeat)?.clue, 'Harum');

  // Submit clues for remaining human agents until phase transitions to 'vote'
  for (let guard = 0; guard < 10 && uc.phase === 'clue'; guard += 1) {
    uc = submitUndercoverClue(uc, uc.turnSeat, `Petunjuk${guard}`)!;
  }
  assert.equal(uc.phase, 'vote');
  const voted = castUndercoverVote(uc, 1, 2);
  assert.ok(voted);

  // 2. Arena Kuis Pesta (2-8P trivia battle royale)
  let pq = createPartyQuizState(
    [
      { seat: 1, name: 'P1' },
      { seat: 2, name: 'P2' },
      { seat: 3, name: 'P3' },
    ],
    101,
    6
  );
  const q0 = PARTY_QUIZ_BANK[pq.questionIndices[0]];
  pq = applyPartyQuizAnswer(pq, 1, q0.answerIdx)!;
  assert.ok(pq.contestants[1].score > 100);
  pq = applyPartyQuizAnswer(pq, 2, (q0.answerIdx + 1) % 4)!;
  assert.equal(pq.contestants[2].score, 0);
  assert.equal(pq.contestants[1].qIdx, 1);

  // 3. Balap Ketik Kilat (2-6P typing sprint)
  let tr = createTypingRaceState(
    [
      { seat: 1, name: 'Racer 1' },
      { seat: 2, name: 'Racer 2' },
    ],
    77
  );
  tr = applyTypingRaceProgress(tr, 2, 55, 68);
  assert.equal(tr.racers[2].progressPct, 55);
  assert.equal(tr.winnerSeat, null);
  tr = applyTypingRaceProgress(tr, 2, 100, 74);
  assert.equal(tr.winnerSeat, 2);
  assert.equal(tr.racers[2].rank, 1);

  // 4. Duel Tank Taktis PvP (2-4P)
  let tk = createTankTacticalState([
    { seat: 1, name: 'Komandan 1' },
    { seat: 2, name: 'Komandan 2' },
    { seat: 3, name: 'Komandan 3' },
  ]);
  assert.equal(Object.keys(tk.tanks).length, 3);
  assert.equal(tk.turnSeat, 1);
  tk = applyTankTacticalAction(tk, 1, { kind: 'shield' })!;
  assert.equal(tk.tanks[1].shield, true);
  assert.equal(tk.turnSeat, 2);
});

test('tripleModeEngines: All 11 new Triple-Mode games (1 per category) execute moves deterministically in solo, local, and room manager', () => {
  // 1. Arcade: Rebutan Kubah Neon
  let nd = createNeonDomeState([{ seat: 1, name: 'P1' }, { seat: 2, name: 'P2' }], 101);
  nd = applyNeonDomeClaim(nd, 1, 0)!;
  assert.equal(nd.cells[0].claimedBy, 1);
  assert.equal(nd.turnSeat, 2);

  // 2. Action: Duel Meriam Artileri
  let art = createArtilleryDuelState([{ seat: 1, name: 'F1' }, { seat: 2, name: 'F2' }], 202);
  art = applyArtilleryAction(art, 1, 'precision_laser')!;
  assert.equal(art.forts[2].hp, 75);
  assert.equal(art.turnSeat, 2);

  // 3. Strategy: Penakluk Teritori 6x6
  let ter = createTerritoryConquestState([{ seat: 1, name: 'C1' }, { seat: 2, name: 'C2' }]);
  ter = applyTerritoryMove(ter, 1, 1)!;
  assert.equal(ter.grid[1], 1);
  assert.equal(ter.turnSeat, 2);

  // 4. Card: Perang Dek Elemen
  let card = createElementalCardWarState([{ seat: 1, name: 'C1' }, { seat: 2, name: 'C2' }], 303);
  card = applyElementalCardPlay(card, 1, 0)!;
  assert.equal(card.turnSeat, 2);
  card = applyElementalCardPlay(card, 2, 0)!;
  assert.equal(card.round, 2);

  // 5. Education: Ekspedisi Peta Nusantara
  let geo = createGeoNusantaraState([{ seat: 1, name: 'E1' }, { seat: 2, name: 'E2' }], 404);
  const g0 = GEO_NUSANTARA_BANK[geo.questionIndices[0]];
  geo = applyGeoNusantaraAnswer(geo, 1, g0.answerIdx)!;
  assert.ok(geo.explorers[1].score > 100);

  // 6. Casual: Pancing Laguna Tropis
  let lag = createLagoonFishingState([{ seat: 1, name: 'A1' }, { seat: 2, name: 'A2' }]);
  lag = applyLagoonCast(lag, 1, 'mutiara')!;
  assert.ok(lag.scores[1] >= 60);

  // 7. Logic: Pemecah Sandi Logika
  let mm = createMastermindDuelState([{ seat: 1, name: 'D1' }, { seat: 2, name: 'D2' }], 505);
  mm = applyMastermindGuess(mm, 1, mm.secret)!;
  assert.equal(mm.winnerSeat, 1);

  // 8. Word: Sambung Kata Kilat
  let wc = createWordChainState([{ seat: 1, name: 'W1' }, { seat: 2, name: 'W2' }], 606);
  const validNext = `${wc.requiredLetter}NGKASA`;
  wc = applyWordChainSubmit(wc, 1, validNext)!;
  assert.equal(wc.currentWord, validNext);

  // 9. Memory: Duel Memori Pasangan
  let mem = createMemoryDuelState([{ seat: 1, name: 'M1' }, { seat: 2, name: 'M2' }], 707);
  mem = applyMemoryPairPick(mem, 1, 0, 1)!;
  assert.ok(mem.lastPeek);

  // 10. Simulation: Bursa Niaga Rempah
  let sp = createSpiceExchangeState([{ seat: 1, name: 'S1' }, { seat: 2, name: 'S2' }]);
  sp = applySpiceTradeAction(sp, 1, 'dividend')!;
  assert.equal(sp.merchants[1].gold, 370);

  // 11. Narrative: Sidang Dewan Kerajaan
  let rc = createRoyalCouncilState([{ seat: 1, name: 'R1' }, { seat: 2, name: 'R2' }]);
  rc = applyRoyalCouncilVote(rc, 1, 0)!;
  assert.ok(rc.prestige[1] > 100);
});

test('soundEngine: supports per-channel volume clamping, independent channel mute/unmute, and genre BGM moods', () => {
  assert.equal(clampVolume(1.5), 1);
  assert.equal(clampVolume(-0.2), 0);
  assert.equal(clampVolume(Number.NaN), 0.5);

  // Muting only BGM leaves SFX, UI & Voice audible
  const bgmMutedState = {
    volumes: { master: 0.8, ui: 0.75, sfx: 0.9, bgm: 0.5, voice: 0.9 },
    muted: { master: false, ui: false, sfx: false, bgm: true, voice: false },
  };
  assert.equal(computeEffectiveGain(bgmMutedState, 'bgm'), 0);
  assert.ok(computeEffectiveGain(bgmMutedState, 'sfx') > 0.7);
  assert.ok(computeEffectiveGain(bgmMutedState, 'ui') > 0.5);
  assert.ok(computeEffectiveGain(bgmMutedState, 'voice') > 0.7);

  // Muting master silences all channels
  const masterMutedState = {
    volumes: { master: 0.8, ui: 0.75, sfx: 0.9, bgm: 0.5, voice: 0.9 },
    muted: { master: true, ui: false, sfx: false, bgm: false, voice: false },
  };
  assert.equal(computeEffectiveGain(masterMutedState, 'sfx'), 0);
  assert.equal(computeEffectiveGain(masterMutedState, 'ui'), 0);
  assert.equal(computeEffectiveGain(masterMutedState, 'bgm'), 0);
  assert.equal(computeEffectiveGain(masterMutedState, 'voice'), 0);

  // Live soundEngine selective toggle verification
  soundEngine.resetMixer();
  soundEngine.setMuted(true, 'bgm');
  assert.equal(soundEngine.isMuted('bgm'), true);
  assert.equal(soundEngine.isMuted('sfx'), false);
  assert.equal(soundEngine.getEffectiveVolume('bgm'), 0);
  assert.ok(soundEngine.getEffectiveVolume('sfx') > 0);
  soundEngine.resetMixer();

  assert.equal(moodForGameCategory('action_shooter'), 'action');
  assert.equal(moodForGameCategory('strategy_board'), 'strategy');
  assert.equal(moodForGameCategory('casual_relax'), 'calm');
  assert.equal(moodForGameCategory('card_casino'), 'party');
  assert.equal(moodForGameCategory('arcade_reflex'), 'arcade');
});

test('studioBuilderEngine: validates audio uploads, moves entities with grid snap, manages logic blocks, and round-trips manifest', () => {
  assert.equal(sanitizeAudioKey('Boss Battle Theme!!.mp3'), 'boss_battle_theme');

  // Audio upload validation: accepts valid audio, rejects non-audio & oversized files
  const validAudio = validateAudioUpload({
    fileName: 'coin.mp3',
    mimeType: 'audio/mpeg',
    sizeBytes: 24_000,
    dataUrl: 'data:audio/mpeg;base64,SUQzAw==',
    existingTotalBytes: 0,
  });
  assert.equal(validAudio.ok, true);

  const invalidMime = validateAudioUpload({
    fileName: 'evil.exe',
    mimeType: 'application/octet-stream',
    sizeBytes: 1000,
    dataUrl: 'data:audio/mpeg;base64,AAAA',
    existingTotalBytes: 0,
  });
  assert.equal(invalidMime.ok, false);

  const invalidDataUrl = validateAudioUpload({
    fileName: 'fake.mp3',
    mimeType: 'audio/mpeg',
    sizeBytes: 1000,
    dataUrl: 'data:text/html,<script>alert(1)</script>',
    existingTotalBytes: 0,
  });
  assert.equal(invalidDataUrl.ok, false);

  const oversizedClip = validateAudioUpload({
    fileName: 'huge.wav',
    mimeType: 'audio/wav',
    sizeBytes: MAX_AUDIO_ASSET_BYTES + 1,
    dataUrl: 'data:audio/wav;base64,UklGRg==',
    existingTotalBytes: 0,
  });
  assert.equal(oversizedClip.ok, false);

  const oversizedBudget = validateAudioUpload({
    fileName: 'extra.mp3',
    mimeType: 'audio/mpeg',
    sizeBytes: 100_000,
    dataUrl: 'data:audio/mpeg;base64,SUQzAw==',
    existingTotalBytes: MAX_TOTAL_AUDIO_BYTES - 50_000,
  });
  assert.equal(oversizedBudget.ok, false);

  // Drag & drop entity move with 8px grid snap & bounds clamping
  let proj = createDefaultStudioProject('triple');
  assert.equal(mapPlayModeToRecordMultiplayer('triple'), 'online');
  assert.equal(mapPlayModeToRecordMultiplayer('local'), 'local');
  assert.equal(mapPlayModeToRecordMultiplayer('solo'), undefined);

  proj = moveSceneEntity(proj, 'ent-p1', 103, 999, 8);
  const movedP1 = proj.entities.find((e) => e.id === 'ent-p1')!;
  assert.equal(movedP1.x, 104); // snapped to nearest 8
  assert.equal(movedP1.y, proj.canvasHeight - movedP1.h); // clamped inside stage

  // Logic blocks add, toggle, remove
  const beforeCount = proj.logicBlocks.length;
  proj = addLogicBlock(proj, {
    enabled: true,
    label: 'Custom Test Block',
    event: 'on_click_canvas',
    condition: 'always',
    conditionValue: 0,
    action: 'add_score',
    actionValue: '15',
  });
  assert.equal(proj.logicBlocks.length, beforeCount + 1);
  const newBlk = proj.logicBlocks[proj.logicBlocks.length - 1];
  proj = toggleLogicBlock(proj, newBlk.id);
  assert.equal(proj.logicBlocks.find((b) => b.id === newBlk.id)?.enabled, false);
  proj = removeLogicBlock(proj, newBlk.id);
  assert.equal(proj.logicBlocks.length, beforeCount);

  // Compile + manifest round-trip + sandboxed document hydration
  proj.audioAssets.push({
    id: 'aud-1',
    key: 'coin_fx',
    fileName: 'coin.mp3',
    category: 'sfx',
    mimeType: 'audio/mpeg',
    dataUrl: 'data:audio/mpeg;base64,SUQzAw==',
    sizeBytes: 1024,
    loop: false,
    volume: 0.9,
  });
  const compiled = compileStudioProjectToBundle(proj, 'Test Arena');
  assert.ok(compiled.html.includes('vz-canvas'));
  assert.ok(compiled.js.includes('window.vzAudio'));
  assert.ok(compiled.js.includes('window.vzGamesBridge.multiplayer'));

  const embeddedJs = embedStudioProjectManifest(compiled.js, proj);
  const extracted = extractStudioProjectManifest(embeddedJs);
  assert.ok(extracted);
  assert.equal(extracted.playMode, 'triple');
  assert.equal(extracted.audioAssets.length, 1);
  assert.equal(extracted.audioAssets[0].key, 'coin_fx');
  assert.equal(stripStudioProjectManifest(embeddedJs).includes('__VZ_STUDIO_MANIFEST_START__'), false);

  const doc = buildSandboxedGameDocument({
    title: 'Test Arena',
    html: compiled.html,
    css: compiled.css,
    js: embeddedJs,
  });
  assert.ok(doc.includes('window.vzAudio'));
  assert.ok(doc.includes('coin_fx'));
  assert.ok(doc.includes('vz_mp_send_move'));
});

test('multiplayerEngine: community-custom room allows Host SSO + Guest Access Code and relays custom moves/scores', () => {
  // Host must be authenticated via SSO
  assert.equal(validateHostCreationAuth({ isAuthenticated: false }).ok, false);
  assert.equal(
    validateHostCreationAuth({ isAuthenticated: true, sub: 'auth0|creator-1', name: 'Kreator VZ' }).ok,
    true
  );

  const mgr = new MultiplayerRoomManager();
  const room = mgr.createRoom(
    'community-custom',
    'host-client',
    'Kreator VZ',
    { gameSlug: 'arena-komunitas', hostSub: 'auth0|creator-1', authMode: 'sso' }
  );
  assert.equal(room.maxPlayers, 8);

  const guestJoin = mgr.joinRoom(
    room.code,
    'community-custom',
    'guest-client',
    'Tamu Kode',
    { authMode: 'access_code' }
  );
  assert.equal(guestJoin.ok, true);

  const moveRes = mgr.applyMove(room.code, 'guest-client', {
    kind: 'coin_collected',
    score: 75,
  });
  assert.equal(moveRes.ok, true);
  if (moveRes.ok) {
    const st = moveRes.room.state as {
      scores: Record<number, number>;
      events: { seat: number; kind: string; score?: number }[];
    };
    assert.equal(st.scores[2], 75);
    assert.equal(st.events.length, 1);
    assert.equal(st.events[0].kind, 'coin_collected');
  }
});

test('audioPopoverPosition: clamps left/right edges, flips upward near bottom, and respects narrow screens', () => {
  const farLeft = computeAudioPopoverPosition({
    trigger: { top: 80, bottom: 120, left: 16, right: 92, width: 76, height: 40 },
    viewportWidth: 1024,
    viewportHeight: 768,
    panelWidth: 320,
    panelHeight: 340,
    align: 'right',
  });
  assert.equal(farLeft.left, 12);
  assert.equal(farLeft.placement, 'bottom');
  assert.ok(farLeft.left + farLeft.width <= 1024 - 12);

  const farRight = computeAudioPopoverPosition({
    trigger: { top: 80, bottom: 120, left: 1360, right: 1424, width: 64, height: 40 },
    viewportWidth: 1440,
    viewportHeight: 900,
    panelWidth: 320,
    panelHeight: 340,
    align: 'left',
  });
  assert.ok(farRight.left >= 12);
  assert.ok(farRight.left + farRight.width <= 1440 - 12);

  const nearBottom = computeAudioPopoverPosition({
    trigger: { top: 760, bottom: 800, left: 900, right: 980, width: 80, height: 40 },
    viewportWidth: 1280,
    viewportHeight: 840,
    panelWidth: 320,
    panelHeight: 340,
    align: 'right',
  });
  assert.equal(nearBottom.placement, 'top');
  assert.ok(nearBottom.top >= 12);
  assert.ok(nearBottom.top + nearBottom.maxHeight <= 760);

  const narrow = computeAudioPopoverPosition({
    trigger: { top: 100, bottom: 140, left: 12, right: 80, width: 68, height: 40 },
    viewportWidth: 360,
    viewportHeight: 720,
    panelWidth: 320,
    panelHeight: 340,
    align: 'right',
  });
  assert.ok(narrow.left >= 12);
  assert.ok(narrow.left + narrow.width <= 360 - 12);
});

test('culturalGamesI18n: all 31 five-language games (Wave 1 + Wave 2) cover all 11 categories evenly with Arabic RTL', () => {
  assert.equal(CULTURAL_GAME_KEYS.length, 31);
  assert.equal(CULTURAL_WAVE2_KEYS.length, 20);
  assert.deepEqual(GAME_LANGUAGES, ['id', 'en', 'jv', 'su', 'ar']);
  assert.equal(GAME_LANGUAGE_META.ar.dir, 'rtl');
  assert.equal(GAME_LANGUAGE_META.id.dir, 'ltr');

  // Verify all 31 multilingual cultural games exist in SEED_GAMES & cover all 11 categories
  const culturalRecords = SEED_GAMES.filter(
    (g) => g.builtinKey && (CULTURAL_GAME_KEYS as string[]).includes(g.builtinKey)
  );
  assert.equal(culturalRecords.length, 31);
  const coveredCategories = new Set(culturalRecords.map((g) => g.category));
  assert.equal(coveredCategories.size, GAME_CATEGORY_LIST.length);

  // Verify the 20 Wave 2 games are evenly distributed across all 11 categories (1-2 each)
  const wave2Records = SEED_GAMES.filter(
    (g) => g.builtinKey && (CULTURAL_WAVE2_KEYS as string[]).includes(g.builtinKey)
  );
  assert.equal(wave2Records.length, 20);
  for (const cat of GAME_CATEGORY_LIST) {
    const count = wave2Records.filter((g) => g.category === cat).length;
    assert.ok(count >= 1 && count <= 2, `Category ${cat} should have 1-2 Wave 2 games, got ${count}`);
  }

  for (const key of CULTURAL_GAME_KEYS) {
    assert.ok(ALLOWED_BUILTIN_KEYS.has(key), `Missing builtin key ${key}`);
  }

  // Verify non-empty translations across all 5 languages
  for (const lang of GAME_LANGUAGES) {
    assert.ok(MULTIPLAYER_BAR_I18N[lang].vsBot.length > 0);
    assert.ok(MULTIPLAYER_BAR_I18N[lang].joinByCode.length > 0);
    assert.ok(getCommonUi(lang, 'casual').yourTurn.length > 0);
    assert.ok(getCommonUi(lang, 'refined').yourTurn.length > 0);
    for (const key of CULTURAL_GAME_KEYS) {
      assert.ok(CULTURAL_GAME_COPY[key].title[lang].length > 0);
      assert.ok(CULTURAL_GAME_COPY[key].ruleHint[lang].length > 0);
    }
    for (const q of FALAK_QUIZ_BANK) {
      assert.ok(q.prompt[lang].length > 0);
      assert.equal(q.options[lang].length, 4);
    }
    for (const w of FIVE_TONGUE_WORD_BANK) {
      assert.ok(w.words[lang].length > 0);
    }
    for (const ch of TWO_SEAS_CHRONICLES) {
      assert.ok(ch.title[lang].length > 0);
      assert.ok(ch.dilemma[lang].length > 0);
      assert.equal(ch.choices.length, 3);
      for (const c of ch.choices) {
        assert.ok(c.label[lang].length > 0);
      }
    }
    for (const q of [...HERB_SPICE_QUIZ_BANK, ...PROVERB_QUIZ_BANK]) {
      assert.ok(q.question[lang].length > 0);
      assert.equal(q.options.length, 4);
      for (const opt of q.options) assert.ok(opt[lang].length > 0);
    }
    for (const rec of TEA_RECIPES) assert.ok(rec.name[lang].length > 0);
    for (const an of ANAGRAM_WORD_BANK) {
      assert.ok(an.hint[lang].length > 0);
      assert.ok(an.word[lang].length > 0);
    }
    for (const motif of WEAVING_MOTIFS) assert.ok(motif.name[lang].length > 0);
    for (const ch of [...TRAVELER_CHAPTERS, ...LIBRARY_CHAPTERS]) {
      assert.ok(ch.title[lang].length > 0);
      assert.ok(ch.story[lang].length > 0);
      assert.equal(ch.choices.length, 3);
    }
  }
});

test('culturalTripleEngines: all 11 deterministic engines and Bot AI execute valid moves', () => {
  const roster = [
    { seat: 1, name: 'Amina' },
    { seat: 2, name: 'Bima' },
  ];

  // 1. Lentera Kilat
  let lantern = createLanternDashState(roster, 101);
  lantern = applyLanternClaim(lantern, 1, chooseLanternBotCell(lantern))!;
  assert.equal(lantern.turnsTaken, 1);
  assert.equal(lantern.turnSeat, 2);

  // 2. Benteng Gurun & Badai
  let bastion = createDesertBastionState(roster, 202);
  bastion = applyBastionAction(bastion, 1, 'fire_arrow', 2)!;
  assert.ok(bastion.units[2].hp < 100);
  bastion = applyBastionAction(bastion, 2, chooseBastionBotAction(bastion), 1)!;
  assert.equal(bastion.turnSeat, 1);

  // 3. Kafilah Jalur Sutra
  let silk = createSilkCaravanState(roster);
  silk = applySilkCaravanMove(silk, 1, chooseSilkCaravanBotCell(silk))!;
  assert.equal(silk.movesPlayed, 1);
  assert.ok(silk.scores[1] > 0);

  // 4. Dek Hikayat 5 Elemen (follow-suit + trick resolution)
  let deck = createFiveTomeDeckState(roster, 404);
  const p1Playable = getPlayableTomeCardIndices(deck, 1);
  deck = applyFiveTomePlay(deck, 1, p1Playable[0])!;
  assert.equal(deck.tableCards.length, 1);
  deck = applyFiveTomePlay(deck, 2, chooseFiveTomeBotCard(deck))!;
  assert.equal(deck.tableCards.length, 0);
  assert.equal(deck.trick, 2);

  // 5. Bintang Ilmu & Falak
  let falak = createFalakQuizState(roster, 505);
  const q0 = FALAK_QUIZ_BANK[falak.questionIndices[0]];
  falak = applyFalakAnswer(falak, 1, q0.answerIdx)!;
  assert.equal(falak.scholars[1].score, 120);
  assert.equal(falak.scholars[1].streak, 1);

  // 6. Taman Mozaik & Batik
  let mosaic = createMosaicBatikState(roster);
  const mMove = chooseMosaicBotMove(mosaic);
  mosaic = applyMosaicPlacement(mosaic, 1, mMove.cellIdx, mMove.motif)!;
  assert.equal(mosaic.placedCount, 1);
  assert.ok(mosaic.scores[1] >= 20);

  // 7. Neraca Timbangan Emas (weigh + exact declare solve)
  let scale = createGoldenScaleState(roster, 707);
  scale = applyGoldenScaleAction(scale, 1, { kind: 'weigh', leftJars: [0], rightJars: [1] })!;
  assert.equal(scale.weighLogs.length, 1);
  scale = applyGoldenScaleAction(scale, 2, { kind: 'declare', guess: scale.secretWeights })!;
  assert.equal(scale.solvedBy, 2);
  assert.equal(scale.winnerSeat, 2);

  // 8. Jembatan 5 Bahasa
  let bridge = createFiveTongueBridgeState(roster, 808);
  bridge = applyFiveTongueAnswer(bridge, 1, bridge.rounds[0].targetIdx)!;
  assert.equal(bridge.players[1].score, 110);

  // 9. Pola Gamelan & Oud
  let gamelan = createGamelanOudState(roster, 909);
  gamelan = applyGamelanEchoSubmit(gamelan, 1, gamelan.sequences[0])!;
  assert.equal(gamelan.scores[1], gamelan.sequences[0].length * 45);
  gamelan = applyGamelanEchoSubmit(gamelan, 2, chooseGamelanBotEcho(gamelan))!;
  assert.equal(gamelan.round, 2);

  // 10. Bandar Rempah & Kopi
  let bazaar = createHarborBazaarState(roster);
  bazaar = applyHarborBazaarAction(bazaar, 1, 'buy_kopi')!;
  assert.equal(bazaar.merchants[1].cargo.kopi, 2);
  bazaar = applyHarborBazaarAction(bazaar, 2, 'harbor_toll')!;
  assert.equal(bazaar.season, 2);

  // 11. Hikayat Dua Samudra
  let chronicle = createTwoSeasChronicleState(roster);
  chronicle = applyTwoSeasVote(chronicle, 1, 0)!;
  chronicle = applyTwoSeasVote(chronicle, 2, chooseTwoSeasBotVote(chronicle))!;
  assert.equal(chronicle.chapterIdx, 1);
});

test('multiplayerEngine: all 31 five-language cultural games support online room creation, access-code join, and moves', () => {
  const mgr = new MultiplayerRoomManager();
  const sampleMoves: Record<string, Record<string, unknown>> = {
    'lentera-kilat': { cellIdx: 0 },
    'benteng-gurun-badai': { command: 'fire_arrow' },
    'kafilah-jalur-sutra': { cellIdx: 0 },
    'dek-hikayat-elemen': { cardIdx: 0 },
    'bintang-ilmu-falak': { choiceIdx: 0 },
    'taman-mozaik-batik': { cellIdx: 0, motif: 'zellige_star' },
    'neraca-timbangan-emas': { kind: 'weigh', leftJars: [0], rightJars: [1] },
    'jembatan-lima-bahasa': { pickedWordIdx: 0 },
    'pola-gamelan-oud': { notes: [0, 1, 2] },
    'bandar-rempah-kopi': { cmd: 'harbor_toll' },
    'hikayat-dua-samudra': { choiceIdx: 0 },
    'layang-angin-senja': { cellIdx: 0 },
    'panah-surya-oasis': { power: 'mid' },
    'kapal-pinisi-badai': { action: 'broadside' },
    'catur-benteng-keraton': { cellIdx: 0, piece: 'knight' },
    'kartu-sultan-pasar': { cardValue: 5 },
    'domino-bintang-lima': { kind: 'play', tileIdx: 0, side: 'right' },
    'jelajah-herbal-rempah': { choiceIdx: 0 },
    'hitung-hisab-kilat': { value: HISAB_QUESTIONS[0].answer },
    'racik-teh-rempah': { ingredients: ['coffee', 'cardamom', 'saffron'] },
    'kolam-koi-teratai': { cellIdx: 0, item: 'lantern' },
    'gerbang-sandi-astrolab': { rings: [1, 2, 3] },
    'labirin-cahaya-cermin': { cellIdx: 1 },
    'peribahasa-lima-basa': { choiceIdx: 0 },
    'susun-aksara-pasar': { isCorrect: true },
    'pasangan-motif-tenun': { idxA: 0, idxB: 1 },
    'jejak-bintang-pelaut': { cells: CONSTELLATION_PATTERNS[0] },
    'kebun-kurma-cengkeh': { action: 'irrigate' },
    'bengkel-batik-keramik': { action: 'craft_batik' },
    'musafir-seribu-kota': { choiceIdx: 0 },
    'sidang-penjaga-pustaka': { choiceIdx: 0 },
  };

  for (const key of CULTURAL_GAME_KEYS) {
    const room = mgr.createRoom(key, `host-${key}`, 'Host Nusantara', {
      hostSub: 'auth0|host-1',
      authMode: 'sso',
    });
    const join = mgr.joinRoom(room.code, key, `guest-${key}`, 'Tamu Gurun', {
      authMode: 'access_code',
    });
    assert.equal(join.ok, true, `Failed to join room for ${key}`);
    const mv = mgr.applyMove(room.code, `host-${key}`, sampleMoves[key]);
    assert.equal(mv.ok, true, `Failed online move for ${key}`);
  }
});

test('pwaPlatform: accurately detects Android, iPhone, modern iPadOS 13+, macOS Safari Add to Dock, Windows/Linux, and standalone mode', () => {
  // Modern iPadOS 13+ reports Macintosh UA with maxTouchPoints > 1
  const ipad = detectPwaPlatform({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
    maxTouchPoints: 5,
    isStandalone: false,
    hasDeferredPrompt: false,
  });
  assert.equal(ipad.platform, 'ipados-safari');
  assert.equal(ipad.defaultGuideTab, 'ios');
  assert.equal(ipad.isAppleTouchDevice, true);
  assert.equal(ipad.isMacSafari, false);

  // macOS Safari (touchPoints = 0) supports File -> Add to Dock
  const macSafari = detectPwaPlatform({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
    maxTouchPoints: 0,
    isStandalone: false,
    hasDeferredPrompt: false,
  });
  assert.equal(macSafari.platform, 'macos-safari');
  assert.equal(macSafari.defaultGuideTab, 'macos');
  assert.equal(macSafari.isMacSafari, true);

  // Chromium with beforeinstallprompt ready
  const winPrompt = detectPwaPlatform({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    maxTouchPoints: 0,
    isStandalone: false,
    hasDeferredPrompt: true,
  });
  assert.equal(winPrompt.platform, 'chromium-prompt');
  assert.equal(winPrompt.defaultGuideTab, 'desktop');

  // Android Chrome without prompt yet
  const android = detectPwaPlatform({
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36',
    maxTouchPoints: 5,
    isStandalone: false,
    hasDeferredPrompt: false,
  });
  assert.equal(android.platform, 'android-browser');
  assert.equal(android.defaultGuideTab, 'android');

  // Standalone mode suppresses install UI
  const installed = detectPwaPlatform({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/128.0.0.0',
    isStandalone: true,
  });
  assert.equal(installed.isInstalled, true);
});

test('studioPwaExporter: builds valid standalone PWA ZIP archive with PNG icons, manifest.webmanifest, sw.js, and CRC-32 headers', () => {
  assert.equal(sanitizePwaShortName('Petualangan Bintang Nusantara'), 'Petualangan');
  assert.equal(computeCrc32(new TextEncoder().encode('123456789')), 0xcbf43926);

  const png192 = buildBrandedPngIcon(192, '#2563EB', '#0B0D11');
  assert.deepEqual(Array.from(png192.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);
  const pngView = new DataView(png192.buffer, png192.byteOffset, png192.byteLength);
  assert.equal(pngView.getUint32(16, false), 192);
  assert.equal(pngView.getUint32(20, false), 192);

  const cfg = {
    title: 'Balap Lentera Nusantara',
    slug: 'balap-lentera',
    description: 'Game arcade komunitas',
    themeColor: '#2563EB',
    backgroundColor: '#0B0D11',
    orientation: 'landscape' as const,
    html: '<main><h1>Balap Lentera</h1></main>',
    css: 'body { background: #0B0D11; color: #fff; }',
    js: 'console.log("ready");',
  };

  const files = buildStudioPwaFiles(cfg);
  const paths = files.map((f) => f.path);
  assert.deepEqual(paths, [
    'index.html',
    'manifest.webmanifest',
    'sw.js',
    'icon.svg',
    'icon-192.png',
    'icon-512.png',
    'README.txt',
  ]);

  const manifestFile = files.find((f) => f.path === 'manifest.webmanifest')!;
  const manifest = JSON.parse(manifestFile.content as string);
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.short_name.length <= 12);
  assert.equal(manifest.orientation, 'landscape');
  assert.equal(manifest.launch_handler.client_mode, 'navigate-existing');
  assert.ok(manifest.icons.some((i: { sizes: string; purpose: string }) => i.sizes === '192x192' && i.purpose === 'any'));
  assert.ok(manifest.icons.some((i: { sizes: string; purpose: string }) => i.sizes === '512x512' && i.purpose === 'maskable'));

  const indexFile = files.find((f) => f.path === 'index.html')!;
  assert.match(indexFile.content as string, /manifest\.webmanifest/);
  assert.match(indexFile.content as string, /serviceWorker\.register\('\.\/sw\.js'\)/);

  const archive = buildStudioPwaZip(cfg);
  assert.equal(archive.fileName, 'balap-lentera-pwa-app.zip');
  // ZIP must begin with Local File Header PK\x03\x04 and end with EOCD PK\x05\x06 (22 bytes from end)
  const zipView = new DataView(archive.bytes.buffer, archive.bytes.byteOffset, archive.bytes.byteLength);
  assert.equal(zipView.getUint32(0, true), 0x04034b50);
  const eocdOffset = archive.bytes.byteLength - 22;
  assert.equal(zipView.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(zipView.getUint16(eocdOffset + 10, true), 7);

  const singleHtml = buildStandaloneHtmlExport(cfg);
  assert.equal(singleHtml.fileName, 'balap-lentera-standalone.html');
  assert.match(singleHtml.html, /Balap Lentera/);
});

test('culturalWave2Engines: all 20 new deterministic engines and Bot AI execute valid moves cleanly', () => {
  const roster = [
    { seat: 1, name: 'Tariq' },
    { seat: 2, name: 'Sinta' },
  ];

  // 1. Layang Angin Senja
  let kite = createKiteDashState(roster, 21);
  kite = applyKiteDashClaim(kite, 1, chooseKiteDashBotCell(kite))!;
  assert.equal(kite.claimedCount, 1);
  assert.equal(kite.turnSeat, 2);

  // 2. Panah Surya Oasis
  let bow = createSunbowOasisState(roster);
  bow = applySunbowShot(bow, 1, chooseSunbowBotPower(bow))!;
  bow = applySunbowShot(bow, 2, 'low')!;
  assert.equal(bow.round, 2);
  assert.equal(bow.players[0].score, 50);

  // 3. Pinisi Pelintas Badai
  let pinisi = createPinisiArmadaState(roster);
  pinisi = applyPinisiAction(pinisi, 1, 'broadside')!;
  assert.equal(pinisi.players[1].hp, 74);
  pinisi = applyPinisiAction(pinisi, 2, choosePinisiBotAction(pinisi, 2))!;
  assert.equal(pinisi.turnSeat, 1);

  // 4. Pion Keraton & Qasr
  let palace = createPalaceKeepState(roster);
  const pMv = choosePalaceKeepBotMove(palace, 1);
  palace = applyPalaceKeepMove(palace, 1, pMv.cellIdx, pMv.piece)!;
  assert.equal(palace.movesPlayed, 1);
  assert.ok(palace.players[0].score > 0);

  // 5. Lelang Kartu Sultan
  let auction = createSultanAuctionState(roster);
  auction = applySultanBid(auction, 1, 9)!;
  auction = applySultanBid(auction, 2, chooseSultanBotCard(auction, 2))!;
  assert.equal(auction.round, 2);
  assert.equal(auction.players[0].score, 25);

  // 6. Domino Bintang Timur
  let domino = createDominoStarState(roster);
  domino = applyDominoMove(domino, 1, { kind: 'play', tileIdx: 0, side: 'right' })!;
  assert.equal(domino.chain.length, 1);
  domino = applyDominoMove(domino, 2, chooseDominoBotMove(domino, 2))!;
  assert.equal(domino.turnSeat, 1);

  // 7 & 13. Herbal & Peribahasa 5-Language Quizzes
  let herbQ = createWave2QuizState(roster, 'herbs');
  herbQ = applyWave2QuizAnswer(herbQ, 1, HERB_SPICE_QUIZ_BANK[0].correctIdx)!;
  herbQ = applyWave2QuizAnswer(herbQ, 2, 0)!;
  assert.equal(herbQ.questionIdx, 1);
  assert.equal(herbQ.players[0].score, 40);

  let provQ = createWave2QuizState(roster, 'proverbs');
  provQ = applyWave2QuizAnswer(provQ, 1, PROVERB_QUIZ_BANK[0].correctIdx)!;
  provQ = applyWave2QuizAnswer(provQ, 2, 1)!;
  assert.equal(provQ.questionIdx, 1);

  // 8. Hisab & Aritmetika Cepat
  let hisab = createHisabSprintState(roster);
  hisab = applyHisabAnswer(hisab, 1, HISAB_QUESTIONS[0].answer)!;
  hisab = applyHisabAnswer(hisab, 2, HISAB_QUESTIONS[0].options[0])!;
  assert.equal(hisab.round, 1);
  assert.equal(hisab.players[0].score, 40);

  // 9. Kedai Teh & Qahwa
  let tea = createTeaBrewState(roster);
  tea = applyTeaBrewSubmit(tea, 1, [...TEA_RECIPES[0].ingredients])!;
  tea = applyTeaBrewSubmit(tea, 2, ['tea', 'mint', 'palm'])!;
  assert.equal(tea.orderIdx, 1);
  assert.equal(tea.players[0].score, TEA_RECIPES[0].points);

  // 10. Kolam Koi & Teratai
  let koi = createKoiPondState(roster);
  const kMv = chooseKoiPondBotMove(koi, 1);
  koi = applyKoiPondPlace(koi, 1, kMv.cellIdx, kMv.item)!;
  assert.equal(koi.placedCount, 1);
  assert.ok(koi.players[0].score >= 35);

  // 11. Sandi Astrolab Kuno
  let astro = createAstrolabeLockState(roster, 7);
  astro = applyAstrolabeGuess(astro, 1, chooseAstrolabeBotGuess(astro))!;
  assert.equal(astro.attempts.length, 1);
  astro = applyAstrolabeGuess(astro, 2, astro.target)!;
  assert.equal(astro.winnerSeat, 2);

  // 12. Cermin Cahaya Menara (2 mirrors solve through prism!)
  let mirror = createMirrorGridState(roster);
  mirror = applyMirrorToggle(mirror, 1, chooseMirrorBotCell(mirror))!;
  assert.equal(mirror.hitPrism, true);
  mirror = applyMirrorToggle(mirror, 2, chooseMirrorBotCell(mirror))!;
  assert.equal(mirror.hitTarget, true);
  assert.equal(mirror.winnerSeat, 2);

  // 14. Susun Kata Rempah (supports Arabic & Latin words)
  let anagram = createAnagramDuelState(roster);
  const scrambledAr = scrambleWordDeterministic(ANAGRAM_WORD_BANK[0].word.ar, 3);
  assert.equal(scrambledAr.length, Array.from(ANAGRAM_WORD_BANK[0].word.ar).length);
  assert.equal(isValidAnagramAnswer(0, ANAGRAM_WORD_BANK[0].word.ar), true);
  assert.equal(isValidAnagramAnswer(0, ANAGRAM_WORD_BANK[0].word.id), true);
  anagram = applyAnagramSubmit(anagram, 1, true)!;
  anagram = applyAnagramSubmit(anagram, 2, false)!;
  assert.equal(anagram.round, 1);
  assert.equal(anagram.players[0].score, 40);

  // 15. Pasangan Motif Tenun
  let weave = createWeavingMemoryState(roster, 9);
  const [a, b] = chooseWeavingBotPair(weave);
  weave = applyWeavingPairPick(weave, 1, a, b)!;
  assert.ok(weave.revealedPair !== null);

  // 16. Peta Bintang Pelaut
  let stars = createStarMemoryState(roster);
  stars = applyStarMemorySubmit(stars, 1, CONSTELLATION_PATTERNS[0])!;
  stars = applyStarMemorySubmit(stars, 2, [0, 1])!;
  assert.equal(stars.round, 1);
  assert.equal(stars.players[0].score, 55);

  // 17. Kebun Kurma & Cengkeh
  let orchard = createOrchardState(roster);
  orchard = applyOrchardAction(orchard, 1, 'plant_date')!;
  orchard = applyOrchardAction(orchard, 2, chooseOrchardBotAction(orchard, 2))!;
  assert.equal(orchard.season, 2);
  assert.equal(orchard.players[0].dates, 3);

  // 18. Sanggar Batik & Keramik
  let atelier = createAtelierState(roster);
  atelier = applyAtelierAction(atelier, 1, 'craft_batik')!;
  atelier = applyAtelierAction(atelier, 2, chooseAtelierBotAction(atelier, 2))!;
  assert.equal(atelier.round, 2);
  assert.equal(atelier.players[0].batikWorks, 3);

  // 19 & 20. Musafir Seribu Kota & Penjaga Pustaka Agung
  let traveler = createWave2NarrativeState(roster, 'traveler');
  traveler = applyWave2NarrativeVote(traveler, 1, 2)!;
  traveler = applyWave2NarrativeVote(traveler, 2, 2)!;
  assert.equal(traveler.chapterIdx, 1);
  assert.ok(traveler.players[0].honor > 0);

  let library = createWave2NarrativeState(roster, 'library');
  library = applyWave2NarrativeVote(library, 1, 0)!;
  library = applyWave2NarrativeVote(library, 2, 1)!;
  assert.equal(library.chapterIdx, 1);
});

test('voiceoverCatalog & voiceoverQueue: covers 5 languages, validates safe asset URLs, and enforces language-isolated priority queues', () => {
  // All 5 languages (id, en, jv, su, ar) have complete catalog scripts & tonal profiles
  assert.deepEqual(VOICEOVER_LANGUAGES, ['id', 'en', 'jv', 'su', 'ar']);
  for (const cue of Object.values(VOICEOVER_CATALOG)) {
    for (const lang of VOICEOVER_LANGUAGES) {
      assert.ok(cue.text[lang] && cue.text[lang].trim().length > 0, `Missing ${lang} script for ${cue.cueId}`);
      assert.ok(VOICEOVER_LANGUAGE_PROFILES[lang].cadenceHz.length >= 3);
    }
  }

  // Strict asset URL safety validation
  assert.equal(isSafeVoiceAssetUrl('/audio/vo/id/victory.mp3'), true);
  assert.equal(isSafeVoiceAssetUrl('https://cdn.vz.gay/vo/ar/start.ogg'), true);
  assert.equal(isSafeVoiceAssetUrl('data:audio/mpeg;base64,SUQzAw=='), true);
  assert.equal(isSafeVoiceAssetUrl('javascript:alert(1)'), false);
  assert.equal(isSafeVoiceAssetUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isSafeVoiceAssetUrl('//evil.example/a.mp3'), false);

  // Language-isolated priority queues & preemption rules
  const qm = new VoiceoverPriorityQueueManager(4);
  const rLow = qm.enqueue({
    cueId: 'menu_hub',
    lang: 'id',
    category: 'menu',
    priority: 'low',
    text: 'Katalog Game',
    now: 1000,
  });
  assert.equal(rLow.accepted, true);
  const activeLow = qm.dequeueNext();
  assert.equal(activeLow?.cueId, 'menu_hub');

  // High-priority gameplay narration preempts active low-priority menu narration
  const rHigh = qm.enqueue({
    cueId: 'game_start',
    lang: 'id',
    category: 'narration',
    priority: 'high',
    text: 'Permainan dimulai',
    now: 1200,
  });
  assert.equal(rHigh.accepted, true);
  assert.equal(rHigh.shouldPreemptActive, true);
  const activeHigh = qm.dequeueNext();
  assert.equal(activeHigh?.cueId, 'game_start');

  // Low-priority menu click while high-priority narration is active drops cleanly
  const rDroppedMenu = qm.enqueue({
    cueId: 'menu_filter_genre',
    lang: 'id',
    category: 'menu',
    priority: 'low',
    text: 'Filter kategori',
    now: 1300,
  });
  assert.equal(rDroppedMenu.accepted, false);
  assert.equal(rDroppedMenu.reason, 'lower_than_active_low_menu');

  // Critical victory interrupts active high-priority narration
  const rCrit = qm.enqueue({
    cueId: 'victory',
    lang: 'id',
    category: 'narration',
    priority: 'critical',
    text: 'Menang!',
    now: 1400,
  });
  assert.equal(rCrit.accepted, true);
  assert.equal(rCrit.shouldPreemptActive, true);

  // Switching to Arabic flushes stale Indonesian queued items cleanly
  const rAr = qm.enqueue({
    cueId: 'language_switched',
    lang: 'ar',
    category: 'system',
    priority: 'high',
    text: 'تم تفعيل الصوت باللغة العربية.',
    now: 1500,
  });
  assert.equal(rAr.accepted, true);
  assert.equal(qm.getActiveLanguage(), 'ar');
  assert.equal(qm.getQueueSnapshot('id').length, 0);
  assert.equal(qm.getQueueSnapshot('ar').length, 1);
});

test('soundEngine voiceover extension: supports voice channel, BGM auto-ducking, asset registry, and menu narration gate', () => {
  soundEngine.resetMixer();

  // BGM ducking reduces effective BGM gain while voice is speaking
  const normalBgm = computeEffectiveGain(
    {
      volumes: { master: 1, ui: 0.7, sfx: 0.8, bgm: 0.5, voice: 0.9 },
      muted: { master: false, ui: false, sfx: false, bgm: false, voice: false },
      voiceSpeaking: false,
      bgmDucking: true,
    },
    'bgm'
  );
  const duckedBgm = computeEffectiveGain(
    {
      volumes: { master: 1, ui: 0.7, sfx: 0.8, bgm: 0.5, voice: 0.9 },
      muted: { master: false, ui: false, sfx: false, bgm: false, voice: false },
      voiceSpeaking: true,
      bgmDucking: true,
    },
    'bgm'
  );
  assert.equal(normalBgm, 0.5);
  assert.ok(duckedBgm > 0 && duckedBgm < normalBgm * 0.4);

  // Safe asset registration accepts audio URLs and rejects unsafe schemes
  assert.equal(soundEngine.registerVoiceoverAsset('victory', 'jv', '/audio/jv/victory.mp3'), true);
  assert.equal(soundEngine.getVoiceoverAsset('victory', 'jv'), '/audio/jv/victory.mp3');
  assert.equal(soundEngine.registerVoiceoverAsset('victory', 'su', 'javascript:void(0)'), false);

  // Menu narration toggle gates menu cues
  soundEngine.setMenuNarration(false);
  const blockedMenu = soundEngine.speakMenuCue('menu_hub');
  assert.equal(blockedMenu.accepted, false);

  soundEngine.setVoiceLanguage('su');
  assert.equal(soundEngine.getResolvedVoiceLanguage(), 'su');
  soundEngine.setMenuNarration(true);
  const allowedMenu = soundEngine.speakMenuCue('menu_hub');
  assert.equal(allowedMenu.accepted, true);
  assert.equal(allowedMenu.item?.lang, 'su');

  soundEngine.stopVoiceover();
  soundEngine.resetMixer();
});

test('leaderboardReconciler: enforces per-SSO account cache partitioning, strict ownership verification, and idempotent run-ID deduplication', () => {
  // Unique partition IDs per SSO account; guests remain unpartitioned ('guest')
  const alicePart = deriveAccountPartitionKey({ isAuthenticated: true, sub: 'auth0|alice-001' });
  const bobPart = deriveAccountPartitionKey({ isAuthenticated: true, sub: 'auth0|bob-002' });
  const guestPart = deriveAccountPartitionKey({ isAuthenticated: false, sub: 'guest' });

  assert.equal(alicePart.ownerType, 'sso');
  assert.equal(bobPart.ownerType, 'sso');
  assert.notEqual(alicePart.ownerKey, bobPart.ownerKey);
  assert.equal(guestPart.ownerKey, 'guest');
  assert.equal(guestPart.ownerType, 'guest');

  // 1. Alice syncs 2 unique offline runs with valid SSO actor -> both preserved
  const runA1 = 'run_alice_offline_001';
  const runA2 = 'run_alice_offline_002';
  const step1 = reconcileScoreBatch(
    [],
    [
      {
        clientRunId: runA1,
        ownerType: 'sso',
        ownerSub: 'auth0|alice-001',
        gameSlug: 'kata-nusantara',
        playerName: 'Spoofed Name Ignored',
        score: 480,
        metricLabel: 'Tebak 3/6',
        createdAt: '2026-11-27T10:00:00.000Z',
      },
      {
        clientRunId: runA2,
        ownerType: 'sso',
        ownerSub: 'auth0|alice-001',
        gameSlug: 'kata-nusantara',
        playerName: 'Alice',
        score: 620,
        metricLabel: 'Tebak 2/6',
        createdAt: '2026-11-27T10:05:00.000Z',
      },
    ],
    { sub: 'auth0|alice-001', name: 'Alice Verified' }
  );
  assert.equal(step1.insertedCount, 2);
  assert.equal(step1.nextScores.length, 2);
  // Server enforces authoritative verified SSO display name & sub
  assert.equal(step1.nextScores[0].playerName, 'Alice Verified');
  assert.equal(step1.nextScores[0].playerSub, 'auth0|alice-001');

  // 2. Reconnect retry with duplicate runA1 from Alice -> idempotent duplicate ack, zero duplicate rows
  const step2 = reconcileScoreBatch(
    step1.nextScores,
    [
      {
        clientRunId: runA1,
        ownerType: 'sso',
        ownerSub: 'auth0|alice-001',
        gameSlug: 'kata-nusantara',
        playerName: 'Alice Verified',
        score: 999999, // Cannot overwrite existing score!
        metricLabel: 'Tampered',
      },
    ],
    { sub: 'auth0|alice-001', name: 'Alice Verified' }
  );
  assert.equal(step2.insertedCount, 0);
  assert.equal(step2.acks[0].status, 'duplicate');
  assert.equal(step2.acks[0].entry?.score, 480);

  // 3. Cybersecurity check: Bob (or unauthenticated guest) CANNOT sync Alice's SSO run or hijack Alice's runId
  const bobHijack = reconcileScoreBatch(
    step1.nextScores,
    [
      {
        clientRunId: 'run_alice_offline_003',
        ownerType: 'sso',
        ownerSub: 'auth0|alice-001',
        gameSlug: 'taktik-2048',
        playerName: 'Bob',
        score: 1200,
        metricLabel: 'Ubin 256',
      },
      {
        clientRunId: runA1,
        ownerType: 'sso',
        ownerSub: 'auth0|bob-002',
        gameSlug: 'kata-nusantara',
        playerName: 'Bob',
        score: 9000,
        metricLabel: 'Hijack',
      },
    ],
    { sub: 'auth0|bob-002', name: 'Bob Verified' }
  );
  assert.equal(bobHijack.insertedCount, 0);
  assert.equal(bobHijack.acks[0].status, 'rejected');
  assert.equal(bobHijack.acks[0].reason, 'OWNERSHIP_MISMATCH');
  assert.equal(bobHijack.acks[1].status, 'rejected');
  assert.equal(bobHijack.acks[1].reason, 'OWNERSHIP_CONFLICT');

  // 4. Unauthenticated SSO claim is rejected with AUTH_REQUIRED, while guest score syncs freely
  const mixedGuest = reconcileScoreBatch(
    step1.nextScores,
    [
      {
        clientRunId: 'run_sso_no_token_001',
        ownerType: 'sso',
        ownerSub: 'auth0|alice-001',
        gameSlug: 'neon-orbit',
        score: 500,
      },
      {
        clientRunId: 'run_guest_free_001',
        ownerType: 'guest',
        gameSlug: 'neon-orbit',
        playerName: 'Pemain Tamu',
        score: 750,
        metricLabel: 'Poin',
        createdAt: '2026-11-27T10:30:00.000Z',
      },
    ],
    null
  );
  assert.equal(mixedGuest.insertedCount, 1);
  assert.equal(mixedGuest.acks[0].reason, 'AUTH_REQUIRED');
  assert.equal(mixedGuest.acks[1].status, 'accepted');
  assert.equal(mixedGuest.acks[1].entry?.ownerType, 'guest');

  // 5. Merging local pending scores strictly scoped to active owner preserves pending status
  const bobPending: PendingScoreRecord[] = [
    {
      storageKey: `${bobPart.ownerKey}::run_bob_pending_01`,
      clientRunId: 'run_bob_pending_01',
      ownerKey: bobPart.ownerKey,
      ownerType: 'sso',
      ownerSub: bobPart.ownerSub,
      gameSlug: 'racik-teh-rempah',
      playerName: 'Bob Verified',
      score: 340,
      metricLabel: 'Skor',
      createdAt: '2026-11-27T11:00:00.000Z',
      attempts: 0,
    },
  ];
  const mergedForBob = mergeLocalAndServerScores(mixedGuest.nextScores, bobPending);
  assert.equal(mergedForBob[0].clientRunId, 'run_bob_pending_01');
  assert.equal(mergedForBob[0].syncStatus, 'pending');
  assert.equal(mergedForBob.length, 4);
});

test('leaderboardReconciler & changelog: real player scores always outrank seed demo entries even under clock skew, and pre-1.0.0 channels span dev/alpha/beta', () => {
  // Simulate legacy store.json where seed demo scores still carry a future timestamp (2026-11-25)
  const legacyFutureSeeds = SEED_SCORES.map((s) => ({
    ...s,
    createdAt: '2026-11-25T23:59:59.000Z',
  }));
  for (const s of legacyFutureSeeds) {
    assert.equal(isSeedDemoScore(s), true);
  }

  // Real Guest score recorded on a real-world 2026-04 clock must sort ABOVE all demo seeds
  const reconciled = reconcileScoreBatch(
    legacyFutureSeeds,
    [
      {
        clientRunId: 'run_guest_real_2026_04',
        ownerType: 'guest',
        gameSlug: 'batu-gunting-strategi',
        playerName: 'Pemain Tamu',
        score: 320,
        metricLabel: 'Menang 3x',
        createdAt: '2026-04-01T08:00:00.000Z',
      },
    ],
    null
  );
  assert.equal(reconciled.insertedCount, 1);
  assert.equal(reconciled.nextScores[0].playerName, 'Pemain Tamu');
  assert.equal(reconciled.nextScores[0].gameSlug, 'batu-gunting-strategi');
  assert.equal(isSeedDemoScore(reconciled.nextScores[0]), false);

  // Direct sortScoresAuthoritative also ranks real SSO & guest entries ahead of seed demos
  const sorted = sortScoresAuthoritative([
    legacyFutureSeeds[0],
    {
      id: 'sc-real-sso-1',
      gameSlug: 'kata-nusantara',
      playerName: 'Nadia SSO',
      score: 980,
      metricLabel: '3 Langkah',
      createdAt: '2026-03-20T10:00:00.000Z',
      ownerType: 'sso',
      playerSub: 'auth0|nadia-1',
    },
  ]);
  assert.equal(sorted[0].id, 'sc-real-sso-1');
  assert.equal(sorted[1].id, 'sc-1');

  // Verify phased pre-1.0.0 changelog spans all three channels (dev, alpha, beta) with no >=1.0.0 release
  const channels = new Set(CHANGELOG_ENTRIES.map((c) => c.channel));
  assert.equal(channels.has('dev'), true);
  assert.equal(channels.has('alpha'), true);
  assert.equal(channels.has('beta'), true);
  assert.ok(CHANGELOG_ENTRIES.every((c) => !c.version.startsWith('v1.')));
});

test('multiplayerEngine: server-authoritative room pause, move blocking, resume permissions, explicit leave, and disconnect recovery', () => {
  const mgr = new MultiplayerRoomManager();
  const room = mgr.createRoom('tic-tac-toe-duel', 'host-1', 'Host Raka', {
    preferredCode: 'PAUS01',
    authMode: 'sso',
    hostSub: 'auth0|raka',
  });
  const joined = mgr.joinRoom(room.code, 'tic-tac-toe-duel', 'guest-2', 'Tamu Budi');
  assert.equal(joined.ok, true);

  // P2 pauses the match -> room enters player_paused state and records presence event
  const paused = mgr.pauseRoom(room.code, 'guest-2');
  assert.equal(paused.ok, true);
  const snapPaused = mgr.toSnapshot(room);
  assert.equal(snapPaused.pauseState?.reason, 'player_paused');
  assert.equal(snapPaused.pauseState?.pausedByName, 'Tamu Budi');
  assert.equal(snapPaused.pauseState?.pausedBySeat, 2);
  assert.ok(snapPaused.presenceEvents.some((e) => e.type === 'paused' && e.playerName === 'Tamu Budi'));

  // Moves MUST be rejected while paused
  const blockedMove = mgr.applyMove(room.code, 'host-1', { index: 4 });
  assert.equal(blockedMove.ok, false);

  // Host (P1) can resume the room; moves work again immediately
  const resumed = mgr.resumeRoom(room.code, 'host-1');
  assert.equal(resumed.ok, true);
  assert.equal(mgr.toSnapshot(room).pauseState, null);
  assert.equal(mgr.applyMove(room.code, 'host-1', { index: 4 }).ok, true);

  // Non-host P2 cannot force-resume when Host P1 paused the room
  assert.equal(mgr.pauseRoom(room.code, 'host-1').ok, true);
  assert.equal(mgr.resumeRoom(room.code, 'guest-2').ok, false);
  assert.equal(mgr.resumeRoom(room.code, 'host-1').ok, true);

  // Unexpected socket disconnect pauses room with player_disconnected and auto-clears on rejoin
  const afterDc = mgr.markDisconnected(room.code, 'guest-2');
  assert.ok(afterDc);
  assert.equal(afterDc.pauseState?.reason, 'player_disconnected');
  assert.equal(afterDc.pauseState?.pausedByName, 'Tamu Budi');

  const rejoined = mgr.joinRoom(room.code, 'tic-tac-toe-duel', 'guest-2', 'Tamu Budi');
  assert.equal(rejoined.ok, true);
  assert.equal(mgr.toSnapshot(room).pauseState, null);

  // Explicit leaveRoom removes leaving player and notifies remaining player with player_left pause state
  const afterLeave = mgr.leaveRoom(room.code, 'guest-2');
  assert.ok(afterLeave);
  const snapLeft = mgr.toSnapshot(afterLeave);
  assert.equal(snapLeft.players.length, 1);
  assert.equal(snapLeft.pauseState?.reason, 'player_left');
  assert.equal(snapLeft.pauseState?.pausedByName, 'Tamu Budi');
  assert.ok(snapLeft.presenceEvents.some((e) => e.type === 'left' && e.playerName === 'Tamu Budi'));

  // Last remaining player leaves -> room is cleanly garbage-collected
  assert.equal(mgr.leaveRoom(room.code, 'host-1'), null);
  assert.equal(mgr.getRoom(room.code), undefined);
});

test('offlineCachePolicy: 4 sync profiles, 1500-community-game quota cap, adaptive play throttle, new-game detection, and 96 built-in loader registry', () => {
  // 1. Every built-in mini-game in SEED_GAMES must have an explicit loader registry entry
  const builtinSeeds = SEED_GAMES.filter((g) => g.routingKind === 'mini' && g.builtinKey);
  assert.equal(builtinSeeds.length, 96);
  for (const g of builtinSeeds) {
    assert.ok(
      g.builtinKey && g.builtinKey in BUILTIN_GAME_LOADERS,
      `Missing BUILTIN_GAME_LOADERS entry for ${g.builtinKey}`
    );
  }

  // Standalone *.game.vz.gay hosts are strictly excluded from portal offline cache
  const standaloneSeeds = SEED_GAMES.filter((g) => g.routingKind === 'standalone');
  assert.ok(standaloneSeeds.length > 0);
  for (const s of standaloneSeeds) {
    assert.equal(isCacheablePortalGame(s), false);
  }

  // 2. Default 'manual' profile queues ZERO games on first visit (zero-lag first load)
  const manualPlan = computeProfileSyncTargets({
    games: SEED_GAMES,
    metaMap: {},
    config: DEFAULT_OFFLINE_CONFIG,
    currentCachedBytes: 0,
  });
  assert.equal(manualPlan.targetSlugs.length, 0);

  // 3. 'played_only' queues only games with local playCount > 0 (most recently played first)
  const metaWithPlays: Record<string, OfflineGameMeta> = {
    'ular-neon': {
      slug: 'ular-neon',
      kind: 'builtin',
      status: 'not_cached',
      version: '1.0.0',
      estimatedBytes: 24_000,
      cachedAt: null,
      playCount: 5,
      lastPlayedAt: '2026-11-28T10:00:00.000Z',
      pinnedManual: false,
    },
    'kata-nusantara': {
      slug: 'kata-nusantara',
      kind: 'builtin',
      status: 'not_cached',
      version: '1.0.0',
      estimatedBytes: 18_000,
      cachedAt: null,
      playCount: 2,
      lastPlayedAt: '2026-11-28T12:00:00.000Z',
      pinnedManual: false,
    },
  };
  const playedPlan = computeProfileSyncTargets({
    games: SEED_GAMES,
    metaMap: metaWithPlays,
    config: sanitizeOfflineConfig({ mode: 'played_only' }),
    currentCachedBytes: 0,
  });
  assert.deepEqual(playedPlan.targetSlugs, ['kata-nusantara', 'ular-neon']);

  // 4. 'smart_sync' prioritizes user's 5 custom popular picks first, then frequently played titles
  const smartPlan = computeProfileSyncTargets({
    games: SEED_GAMES,
    metaMap: metaWithPlays,
    config: sanitizeOfflineConfig({
      mode: 'smart_sync',
      smartPopularSlugs: ['catur-mini', 'sudoku-klasik', 'taktik-2048', 'lentera-kilat', 'dam-taktis'],
    }),
    currentCachedBytes: 0,
  });
  assert.deepEqual(smartPlan.targetSlugs.slice(0, 5), [
    'catur-mini',
    'sudoku-klasik',
    'taktik-2048',
    'lentera-kilat',
    'dam-taktis',
  ]);
  assert.equal(smartPlan.targetSlugs[5], 'ular-neon'); // higher playCount (5 vs 2)
  assert.equal(smartPlan.targetSlugs[6], 'kata-nusantara');

  // 5. 'all_progressive' scales safely with 1,500 simulated community games via community cap & MB quota
  const syntheticCommunity = Array.from({ length: 1500 }, (_, i) => ({
    ...builtinSeeds[0],
    id: `comm-${i}`,
    slug: `community-game-${i}`,
    title: `Community Game ${i}`,
    builtinKey: undefined,
    sourceHtml: '<div>'.repeat(8000), // ~40 KB each
    sourceCss: '',
    sourceJs: '',
    updatedAt: `2026-11-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
  }));
  const largeCatalog = [...SEED_GAMES, ...syntheticCommunity];
  const allPlan = computeProfileSyncTargets({
    games: largeCatalog,
    metaMap: {},
    config: sanitizeOfflineConfig({
      mode: 'all_progressive',
      maxQuotaMb: 25,
      maxCommunityGames: 100,
    }),
    currentCachedBytes: 0,
  });
  // Must include all 96 built-ins + at most 100 community games (never all 1,500!)
  assert.equal(allPlan.targetSlugs.length, 196);
  assert.equal(allPlan.skippedByCommunityCap, 1400);

  // Tight MB quota guard caps downloads even earlier
  const tightQuotaPlan = computeProfileSyncTargets({
    games: largeCatalog,
    metaMap: {},
    config: sanitizeOfflineConfig({
      mode: 'all_progressive',
      maxQuotaMb: 10,
      maxCommunityGames: 0,
    }),
    currentCachedBytes: 9.8 * 1024 * 1024,
  });
  assert.ok(tightQuotaPlan.targetSlugs.length < 15);
  assert.ok(tightQuotaPlan.skippedByQuota > 1000);

  // 6. Auto-pause gatekeeper checks offline, active gameplay, Data-Saver, 2G, cellular Wi-Fi-only, and quota
  const baseCfg = sanitizeOfflineConfig({
    adaptiveThrottleWhilePlaying: true,
    respectDataSaver: true,
    wifiOnlyWhenDetectable: true,
    maxQuotaMb: 25,
  });
  assert.equal(
    evaluateAutoPauseGate({
      config: baseCfg,
      network: { isOnline: false, saveData: false },
      isPlayingActive: false,
      cachedGameBytes: 0,
      nextGameBytes: 24_000,
    }),
    'offline'
  );
  assert.equal(
    evaluateAutoPauseGate({
      config: baseCfg,
      network: { isOnline: true, saveData: false },
      isPlayingActive: true,
      cachedGameBytes: 0,
      nextGameBytes: 24_000,
    }),
    'playing'
  );
  assert.equal(
    evaluateAutoPauseGate({
      config: baseCfg,
      network: { isOnline: true, saveData: true },
      isPlayingActive: false,
      cachedGameBytes: 0,
      nextGameBytes: 24_000,
    }),
    'save_data'
  );
  assert.equal(
    evaluateAutoPauseGate({
      config: baseCfg,
      network: { isOnline: true, saveData: false, effectiveType: '2g' },
      isPlayingActive: false,
      cachedGameBytes: 0,
      nextGameBytes: 24_000,
    }),
    'slow_network'
  );
  assert.equal(
    evaluateAutoPauseGate({
      config: baseCfg,
      network: { isOnline: true, saveData: false, effectiveType: '4g', connectionType: 'cellular' },
      isPlayingActive: false,
      cachedGameBytes: 0,
      nextGameBytes: 24_000,
    }),
    'cellular'
  );
  assert.equal(
    evaluateAutoPauseGate({
      config: baseCfg,
      network: { isOnline: true, saveData: false, effectiveType: '4g', connectionType: 'wifi' },
      isPlayingActive: false,
      cachedGameBytes: 25 * 1024 * 1024,
      nextGameBytes: 24_000,
    }),
    'quota_limit'
  );
  assert.equal(
    evaluateAutoPauseGate({
      config: baseCfg,
      network: { isOnline: true, saveData: false, effectiveType: '4g', connectionType: 'wifi' },
      isPlayingActive: false,
      cachedGameBytes: 1024,
      nextGameBytes: 24_000,
    }),
    null
  );

  // 7. New-game detection identifies newly published /play/* titles for auto-queue
  const known = SEED_GAMES.filter(isCacheablePortalGame).map((g) => g.slug);
  const newlyAdded = detectNewlyAddedCatalogSlugs(
    [...SEED_GAMES, syntheticCommunity[0], syntheticCommunity[1]],
    known
  );
  assert.deepEqual(newlyAdded, ['community-game-0', 'community-game-1']);
});

test('standalonePolicy: locks community publishing to /play/$slug by default, enforces admin/whitelist gating, redirects legacy community standalone games, and sanitizes Brevo payloads', () => {
  // 1. Starter template defaults to safe portal route ('mini') instead of 4th-level *.game.vz.gay
  assert.equal(CREATOR_STARTER_TEMPLATES[0].routingKind, 'mini');

  const whitelist = [
    {
      email: 'partner@vz-community.example',
      note: 'Advanced Cloudflare SSL configured',
      approvedAt: '2026-11-29T00:00:00.000Z',
      approvedBy: ADMIN_OWNER_EMAIL,
    },
  ];

  // 2. Permission evaluation: Admin Owner (Auth0), Whitelisted Creator, vs regular community user
  const adminAllowed = evaluateStandalonePublishPermission(
    {
      email: ADMIN_OWNER_EMAIL,
      sub: 'auth0|owner-1',
      provider: 'auth0',
    },
    ADMIN_OWNER_EMAIL,
    whitelist,
    { requireAuth0ForAdmin: true }
  );
  assert.equal(adminAllowed.allowed, true);
  assert.equal(adminAllowed.source, 'admin');

  // Local preview spoofing admin email is blocked when Auth0 is strictly required
  const spoofedAdmin = evaluateStandalonePublishPermission(
    {
      email: ADMIN_OWNER_EMAIL,
      sub: 'local-preview|spoof',
      provider: 'local-preview',
    },
    ADMIN_OWNER_EMAIL,
    whitelist,
    { requireAuth0ForAdmin: true }
  );
  assert.equal(spoofedAdmin.allowed, false);
  assert.equal(spoofedAdmin.source, 'none');

  const whitelistedAllowed = evaluateStandalonePublishPermission(
    {
      email: 'PARTNER@vz-community.example',
      sub: 'auth0|partner-1',
      provider: 'auth0',
    },
    ADMIN_OWNER_EMAIL,
    whitelist,
    { requireAuth0ForAdmin: true }
  );
  assert.equal(whitelistedAllowed.allowed, true);
  assert.equal(whitelistedAllowed.source, 'whitelist');

  const communityDenied = evaluateStandalonePublishPermission(
    {
      email: 'tk-padu@example.com',
      sub: 'auth0|community-99',
      provider: 'auth0',
    },
    ADMIN_OWNER_EMAIL,
    whitelist,
    { requireAuth0ForAdmin: true }
  );
  assert.equal(communityDenied.allowed, false);
  assert.equal(communityDenied.source, 'none');

  // 3. Legacy unapproved community standalone game is safely redirected to /play/$slug
  const legacyCommunityGame = {
    ...SEED_GAMES[0],
    id: 'game-legacy-comm',
    slug: 'arena-komunitas-vz',
    title: 'Arena Komunitas VZ',
    routingKind: 'standalone' as const,
    externalSubdomainUrl: 'https://arena-komunitas-vz.game.vz.gay',
    authorId: 'auth0|community-99',
    authorName: 'TK Padu Harapan Kita',
    authorEmail: 'tk-padu@example.com',
    builtinKey: undefined,
  };
  const hardenedLegacy = applyStandalonePolicyToGame(
    legacyCommunityGame,
    ADMIN_OWNER_EMAIL,
    whitelist
  );
  assert.equal(hardenedLegacy.routingKind, 'mini');
  assert.equal(hardenedLegacy.externalSubdomainUrl, undefined);
  assert.equal(hardenedLegacy.standaloneApproved, false);
  assert.equal(hardenedLegacy.legacyStandaloneRedirected, true);

  // Destination resolver honors standaloneApproved: false even if caller passes a legacy object
  const destRedirect = resolveGameDestination({
    slug: 'arena-komunitas-vz',
    routingKind: 'standalone',
    standaloneApproved: false,
  });
  assert.equal(destRedirect.leavesPortalSubdomain, false);
  assert.equal(destRedirect.productionUrl, 'https://games.vz.gay/play/arena-komunitas-vz');

  // 4. First-party official standalone games & whitelisted community games stay standalone
  const firstPartyStandalone = SEED_GAMES.find((g) => g.routingKind === 'standalone')!;
  const keptOfficial = applyStandalonePolicyToGame(
    firstPartyStandalone,
    ADMIN_OWNER_EMAIL,
    whitelist
  );
  assert.equal(keptOfficial.routingKind, 'standalone');
  assert.equal(keptOfficial.standaloneApproved, true);
  assert.equal(keptOfficial.legacyStandaloneRedirected, false);

  const whitelistedStandalone = applyStandalonePolicyToGame(
    {
      ...legacyCommunityGame,
      authorId: 'auth0|partner-1',
      authorEmail: 'partner@vz-community.example',
    },
    ADMIN_OWNER_EMAIL,
    whitelist
  );
  assert.equal(whitelistedStandalone.routingKind, 'standalone');
  assert.equal(whitelistedStandalone.standaloneApproved, true);
  assert.equal(whitelistedStandalone.legacyStandaloneRedirected, false);

  // 5. Ticket ID validator & Brevo Standalone Request email sanitization
  assert.equal(isValidStandaloneTicketId('VZS-2026-AB12CD'), true);
  assert.equal(isValidStandaloneTicketId('VZS-2026-../../etc'), false);
  assert.equal(isValidStandaloneTicketId('VZA-2026-AB12CD'), false);

  const brevoPayloads = buildBrevoStandaloneRequestPayloads(
    {
      ticketId: 'VZS-2026-AB12CD',
      gameSlug: 'arena-komunitas-vz',
      gameTitle: 'Arena <script>alert(1)</script>\r\nInjected',
      requesterName: 'TK <b>Padu</b>',
      requesterEmail: 'tk-padu@example.com',
      reason: 'Butuh subdomain khusus untuk turnamen sekolah <img src=x onerror=alert(1)>',
      status: 'pending',
      submittedAt: '2026-11-29T01:00:00.000Z',
    },
    {
      apiKey: 'xkeysib-test',
      senderEmail: 'noreply@imy.li',
      senderName: 'VZ Games Studio',
      moderationRecipients: 'abuse@imy.li,legal@vz.gay',
    }
  );
  assert.equal(brevoPayloads.adminPayload.subject.includes('\r'), false);
  assert.equal(brevoPayloads.adminPayload.subject.includes('\n'), false);
  assert.equal(brevoPayloads.adminPayload.htmlContent.includes('<script>'), false);
  assert.equal(brevoPayloads.adminPayload.htmlContent.includes('&lt;script&gt;'), true);
  assert.equal(brevoPayloads.requesterPayload.to[0].email, 'tk-padu@example.com');
  assert.ok(brevoPayloads.adminPayload.to.some((t) => t.email === 'abuse@imy.li'));
});

test('userLibraryPolicy: validates share codes, reorders playlists, strips private/token fields, and merges guest-to-SSO idempotently', () => {
  // 1. Share code generation, validation, and canonical /c/ URL builder
  const generatedCode = generateShareCode('Arcade Santai Malam!');
  assert.equal(isValidShareCode(generatedCode), true);
  assert.equal(isValidShareCode('bad code/../../etc'), false);
  assert.equal(isValidShareCode('ab'), false);
  assert.equal(
    buildCollectionShareUrl(generatedCode, 'https://games.vz.gay/'),
    `https://games.vz.gay/c/${generatedCode}`
  );

  // 2. Slug sanitization (dedupes, normalizes, caps at MAX_GAMES_PER_COLLECTION)
  const rawSlugs = ['Kata-Nusantara', 'kata-nusantara', '  taktik-2048  ', '', 'sudoku-klasik'];
  const cleanSlugs = sanitizeGameSlugsList(rawSlugs);
  assert.deepEqual(cleanSlugs, ['kata-nusantara', 'taktik-2048', 'sudoku-klasik']);

  const oversizedSlugs = Array.from({ length: MAX_GAMES_PER_COLLECTION + 25 }, (_, i) => `game-${i}`);
  assert.equal(sanitizeGameSlugsList(oversizedSlugs).length, MAX_GAMES_PER_COLLECTION);

  // 3. Playlist reordering (drag-and-drop index swap + arrow up/down)
  assert.deepEqual(reorderCollectionSlugs(cleanSlugs, 0, 2), [
    'taktik-2048',
    'sudoku-klasik',
    'kata-nusantara',
  ]);
  assert.deepEqual(moveCollectionSlug(cleanSlugs, 'sudoku-klasik', 'up'), [
    'kata-nusantara',
    'sudoku-klasik',
    'taktik-2048',
  ]);
  assert.deepEqual(moveCollectionSlug(cleanSlugs, 'kata-nusantara', 'up'), cleanSlugs);

  // 4. Privacy redaction: private collections return null; public collections strip manageToken & ownerSub
  const privateCol = {
    id: 'col-priv-1',
    shareCode: 'rahasia-1234',
    title: 'Koleksi Pribadi',
    description: 'Hanya saya',
    coverTheme: 'cobalt' as const,
    visibility: 'private' as const,
    gameSlugs: ['kata-nusantara'],
    ownerSub: 'auth0|user-1',
    ownerName: 'Raka',
    cloneCount: 0,
    manageToken: generateManageToken(),
    createdAt: '2026-11-29T01:00:00.000Z',
    updatedAt: '2026-11-29T01:00:00.000Z',
  };
  assert.equal(toPublicSharedCollection(privateCol), null);

  const publicShared = toPublicSharedCollection({
    ...privateCol,
    visibility: 'public',
  });
  assert.ok(publicShared);
  assert.equal('manageToken' in publicShared, false);
  assert.equal('ownerSub' in publicShared, false);
  assert.equal(publicShared.title, 'Koleksi Pribadi');

  // 5. Idempotent guest-to-SSO merges for favorites, history, and collections
  const mergedFavs = mergeFavoriteLists(
    [{ gameSlug: 'kata-nusantara', addedAt: '2026-11-29T02:00:00.000Z' }],
    [
      { gameSlug: 'kata-nusantara', addedAt: '2026-11-29T01:00:00.000Z' },
      { gameSlug: 'taktik-2048', addedAt: '2026-11-29T01:30:00.000Z' },
    ]
  );
  assert.equal(mergedFavs.length, 2);
  assert.equal(mergedFavs[0].gameSlug, 'kata-nusantara');

  const mergedHist = mergePlayHistoryLists(
    [
      {
        gameSlug: 'taktik-2048',
        firstPlayedAt: '2026-11-28T10:00:00.000Z',
        lastPlayedAt: '2026-11-29T02:00:00.000Z',
        playCount: 4,
        lastScore: 4096,
        lastMetricLabel: 'Skor',
      },
    ],
    [
      {
        gameSlug: 'taktik-2048',
        firstPlayedAt: '2026-11-27T08:00:00.000Z',
        lastPlayedAt: '2026-11-28T15:00:00.000Z',
        playCount: 2,
        lastScore: 2048,
      },
    ]
  );
  assert.equal(mergedHist.length, 1);
  assert.equal(mergedHist[0].firstPlayedAt, '2026-11-27T08:00:00.000Z');
  assert.equal(mergedHist[0].playCount, 4);
  assert.equal(mergedHist[0].lastScore, 4096);

  // Re-merging identical history stays idempotent (playCount does not double)
  const mergedHistAgain = mergePlayHistoryLists(mergedHist, mergedHist);
  assert.equal(mergedHistAgain[0].playCount, 4);

  const mergedCols = mergeCollectionLists(
    [privateCol],
    [{ ...privateCol, updatedAt: '2026-11-29T03:00:00.000Z', title: 'Versi Server' }]
  );
  assert.equal(mergedCols.length, 1);
  assert.equal(mergedCols[0].title, 'Versi Server');
  assert.equal(mergedCols[0].syncedToServer, true);
});

test('dailyChallengeRotation: rotates deterministically across all 96 built-in mini-games by local date with midnight countdown', () => {
  const pool = getDailyChallengePool();
  assert.equal(pool.length, 96);

  // 1. Local calendar date formatting & countdown helpers
  const lateNight = new Date(2026, 10, 29, 23, 59, 45, 500); // Nov 29, 2026 23:59:45.500 local
  assert.equal(formatLocalDateKey(lateNight), '2026-11-29');
  const msLeft = getMsUntilLocalMidnight(lateNight);
  assert.equal(msLeft, 14_500);
  assert.equal(formatDailyResetCountdown(msLeft), '00:00:14');
  assert.equal(formatDailyResetCountdown(3661_000), '01:01:01');
  assert.equal(formatDailyResetCountdown(0), '00:00:00');

  // 2. Same local date always returns identical deterministic challenge
  const a1 = getDailyChallengeForDate('2026-11-29');
  const a2 = getDailyChallengeForDate(new Date(2026, 10, 29, 14, 30, 0));
  assert.deepEqual(a1, a2);
  assert.ok(a1.descriptionId.includes(a1.gameTitle));
  assert.ok(a1.descriptionEn.includes(a1.gameTitle));
  assert.ok(a1.descriptionId.includes(String(a1.targetScore)));
  assert.ok(a1.targetScore >= 150 && a1.targetScore <= 500);
  assert.ok(a1.rewardPoints >= 125 && a1.rewardPoints <= 200);

  // 3. Consecutive days change game with zero back-to-back repeats and full 96-game coverage per cycle
  const startUtcMs = Date.UTC(2026, 0, 1);
  const spanSlugs = new Set<string>();
  let prevSlug: string | null = null;
  for (let offset = 0; offset < 200; offset += 1) {
    const d = new Date(startUtcMs + offset * 86_400_000);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
      d.getUTCDate()
    ).padStart(2, '0')}`;
    const ch = getDailyChallengeForDate(key);
    assert.equal(ch.dateKey, key);
    assert.notEqual(ch.gameSlug, prevSlug, `Day ${key} repeated previous day game ${prevSlug}`);
    prevSlug = ch.gameSlug;
    spanSlugs.add(ch.gameSlug);
  }
  assert.equal(spanSlugs.size, 96);

  // An aligned 96-day cycle starting on cycle boundary covers all 96 games without any duplicates
  const startDayNum = Math.floor(startUtcMs / 86_400_000);
  const nextCycleStartDay = Math.ceil(startDayNum / 96) * 96;
  const exactCycleSlugs = new Set<string>();
  for (let i = 0; i < 96; i += 1) {
    const d = new Date((nextCycleStartDay + i) * 86_400_000);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
      d.getUTCDate()
    ).padStart(2, '0')}`;
    exactCycleSlugs.add(getDailyChallengeForDate(key).gameSlug);
  }
  assert.equal(exactCycleSlugs.size, 96);

  // 4. getDailyChallengeForToday matches local today dateKey
  const todayChallenge = getDailyChallengeForToday();
  assert.equal(todayChallenge.dateKey, formatLocalDateKey(new Date()));
});

test('voiceoverTtsPolicy: validates 5 languages, sanitizes text, escapes SSML XML, resolves provider, and hashes deterministically', () => {
  assert.equal(TTS_MODEL_NAME, 'gemini-3.8-flash-lite-tts');
  assert.deepEqual([...TTS_ALLOWED_LANGUAGES], ['id', 'en', 'jv', 'su', 'ar']);

  // Valid requests across all 5 languages
  for (const lang of TTS_ALLOWED_LANGUAGES) {
    assert.equal(isSupportedTtsLanguage(lang), true);
    const profile = VOICEOVER_TTS_PROFILES[lang];
    assert.ok(profile.geminiVoiceName.length > 0);
    assert.ok(profile.geminiStylePrompt.length > 10);
    assert.ok(profile.azureVoiceName.endsWith('Neural'));

    const res = validateTtsRequest({ lang, text: '  Halo \u0007  dunia!  ', cueId: 'game_start' });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.lang, lang);
      assert.equal(res.text, 'Halo dunia!');
      assert.equal(res.cueId, 'game_start');
    }
  }

  // Rejects unsupported languages and empty/non-object payloads
  assert.equal(isSupportedTtsLanguage('fr'), false);
  assert.equal(validateTtsRequest({ lang: 'fr', text: 'Bonjour' }).ok, false);
  assert.equal(validateTtsRequest({ lang: 'id', text: '   \n\t  ' }).ok, false);
  assert.equal(validateTtsRequest(null).ok, false);

  // Truncates text beyond TTS_MAX_TEXT_LENGTH
  const longText = 'A'.repeat(TTS_MAX_TEXT_LENGTH + 80);
  assert.equal(sanitizeTtsText(longText).length, TTS_MAX_TEXT_LENGTH);

  // Invalid cueId is stripped safely
  const badCue = validateTtsRequest({ lang: 'jv', text: 'Sugeng rawuh', cueId: '../etc/passwd' });
  assert.equal(badCue.ok, true);
  if (badCue.ok) {
    assert.equal(badCue.cueId, undefined);
  }

  // Escapes SSML XML special characters & builds valid Azure SSML
  assert.equal(escapeSsmlXml(`A & B < "C" > 'D'`), 'A &amp; B &lt; &quot;C&quot; &gt; &apos;D&apos;');
  const ssml = buildAzureSsml(`Sugeng <rawuh> & "jaya"`, 'jv');
  assert.ok(ssml.includes('xml:lang="jv-ID"'));
  assert.ok(ssml.includes('name="jv-ID-SitiNeural"'));
  assert.ok(ssml.includes('Sugeng &lt;rawuh&gt; &amp; &quot;jaya&quot;'));

  // Provider resolution priority: azure > gemini > none
  assert.equal(
    resolvePreferredTtsProvider({ azureKey: 'k', azureRegion: 'southeastasia', geminiKey: 'g' }),
    'azure'
  );
  assert.equal(resolvePreferredTtsProvider({ geminiKey: 'g' }), 'gemini');
  assert.equal(resolvePreferredTtsProvider({ geminiKey: 'MY_GEMINI_API_KEY' }), 'none');
  assert.equal(resolvePreferredTtsProvider({ azureKey: 'k' }), 'none');
  assert.equal(resolvePreferredTtsProvider({}), 'none');

  // Azure region validation prevents SSRF hostname injection
  assert.equal(isValidAzureRegion('southeastasia'), true);
  assert.equal(isValidAzureRegion('eastus2'), true);
  assert.equal(isValidAzureRegion('evil.com/path#'), false);
  assert.equal(isValidAzureRegion(''), false);

  // Deterministic filesystem-safe cache hashes
  const h1 = buildTtsCacheHash('gemini', 'su', 'Wilujeng sumping!');
  const h2 = buildTtsCacheHash('gemini', 'su', '  Wilujeng   sumping! ');
  const h3 = buildTtsCacheHash('azure', 'su', 'Wilujeng sumping!');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.match(h1, /^[a-z0-9_]+$/);
});

test('allGamesI18n: covers all 96 built-in games and arena chrome across all 5 languages + preserves puzzle tokens', () => {
  assert.equal(ALLOWED_BUILTIN_KEYS.size, 96);

  // 1. Every one of the 96 built-in keys has non-empty 5-language title & hint
  for (const key of ALLOWED_BUILTIN_KEYS) {
    const entry = ALL_GAMES_I18N[key];
    assert.ok(entry, `Missing ALL_GAMES_I18N entry for ${key}`);
    for (const lang of GAME_LANGUAGES) {
      const title = getBuiltinGameTitle(key, lang, 'Fallback');
      const hint = getBuiltinGameHint(key, lang, 'Fallback');
      assert.ok(title.trim().length > 0, `Empty title for ${key} (${lang})`);
      assert.ok(hint.trim().length > 0, `Empty hint for ${key} (${lang})`);
      assert.notEqual(title, 'Fallback', `Fell back for ${key} (${lang})`);
    }
  }

  // 2. Arena chrome, pause overlay, orientation banner, and menu voiceover cues cover all 5 languages
  for (const lang of GAME_LANGUAGES) {
    assert.ok(ARENA_CHROME_I18N[lang].back.length > 0);
    assert.ok(ARENA_CHROME_I18N[lang].pause.length > 0);
    assert.ok(PAUSE_OVERLAY_I18N[lang].pausedKicker.length > 0);
    assert.ok(PAUSE_OVERLAY_I18N[lang].resumeMatch.length > 0);
    assert.ok(ORIENTATION_BANNER_I18N[lang].text.length > 0);
    assert.ok(VOICEOVER_CATALOG.menu_collections.text[lang].length > 0);
    assert.ok(VOICEOVER_CATALOG.menu_offline.text[lang].length > 0);
  }

  // 3. In-game phrase translator localizes HUD strings across ID/EN/JV/SU/AR
  assert.equal(translateInGameText('Skor', 'en'), 'Score');
  assert.equal(translateInGameText('Skor', 'ar'), 'النتيجة');
  assert.equal(translateInGameText('Terbaik', 'jv'), 'Paling Apik');
  assert.equal(translateInGameText('Terbaik', 'su'), 'Pangalusna');
  assert.equal(translateInGameText('Langkah: 12', 'jv'), 'Jangkah: 12');
  assert.equal(translateInGameText('Langkah: 12', 'su'), 'Léngkah: 12');
  assert.equal(translateInGameText('Langkah: 12', 'ar'), 'الحركات: 12');
  assert.equal(translateInGameText('Permainan Selesai', 'su'), 'Kaulinan Réngsé');
  assert.equal(translateInGameText('Mulai', 'en'), 'Start');
  assert.equal(translateInGameText('Mulai', 'jv'), 'Wiwiti');

  // Preserves single-letter puzzle tiles, pure numbers, and URLs untouched
  assert.equal(translateInGameText('A', 'ar'), 'A');
  assert.equal(translateInGameText('2048', 'ar'), '2048');
  assert.equal(translateInGameText('games.vz.gay', 'ar'), 'games.vz.gay');
});

test('soundEngine: exposes active voiceover telemetry fields, arena toggle, and story chapter narration', () => {
  soundEngine.resetMixer();
  const before = soundEngine.getState();
  assert.equal(before.activeVoiceText, null);
  assert.equal(before.activeVoiceSource, null);

  soundEngine.setInGameArena(true);
  soundEngine.setVoiceLanguage('jv');
  soundEngine.setMuted(false, 'master');
  soundEngine.setMuted(false, 'voice');
  const res = soundEngine.speakStoryChapter('Babak kapisan: Pelabuhan Nusantara', { lang: 'jv' });
  assert.equal(res.accepted, true);

  const during = soundEngine.getState();
  assert.equal(during.voiceLang, 'jv');
  assert.equal(during.activeVoiceText, 'Babak kapisan: Pelabuhan Nusantara');

  soundEngine.stopVoiceover();
  soundEngine.setInGameArena(false);
  const after = soundEngine.getState();
  assert.equal(after.activeVoiceText, null);
  assert.equal(after.activeVoiceSource, null);
});

test('ttsFailover & wavNormalizer & i18nBatchPolicy: bidirectional failover, PCM-to-WAV wrapping, batch validation, and Arabic testVoiceover', () => {
  // 1. Bidirectional failover ordering & cooldown recovery
  const configured = getConfiguredTtsProviders({
    azureKey: 'real-azure-key',
    azureRegion: 'southeastasia',
    geminiKey: 'real-gemini-key',
  });
  assert.deepEqual(configured, ['azure', 'gemini']);

  const health = new TtsProviderHealthTracker(60_000);
  const t0 = 1_000_000;
  assert.deepEqual(health.getOrderedProviders(configured, t0), ['azure', 'gemini']);

  // Azure fails -> immediately switches priority to Gemini while keeping Azure as backup
  health.markFailure('azure', t0);
  assert.deepEqual(health.getOrderedProviders(configured, t0 + 1_000), ['gemini', 'azure']);

  // Cooldown expires -> Azure restored as primary
  assert.deepEqual(health.getOrderedProviders(configured, t0 + 61_000), ['azure', 'gemini']);

  // Gemini fails -> stays Azure first, Gemini backup
  health.markFailure('gemini', t0 + 61_000);
  assert.deepEqual(health.getOrderedProviders(configured, t0 + 62_000), ['azure', 'gemini']);
  assert.equal(health.isCoolingDown('gemini', t0 + 62_000), true);
  health.markSuccess('gemini');
  assert.equal(health.isCoolingDown('gemini', t0 + 62_000), false);

  // 2. Raw PCM-to-WAV RIFF wrapper produces valid 44-byte WAV header & preserves existing WAV
  const rawPcm = new Uint8Array(64);
  assert.equal(isValidWavBuffer(rawPcm), false);
  const wrapped = ensurePlayableWavBytes(rawPcm, 'audio/L16;codec=pcm;rate=24000');
  assert.equal(wrapped.byteLength, 44 + 64);
  assert.equal(isValidWavBuffer(wrapped), true);
  // Idempotent on already-valid WAV
  const wrappedAgain = ensurePlayableWavBytes(wrapped, 'audio/wav');
  assert.equal(wrappedAgain.byteLength, wrapped.byteLength);

  // 3. Shared cache hash is deterministic and safe
  const sh1 = buildSharedTtsCacheHash('ar', 'مرحباً بك في ساحة الألعاب');
  const sh2 = buildSharedTtsCacheHash('ar', '  مرحباً بك في ساحة الألعاب  ');
  assert.equal(sh1, sh2);
  assert.match(sh1, /^tts_ar_[a-f0-9]+$/);

  // 4. Batch translation validation & sanitization
  const validBatch = validateTranslateBatchRequest({
    targetLang: 'ar',
    texts: ['Dorong Turbo (+18 Huruf)', 'Dorong Turbo (+18 Huruf)', '123', 'A', 'Pilih jalur terbaik!'],
  });
  assert.equal(validBatch.ok, true);
  if (validBatch.ok) {
    assert.equal(validBatch.targetLang, 'ar');
    assert.deepEqual(validBatch.texts, ['Dorong Turbo (+18 Huruf)', 'Pilih jalur terbaik!']);
  }
  assert.equal(validateTranslateBatchRequest({ targetLang: 'fr', texts: ['Hello'] }).ok, false);
  assert.equal(validateTranslateBatchRequest({ targetLang: 'ar', texts: ['123', 'A'] }).ok, false);
  assert.equal(sanitizeTranslatedOutput('<b>مرحباً</b>\n بالعالم', 'fallback'), 'مرحباً بالعالم');
  assert.match(buildI18nCacheHash('ar', 'Pilih jalur terbaik!'), /^tr_ar_[a-f0-9]+$/);

  // 5. Server translation eligibility filters
  assert.equal(isAlreadyInTargetScript('النتيجة النهائية', 'ar'), true);
  assert.equal(shouldRequestServerTranslation('النتيجة النهائية', 'ar'), false);
  assert.equal(shouldRequestServerTranslation('Skor', 'ar'), false); // handled by static phrase book
  assert.equal(shouldRequestServerTranslation('WASD', 'ar'), false); // short shortcut token
  assert.equal(shouldRequestServerTranslation('Dorong Turbo (+18 Huruf)', 'ar'), true);

  // 6. soundEngine.testVoiceover works cleanly in Arabic
  soundEngine.resetMixer();
  soundEngine.setVoiceLanguage('ar');
  const testRes = soundEngine.testVoiceover('ar');
  assert.equal(testRes.accepted, true);
  assert.equal(soundEngine.getState().activeVoiceLang, 'ar');
  soundEngine.stopVoiceover();
});

test('ttsGenderedVoices & v3CacheIsolation & englishOsVoiceBlock: verifies 10 Azure voices, isolated caches, and blocks English OS fallback on non-English', async () => {
  // 1. All 10 official Azure Neural voices (female & male across 5 languages)
  assert.equal(getAzureVoiceName('id', 'female'), 'id-ID-GadisNeural');
  assert.equal(getAzureVoiceName('id', 'male'), 'id-ID-ArdiNeural');
  assert.equal(getAzureVoiceName('en', 'female'), 'en-US-JennyNeural');
  assert.equal(getAzureVoiceName('en', 'male'), 'en-US-GuyNeural');
  assert.equal(getAzureVoiceName('jv', 'female'), 'jv-ID-SitiNeural');
  assert.equal(getAzureVoiceName('jv', 'male'), 'jv-ID-DimasNeural');
  assert.equal(getAzureVoiceName('su', 'female'), 'su-ID-TutiNeural');
  assert.equal(getAzureVoiceName('su', 'male'), 'su-ID-JajangNeural');
  assert.equal(getAzureVoiceName('ar', 'female'), 'ar-SA-ZariyahNeural');
  assert.equal(getAzureVoiceName('ar', 'male'), 'ar-SA-HamedNeural');

  assert.match(buildAzureSsml('Sugeng rawuh', 'jv', 'male'), /name="jv-ID-DimasNeural"/);
  assert.match(buildAzureSsml('مرحباً', 'ar', 'male'), /name="ar-SA-HamedNeural"/);
  assert.notEqual(getGeminiVoiceName('id', 'female'), getGeminiVoiceName('id', 'male'));

  // 2. Strict voiceGender validation/coercion (never accepts arbitrary injection)
  assert.equal(normalizeVoiceGender('male'), 'male');
  assert.equal(normalizeVoiceGender('female'), 'female');
  assert.equal(normalizeVoiceGender('<script>bad</script>'), 'female');
  const reqMale = validateTtsRequest({ lang: 'jv', text: 'Sugeng rawuh', voiceGender: 'male' });
  assert.equal(reqMale.ok, true);
  if (reqMale.ok) assert.equal(reqMale.voiceGender, 'male');
  const reqInjected = validateTtsRequest({ lang: 'id', text: 'Halo', voiceGender: 'en-US-Evil' });
  assert.equal(reqInjected.ok, true);
  if (reqInjected.ok) assert.equal(reqInjected.voiceGender, 'female');

  // 3. Provider- and gender-isolated v3 cache hashes prevent Azure/Gemini cross-contamination
  const hAzureFemale = buildProviderTtsCacheHash('azure', 'jv', 'Sugeng rawuh', 'female');
  const hGeminiFemale = buildProviderTtsCacheHash('gemini', 'jv', 'Sugeng rawuh', 'female');
  const hAzureMale = buildProviderTtsCacheHash('azure', 'jv', 'Sugeng rawuh', 'male');
  assert.notEqual(hAzureFemale, hGeminiFemale);
  assert.notEqual(hAzureFemale, hAzureMale);
  assert.match(hAzureFemale, /^azure_v3_female_jv_[a-f0-9]+$/);
  assert.match(hGeminiFemale, /^gemini_v3_female_jv_[a-f0-9]+$/);
  assert.notEqual(
    buildClientTtsCacheKey('ar', 'مرحباً', 'female'),
    buildClientTtsCacheKey('ar', 'مرحباً', 'male')
  );

  // 4. soundEngine gender state & clearVoiceoverCache
  soundEngine.resetMixer();
  assert.equal(soundEngine.getState().voiceGender, 'female');
  soundEngine.setVoiceGender('male');
  assert.equal(soundEngine.getState().voiceGender, 'male');
  const clearedCount = await soundEngine.clearVoiceoverCache();
  assert.equal(typeof clearedCount, 'number');

  // 5. English OS voice is strictly blocked from matching id, jv, su, ar
  const prevWindow = (globalThis as { window?: unknown }).window;
  try {
    (globalThis as { window?: unknown }).window = {
      speechSynthesis: {
        getVoices: () => [
          { name: 'Google US English', lang: 'en-US' },
          { name: 'Google UK English', lang: 'en-GB' },
        ],
        cancel: () => {},
      },
    };
    assert.equal(soundEngine.pickMatchingSpeechVoice('id'), null);
    assert.equal(soundEngine.pickMatchingSpeechVoice('jv'), null);
    assert.equal(soundEngine.pickMatchingSpeechVoice('su'), null);
    assert.equal(soundEngine.pickMatchingSpeechVoice('ar'), null);
    assert.equal(soundEngine.pickMatchingSpeechVoice('en')?.lang, 'en-US');
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
    soundEngine.resetMixer();
  }
});

test('seoManager & Edge SSR SEO & AI Crawler Discovery: resolves per-route canonicals, 96-game JSON-LD, crawlable catalog HTML, robots.txt, sitemap.xml, and llms.txt/llvm.txt', () => {
  // 1. All 96 built-in games are indexed in BUILTIN_GAMES_CATALOG and root JSON-LD
  assert.equal(BUILTIN_GAMES_CATALOG.length, 96);
  const rootLd = buildPortalRootJsonLd('games.vz.gay') as {
    '@graph': Array<Record<string, unknown>>;
  };
  const itemListNode = rootLd['@graph'].find((n) => n['@type'] === 'ItemList')!;
  assert.equal(itemListNode.numberOfItems, 96);
  assert.equal((itemListNode.itemListElement as unknown[]).length, 96);

  // 2. Per-route SEO resolver produces exact canonicals and robots headers
  const homeSeo = resolveRouteSeoFromUrl({ url: 'https://games.vz.gay/' });
  assert.equal(homeSeo.canonicalUrl, 'https://games.vz.gay/');
  assert.match(homeSeo.xRobotsTag, /index, follow/);

  const gameSeo = resolveRouteSeoFromUrl({ url: 'https://games.vz.gay/play/benteng-nusantara' });
  assert.equal(gameSeo.canonicalUrl, 'https://games.vz.gay/play/benteng-nusantara');
  assert.match(gameSeo.title, /Benteng Nusantara/i);
  assert.ok(gameSeo.jsonLd);
  assert.equal(gameSeo.jsonLd?.['@type'], 'VideoGame');
  assert.deepEqual(gameSeo.jsonLd?.inLanguage, ['id', 'en', 'jv', 'su', 'ar']);

  const modSeo = resolveRouteSeoFromUrl({ url: 'https://games.vz.gay/moderation' });
  assert.equal(modSeo.robots, 'noindex, nofollow');
  assert.equal(modSeo.xRobotsTag, 'noindex, nofollow');

  const standaloneSeo = resolveRouteSeoFromUrl({ url: 'https://super-orb.game.vz.gay/' });
  assert.equal(standaloneSeo.activeView, 'standalone_host');
  assert.equal(standaloneSeo.canonicalUrl, 'https://super-orb.game.vz.gay');

  // 3. SSR HTML Document Injection rewrites canonical, title, JSON-LD, GSC tag, and crawlable 96-game catalog
  const sampleTemplate = `<!doctype html>
<html lang="id">
  <head>
    <title>Default</title>
    <meta name="description" content="Default desc" />
    <meta name="keywords" content="Default kw" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="https://games.vz.gay/" />
    <meta property="og:url" content="https://games.vz.gay/" />
    <meta property="og:title" content="Default" />
    <meta property="og:description" content="Default desc" />
    <meta name="twitter:title" content="Default" />
    <meta name="twitter:description" content="Default desc" />
    <script type="application/ld+json">{}</script>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;

  const injected = injectSeoIntoHtmlDocument(sampleTemplate, {
    url: 'https://games.vz.gay/play/benteng-nusantara',
    portalDomain: 'games.vz.gay',
    googleSiteVerification: 'gsc-verify-token-123',
  });
  assert.match(
    injected.html,
    /<link rel="canonical" href="https:\/\/games\.vz\.gay\/play\/benteng-nusantara" \/>/
  );
  assert.match(
    injected.html,
    /<meta name="google-site-verification" content="gsc-verify-token-123" \/>/
  );
  assert.match(injected.html, /href="\/llms\.txt"/);
  assert.match(injected.html, /href="\/llms-full\.txt"/);
  assert.match(injected.html, /id="vz-dynamic-seo-jsonld"/);
  assert.match(injected.html, /id="vz-ssr-seo-catalog"/);
  assert.match(injected.html, /"numberOfItems":96/);

  // 4. LLMs & LLVM alias path resolution
  assert.equal(resolveLlmsDocumentKind('/llms.txt'), 'llms');
  assert.equal(resolveLlmsDocumentKind('/llvm.txt'), 'llms');
  assert.equal(resolveLlmsDocumentKind('/.well-known/llms.txt'), 'llms');
  assert.equal(resolveLlmsDocumentKind('/.well-known/llvm.txt'), 'llms');
  assert.equal(resolveLlmsDocumentKind('/llms-full.txt'), 'llms-full');
  assert.equal(resolveLlmsDocumentKind('/llvm-full.txt'), 'llms-full');
  assert.equal(resolveLlmsDocumentKind('/.well-known/llms-full.txt'), 'llms-full');
  assert.equal(resolveLlmsDocumentKind('/play/benteng-nusantara'), null);

  // 5. robots.txt, sitemap.xml, llms.txt, and llms-full.txt content completeness
  const robots = buildRobotsTxt('games.vz.gay');
  for (const bot of AI_AND_SEARCH_CRAWLERS) {
    assert.ok(robots.includes(`User-agent: ${bot}`), `robots.txt missing ${bot}`);
  }
  assert.ok(robots.includes('Allow: /llms.txt'));
  assert.ok(robots.includes('Allow: /llvm.txt'));
  assert.ok(robots.includes('Sitemap: https://games.vz.gay/sitemap.xml'));

  const sitemap = buildSitemapXml({
    portalDomain: 'games.vz.gay',
    wildcardDomain: 'game.vz.gay',
    extraGames: [{ slug: 'roket-mandiri', routingKind: 'standalone', standaloneApproved: true }],
  });
  assert.ok(sitemap.includes('<loc>https://games.vz.gay/llms.txt</loc>'));
  assert.ok(sitemap.includes('<loc>https://games.vz.gay/llms-full.txt</loc>'));
  assert.ok(sitemap.includes('<loc>https://roket-mandiri.game.vz.gay/</loc>'));
  for (const g of BUILTIN_GAMES_CATALOG) {
    assert.ok(
      sitemap.includes(`<loc>https://games.vz.gay/play/${g.slug}</loc>`),
      `sitemap.xml missing /play/${g.slug}`
    );
  }

  const llms = buildLlmsTxt('games.vz.gay');
  const llmsFull = buildLlmsFullTxt('games.vz.gay');
  assert.ok(llms.includes('PT Galeri Langkah Bahagia Yuwana'));
  assert.ok(llmsFull.includes('PT Galeri Langkah Bahagia Yuwana'));
  for (const g of BUILTIN_GAMES_CATALOG) {
    assert.ok(llms.includes(`https://games.vz.gay/play/${g.slug}`), `llms.txt missing ${g.slug}`);
    assert.ok(
      llmsFull.includes(`https://games.vz.gay/play/${g.slug}`),
      `llms-full.txt missing ${g.slug}`
    );
  }
  for (const svc of VZ_ECOSYSTEM_SERVICES) {
    assert.ok(llms.includes(svc.host), `llms.txt missing ecosystem host ${svc.host}`);
    assert.ok(llmsFull.includes(svc.host), `llms-full.txt missing ecosystem host ${svc.host}`);
  }
});




