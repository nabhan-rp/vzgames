import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { SEED_GAMES, SEED_SCORES } from './src/data/seedGames';
import type {
  AbuseReportRecord,
  FavoriteItem,
  GameCollectionRecord,
  GameRecord,
  PlayHistoryEntry,
  ScoreEntry,
  StandaloneAccessRequestRecord,
  StandaloneWhitelistEntry,
} from './src/types/games';
import {
  ALLOWED_MULTIPLAYER_GAMES,
  MultiplayerRoomManager,
  validateHostCreationAuth,
  type MultiplayerGameType,
  type RoomSeat,
} from './src/utils/multiplayerEngine';
import {
  MAX_GAME_BUNDLE_BYTES,
  buildSandboxedGameDocument,
  normalizeSlug,
  sanitizeSafeUrl,
  validateGameSlug,
} from './src/utils/routingEngine';
import { normalizeAudiences, normalizeGameRecord } from './src/utils/gameRecordMapper';
import {
  isValidTicketId,
  parseRecipientList,
  resolveSenderConfig,
  sendBrevoAbuseEmails,
  sendBrevoStandaloneDecisionEmail,
  sendBrevoStandaloneRequestEmails,
} from './src/utils/brevoAbuseMailer';
import {
  applyStandalonePolicyToGame,
  evaluateStandalonePublishPermission,
  isValidStandaloneEmail,
  isValidStandaloneTicketId,
  normalizeStandaloneEmail,
} from './src/utils/standalonePolicy';
import {
  reconcileScoreBatch,
  sortScoresAuthoritative,
  type IncomingScoreSyncItem,
} from './src/utils/leaderboardReconciler';
import {
  MAX_COLLECTIONS_PER_USER,
  MAX_FAVORITES,
  MAX_HISTORY_ITEMS,
  generateCollectionId,
  generateManageToken,
  generateShareCode,
  isValidShareCode,
  normalizeFavoriteItem,
  normalizeGameCollectionRecord,
  normalizePlayHistoryEntry,
  sanitizeCollectionDescription,
  sanitizeCollectionTitle,
  sanitizeCoverTheme,
  sanitizeGameSlugsList,
  sanitizeShareCode,
  sanitizeVisibility,
  toPublicSharedCollection,
} from './src/utils/userLibraryPolicy';

import { GoogleGenAI, Type } from '@google/genai';
import {
  TRANSLATE_FALLBACK_MODEL_NAME,
  TRANSLATE_MODEL_NAME,
  TTS_FALLBACK_MODEL_NAME,
  TTS_MODEL_NAME,
  TtsProviderHealthTracker,
  VOICEOVER_TTS_PROFILES,
  buildAzureSsml,
  buildI18nCacheHash,
  buildProviderTtsCacheHash,
  ensurePlayableWavBytes,
  getConfiguredTtsProviders,
  getGeminiVoiceName,
  isUsableSecretValue,
  isValidAzureRegion,
  isValidWavBuffer,
  sanitizeTranslatedOutput,
  validateTranslateBatchRequest,
  validateTtsRequest,
  type ActiveTtsProviderId,
} from './src/utils/voiceoverTtsPolicy';
import {
  BUILTIN_GAME_BY_SLUG,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoIntoHtmlDocument,
  resolveLlmsDocumentKind,
  type SitemapExtraGameEntry,
} from './src/utils/seoManager';

const PORT = Number(process.env.PORT) || 3000;
const AUTH0_DOMAIN = process.env.AUTH0_DOMAIN || 'accounts.vz.gay';
const ADMIN_OWNER_EMAIL = (
  process.env.ADMIN_OWNER_EMAIL || 'nabhanraflipratama.id@gmail.com'
)
  .trim()
  .toLowerCase();
const DATA_DIR = path.resolve(process.cwd(), '.vz-games-data');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');
const TTS_CACHE_DIR = path.resolve(DATA_DIR, 'tts-cache');
const I18N_CACHE_DIR = path.resolve(DATA_DIR, 'i18n-cache');

let cachedGeminiClient: GoogleGenAI | null = null;
let cachedGeminiTtsClient: GoogleGenAI | null = null;
let cachedGeminiKeySnapshot = '';
function getGeminiServerClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!isUsableSecretValue(apiKey)) return null;
  if (!cachedGeminiClient || cachedGeminiKeySnapshot !== apiKey) {
    cachedGeminiKeySnapshot = apiKey;
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedGeminiTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { apiVersion: 'v1beta', headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedGeminiClient;
}

function getGeminiTtsServerClient(): GoogleGenAI | null {
  getGeminiServerClient();
  return cachedGeminiTtsClient;
}

const ttsHealthTracker = new TtsProviderHealthTracker(60_000);

const ttsRateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkTtsRateLimit(ip: string): boolean {
  const now = Date.now();
  const key = ip || 'local';
  const bucket = ttsRateBuckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    ttsRateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= 30) {
    return false;
  }
  bucket.count += 1;
  return true;
}

const i18nRateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkI18nRateLimit(ip: string): boolean {
  const now = Date.now();
  const key = ip || 'local';
  const bucket = i18nRateBuckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    i18nRateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= 30) {
    return false;
  }
  bucket.count += 1;
  return true;
}

interface StoreState {
  games: GameRecord[];
  scores: ScoreEntry[];
  abuseReports: AbuseReportRecord[];
  standaloneRequests: StandaloneAccessRequestRecord[];
  standaloneWhitelist: StandaloneWhitelistEntry[];
  userFavorites: Record<string, FavoriteItem[]>;
  userPlayHistory: Record<string, PlayHistoryEntry[]>;
  collections: GameCollectionRecord[];
}

function loadStore(): StoreState {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8')) as Partial<StoreState>;
      return {
        games: Array.isArray(parsed.games) && parsed.games.length > 0 ? parsed.games : [...SEED_GAMES],
        scores: Array.isArray(parsed.scores)
          ? sortScoresAuthoritative(parsed.scores)
          : sortScoresAuthoritative([...SEED_SCORES]),
        abuseReports: Array.isArray(parsed.abuseReports) ? parsed.abuseReports : [],
        standaloneRequests: Array.isArray(parsed.standaloneRequests) ? parsed.standaloneRequests : [],
        standaloneWhitelist: Array.isArray(parsed.standaloneWhitelist) ? parsed.standaloneWhitelist : [],
        userFavorites:
          parsed.userFavorites && typeof parsed.userFavorites === 'object'
            ? parsed.userFavorites
            : {},
        userPlayHistory:
          parsed.userPlayHistory && typeof parsed.userPlayHistory === 'object'
            ? parsed.userPlayHistory
            : {},
        collections: Array.isArray(parsed.collections) ? parsed.collections : [],
      };
    }
  } catch {
    // Fallback to clean seed state if file is unreadable
  }
  return {
    games: [...SEED_GAMES],
    scores: [...SEED_SCORES],
    abuseReports: [],
    standaloneRequests: [],
    standaloneWhitelist: [],
    userFavorites: {},
    userPlayHistory: {},
    collections: [],
  };
}

function saveStore(state: StoreState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path');
  }
  fs.writeFileSync(STORE_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

interface VerifiedActor {
  sub: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  provider: 'auth0' | 'local-preview';
}

// In-memory preview session token store (never hardcoded secrets)
const previewSessions = new Map<string, VerifiedActor>();

async function verifyAuth0Only(req: express.Request): Promise<VerifiedActor | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || previewSessions.has(token)) return null;

  try {
    const res = await fetch(`https://${AUTH0_DOMAIN}/userinfo`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      sub?: string;
      name?: string;
      nickname?: string;
      email?: string;
      email_verified?: boolean;
    };
    if (!data.sub) return null;
    return {
      sub: data.sub,
      name: data.name || data.nickname || 'VZ Creator',
      email: (data.email || '').trim().toLowerCase(),
      emailVerified: data.email_verified,
      provider: 'auth0',
    };
  } catch {
    return null;
  }
}

async function resolveActor(req: express.Request): Promise<VerifiedActor | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  // Check in-memory local preview session token first
  const localSession = previewSessions.get(token);
  if (localSession) return localSession;

  return verifyAuth0Only(req);
}

async function startServer() {
  const app = express();
  const store = loadStore();

  app.use(express.json({ limit: '2mb' }));

  // -------------------------------------------------------------------------
  // Auth preview session bootstrap (only active when Auth0 Client ID is unset)
  // -------------------------------------------------------------------------
  app.post('/api/auth/preview-session', (req, res) => {
    const rawName = String(req.body?.name || '').trim().slice(0, 60);
    const rawEmail = String(req.body?.email || '').trim().toLowerCase().slice(0, 120);
    if (!rawName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      res.status(400).json({ error: 'Nama dan alamat email SSO yang valid wajib diisi.' });
      return;
    }
    const token = crypto.randomBytes(24).toString('hex');
    const actor: VerifiedActor = {
      sub: `preview|${crypto.createHash('sha256').update(rawEmail).digest('hex').slice(0, 16)}`,
      name: rawName,
      email: rawEmail,
      provider: 'local-preview',
    };
    previewSessions.set(token, actor);
    res.status(201).json({ token, user: actor });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.toLowerCase().startsWith('bearer ')) {
      previewSessions.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // -------------------------------------------------------------------------
  // Health & SEO
  // -------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'vz-games',
      portalHost: process.env.APP_DOMAIN || 'games.vz.gay',
      wildcardHost: `*.${process.env.GAME_WILDCARD_DOMAIN || 'game.vz.gay'}`,
      totalGames: store.games.length,
    });
  });

  // -------------------------------------------------------------------------
  // 5-Language Neural Voiceover TTS Proxy (Azure Speech F0 / Gemini 3.8 Flash-Lite TTS)
  // -------------------------------------------------------------------------
  app.get('/api/voiceover/status', (_req, res) => {
    const configured = getConfiguredTtsProviders({
      azureKey: process.env.AZURE_SPEECH_KEY,
      azureRegion: process.env.AZURE_SPEECH_REGION,
      geminiKey: process.env.GEMINI_API_KEY,
    });
    const ordered = ttsHealthTracker.getOrderedProviders(configured);
    const azureConfigured = configured.includes('azure');
    const geminiConfigured = configured.includes('gemini');
    res.json({
      ok: true,
      azureConfigured,
      geminiConfigured,
      orderedProviders: ordered,
      failoverReady: azureConfigured && geminiConfigured,
      translateReady: geminiConfigured,
    });
  });

  app.post('/api/voiceover/tts', async (req, res) => {
    const validated = validateTtsRequest(req.body);
    if (!validated.ok) {
      res.status(400).json({ ok: false, error: validated.error });
      return;
    }

    const configured = getConfiguredTtsProviders({
      azureKey: process.env.AZURE_SPEECH_KEY,
      azureRegion: process.env.AZURE_SPEECH_REGION,
      geminiKey: process.env.GEMINI_API_KEY,
    });

    if (configured.length === 0) {
      res.setHeader('X-TTS-Fallback', 'browser');
      res.status(200).json({
        ok: false,
        configured: false,
        fallback: 'browser',
      });
      return;
    }

    const profile = VOICEOVER_TTS_PROFILES[validated.lang];
    const providerOrder = ttsHealthTracker.getOrderedProviders(configured);
    let wavBuffer: Buffer | null = null;
    let activeProvider: ActiveTtsProviderId = providerOrder[0];
    let servedFromCache = false;

    const resolveProviderCacheFile = (provider: ActiveTtsProviderId): string | null => {
      const cacheHash = buildProviderTtsCacheHash(
        provider,
        validated.lang,
        validated.text,
        validated.voiceGender
      );
      const target = path.resolve(TTS_CACHE_DIR, `${cacheHash}.wav`);
      if (!target.startsWith(TTS_CACHE_DIR + path.sep)) return null;
      return target;
    };

    const readProviderDiskCache = (provider: ActiveTtsProviderId): Buffer | null => {
      const file = resolveProviderCacheFile(provider);
      if (!file) return null;
      try {
        if (fs.existsSync(file)) {
          const cachedWav = fs.readFileSync(file);
          if (isValidWavBuffer(cachedWav)) {
            return cachedWav;
          }
        }
      } catch {
        // fall through to synthesize
      }
      return null;
    };

    // Fast path: check primary healthy provider disk cache before rate-limiting
    const primaryCacheHit = readProviderDiskCache(providerOrder[0]);
    if (primaryCacheHit) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-TTS-Provider', providerOrder[0]);
      res.setHeader('X-TTS-Voice-Gender', validated.voiceGender);
      res.setHeader('X-TTS-Cache', 'HIT');
      res.send(primaryCacheHit);
      return;
    }

    const clientIp =
      String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local')
        .split(',')[0]
        .trim();
    if (!checkTtsRateLimit(clientIp)) {
      res.status(429).json({ ok: false, error: 'Too many voiceover synthesis requests. Please retry shortly.' });
      return;
    }

    const synthesizeAzure = async (): Promise<Buffer | null> => {
      const region = (process.env.AZURE_SPEECH_REGION || '').trim();
      const key = (process.env.AZURE_SPEECH_KEY || '').trim();
      if (!isValidAzureRegion(region) || !isUsableSecretValue(key)) return null;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9_000);
      try {
        const azureRes = await fetch(
          `https://${encodeURIComponent(region)}.tts.speech.microsoft.com/cognitiveservices/v1`,
          {
            method: 'POST',
            headers: {
              'Ocp-Apim-Subscription-Key': key,
              'Content-Type': 'application/ssml+xml',
              'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm',
              'User-Agent': 'vz-games-voiceover',
            },
            body: buildAzureSsml(validated.text, validated.lang, validated.voiceGender),
            signal: controller.signal,
          }
        );
        if (!azureRes.ok) return null;
        const raw = new Uint8Array(await azureRes.arrayBuffer());
        const playable = ensurePlayableWavBytes(raw, 'audio/wav');
        return isValidWavBuffer(playable) ? Buffer.from(playable) : null;
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    };

    const synthesizeGemini = async (): Promise<Buffer | null> => {
      const ai = getGeminiTtsServerClient();
      if (!ai) return null;
      const modelsToTry = [TTS_MODEL_NAME, TTS_FALLBACK_MODEL_NAME];
      const geminiVoiceName = getGeminiVoiceName(validated.lang, validated.voiceGender);
      const genderHint = validated.voiceGender === 'male' ? 'male' : 'female';
      for (const modelName of modelsToTry) {
        const attempts: Array<Record<string, unknown>> = [
          {
            text: validated.text,
            speechMetadata: { style: `${profile.geminiStylePrompt} Natural ${genderHint} speaker.` },
          },
          {
            text: `Speak naturally in ${profile.languageNameEn}: ${validated.text}`,
          },
        ];
        for (const partPayload of attempts) {
          try {
            const response = await ai.models.generateContent({
              model: modelName,
              contents: [{ role: 'user', parts: [partPayload] }],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: geminiVoiceName,
                    },
                  },
                },
              },
            });
            const parts = response.candidates?.[0]?.content?.parts || [];
            const inline = parts.find(
              (p) => typeof p?.inlineData?.data === 'string' && p.inlineData.data.length > 0
            )?.inlineData;
            if (typeof inline?.data === 'string' && inline.data.length > 0) {
              const rawBytes = new Uint8Array(Buffer.from(inline.data, 'base64'));
              const playable = ensurePlayableWavBytes(rawBytes, inline.mimeType);
              if (isValidWavBuffer(playable)) {
                return Buffer.from(playable);
              }
            }
          } catch {
            // try next payload format or fallback model
          }
        }
      }
      return null;
    };

    // Provider-isolated cache & bidirectional automatic failover: Azure <-> Gemini
    for (const candidate of providerOrder) {
      const candidateCached = readProviderDiskCache(candidate);
      if (candidateCached) {
        wavBuffer = candidateCached;
        activeProvider = candidate;
        servedFromCache = true;
        break;
      }

      const result = candidate === 'azure' ? await synthesizeAzure() : await synthesizeGemini();
      if (result && isValidWavBuffer(result)) {
        wavBuffer = result;
        activeProvider = candidate;
        ttsHealthTracker.markSuccess(candidate);
        break;
      }
      ttsHealthTracker.markFailure(candidate);
    }

    if (!wavBuffer || !isValidWavBuffer(wavBuffer)) {
      res.setHeader('X-TTS-Fallback', 'browser');
      res.status(503).json({
        ok: false,
        error: 'Unable to synthesize neural voiceover at the moment.',
        fallback: 'browser',
      });
      return;
    }

    if (!servedFromCache) {
      const targetCacheFile = resolveProviderCacheFile(activeProvider);
      try {
        if (!fs.existsSync(TTS_CACHE_DIR)) {
          fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
        }
        if (targetCacheFile && targetCacheFile.startsWith(TTS_CACHE_DIR + path.sep)) {
          fs.writeFileSync(targetCacheFile, wavBuffer);
        }
      } catch {
        // ignore disk cache write failure
      }
    }

    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-TTS-Provider', activeProvider);
    res.setHeader('X-TTS-Voice-Gender', validated.voiceGender);
    res.setHeader('X-TTS-Cache', servedFromCache ? 'HIT' : 'MISS');
    res.send(wavBuffer);
  });

  // -------------------------------------------------------------------------
  // Server-Cached 5-Language In-Game Batch Translation (Gemini + Disk Cache)
  // -------------------------------------------------------------------------
  app.post('/api/i18n/translate', async (req, res) => {
    const validated = validateTranslateBatchRequest(req.body);
    if (!validated.ok) {
      res.status(400).json({ ok: false, error: validated.error });
      return;
    }

    const { targetLang, texts } = validated;
    const translations: Record<string, string> = {};
    const missingTexts: string[] = [];
    let cachedCount = 0;

    for (const src of texts) {
      const hash = buildI18nCacheHash(targetLang, src);
      const cacheFile = path.resolve(I18N_CACHE_DIR, `${hash}.txt`);
      if (cacheFile.startsWith(I18N_CACHE_DIR + path.sep) && fs.existsSync(cacheFile)) {
        try {
          const cached = fs.readFileSync(cacheFile, 'utf-8').trim();
          if (cached) {
            translations[src] = cached;
            cachedCount += 1;
            continue;
          }
        } catch {
          // regenerate below
        }
      }
      missingTexts.push(src);
    }

    if (missingTexts.length === 0) {
      res.json({
        ok: true,
        targetLang,
        translations,
        cachedCount,
        generatedCount: 0,
      });
      return;
    }

    const ai = getGeminiServerClient();
    if (!ai) {
      res.status(200).json({
        ok: cachedCount > 0,
        configured: false,
        targetLang,
        translations,
        cachedCount,
        generatedCount: 0,
      });
      return;
    }

    const clientIp =
      String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local')
        .split(',')[0]
        .trim();
    if (!checkI18nRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'Too many translation requests. Please retry shortly.',
      });
      return;
    }

    const targetProfile = VOICEOVER_TTS_PROFILES[targetLang];
    const systemInstruction =
      `You are an expert video game UI localizer. Translate each Indonesian/English game interface string into natural, concise ${targetProfile.languageNameEn}. ` +
      `Rules: preserve all numbers, punctuation, score formats, keyboard shortcuts (WASD, Esc, Space), and brand names (VZ Games). Return an array of the exact same length and order as the input array. Do not add HTML tags or explanations.`;

    let generatedList: string[] | null = null;
    for (const modelName of [TRANSLATE_MODEL_NAME, TRANSLATE_FALLBACK_MODEL_NAME]) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: JSON.stringify(missingTexts),
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                translations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['translations'],
            },
          },
        });
        const rawJson = (response.text || '').trim();
        const parsed = JSON.parse(rawJson) as { translations?: unknown };
        if (Array.isArray(parsed.translations) && parsed.translations.length === missingTexts.length) {
          generatedList = parsed.translations.map((item, idx) =>
            sanitizeTranslatedOutput(item, missingTexts[idx])
          );
          break;
        }
      } catch {
        // try fallback model
      }
    }

    let generatedCount = 0;
    if (generatedList) {
      try {
        if (!fs.existsSync(I18N_CACHE_DIR)) {
          fs.mkdirSync(I18N_CACHE_DIR, { recursive: true });
        }
      } catch {
        // ignore mkdir error
      }
      for (let i = 0; i < missingTexts.length; i += 1) {
        const src = missingTexts[i];
        const tr = generatedList[i];
        translations[src] = tr;
        generatedCount += 1;
        const hash = buildI18nCacheHash(targetLang, src);
        const cacheFile = path.resolve(I18N_CACHE_DIR, `${hash}.txt`);
        if (cacheFile.startsWith(I18N_CACHE_DIR + path.sep)) {
          try {
            fs.writeFileSync(cacheFile, tr, 'utf-8');
          } catch {
            // ignore disk write failure
          }
        }
      }
    }

    res.json({
      ok: true,
      targetLang,
      translations,
      cachedCount,
      generatedCount,
    });
  });

  app.get('/api/admin/stack-status', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (
      !actor ||
      actor.emailVerified === false ||
      actor.email !== ADMIN_OWNER_EMAIL
    ) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }
    res.json({
      verifiedAdmin: actor.email,
      runtime: 'express-dev',
      auth0Domain: AUTH0_DOMAIN,
      portalDomain: process.env.APP_DOMAIN || 'games.vz.gay',
      wildcardDomain: process.env.GAME_WILDCARD_DOMAIN || 'game.vz.gay',
      brevoConfigured: Boolean((process.env.BREVO_API_KEY || '').trim()),
    });
  });

  app.get('/api/admin/abuse-reports', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (!actor || actor.emailVerified === false || actor.email !== ADMIN_OWNER_EMAIL) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }

    const sender = resolveSenderConfig({
      senderEmail: process.env.BREVO_SENDER_EMAIL,
      senderName: process.env.BREVO_SENDER_NAME,
    });
    const moderationRecipients = parseRecipientList(process.env.BREVO_MODERATION_RECIPIENTS);

    res.json({
      reports: store.abuseReports,
      total: store.abuseReports.length,
      verifiedAdmin: actor.email,
      brevoConfigured: Boolean((process.env.BREVO_API_KEY || '').trim()),
      senderEmail: sender.email,
      moderationRecipients,
      source: 'local-store',
    });
  });

  app.delete('/api/admin/abuse-reports/:ticketId', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (!actor || actor.emailVerified === false || actor.email !== ADMIN_OWNER_EMAIL) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }

    const ticketId = String(req.params.ticketId || '').trim();
    if (!isValidTicketId(ticketId)) {
      res.status(400).json({ error: 'Format nomor tiket tidak valid.' });
      return;
    }

    store.abuseReports = store.abuseReports.filter((item) => item.ticketId !== ticketId);
    saveStore(store);
    res.json({ ok: true, deletedTicketId: ticketId });
  });

  // -------------------------------------------------------------------------
  // Standalone URL Access Policy, Creator Requests & Admin Whitelist API
  // -------------------------------------------------------------------------
  const sanitizePublicGame = (raw: GameRecord): GameRecord | null => {
    const normalized = normalizeGameRecord(raw, { includePrivateEmail: true });
    if (!normalized) return null;
    const enforced = applyStandalonePolicyToGame(
      normalized,
      ADMIN_OWNER_EMAIL,
      store.standaloneWhitelist
    );
    return { ...enforced, authorEmail: '' };
  };

  // -------------------------------------------------------------------------
  // SEO & AI Crawler Discovery Endpoints (robots.txt, sitemap.xml, llms.txt, llms-full.txt + aliases)
  // -------------------------------------------------------------------------
  app.get('/robots.txt', (_req, res) => {
    const portalDomain = process.env.APP_DOMAIN || 'games.vz.gay';
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Robots-Tag', 'index, follow');
    res.send(buildRobotsTxt(portalDomain));
  });

  app.get(
    [
      '/llms.txt',
      '/llvm.txt',
      '/.well-known/llms.txt',
      '/.well-known/llvm.txt',
      '/llms-full.txt',
      '/llvm-full.txt',
      '/.well-known/llms-full.txt',
      '/.well-known/llvm-full.txt',
    ],
    (req, res) => {
      const portalDomain = process.env.APP_DOMAIN || 'games.vz.gay';
      const kind = resolveLlmsDocumentKind(req.path);
      const markdown =
        kind === 'llms-full' ? buildLlmsFullTxt(portalDomain) : buildLlmsTxt(portalDomain);
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('X-Robots-Tag', 'index, follow');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(markdown);
    }
  );

  app.get('/sitemap.xml', (_req, res) => {
    const portalDomain = process.env.APP_DOMAIN || 'games.vz.gay';
    const wildcardDomain = process.env.GAME_WILDCARD_DOMAIN || 'game.vz.gay';
    const extraGames: SitemapExtraGameEntry[] = store.games
      .filter((g) => g.status === 'published' && !g.builtinKey)
      .map((g) => {
        const sanitized = sanitizePublicGame(g);
        return {
          slug: g.slug,
          routingKind: sanitized?.routingKind || 'mini',
          standaloneApproved: Boolean(sanitized?.standaloneApproved),
          updatedAt: g.updatedAt,
        };
      });
    const xml = buildSitemapXml({
      portalDomain,
      wildcardDomain,
      extraGames,
    });
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.setHeader('X-Robots-Tag', 'index, follow');
    res.send(xml);
  });

  app.get('/api/standalone-access', async (req, res) => {
    const actor = await resolveActor(req);
    if (!actor) {
      res.json({ canPublishStandalone: false, source: 'none', myRequests: [] });
      return;
    }
    const perm = evaluateStandalonePublishPermission(
      actor,
      ADMIN_OWNER_EMAIL,
      store.standaloneWhitelist,
      { requireAuth0ForAdmin: true }
    );
    const actorEmail = normalizeStandaloneEmail(actor.email);
    const myRequests = store.standaloneRequests.filter(
      (item) =>
        (item.requesterSub && item.requesterSub === actor.sub) ||
        (actorEmail && normalizeStandaloneEmail(item.requesterEmail) === actorEmail)
    );
    res.json({
      canPublishStandalone: perm.allowed,
      source: perm.source,
      myRequests,
    });
  });

  app.post('/api/standalone-requests', async (req, res) => {
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({
        error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu untuk mengajukan akses Standalone URL.',
      });
      return;
    }

    const body = req.body || {};
    const gameTitle = String(body.gameTitle || '').trim().slice(0, 80);
    const slugCheck = validateGameSlug(String(body.gameSlug || gameTitle), []);
    const requesterName = String(body.requesterName || actor.name || 'VZ Creator').trim().slice(0, 80);
    const requesterEmail = normalizeStandaloneEmail(String(body.requesterEmail || actor.email || ''));
    const reason = String(body.reason || '').trim();
    const cloudflareNotes = String(body.cloudflareNotes || '').trim().slice(0, 800);
    const gameId = String(body.gameId || '').trim().slice(0, 64) || undefined;

    if (gameTitle.length < 2) {
      res.status(400).json({ error: 'Judul game minimal 2 karakter.' });
      return;
    }
    if (!slugCheck.valid) {
      res.status(400).json({ error: slugCheck.errorId || 'Slug subdomain tidak valid.' });
      return;
    }
    if (!isValidStandaloneEmail(requesterEmail)) {
      res.status(400).json({ error: 'Alamat email pemohon tidak valid.' });
      return;
    }
    if (reason.length < 20) {
      res.status(400).json({
        error: 'Jelaskan alasan kebutuhan subdomain mandiri minimal 20 karakter.',
      });
      return;
    }

    const ticketId = `VZS-${new Date().getUTCFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const record: StandaloneAccessRequestRecord = {
      ticketId,
      gameId,
      gameSlug: slugCheck.normalized,
      gameTitle,
      requesterSub: actor.sub,
      requesterName: requesterName || actor.name || 'VZ Creator',
      requesterEmail,
      reason: reason.slice(0, 2000),
      cloudflareNotes: cloudflareNotes || undefined,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };

    store.standaloneRequests.unshift(record);
    saveStore(store);

    const emailDelivery = await sendBrevoStandaloneRequestEmails(record, {
      apiKey: process.env.BREVO_API_KEY,
      senderEmail: process.env.BREVO_SENDER_EMAIL,
      senderName: process.env.BREVO_SENDER_NAME,
      moderationRecipients: process.env.BREVO_MODERATION_RECIPIENTS,
      adminOwnerEmail: ADMIN_OWNER_EMAIL,
      portalDomain: process.env.APP_DOMAIN || 'games.vz.gay',
    });

    res.status(201).json({ ok: true, request: record, emailDelivery });
  });

  app.get('/api/admin/standalone-requests', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (!actor || actor.emailVerified === false || actor.email !== ADMIN_OWNER_EMAIL) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }

    const pendingCount = store.standaloneRequests.filter((r) => r.status === 'pending').length;
    res.json({
      requests: store.standaloneRequests,
      whitelist: store.standaloneWhitelist,
      total: store.standaloneRequests.length,
      pendingCount,
      verifiedAdmin: actor.email,
      brevoConfigured: Boolean((process.env.BREVO_API_KEY || '').trim()),
      source: 'local-store',
    });
  });

  app.patch('/api/admin/standalone-requests/:ticketId', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (!actor || actor.emailVerified === false || actor.email !== ADMIN_OWNER_EMAIL) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }

    const ticketId = String(req.params.ticketId || '').trim();
    if (!isValidStandaloneTicketId(ticketId)) {
      res.status(400).json({ error: 'Format nomor tiket permintaan tidak valid.' });
      return;
    }

    const idx = store.standaloneRequests.findIndex((item) => item.ticketId === ticketId);
    if (idx === -1) {
      res.status(404).json({ error: 'Tiket permintaan tidak ditemukan.' });
      return;
    }

    const decision = String(req.body?.decision || '').trim().toLowerCase();
    if (decision !== 'approved' && decision !== 'rejected') {
      res.status(400).json({ error: 'Keputusan harus berupa approved atau rejected.' });
      return;
    }

    const adminNote = String(req.body?.adminNote || '').trim().slice(0, 500);
    const promoteGame = Boolean(req.body?.promoteGame);
    const now = new Date().toISOString();
    const updated: StandaloneAccessRequestRecord = {
      ...store.standaloneRequests[idx],
      status: decision,
      adminNote: adminNote || undefined,
      reviewedAt: now,
    };
    store.standaloneRequests[idx] = updated;

    let promotedGameSlug: string | null = null;
    if (decision === 'approved') {
      const targetEmail = normalizeStandaloneEmail(updated.requesterEmail);
      const existingWlIdx = store.standaloneWhitelist.findIndex(
        (entry) => normalizeStandaloneEmail(entry.email) === targetEmail
      );
      const wlEntry: StandaloneWhitelistEntry = {
        email: targetEmail,
        userSub: updated.requesterSub,
        note: adminNote || `Disetujui via tiket ${ticketId} (${updated.gameSlug}.game.vz.gay)`,
        approvedBy: actor.email,
        approvedAt: now,
      };
      if (existingWlIdx >= 0) {
        store.standaloneWhitelist[existingWlIdx] = wlEntry;
      } else {
        store.standaloneWhitelist.unshift(wlEntry);
      }

      if (promoteGame) {
        const gameIdx = store.games.findIndex(
          (g) =>
            !g.builtinKey &&
            ((updated.gameId && g.id === updated.gameId) || g.slug === updated.gameSlug)
        );
        if (gameIdx >= 0) {
          store.games[gameIdx] = {
            ...store.games[gameIdx],
            routingKind: 'standalone',
            updatedAt: now,
          };
          promotedGameSlug = store.games[gameIdx].slug;
        }
      }
    }

    saveStore(store);

    const emailNotified = await sendBrevoStandaloneDecisionEmail(updated, {
      apiKey: process.env.BREVO_API_KEY,
      senderEmail: process.env.BREVO_SENDER_EMAIL,
      senderName: process.env.BREVO_SENDER_NAME,
      portalDomain: process.env.APP_DOMAIN || 'games.vz.gay',
    });

    res.json({
      ok: true,
      request: updated,
      whitelist: store.standaloneWhitelist,
      promotedGameSlug,
      emailNotified,
    });
  });

  app.delete('/api/admin/standalone-requests/:ticketId', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (!actor || actor.emailVerified === false || actor.email !== ADMIN_OWNER_EMAIL) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }

    const ticketId = String(req.params.ticketId || '').trim();
    if (!isValidStandaloneTicketId(ticketId)) {
      res.status(400).json({ error: 'Format nomor tiket permintaan tidak valid.' });
      return;
    }

    store.standaloneRequests = store.standaloneRequests.filter((item) => item.ticketId !== ticketId);
    saveStore(store);
    res.json({ ok: true, deletedTicketId: ticketId });
  });

  app.post('/api/admin/standalone-whitelist', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (!actor || actor.emailVerified === false || actor.email !== ADMIN_OWNER_EMAIL) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }

    const email = normalizeStandaloneEmail(String(req.body?.email || ''));
    const note = String(req.body?.note || '').trim().slice(0, 300);
    if (!isValidStandaloneEmail(email)) {
      res.status(400).json({ error: 'Alamat email kreator tidak valid.' });
      return;
    }

    const entry: StandaloneWhitelistEntry = {
      email,
      note: note || undefined,
      approvedBy: actor.email,
      approvedAt: new Date().toISOString(),
    };
    const existingIdx = store.standaloneWhitelist.findIndex(
      (item) => normalizeStandaloneEmail(item.email) === email
    );
    if (existingIdx >= 0) {
      store.standaloneWhitelist[existingIdx] = entry;
    } else {
      store.standaloneWhitelist.unshift(entry);
    }
    saveStore(store);
    res.status(201).json({ ok: true, entry, whitelist: store.standaloneWhitelist });
  });

  app.delete('/api/admin/standalone-whitelist/:email', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      res.status(401).json({ error: 'Autentikasi Auth0 SSO diperlukan.' });
      return;
    }
    const actor = await verifyAuth0Only(req);
    if (!actor || actor.emailVerified === false || actor.email !== ADMIN_OWNER_EMAIL) {
      res.status(403).json({ error: 'Akses khusus pemilik ekosistem.' });
      return;
    }

    const email = normalizeStandaloneEmail(decodeURIComponent(String(req.params.email || '')));
    if (!isValidStandaloneEmail(email)) {
      res.status(400).json({ error: 'Alamat email whitelist tidak valid.' });
      return;
    }

    store.standaloneWhitelist = store.standaloneWhitelist.filter(
      (item) => normalizeStandaloneEmail(item.email) !== email
    );
    saveStore(store);
    res.json({ ok: true, removedEmail: email, whitelist: store.standaloneWhitelist });
  });

  app.get('/robots.txt', (_req, res) => {
    res
      .type('text/plain; charset=utf-8')
      .send(
        [
          'User-agent: *',
          'Allow: /',
          'Disallow: /api/',
          'Disallow: /cloudflare',
          'Disallow: /moderation',
          'Sitemap: https://games.vz.gay/sitemap.xml',
        ].join('\n')
      );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const base = 'https://games.vz.gay';
    const staticUrls = [
      `${base}/`,
      `${base}/studio`,
      `${base}/offline`,
      `${base}/routing`,
      `${base}/changelog`,
      `${base}/legal/terms`,
      `${base}/legal/privacy`,
      `${base}/legal/storage`,
      `${base}/legal/abuse`,
    ];
    const seedAndStoreGames = [
      ...store.games.filter((g) => g.status === 'published'),
      ...SEED_GAMES.filter((g) => g.status === 'published'),
    ];
    const dynamicUrls = seedAndStoreGames.map((g) => {
      const effective = applyStandalonePolicyToGame(g, ADMIN_OWNER_EMAIL, store.standaloneWhitelist);
      return effective.routingKind === 'standalone'
        ? `https://${effective.slug}.game.vz.gay/`
        : `${base}/play/${effective.slug}`;
    });
    const uniqueUrls = Array.from(new Set([...staticUrls, ...dynamicUrls]));
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${uniqueUrls
      .map((loc) => `  <url><loc>${loc}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  // -------------------------------------------------------------------------
  // Games CRUD API
  // -------------------------------------------------------------------------
  app.get('/api/games', async (req, res) => {
    const actor = await resolveActor(req);
    const isAdmin =
      actor?.provider === 'auth0' &&
      actor.emailVerified !== false &&
      actor.email === ADMIN_OWNER_EMAIL;
    const routingKind = req.query.routingKind;
    const items = store.games.filter((g) => {
      if (g.status === 'published') return true;
      if (isAdmin) return true;
      if (actor && (g.authorId === actor.sub || (g.authorEmail && g.authorEmail === actor.email))) {
        return true;
      }
      return false;
    });
    let sanitized = items
      .map((g) => sanitizePublicGame(g))
      .filter((g): g is GameRecord => g !== null);
    if (routingKind === 'mini' || routingKind === 'standalone') {
      sanitized = sanitized.filter((g) => g.routingKind === routingKind);
    }
    res.json({ games: sanitized });
  });

  app.get('/api/games/:slug', async (req, res) => {
    const slug = normalizeSlug(req.params.slug);
    const found = store.games.find((g) => g.slug === slug);
    if (!found) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    if (found.status === 'draft') {
      const actor = await resolveActor(req);
      const isOwner =
        actor &&
        (found.authorId === actor.sub ||
          (found.authorEmail && found.authorEmail === actor.email) ||
          (actor.provider === 'auth0' &&
            actor.emailVerified !== false &&
            actor.email === ADMIN_OWNER_EMAIL));
      if (!isOwner) {
        res.status(404).json({ error: 'Game tidak ditemukan.' });
        return;
      }
    }
    res.json({ game: sanitizePublicGame(found) });
  });

  app.post('/api/games', async (req, res) => {
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' });
      return;
    }

    const body = req.body || {};
    const title = String(body.title || '').trim().slice(0, 80);
    if (title.length < 2) {
      res.status(400).json({ error: 'Judul game minimal 2 karakter.' });
      return;
    }

    const slugCheck = validateGameSlug(
      String(body.slug || title),
      store.games.map((g) => g.slug)
    );
    if (!slugCheck.valid) {
      res.status(400).json({ error: slugCheck.errorId || 'Slug tidak valid.' });
      return;
    }

    const standalonePerm = evaluateStandalonePublishPermission(
      actor,
      ADMIN_OWNER_EMAIL,
      store.standaloneWhitelist,
      { requireAuth0ForAdmin: true }
    );
    if (body.routingKind === 'standalone' && !standalonePerm.allowed) {
      res.status(403).json({
        error:
          'Publikasi ke subdomain Standalone (*.game.vz.gay) hanya tersedia untuk Admin Owner atau kreator yang disetujui. Gunakan Mini-Game (/play/$slug) atau ajukan Permintaan Akses Standalone URL.',
      });
      return;
    }

    const routingKind =
      body.routingKind === 'standalone' && standalonePerm.allowed ? 'standalone' : 'mini';
    const sourceHtml = String(body.sourceHtml || '');
    const sourceCss = String(body.sourceCss || '');
    const sourceJs = String(body.sourceJs || '');
    if (
      Buffer.byteLength(sourceHtml + sourceCss + sourceJs, 'utf-8') > MAX_GAME_BUNDLE_BYTES
    ) {
      res.status(413).json({ error: 'Ukuran bundel kode + audio melebihi batas 1.5 MB.' });
      return;
    }

    let externalSubdomainUrl: string | undefined;
    if (body.externalSubdomainUrl && String(body.externalSubdomainUrl).trim()) {
      const safe = sanitizeSafeUrl(String(body.externalSubdomainUrl));
      if (!safe) {
        res.status(400).json({ error: 'URL eksternal harus diawali https:// atau http://.' });
        return;
      }
      externalSubdomainUrl = safe;
    }

    const allowedCategories = new Set([
      'word_language',
      'logic_puzzle',
      'arcade_reflex',
      'action_shooter',
      'strategy_board',
      'card_casino',
      'education_quiz',
      'casual_relax',
      'memory_focus',
      'simulation_tycoon',
      'narrative_interactive',
    ]);
    const allowedThemes = new Set(['cobalt', 'emerald', 'amber', 'slate', 'rose', 'teal']);

    const audiences = normalizeAudiences(body.audiences);

    const now = new Date().toISOString();
    const record: GameRecord = {
      id: `game-${crypto.randomUUID().slice(0, 10)}`,
      slug: slugCheck.normalized,
      title,
      subtitle: String(body.subtitle || '').trim().slice(0, 140),
      description: String(body.description || '').trim().slice(0, 1000),
      routingKind,
      category: allowedCategories.has(String(body.category))
        ? (String(body.category) as GameRecord['category'])
        : 'arcade_reflex',
      multiplayer:
        body.multiplayer === 'online' || body.multiplayer === 'local'
          ? body.multiplayer
          : undefined,
      maxPlayers:
        Number(body.maxPlayers) >= 2
          ? Math.min(8, Math.round(Number(body.maxPlayers)))
          : undefined,
      audiences,
      seniorFriendly: Boolean(body.seniorFriendly),
      status:
        body.status === 'draft' || body.status === 'unlisted' ? body.status : 'published',
      externalSubdomainUrl: routingKind === 'standalone' ? externalSubdomainUrl : undefined,
      sourceHtml,
      sourceCss,
      sourceJs,
      coverTheme: allowedThemes.has(String(body.coverTheme))
        ? (String(body.coverTheme) as GameRecord['coverTheme'])
        : 'cobalt',
      iconName: String(body.iconName || 'gamepad-2').slice(0, 32),
      version: String(body.version || '1.0.0').trim().slice(0, 20) || '1.0.0',
      authorId: actor.sub,
      authorName: actor.name,
      authorEmail: actor.email,
      playsCount: 0,
      avgMinutes: Math.max(1, Math.min(120, Number(body.avgMinutes) || 5)),
      createdAt: now,
      updatedAt: now,
    };

    store.games.unshift(record);
    saveStore(store);
    res.status(201).json({ game: sanitizePublicGame(record) });
  });

  app.put('/api/games/:id', async (req, res) => {
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' });
      return;
    }

    const idx = store.games.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    const existing = store.games[idx];
    if (existing.builtinKey) {
      res.status(403).json({ error: 'Game inti bawaan portal bersifat hanya-baca.' });
      return;
    }
    const isAdmin =
      actor.provider === 'auth0' &&
      actor.emailVerified !== false &&
      actor.email === ADMIN_OWNER_EMAIL;
    if (!isAdmin && existing.authorId !== actor.sub && existing.authorEmail !== actor.email) {
      res.status(403).json({ error: 'Anda tidak memiliki izin menyunting game milik kreator lain.' });
      return;
    }

    const body = req.body || {};
    const title = String(body.title ?? existing.title).trim().slice(0, 80);
    const slugCheck = validateGameSlug(
      String(body.slug ?? existing.slug),
      store.games.map((g) => g.slug),
      existing.slug
    );
    if (!title || !slugCheck.valid) {
      res.status(400).json({ error: slugCheck.errorId || 'Judul atau slug tidak valid.' });
      return;
    }

    const sourceHtml = body.sourceHtml !== undefined ? String(body.sourceHtml) : existing.sourceHtml || '';
    const sourceCss = body.sourceCss !== undefined ? String(body.sourceCss) : existing.sourceCss || '';
    const sourceJs = body.sourceJs !== undefined ? String(body.sourceJs) : existing.sourceJs || '';
    if (Buffer.byteLength(sourceHtml + sourceCss + sourceJs, 'utf-8') > MAX_GAME_BUNDLE_BYTES) {
      res.status(413).json({ error: 'Ukuran bundel kode + audio melebihi batas 1.5 MB.' });
      return;
    }

    const standalonePerm = evaluateStandalonePublishPermission(
      actor,
      ADMIN_OWNER_EMAIL,
      store.standaloneWhitelist,
      { requireAuth0ForAdmin: true }
    );
    if (body.routingKind === 'standalone' && !standalonePerm.allowed) {
      res.status(403).json({
        error:
          'Publikasi ke subdomain Standalone (*.game.vz.gay) hanya tersedia untuk Admin Owner atau kreator yang disetujui. Gunakan Mini-Game (/play/$slug) atau ajukan Permintaan Akses Standalone URL.',
      });
      return;
    }

    const nextRoutingKind =
      body.routingKind === 'standalone'
        ? standalonePerm.allowed
          ? 'standalone'
          : 'mini'
        : body.routingKind === 'mini'
        ? 'mini'
        : existing.routingKind === 'standalone' && standalonePerm.allowed
        ? 'standalone'
        : 'mini';

    let externalSubdomainUrl = nextRoutingKind === 'standalone' ? existing.externalSubdomainUrl : undefined;
    if (body.externalSubdomainUrl !== undefined) {
      const trimmed = String(body.externalSubdomainUrl).trim();
      if (!trimmed || nextRoutingKind !== 'standalone') {
        externalSubdomainUrl = undefined;
      } else {
        const safe = sanitizeSafeUrl(trimmed);
        if (!safe) {
          res.status(400).json({ error: 'URL eksternal tidak valid.' });
          return;
        }
        externalSubdomainUrl = safe;
      }
    }

    const updated: GameRecord = {
      ...existing,
      slug: slugCheck.normalized,
      title,
      subtitle: String(body.subtitle ?? existing.subtitle).trim().slice(0, 140),
      description: String(body.description ?? existing.description).trim().slice(0, 1000),
      routingKind: nextRoutingKind,
      category: body.category || existing.category,
      multiplayer:
        body.multiplayer === 'online' || body.multiplayer === 'local'
          ? body.multiplayer
          : body.multiplayer === null
          ? undefined
          : existing.multiplayer,
      maxPlayers:
        body.maxPlayers !== undefined
          ? Number(body.maxPlayers) >= 2
            ? Math.min(8, Math.round(Number(body.maxPlayers)))
            : undefined
          : existing.maxPlayers,
      audiences: body.audiences !== undefined ? normalizeAudiences(body.audiences) : existing.audiences,
      seniorFriendly: body.seniorFriendly !== undefined ? Boolean(body.seniorFriendly) : existing.seniorFriendly,
      status: body.status === 'draft' || body.status === 'unlisted' || body.status === 'published' ? body.status : existing.status,
      externalSubdomainUrl,
      sourceHtml,
      sourceCss,
      sourceJs,
      coverTheme: body.coverTheme || existing.coverTheme,
      version: String(body.version ?? existing.version).trim().slice(0, 20) || existing.version,
      updatedAt: new Date().toISOString(),
    };

    store.games[idx] = updated;
    saveStore(store);
    res.json({ game: sanitizePublicGame(updated) });
  });

  app.delete('/api/games/:id', async (req, res) => {
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' });
      return;
    }

    const idx = store.games.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    const existing = store.games[idx];
    if (existing.builtinKey) {
      res.status(403).json({ error: 'Game bawaan portal tidak dapat dihapus.' });
      return;
    }
    const isAdmin =
      actor.provider === 'auth0' &&
      actor.emailVerified !== false &&
      actor.email === ADMIN_OWNER_EMAIL;
    if (!isAdmin && existing.authorId !== actor.sub && existing.authorEmail !== actor.email) {
      res.status(403).json({ error: 'Hanya kreator pemilik yang dapat menghapus game ini.' });
      return;
    }

    store.games.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/games/:slug/play', (req, res) => {
    const slug = normalizeSlug(req.params.slug);
    const game = store.games.find((g) => g.slug === slug);
    if (!game) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    game.playsCount += 1;
    saveStore(store);
    res.json({ ok: true, playsCount: game.playsCount });
  });

  // Sandboxed runtime endpoint simulating *.game.vz.gay isolated edge HTML response
  app.get('/api/sandbox/:slug', (req, res) => {
    const slug = normalizeSlug(req.params.slug);
    const game = store.games.find((g) => g.slug === slug);
    if (!game) {
      res.status(404).send('Game not found');
      return;
    }
    const html = buildSandboxedGameDocument({
      title: game.title,
      html: game.sourceHtml || '',
      css: game.sourceCss || '',
      js: game.sourceJs || '',
    });
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none';"
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.type('text/html; charset=utf-8').send(html);
  });

  // -------------------------------------------------------------------------
  // Scores API & Local-First Batch Sync (Idempotent + SSO Ownership Enforced)
  // -------------------------------------------------------------------------
  const leaderboardSockets = new Set<WebSocket>();
  const broadcastLeaderboardUpdate = () => {
    if (leaderboardSockets.size === 0) return;
    const frame = JSON.stringify({
      type: 'leaderboard:update',
      scores: store.scores.slice(0, 40),
    });
    for (const sock of leaderboardSockets) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(frame);
      }
    }
  };

  app.get('/api/scores', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const slug = req.query.gameSlug ? normalizeSlug(String(req.query.gameSlug)) : null;
    const sorted = sortScoresAuthoritative(store.scores);
    const filtered = slug ? sorted.filter((s) => s.gameSlug === slug) : sorted;
    res.json({ scores: filtered.slice(0, 40) });
  });

  app.post('/api/scores', async (req, res) => {
    const body = (req.body || {}) as IncomingScoreSyncItem;
    const actor = await resolveActor(req);
    const result = reconcileScoreBatch(
      store.scores,
      [body],
      actor ? { sub: actor.sub, name: actor.name } : null,
      { idFactory: () => `sc-${crypto.randomUUID().slice(0, 10)}` }
    );
    const ack = result.acks[0];
    if (!ack || ack.status === 'rejected') {
      const status =
        ack?.reason === 'AUTH_REQUIRED'
          ? 401
          : ack?.reason === 'OWNERSHIP_MISMATCH'
          ? 403
          : ack?.reason === 'OWNERSHIP_CONFLICT'
          ? 409
          : 400;
      res.status(status).json({ error: ack?.reason || 'Data skor tidak valid.' });
      return;
    }

    if (result.insertedCount > 0) {
      store.scores = result.nextScores;
      saveStore(store);
      broadcastLeaderboardUpdate();
    }
    res.status(ack.status === 'duplicate' ? 200 : 201).json({
      ok: true,
      duplicate: ack.status === 'duplicate',
      entry: ack.entry,
      score: ack.entry,
    });
  });

  app.post('/api/scores/sync', async (req, res) => {
    const entries = Array.isArray(req.body?.entries)
      ? (req.body.entries as IncomingScoreSyncItem[])
      : [];
    const actor = await resolveActor(req);
    const result = reconcileScoreBatch(
      store.scores,
      entries,
      actor ? { sub: actor.sub, name: actor.name } : null,
      { idFactory: () => `sc-${crypto.randomUUID().slice(0, 10)}` }
    );
    if (result.insertedCount > 0) {
      store.scores = result.nextScores;
      saveStore(store);
      broadcastLeaderboardUpdate();
    }
    res.json({
      ok: true,
      insertedCount: result.insertedCount,
      acks: result.acks,
      scores: store.scores.slice(0, 40),
    });
  });

  // -------------------------------------------------------------------------
  // Legal Abuse / DMCA Report API (Store + Brevo transactional email via imy.li)
  // -------------------------------------------------------------------------
  app.post('/api/legal/abuse-report', async (req, res) => {
    const body = req.body || {};
    const allowed = new Set([
      'gay_rights',
      'li_phishing_spam',
      'dmca_copyright',
      'pdp_privacy',
      'malicious_code',
    ]);
    const category = String(body.category || '');
    const targetUrl = sanitizeSafeUrl(String(body.targetUrl || ''));
    const reporterEmail = String(body.reporterEmail || '').trim();
    const details = String(body.details || '').trim();

    if (!allowed.has(category)) {
      res.status(400).json({ error: 'Kategori laporan tidak valid.' });
      return;
    }
    if (!targetUrl) {
      res.status(400).json({ error: 'URL target harus berupa tautan https:// atau http:// yang valid.' });
      return;
    }
    if (
      reporterEmail.length > 160 ||
      /[\r\n]/.test(reporterEmail) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)
    ) {
      res.status(400).json({ error: 'Alamat email pelapor tidak valid.' });
      return;
    }
    if (details.length < 10) {
      res.status(400).json({ error: 'Deskripsi laporan minimal 10 karakter.' });
      return;
    }

    const report: AbuseReportRecord = {
      ticketId: `VZG-${new Date().getUTCFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      category: category as AbuseReportRecord['category'],
      targetUrl,
      reporterEmail,
      details: details.slice(0, 2000),
      submittedAt: new Date().toISOString(),
    };
    store.abuseReports.unshift(report);
    saveStore(store);

    const emailDelivery = await sendBrevoAbuseEmails(report, {
      apiKey: process.env.BREVO_API_KEY,
      senderEmail: process.env.BREVO_SENDER_EMAIL,
      senderName: process.env.BREVO_SENDER_NAME,
      moderationRecipients: process.env.BREVO_MODERATION_RECIPIENTS,
      portalDomain: process.env.APP_DOMAIN || 'games.vz.gay',
    });

    res.status(201).json({ ok: true, report, emailDelivery });
  });

  // -------------------------------------------------------------------------
  // User Library (Favorites, Play History) & Shareable Collections/Playlists API
  // -------------------------------------------------------------------------
  const safeTokenEquals = (a?: string, b?: string): boolean => {
    if (!a || !b) return false;
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  };

  const ensureUniqueShareCode = (desired: string, excludeId?: string): string => {
    const base = sanitizeShareCode(desired) || generateShareCode(desired);
    const taken = new Set(
      store.collections.filter((c) => c.id !== excludeId).map((c) => c.shareCode)
    );
    if (!taken.has(base)) return base;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const candidate = generateShareCode(base.slice(0, 14));
      if (!taken.has(candidate)) return candidate;
    }
    return `vz-${crypto.randomBytes(4).toString('hex')}`;
  };

  app.get('/api/library', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' });
      return;
    }
    const favorites = (store.userFavorites[actor.sub] || [])
      .map((item) => normalizeFavoriteItem(item))
      .filter((item): item is FavoriteItem => item !== null)
      .slice(0, MAX_FAVORITES);
    const history = (store.userPlayHistory[actor.sub] || [])
      .map((item) => normalizePlayHistoryEntry(item))
      .filter((item): item is PlayHistoryEntry => item !== null)
      .slice(0, MAX_HISTORY_ITEMS);
    const collections = store.collections
      .filter((c) => c.ownerSub === actor.sub)
      .map((c) => {
        const { manageToken: _m, ...safeOwn } = c;
        return { ...safeOwn, syncedToServer: true };
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    res.json({ favorites, history, collections });
  });

  app.put('/api/library/favorites', async (req, res) => {
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' });
      return;
    }
    const rawList = Array.isArray(req.body?.favorites) ? req.body.favorites : [];
    const bySlug = new Map<string, FavoriteItem>();
    for (const item of rawList) {
      const norm = normalizeFavoriteItem(item);
      if (norm && !bySlug.has(norm.gameSlug)) {
        bySlug.set(norm.gameSlug, norm);
      }
      if (bySlug.size >= MAX_FAVORITES) break;
    }
    const nextFavorites = Array.from(bySlug.values()).sort((a, b) =>
      b.addedAt.localeCompare(a.addedAt)
    );
    store.userFavorites[actor.sub] = nextFavorites;
    saveStore(store);
    res.json({ ok: true, favorites: nextFavorites });
  });

  app.put('/api/library/history', async (req, res) => {
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Silakan masuk menggunakan Auth0 SSO terlebih dahulu.' });
      return;
    }
    const rawList = Array.isArray(req.body?.history) ? req.body.history : [];
    const bySlug = new Map<string, PlayHistoryEntry>();
    for (const item of rawList) {
      const norm = normalizePlayHistoryEntry(item);
      if (norm && !bySlug.has(norm.gameSlug)) {
        bySlug.set(norm.gameSlug, norm);
      }
      if (bySlug.size >= MAX_HISTORY_ITEMS) break;
    }
    const nextHistory = Array.from(bySlug.values()).sort((a, b) =>
      b.lastPlayedAt.localeCompare(a.lastPlayedAt)
    );
    store.userPlayHistory[actor.sub] = nextHistory;
    saveStore(store);
    res.json({ ok: true, history: nextHistory });
  });

  app.get('/api/collections/share/:code', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const code = sanitizeShareCode(String(req.params.code || ''));
    if (!code || !isValidShareCode(code)) {
      res.status(400).json({ error: 'Kode tautan koleksi tidak valid.' });
      return;
    }
    const found = store.collections.find((c) => c.shareCode === code);
    const safePublic = toPublicSharedCollection(found);
    if (!safePublic) {
      res.status(404).json({
        error: 'Koleksi tidak ditemukan atau telah diatur menjadi Pribadi oleh pemiliknya.',
      });
      return;
    }
    res.json({ collection: safePublic });
  });

  app.post('/api/collections/share/:code/clone', async (req, res) => {
    const code = sanitizeShareCode(String(req.params.code || ''));
    if (!code || !isValidShareCode(code)) {
      res.status(400).json({ error: 'Kode tautan koleksi tidak valid.' });
      return;
    }
    const source = store.collections.find((c) => c.shareCode === code && c.visibility === 'public');
    if (!source) {
      res.status(404).json({
        error: 'Koleksi tidak ditemukan atau bersifat pribadi sehingga tidak dapat dikloning.',
      });
      return;
    }

    source.cloneCount = (Number(source.cloneCount) || 0) + 1;
    const actor = await resolveActor(req);

    if (!actor) {
      saveStore(store);
      res.status(200).json({
        ok: true,
        cloneCount: source.cloneCount,
        template: toPublicSharedCollection(source),
      });
      return;
    }

    const ownedCount = store.collections.filter((c) => c.ownerSub === actor.sub).length;
    if (ownedCount >= MAX_COLLECTIONS_PER_USER) {
      res.status(400).json({ error: `Batas maksimal ${MAX_COLLECTIONS_PER_USER} koleksi tercapai.` });
      return;
    }

    const now = new Date().toISOString();
    const clonedTitle = sanitizeCollectionTitle(`${source.title} (Salinan)`) || source.title;
    const cloned: GameCollectionRecord = {
      id: generateCollectionId(),
      shareCode: ensureUniqueShareCode(generateShareCode(clonedTitle)),
      title: clonedTitle,
      description: source.description,
      coverTheme: source.coverTheme,
      visibility: 'private',
      gameSlugs: [...source.gameSlugs],
      ownerSub: actor.sub,
      ownerName: actor.name,
      sourceShareCode: source.shareCode,
      cloneCount: 0,
      syncedToServer: true,
      createdAt: now,
      updatedAt: now,
    };
    store.collections.unshift(cloned);
    saveStore(store);
    res.status(201).json({ ok: true, collection: cloned, cloneCount: source.cloneCount });
  });

  app.post('/api/collections', async (req, res) => {
    const actor = await resolveActor(req);
    const body = (req.body || {}) as Record<string, unknown>;
    const title = sanitizeCollectionTitle(String(body.title || ''));
    if (title.length < 2) {
      res.status(400).json({ error: 'Judul koleksi minimal 2 karakter.' });
      return;
    }

    const visibility = actor ? sanitizeVisibility(body.visibility) : 'public';
    const description = sanitizeCollectionDescription(String(body.description || ''));
    const coverTheme = sanitizeCoverTheme(body.coverTheme);
    const gameSlugs = sanitizeGameSlugsList(body.gameSlugs);
    const isFavoritesSnapshot = Boolean(body.isFavoritesSnapshot);
    const sourceShareCode = sanitizeShareCode(String(body.sourceShareCode || '')) || undefined;

    if (actor) {
      const ownedCount = store.collections.filter((c) => c.ownerSub === actor.sub).length;
      if (ownedCount >= MAX_COLLECTIONS_PER_USER) {
        res.status(400).json({ error: `Batas maksimal ${MAX_COLLECTIONS_PER_USER} koleksi tercapai.` });
        return;
      }
    }

    const requestedId = String(body.id || '').trim().slice(0, 80);
    const existingById = requestedId ? store.collections.find((c) => c.id === requestedId) : undefined;
    if (existingById) {
      const manageHeader = String(req.headers['x-collection-manage-token'] || '').trim();
      const canOverwrite =
        (actor && existingById.ownerSub === actor.sub) ||
        (!existingById.ownerSub && safeTokenEquals(existingById.manageToken, manageHeader));
      if (!canOverwrite) {
        res.status(403).json({ error: 'Anda tidak memiliki izin memperbarui koleksi ini.' });
        return;
      }
      existingById.title = title;
      existingById.description = description;
      existingById.coverTheme = coverTheme;
      existingById.visibility = visibility;
      existingById.gameSlugs = gameSlugs;
      if (actor && !existingById.ownerSub) {
        existingById.ownerSub = actor.sub;
        existingById.ownerName = actor.name;
      }
      existingById.updatedAt = new Date().toISOString();
      saveStore(store);
      const { manageToken: _m, ...safeResp } = existingById;
      res.json({
        ok: true,
        collection: { ...safeResp, syncedToServer: true },
        ...(actor ? {} : { manageToken: existingById.manageToken }),
      });
      return;
    }

    const now = new Date().toISOString();
    const id = requestedId && /^col-[a-z0-9-]+$/i.test(requestedId) ? requestedId : generateCollectionId();
    const shareCode = ensureUniqueShareCode(
      String(body.shareCode || '') || generateShareCode(title),
      id
    );
    const manageToken = actor ? undefined : generateManageToken();
    const ownerName = actor
      ? actor.name
      : String(body.ownerName || 'Pemain Tamu').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 48) ||
        'Pemain Tamu';

    const record: GameCollectionRecord = {
      id,
      shareCode,
      title,
      description,
      coverTheme,
      visibility,
      gameSlugs,
      ...(actor ? { ownerSub: actor.sub } : {}),
      ownerName,
      ...(isFavoritesSnapshot ? { isFavoritesSnapshot: true } : {}),
      ...(sourceShareCode ? { sourceShareCode } : {}),
      cloneCount: 0,
      ...(manageToken ? { manageToken } : {}),
      syncedToServer: true,
      createdAt: now,
      updatedAt: now,
    };

    store.collections.unshift(record);
    saveStore(store);
    const { manageToken: _hidden, ...safeRecord } = record;
    res.status(201).json({
      ok: true,
      collection: safeRecord,
      ...(manageToken ? { manageToken } : {}),
    });
  });

  app.patch('/api/collections/:id', async (req, res) => {
    const id = String(req.params.id || '').trim();
    const found = store.collections.find((c) => c.id === id);
    if (!found) {
      res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
      return;
    }
    const actor = await resolveActor(req);
    const manageHeader = String(req.headers['x-collection-manage-token'] || '').trim();
    const isOwner = Boolean(actor && found.ownerSub && found.ownerSub === actor.sub);
    const hasGuestToken = Boolean(!found.ownerSub && safeTokenEquals(found.manageToken, manageHeader));
    if (!isOwner && !hasGuestToken) {
      res.status(actor ? 403 : 401).json({ error: 'Anda tidak memiliki izin mengubah koleksi ini.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (body.title !== undefined) {
      const nextTitle = sanitizeCollectionTitle(String(body.title));
      if (nextTitle.length < 2) {
        res.status(400).json({ error: 'Judul koleksi minimal 2 karakter.' });
        return;
      }
      found.title = nextTitle;
    }
    if (body.description !== undefined) {
      found.description = sanitizeCollectionDescription(String(body.description));
    }
    if (body.coverTheme !== undefined) {
      found.coverTheme = sanitizeCoverTheme(body.coverTheme);
    }
    if (body.visibility !== undefined) {
      found.visibility = sanitizeVisibility(body.visibility);
    }
    if (body.gameSlugs !== undefined) {
      found.gameSlugs = sanitizeGameSlugsList(body.gameSlugs);
    }
    if (actor && !found.ownerSub && hasGuestToken) {
      found.ownerSub = actor.sub;
      found.ownerName = actor.name;
    }
    found.updatedAt = new Date().toISOString();
    saveStore(store);

    const { manageToken: _m, ...safeRecord } = found;
    res.json({ ok: true, collection: { ...safeRecord, syncedToServer: true } });
  });

  app.delete('/api/collections/:id', async (req, res) => {
    const id = String(req.params.id || '').trim();
    const idx = store.collections.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Koleksi tidak ditemukan.' });
      return;
    }
    const found = store.collections[idx];
    const actor = await resolveActor(req);
    const manageHeader = String(req.headers['x-collection-manage-token'] || '').trim();
    const isOwner = Boolean(actor && found.ownerSub && found.ownerSub === actor.sub);
    const hasGuestToken = Boolean(!found.ownerSub && safeTokenEquals(found.manageToken, manageHeader));
    if (!isOwner && !hasGuestToken) {
      res.status(actor ? 403 : 401).json({ error: 'Anda tidak memiliki izin menghapus koleksi ini.' });
      return;
    }

    store.collections.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // -------------------------------------------------------------------------
  // Vite middleware (dev) or static dist (prod)
  // -------------------------------------------------------------------------
  const httpServer = http.createServer(app);

  const resolveSsrSeoContext = (reqUrl: string, hostHeader?: string) => {
    const portalDomain = process.env.APP_DOMAIN || 'games.vz.gay';
    const fullUrl = new URL(reqUrl || '/', `https://${hostHeader || portalDomain}`);
    const cleanPathname = fullUrl.pathname.replace(/\/+$/, '') || '/';
    let customGame: GameRecord | null = null;
    let sharedCollectionTitle: string | null = null;

    if (cleanPathname.startsWith('/play/')) {
      const rawSlug = decodeURIComponent(cleanPathname.slice('/play/'.length).split('/')[0] || '');
      const normSlug = normalizeSlug(rawSlug);
      if (normSlug && !BUILTIN_GAME_BY_SLUG.has(normSlug)) {
        const found = store.games.find(
          (g) => g.slug.toLowerCase() === normSlug && g.status !== 'draft'
        );
        if (found) {
          customGame = sanitizePublicGame(found);
        }
      }
    } else if (cleanPathname.startsWith('/c/')) {
      const code = sanitizeShareCode(
        decodeURIComponent(cleanPathname.slice('/c/'.length).split('/')[0] || '')
      );
      if (code && isValidShareCode(code)) {
        const foundCol = store.collections.find(
          (c) => c.shareCode === code && c.visibility === 'public'
        );
        if (foundCol) {
          sharedCollectionTitle = foundCol.title;
        }
      }
    }

    return {
      fullUrl,
      portalDomain,
      customGame,
      sharedCollectionTitle,
      hostOverride: fullUrl.searchParams.get('host'),
      googleSiteVerification: process.env.GOOGLE_SITE_VERIFICATION,
    };
  };

  const isHtmlNavigationPath = (pathname: string): boolean => {
    if (
      pathname.startsWith('/api/') ||
      pathname.startsWith('/@') ||
      pathname.startsWith('/src/') ||
      pathname.startsWith('/node_modules/') ||
      pathname.startsWith('/assets/')
    ) {
      return false;
    }
    const lastSegment = pathname.split('/').pop() || '';
    if (lastSegment.includes('.')) {
      return false;
    }
    return true;
  };

  if (process.env.NODE_ENV !== 'production') {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    if (disableHmr) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed?.code) {
            next();
            return;
          }
          const patched = transformed.code.replace(
            /const transport = normalizeModuleRunnerTransport\([\s\S]*?\}\)\(\)\);/,
            'const transport = normalizeModuleRunnerTransport({ connect() {}, disconnect() {}, send() {} });'
          );
          res.type('application/javascript; charset=utf-8').send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    // Intercept SPA HTML page routes in dev to inject SSR SEO tags & X-Robots-Tag header
    app.use(async (req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || !isHtmlNavigationPath(req.path)) {
        next();
        return;
      }
      try {
        const templatePath = path.resolve(process.cwd(), 'index.html');
        const rawTemplate = fs.readFileSync(templatePath, 'utf-8');
        const ctx = resolveSsrSeoContext(req.originalUrl, req.headers.host);
        const { html: seoInjectedHtml, routeSeo } = injectSeoIntoHtmlDocument(rawTemplate, {
          url: ctx.fullUrl,
          hostOverride: ctx.hostOverride,
          customGame: ctx.customGame,
          sharedCollectionTitle: ctx.sharedCollectionTitle,
          portalDomain: ctx.portalDomain,
          googleSiteVerification: ctx.googleSiteVerification,
        });
        const transformedHtml = await vite.transformIndexHtml(req.originalUrl, seoInjectedHtml);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('X-Robots-Tag', routeSeo.xRobotsTag);
        res.status(200).send(transformedHtml);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distIndexPath = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      try {
        const rawTemplate = fs.readFileSync(distIndexPath, 'utf-8');
        const ctx = resolveSsrSeoContext(req.originalUrl, req.headers.host);
        const { html, routeSeo } = injectSeoIntoHtmlDocument(rawTemplate, {
          url: ctx.fullUrl,
          hostOverride: ctx.hostOverride,
          customGame: ctx.customGame,
          sharedCollectionTitle: ctx.sharedCollectionTitle,
          portalDomain: ctx.portalDomain,
          googleSiteVerification: ctx.googleSiteVerification,
        });
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('X-Robots-Tag', routeSeo.xRobotsTag);
        res.status(200).send(html);
      } catch {
        res.sendFile(distIndexPath);
      }
    });
  }

  // -------------------------------------------------------------------------
  // Real-Time Multiplayer WebSocket Server (/ws/multiplayer)
  // Mirrors Cloudflare Durable Object `MultiplayerRoomDO` in cloudflare/worker-games.ts:
  // - Creating a room (Host) requires a verified SSO session token
  // - Joining a room works via SSO OR directly via 6-character Room Access Code
  // -------------------------------------------------------------------------
  const roomManager = new MultiplayerRoomManager();
  const wss = new WebSocketServer({ noServer: true });
  const socketMeta = new Map<
    WebSocket,
    { clientId: string; roomCode: string; seat: RoomSeat }
  >();
  const roomSockets = new Map<string, Set<WebSocket>>();

  const resolveWsTokenActor = async (rawToken?: string): Promise<VerifiedActor | null> => {
    const token = String(rawToken || '').trim();
    if (!token) return null;
    const preview = previewSessions.get(token);
    if (preview) return preview;
    try {
      const res = await fetch(`https://${AUTH0_DOMAIN}/userinfo`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        sub?: string;
        name?: string;
        nickname?: string;
        email?: string;
        email_verified?: boolean;
      };
      if (!data.sub) return null;
      return {
        sub: data.sub,
        name: data.name || data.nickname || 'VZ Creator',
        email: (data.email || '').trim().toLowerCase(),
        emailVerified: data.email_verified,
        provider: 'auth0',
      };
    } catch {
      return null;
    }
  };

  const broadcastRoomState = (code: string) => {
    const room = roomManager.getRoom(code);
    const sockets = roomSockets.get(code);
    if (!room || !sockets) return;
    const snapshot = roomManager.toSnapshot(room);
    for (const sock of sockets) {
      if (sock.readyState === WebSocket.OPEN) {
        const meta = socketMeta.get(sock);
        sock.send(
          JSON.stringify({
            type: 'room:state',
            seat: meta?.seat,
            snapshot,
          })
        );
      }
    }
  };

  const detachSocket = (ws: WebSocket, explicitLeave = false) => {
    const meta = socketMeta.get(ws);
    if (!meta) return;
    socketMeta.delete(ws);
    const set = roomSockets.get(meta.roomCode);
    if (set) {
      set.delete(ws);
      if (set.size === 0) roomSockets.delete(meta.roomCode);
    }
    const updated = explicitLeave
      ? roomManager.leaveRoom(meta.roomCode, meta.clientId)
      : roomManager.markDisconnected(meta.roomCode, meta.clientId);
    if (updated) broadcastRoomState(meta.roomCode);
  };

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      void (async () => {
        try {
          const msg = JSON.parse(String(raw || '{}')) as {
            type?: string;
            gameType?: MultiplayerGameType;
            code?: string;
            clientId?: string;
            playerName?: string;
            authToken?: string;
            options?: Record<string, unknown>;
            action?: Record<string, unknown>;
            payload?: Record<string, unknown>;
          };
          const clientId = String(msg.clientId || '').trim().slice(0, 64);
          if (!clientId) return;

          if (msg.type === 'room:create') {
            if (!msg.gameType || !ALLOWED_MULTIPLAYER_GAMES.has(msg.gameType)) {
              ws.send(
                JSON.stringify({
                  type: 'room:error',
                  error: 'Jenis game multiplayer tidak dikenal.',
                })
              );
              return;
            }
            const actor = await resolveWsTokenActor(msg.authToken);
            const authCheck = validateHostCreationAuth(
              actor ? { isAuthenticated: true, sub: actor.sub, name: actor.name } : null
            );
            if (!authCheck.ok) {
              ws.send(
                JSON.stringify({
                  type: 'room:error',
                  code: 'HOST_SSO_REQUIRED',
                  error: authCheck.error,
                })
              );
              return;
            }

            detachSocket(ws);
            const room = roomManager.createRoom(
              msg.gameType,
              clientId,
              authCheck.hostName || String(msg.playerName || 'Host SSO'),
              {
                ...msg.options,
                hostSub: authCheck.hostSub,
                authMode: 'sso',
              }
            );
            socketMeta.set(ws, { clientId, roomCode: room.code, seat: 1 });
            if (!roomSockets.has(room.code)) roomSockets.set(room.code, new Set());
            roomSockets.get(room.code)!.add(ws);
            broadcastRoomState(room.code);
            return;
          }

          if (msg.type === 'room:join') {
            if (!msg.gameType || !ALLOWED_MULTIPLAYER_GAMES.has(msg.gameType)) {
              ws.send(JSON.stringify({ type: 'room:error', error: 'Jenis game tidak cocok.' }));
              return;
            }
            detachSocket(ws);
            const joinActor = await resolveWsTokenActor(msg.authToken);
            const joined = roomManager.joinRoom(
              String(msg.code || ''),
              msg.gameType,
              clientId,
              joinActor?.name || String(msg.playerName || 'Pemain Tamu'),
              {
                authMode: joinActor ? 'sso' : 'access_code',
                userSub: joinActor?.sub,
              }
            );
            if (!joined.ok) {
              ws.send(JSON.stringify({ type: 'room:error', error: joined.error }));
              return;
            }
            socketMeta.set(ws, { clientId, roomCode: joined.room.code, seat: joined.seat });
            if (!roomSockets.has(joined.room.code)) roomSockets.set(joined.room.code, new Set());
            roomSockets.get(joined.room.code)!.add(ws);
            broadcastRoomState(joined.room.code);
            return;
          }

          if (msg.type === 'room:move') {
            const meta = socketMeta.get(ws);
            if (!meta) return;
            const res = roomManager.applyMove(meta.roomCode, meta.clientId, msg.action || {});
            if (!res.ok) {
              ws.send(JSON.stringify({ type: 'room:error', error: res.error }));
              return;
            }
            broadcastRoomState(meta.roomCode);
            return;
          }

          if (msg.type === 'room:sync') {
            const meta = socketMeta.get(ws);
            if (!meta || !msg.payload) return;
            const peers = roomSockets.get(meta.roomCode);
            if (!peers) return;
            const frame = JSON.stringify({
              type: 'room:sync',
              fromSeat: meta.seat,
              payload: msg.payload,
            });
            for (const peer of peers) {
              if (peer !== ws && peer.readyState === WebSocket.OPEN) {
                peer.send(frame);
              }
            }
            return;
          }

          if (msg.type === 'room:pause') {
            const meta = socketMeta.get(ws);
            if (!meta) return;
            const res = roomManager.pauseRoom(meta.roomCode, meta.clientId);
            if (!res.ok) {
              ws.send(JSON.stringify({ type: 'room:error', error: res.error }));
              return;
            }
            broadcastRoomState(meta.roomCode);
            return;
          }

          if (msg.type === 'room:resume') {
            const meta = socketMeta.get(ws);
            if (!meta) return;
            const res = roomManager.resumeRoom(meta.roomCode, meta.clientId);
            if (!res.ok) {
              ws.send(JSON.stringify({ type: 'room:error', error: res.error }));
              return;
            }
            broadcastRoomState(meta.roomCode);
            return;
          }

          if (msg.type === 'room:rematch') {
            const meta = socketMeta.get(ws);
            if (!meta) return;
            const updated = roomManager.rematch(meta.roomCode, meta.clientId, msg.options);
            if (updated) broadcastRoomState(meta.roomCode);
            return;
          }

          if (msg.type === 'room:leave') {
            detachSocket(ws, true);
          }
        } catch {
          // Ignore malformed frames
        }
      })();
    });

    ws.on('close', () => {
      detachSocket(ws, false);
    });
  });

  // -------------------------------------------------------------------------
  // Real-Time Local-First Leaderboard Sync WebSocket Server (/ws/leaderboard)
  // Automatically reconciles queued offline runs on reconnect with SSO ownership checks
  // -------------------------------------------------------------------------
  const leaderboardWss = new WebSocketServer({ noServer: true });
  leaderboardWss.on('connection', (ws) => {
    leaderboardSockets.add(ws);

    ws.on('message', (raw) => {
      void (async () => {
        try {
          const text = String(raw || '{}');
          if (text.length > 65_536) return;
          const msg = JSON.parse(text) as {
            type?: string;
            ownerKey?: string;
            authToken?: string;
            entries?: IncomingScoreSyncItem[];
          };

          if (msg.type === 'leaderboard:hello') {
            ws.send(
              JSON.stringify({
                type: 'leaderboard:snapshot',
                scores: store.scores.slice(0, 40),
              })
            );
            return;
          }

          if (msg.type === 'leaderboard:ping') {
            ws.send(JSON.stringify({ type: 'leaderboard:pong', ts: Date.now() }));
            return;
          }

          if (msg.type === 'leaderboard:sync_batch') {
            const entries = Array.isArray(msg.entries) ? msg.entries : [];
            const actor = await resolveWsTokenActor(msg.authToken);
            const result = reconcileScoreBatch(
              store.scores,
              entries,
              actor ? { sub: actor.sub, name: actor.name } : null,
              { idFactory: () => `sc-${crypto.randomUUID().slice(0, 10)}` }
            );
            if (result.insertedCount > 0) {
              store.scores = result.nextScores;
              saveStore(store);
              broadcastLeaderboardUpdate();
            }
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(
                JSON.stringify({
                  type: 'leaderboard:sync_ack',
                  ownerKey: typeof msg.ownerKey === 'string' ? msg.ownerKey.slice(0, 140) : undefined,
                  insertedCount: result.insertedCount,
                  acks: result.acks,
                  scores: store.scores.slice(0, 40),
                })
              );
            }
          }
        } catch {
          // Ignore malformed leaderboard sync frames
        }
      })();
    });

    ws.on('close', () => {
      leaderboardSockets.delete(ws);
    });
  });

  httpServer.on('upgrade', (req, socket, head) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      if (reqUrl.pathname === '/ws/multiplayer') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      } else if (reqUrl.pathname === '/ws/leaderboard') {
        leaderboardWss.handleUpgrade(req, socket, head, (ws) => {
          leaderboardWss.emit('connection', ws, req);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  const cleanupTimer = setInterval(() => roomManager.cleanupStaleRooms(), 5 * 60 * 1000);
  cleanupTimer.unref?.();

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VZ Games server listening on http://localhost:${PORT}`);
  });
}

startServer();
