export type PwaPlatformKind =
  | 'chromium-prompt'
  | 'ios-safari'
  | 'ipados-safari'
  | 'macos-safari'
  | 'android-browser'
  | 'desktop-chromium'
  | 'firefox'
  | 'other';

export type PwaGuideTab = 'android' | 'ios' | 'macos' | 'desktop';

export interface PwaPlatformEnvironment {
  userAgent: string;
  maxTouchPoints?: number;
  isStandalone?: boolean;
  hasDeferredPrompt?: boolean;
}

export interface PwaPlatformDetection {
  platform: PwaPlatformKind;
  defaultGuideTab: PwaGuideTab;
  isInstalled: boolean;
  isAppleTouchDevice: boolean;
  isMacSafari: boolean;
  osLabelId: string;
  osLabelEn: string;
}

/**
 * Pure, deterministic multi-OS PWA platform detector.
 * Handles modern iPadOS 13+ (which reports Macintosh UA with maxTouchPoints > 1),
 * macOS Safari 17+ ("Add to Dock"), Chromium Desktop/Android, and Firefox.
 */
export function detectPwaPlatform(env: PwaPlatformEnvironment): PwaPlatformDetection {
  const ua = (env.userAgent || '').toLowerCase();
  const touchPoints = env.maxTouchPoints ?? 0;
  const isInstalled = Boolean(env.isStandalone);

  const isIPhoneOrIPod = /iphone|ipod/.test(ua);
  const isExplicitIPad = /ipad/.test(ua);
  const isModernIPadOS = /macintosh/.test(ua) && touchPoints > 1;
  const isIPad = isExplicitIPad || isModernIPadOS;
  const isAppleTouchDevice = isIPhoneOrIPod || isIPad;

  const isAndroid = /android/.test(ua);
  const isFirefox = /firefox|fxios/.test(ua);
  const isChromium =
    /chrome|chromium|crios|edg|edga|edgios|opr|opera|brave|samsungbrowser|vivaldi/.test(ua) &&
    !isFirefox;
  const isSafariEngine = /safari/.test(ua) && !isChromium && !isFirefox && !isAndroid;
  const isMacSafari = /macintosh/.test(ua) && !isIPad && isSafariEngine;
  const isWindows = /windows/.test(ua);
  const isLinuxOrChromeOS = /linux|cros/.test(ua) && !isAndroid;

  let platform: PwaPlatformKind = 'other';
  if (env.hasDeferredPrompt) {
    platform = 'chromium-prompt';
  } else if (isIPad) {
    platform = 'ipados-safari';
  } else if (isIPhoneOrIPod) {
    platform = 'ios-safari';
  } else if (isMacSafari) {
    platform = 'macos-safari';
  } else if (isAndroid) {
    platform = 'android-browser';
  } else if (isFirefox) {
    platform = 'firefox';
  } else if (isChromium) {
    platform = 'desktop-chromium';
  }

  let defaultGuideTab: PwaGuideTab = 'desktop';
  if (isAppleTouchDevice) {
    defaultGuideTab = 'ios';
  } else if (isMacSafari || (/macintosh/.test(ua) && !isChromium)) {
    defaultGuideTab = 'macos';
  } else if (isAndroid) {
    defaultGuideTab = 'android';
  } else if (/macintosh/.test(ua)) {
    defaultGuideTab = 'macos';
  }

  let osLabelId = 'Perangkat Desktop';
  let osLabelEn = 'Desktop Device';
  if (isIPad) {
    osLabelId = 'iPadOS';
    osLabelEn = 'iPadOS';
  } else if (isIPhoneOrIPod) {
    osLabelId = 'iPhone (iOS)';
    osLabelEn = 'iPhone (iOS)';
  } else if (isAndroid) {
    osLabelId = 'Android';
    osLabelEn = 'Android';
  } else if (isMacSafari || /macintosh/.test(ua)) {
    osLabelId = 'macOS';
    osLabelEn = 'macOS';
  } else if (isWindows) {
    osLabelId = 'Windows';
    osLabelEn = 'Windows';
  } else if (/cros/.test(ua)) {
    osLabelId = 'ChromeOS';
    osLabelEn = 'ChromeOS';
  } else if (isLinuxOrChromeOS) {
    osLabelId = 'Linux';
    osLabelEn = 'Linux';
  }

  return {
    platform,
    defaultGuideTab,
    isInstalled,
    isAppleTouchDevice,
    isMacSafari,
    osLabelId,
    osLabelEn,
  };
}

export function isRunningInStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaMatches = (query: string) => {
    try {
      return window.matchMedia(query).matches;
    } catch {
      return false;
    }
  };
  return (
    mediaMatches('(display-mode: standalone)') ||
    mediaMatches('(display-mode: window-controls-overlay)') ||
    mediaMatches('(display-mode: fullscreen)') ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}
