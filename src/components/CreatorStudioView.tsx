import { useMemo, useState } from 'react';
import {
  Code2,
  Edit3,
  ExternalLink,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import { CREATOR_STARTER_TEMPLATES } from '../data/seedGames';
import type {
  AudienceSegment,
  AuthUser,
  GameCategory,
  GamePublishStatus,
  GameRecord,
  GameRoutingKind,
  Language,
} from '../types/games';
import {
  MAX_GAME_BUNDLE_BYTES,
  buildRoutingSummary,
  buildSandboxedGameDocument,
  normalizeSlug,
  resolveGameDestination,
  validateGameSlug,
} from '../utils/routingEngine';
import {
  normalizeAudiences,
  toggleAudienceSelection,
} from '../utils/gameRecordMapper';

interface CreatorStudioViewProps {
  lang: Language;
  user: AuthUser;
  isAdminOwner?: boolean;
  games: GameRecord[];
  onOpenSso: () => void;
  onSaveGame: (
    payload: {
      id?: string;
      title: string;
      slug: string;
      subtitle: string;
      description: string;
      routingKind: GameRoutingKind;
      category: GameCategory;
      audiences: AudienceSegment[];
      seniorFriendly: boolean;
      status: GamePublishStatus;
      externalSubdomainUrl?: string;
      sourceHtml: string;
      sourceCss: string;
      sourceJs: string;
      coverTheme: GameRecord['coverTheme'];
      version: string;
    }
  ) => Promise<GameRecord>;
  onDeleteGame: (id: string) => Promise<void>;
  onLaunchGame: (game: GameRecord) => void;
}

const DEFAULT_TEMPLATE = CREATOR_STARTER_TEMPLATES[0];

export function CreatorStudioView({
  lang,
  user,
  isAdminOwner = false,
  games,
  onOpenSso,
  onSaveGame,
  onDeleteGame,
  onLaunchGame,
}: CreatorStudioViewProps) {
  const t = getCopy(lang);
  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [codeTab, setCodeTab] = useState<'html' | 'css' | 'js'>('html');

  // Form State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [routingKind, setRoutingKind] = useState<GameRoutingKind>('standalone');
  const [category, setCategory] = useState<GameCategory>('arcade_reflex');
  const [audiences, setAudiences] = useState<AudienceSegment[]>(['teens', 'adults']);
  const [seniorFriendly, setSeniorFriendly] = useState(false);
  const [status, setStatus] = useState<GamePublishStatus>('published');
  const [externalSubdomainUrl, setExternalSubdomainUrl] = useState('');
  const [coverTheme, setCoverTheme] = useState<GameRecord['coverTheme']>('cobalt');
  const [version, setVersion] = useState('1.0.0');
  const [sourceHtml, setSourceHtml] = useState(DEFAULT_TEMPLATE.html);
  const [sourceCss, setSourceCss] = useState(DEFAULT_TEMPLATE.css);
  const [sourceJs, setSourceJs] = useState(DEFAULT_TEMPLATE.js);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const existingSlugs = useMemo(() => games.map((g) => g.slug), [games]);
  const currentEditingGame = useMemo(
    () => games.find((g) => g.id === editingId),
    [games, editingId]
  );

  const slugValidation = useMemo(
    () => validateGameSlug(slug || title, existingSlugs, currentEditingGame?.slug),
    [slug, title, existingSlugs, currentEditingGame?.slug]
  );

  const routePreview = useMemo(
    () => buildRoutingSummary(routingKind, slugValidation.normalized || 'game-baru'),
    [routingKind, slugValidation.normalized]
  );

  const previewDoc = useMemo(
    () =>
      buildSandboxedGameDocument({
        title: title || 'VZ Game Preview',
        html: sourceHtml,
        css: sourceCss,
        js: sourceJs,
      }),
    [title, sourceHtml, sourceCss, sourceJs]
  );

  const bundleBytes = useMemo(
    () => new Blob([sourceHtml, sourceCss, sourceJs]).size,
    [sourceHtml, sourceCss, sourceJs]
  );

  const openCreateForm = () => {
    setEditingId(undefined);
    setTitle('');
    setSlug('');
    setSubtitle('');
    setDescription('');
    setRoutingKind('standalone');
    setCategory('arcade_reflex');
    setAudiences(['teens', 'adults']);
    setSeniorFriendly(false);
    setStatus('published');
    setExternalSubdomainUrl('');
    setCoverTheme('cobalt');
    setVersion('1.0.0');
    setSourceHtml(DEFAULT_TEMPLATE.html);
    setSourceCss(DEFAULT_TEMPLATE.css);
    setSourceJs(DEFAULT_TEMPLATE.js);
    setErrorMsg('');
    setSuccessMsg('');
    setMode('editor');
  };

  const openEditForm = (g: GameRecord) => {
    setEditingId(g.id);
    setTitle(g.title);
    setSlug(g.slug);
    setSubtitle(g.subtitle);
    setDescription(g.description);
    setRoutingKind(g.routingKind === 'standalone' ? 'standalone' : 'mini');
    setCategory(g.category);
    setAudiences(normalizeAudiences(g.audiences));
    setSeniorFriendly(Boolean(g.seniorFriendly));
    setStatus(g.status);
    setExternalSubdomainUrl(g.externalSubdomainUrl || '');
    setCoverTheme(g.coverTheme);
    setVersion(g.version);
    setSourceHtml(g.sourceHtml || DEFAULT_TEMPLATE.html);
    setSourceCss(g.sourceCss || DEFAULT_TEMPLATE.css);
    setSourceJs(g.sourceJs || DEFAULT_TEMPLATE.js);
    setErrorMsg('');
    setSuccessMsg('');
    setMode('editor');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_GAME_BUNDLE_BYTES) {
      setErrorMsg(
        lang === 'id'
          ? 'Ukuran berkas melebihi batas 512 KB.'
          : 'File exceeds the 512 KB upload limit.'
      );
      return;
    }
    const text = await file.text();
    const ext = file.name.toLowerCase().split('.').pop();
    if (ext === 'css') {
      setSourceCss(text);
      setCodeTab('css');
    } else if (ext === 'js') {
      setSourceJs(text);
      setCodeTab('js');
    } else {
      // Extract inline style/script if full HTML document uploaded, or load into HTML editor
      setSourceHtml(text);
      setCodeTab('html');
    }
    setErrorMsg('');
    e.target.value = '';
  };

  const isAllAgesLocked = audiences.includes('all_ages');

  const toggleAudience = (seg: AudienceSegment) => {
    setAudiences((prev) => toggleAudienceSelection(prev, seg));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!user.isAuthenticated) {
      onOpenSso();
      return;
    }
    if (title.trim().length < 2) {
      setErrorMsg(lang === 'id' ? 'Judul game minimal 2 karakter.' : 'Game title must be at least 2 characters.');
      return;
    }
    if (!slugValidation.valid) {
      setErrorMsg(lang === 'id' ? slugValidation.errorId || 'Slug tidak valid.' : slugValidation.errorEn || 'Invalid slug.');
      return;
    }
    if (bundleBytes > MAX_GAME_BUNDLE_BYTES) {
      setErrorMsg(lang === 'id' ? 'Total bundel kode melebihi 512 KB.' : 'Total code bundle exceeds 512 KB.');
      return;
    }

    setSaving(true);
    try {
      const saved = await onSaveGame({
        id: editingId,
        title: title.trim(),
        slug: slugValidation.normalized,
        subtitle: subtitle.trim() || (lang === 'id' ? 'Karya game interaktif komunitas VZ Games' : 'Community interactive web game on VZ Games'),
        description: description.trim() || subtitle.trim(),
        routingKind,
        category,
        audiences,
        seniorFriendly,
        status,
        externalSubdomainUrl:
          routingKind === 'standalone' ? externalSubdomainUrl.trim() || undefined : undefined,
        sourceHtml,
        sourceCss,
        sourceJs,
        coverTheme,
        version: version.trim() || '1.0.0',
      });
      setSuccessMsg(
        lang === 'id'
          ? `Game "${saved.title}" berhasil dipublikasikan ke ${resolveGameDestination(saved).displayHost}!`
          : `Game "${saved.title}" published to ${resolveGameDestination(saved).displayHost}!`
      );
      setMode('list');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan game.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Studio Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#232732]">
        <div className="max-w-2xl">
          <p className="font-mono text-xs text-blue-600 dark:text-blue-400">{t.studio.kicker}</p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {t.studio.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.studio.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'editor' ? (
            <button
              type="button"
              onClick={() => setMode('list')}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#2E3648] text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.studio.cancelBtn}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!user.isAuthenticated) {
                  onOpenSso();
                } else {
                  openCreateForm();
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{t.studio.newGameBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Auth Gate Notice */}
      {!user.isAuthenticated && (
        <div className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              {t.studio.signInPromptTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t.studio.signInPromptBody}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSso}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t.studio.signInBtn}</span>
          </button>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-sm font-medium text-emerald-800 dark:text-emerald-300"
        >
          {successMsg}
        </div>
      )}

      {mode === 'list' ? (
        <section aria-label={t.studio.tableTitle} className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {t.studio.tableTitle}
            </h2>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {games.length} {lang === 'id' ? 'judul terdaftar' : 'registered titles'}
            </span>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#232732] text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">Game</th>
                  <th className="py-3 px-4 font-medium">Routing &amp; Host</th>
                  <th className="py-3 px-4 font-medium">{lang === 'id' ? 'Kreator' : 'Creator'}</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">{lang === 'id' ? 'Aksi' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1D222E]">
                {games.map((g) => {
                  const dest = resolveGameDestination(g);
                  const canManage =
                    user.isAuthenticated &&
                    !g.builtinKey &&
                    (isAdminOwner ||
                      g.authorId === user.sub ||
                      (Boolean(g.authorEmail) && g.authorEmail === user.email));

                  return (
                    <tr
                      key={g.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#171B24] transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">{g.title}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                          v{g.version} · {g.routingKind === 'mini' ? 'Mini-Game' : 'Standalone'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-blue-600 dark:text-blue-400">
                        {dest.displayHost}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {g.authorName}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700 dark:text-slate-200">
                        {g.status === 'published'
                          ? lang === 'id'
                            ? 'Terbit'
                            : 'Published'
                          : g.status === 'unlisted'
                          ? 'Unlisted'
                          : 'Draft'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onLaunchGame(g)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Play className="w-3 h-3" />
                            <span>{lang === 'id' ? 'Jalankan' : 'Run'}</span>
                          </button>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditForm(g)}
                                aria-label={`Edit ${g.title}`}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteGame(g.id)}
                                aria-label={`Delete ${g.title}`}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-rose-600 dark:text-rose-400 hover:border-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Starter Templates */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.studio.templatesLabel}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {CREATOR_STARTER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSourceHtml(tpl.html);
                    setSourceCss(tpl.css);
                    setSourceJs(tpl.js);
                  }}
                  className="text-left p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] hover:border-blue-500 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                      {lang === 'id' ? tpl.labelId : tpl.labelEn}
                    </span>
                    <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                      {tpl.routingKind === 'mini' ? 'games.vz.gay' : '*.game.vz.gay'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {lang === 'id' ? tpl.summaryId : tpl.summaryEn}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Metadata & Dynamic Routing Configuration */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {editingId ? t.studio.editorTitleEdit : t.studio.editorTitleNew}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="studio-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.studio.fieldTitle}
                  </label>
                  <input
                    id="studio-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!editingId && !slug) {
                        setSlug(normalizeSlug(e.target.value));
                      }
                    }}
                    placeholder="Contoh: Arcade Bintang"
                    className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="studio-slug" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.studio.fieldSlug}
                  </label>
                  <input
                    id="studio-slug"
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(normalizeSlug(e.target.value))}
                    placeholder="arcade-bintang"
                    className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] font-mono text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Dynamic Routing Kind Selector */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t.studio.fieldRouting}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRoutingKind('mini')}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      routingKind === 'mini'
                        ? 'bg-blue-50 dark:bg-blue-950/35 border-blue-600 text-slate-900 dark:text-white'
                        : 'bg-[#FAFAFA] dark:bg-[#0B0D11] border-slate-200 dark:border-[#252B39] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="font-semibold text-xs">Mini-Game (Portal)</div>
                    <div className="mt-0.5 font-mono text-[11px] text-blue-600 dark:text-blue-400">
                      games.vz.gay/play/{slugValidation.normalized || 'slug'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoutingKind('standalone')}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      routingKind === 'standalone'
                        ? 'bg-blue-50 dark:bg-blue-950/35 border-blue-600 text-slate-900 dark:text-white'
                        : 'bg-[#FAFAFA] dark:bg-[#0B0D11] border-slate-200 dark:border-[#252B39] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="font-semibold text-xs">Standalone (*.game.vz.gay)</div>
                    <div className="mt-0.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      {slugValidation.normalized || 'slug'}.game.vz.gay
                    </div>
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {routingKind === 'mini' ? t.studio.routingMiniDesc : t.studio.routingStandaloneDesc}
                </p>
                {slug && !slugValidation.valid && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {lang === 'id' ? slugValidation.errorId : slugValidation.errorEn}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="studio-subtitle" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.studio.fieldSubtitle}
                </label>
                <input
                  id="studio-subtitle"
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Deskripsi 1 baris untuk katalog games.vz.gay & play.vz.gay"
                  className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="studio-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.studio.fieldCategory}
                  </label>
                  <select
                    id="studio-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GameCategory)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white"
                  >
                    <option value="arcade_reflex">{t.hub.categories.arcade_reflex}</option>
                    <option value="logic_puzzle">{t.hub.categories.logic_puzzle}</option>
                    <option value="word_language">{t.hub.categories.word_language}</option>
                    <option value="strategy_board">{t.hub.categories.strategy_board}</option>
                    <option value="memory_focus">{t.hub.categories.memory_focus}</option>
                    <option value="narrative_interactive">{t.hub.categories.narrative_interactive}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="studio-status" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.studio.fieldStatus}
                  </label>
                  <select
                    id="studio-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as GamePublishStatus)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white"
                  >
                    <option value="published">Published (Publik)</option>
                    <option value="unlisted">Unlisted (Tautan Saja)</option>
                    <option value="draft">Draft (Pribadi)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="studio-version" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Version
                  </label>
                  <input
                    id="studio-version"
                    type="text"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Audience Checkboxes */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t.studio.fieldAudience}
                </span>
                <div className="flex flex-wrap gap-2">
                  {(['all_ages', 'kids', 'teens', 'adults', 'seniors'] as AudienceSegment[]).map((seg) => {
                    const isSelected = audiences.includes(seg);
                    const isLockedChild = isAllAgesLocked && seg !== 'all_ages';
                    return (
                      <button
                        key={seg}
                        type="button"
                        disabled={isLockedChild}
                        aria-pressed={isSelected}
                        aria-disabled={isLockedChild}
                        onClick={() => toggleAudience(seg)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          isLockedChild
                            ? 'bg-slate-200 dark:bg-[#1E2430] border-slate-300 dark:border-[#2E3545] text-slate-500 dark:text-slate-400 cursor-not-allowed opacity-75'
                            : isSelected
                            ? 'bg-slate-900 dark:bg-blue-600 text-white border-transparent cursor-pointer'
                            : 'bg-[#FAFAFA] dark:bg-[#0B0D11] border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 cursor-pointer'
                        }`}
                      >
                        {t.hub.audiences[seg]}
                      </button>
                    );
                  })}
                </div>
                {isAllAgesLocked && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {lang === 'id'
                      ? 'Semua Usia aktif: Remaja, Dewasa, dan Lansia otomatis terpilih. Klik Semua Usia lagi untuk memilih satuan.'
                      : 'All Ages active: Teens, Adults, and Seniors are auto-selected. Click All Ages again to toggle individually.'}
                  </p>
                )}
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={seniorFriendly}
                    onChange={(e) => setSeniorFriendly(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>{t.studio.fieldSenior}</span>
                </label>
              </div>

              {routingKind === 'standalone' && (
                <div>
                  <label htmlFor="studio-ext-url" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.studio.fieldExternalUrl}
                  </label>
                  <input
                    id="studio-ext-url"
                    type="url"
                    value={externalSubdomainUrl}
                    onChange={(e) => setExternalSubdomainUrl(e.target.value)}
                    placeholder={`https://${slugValidation.normalized || 'game-anda'}.game.vz.gay`}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
                  />
                </div>
              )}

              {/* File Upload */}
              <div className="pt-2 border-t border-slate-100 dark:border-[#1E232F]">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-dashed border-slate-300 dark:border-[#343C4F] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{t.studio.uploadLabel}</span>
                  <input
                    type="file"
                    accept=".html,.htm,.css,.js"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {t.studio.uploadHint} · {(bundleBytes / 1024).toFixed(1)} KB / 512 KB
                </p>
              </div>
            </div>

            {/* Live Sandboxed Preview */}
            <div className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#1E232F]">
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {t.studio.previewTitle}
                  </h2>
                  <p className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                    {routePreview.host}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <ExternalLink className="w-3 h-3" />
                  <span>{routePreview.external ? 'Standalone' : 'In-Portal'}</span>
                </span>
              </div>

              <div className="mt-3 flex-1 min-h-[360px] rounded-xl overflow-hidden border border-slate-200 dark:border-[#232732] bg-[#0B0D11]">
                <iframe
                  title="Creator Studio live game preview"
                  srcDoc={previewDoc}
                  sandbox="allow-scripts"
                  referrerPolicy="no-referrer"
                  className="w-full h-full min-h-[360px] border-0 block"
                />
              </div>
              <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t.studio.previewSafetyNote}
              </p>
            </div>
          </div>

          {/* Code Workbench (HTML / CSS / JS) */}
          <div className="rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-[#232732] flex items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#171B24]">
                {(['html', 'css', 'js'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCodeTab(tab)}
                    className={`px-3 py-1 text-xs font-mono font-semibold rounded-md cursor-pointer ${
                      codeTab === tab
                        ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {tab.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                <Code2 className="w-3.5 h-3.5" />
                <span>window.vzGamesBridge.reportScore(score, label)</span>
              </div>
            </div>
            <textarea
              aria-label={`Game ${codeTab.toUpperCase()} source code`}
              rows={11}
              spellCheck={false}
              value={codeTab === 'html' ? sourceHtml : codeTab === 'css' ? sourceCss : sourceJs}
              onChange={(e) => {
                if (codeTab === 'html') setSourceHtml(e.target.value);
                else if (codeTab === 'css') setSourceCss(e.target.value);
                else setSourceJs(e.target.value);
              }}
              className="w-full p-4 bg-[#FAFAFA] dark:bg-[#0B0D11] text-slate-900 dark:text-slate-100 font-mono text-xs leading-relaxed focus:outline-none resize-y"
            />
          </div>

          {errorMsg && (
            <p className="text-sm font-medium text-rose-600 dark:text-rose-400" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setMode('list')}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[#2E3648] text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {t.studio.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? t.studio.savingBtn : t.studio.saveBtn}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
