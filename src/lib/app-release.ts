const REPO = "stevenmunn312-tech/Design-Studio-for-FastLED";
const VERSION = "1.2.0";
// The Store submission follows the GitHub release; until it does, the Store serves an older version.
const STORE_VERSION: string = "1.2.0";
const STORE_URL = "https://apps.microsoft.com/detail/9NS90B1TWTC9";
const RELEASE_BASE = `https://github.com/${REPO}/releases/download/v${VERSION}`;
const WINDOWS_ZIP_URL = `${RELEASE_BASE}/DesignStudioForFastLED-${VERSION}-windows-x86_64.zip`;

// The app's hardware documentation, on its main branch.
const DOCS = `https://github.com/${REPO}/blob/main/docs`;
export const hardwareDocs = {
  guideUrl: `${DOCS}/user/hardware-workbench.md`,
  supportUrl: `${DOCS}/release/beta-support-matrix.md`,
};

export const appRelease = {
  version: VERSION,
  storeVersion: STORE_VERSION,
  storeIsCurrent: STORE_VERSION === VERSION,
  releasedOn: "December 27, 2026",
  releasesUrl: `https://github.com/${REPO}/releases`,
  releaseUrl: `https://github.com/${REPO}/releases/tag/v${VERSION}`,
  sourceUrl: `https://github.com/${REPO}`,
  highlights: [
    "54 more patterns: 21 calm scenes, and 33 that follow music, including three small games written in a single Code node.",
    "ESP-NOW Input (experimental) takes a number from your own sketch on another ESP32, and Text and Clock Display draw in your own bitmap fonts.",
    "Many fixes that stop work being lost, and Flash Blink to check a board, cable and port before you wire anything.",
  ],

};

export type DownloadTargetId = "windows" | "macos" | "linux";

export function detectDownloadTarget(userAgent: string | null): DownloadTargetId | null {
  if (!userAgent) return null;
  if (/Windows/i.test(userAgent)) return "windows";
  if (/Macintosh|Mac OS X/i.test(userAgent)) return "macos";
  if (/Linux/i.test(userAgent) && !/Android/i.test(userAgent)) return "linux";
  return null;
}

export const downloadTargets = [
  {
    id: "windows",
    label: "Windows",
    ...(STORE_VERSION === VERSION
      ? { detail: "x64 · Microsoft Store", url: STORE_URL, secondary: { label: "Portable .zip", url: WINDOWS_ZIP_URL } }
      : { detail: "x64 · portable .zip", url: WINDOWS_ZIP_URL, secondary: { label: `Microsoft Store (v${STORE_VERSION})`, url: STORE_URL } }),
  },
  {
    id: "macos",
    label: "macOS",
    detail: "Apple Silicon · .zip · experimental",
    url: `${RELEASE_BASE}/DesignStudioForFastLED-${VERSION}-macos-arm64.zip`,
    secondary: {
      label: "Intel Mac build",
      url: `${RELEASE_BASE}/DesignStudioForFastLED-${VERSION}-macos-x86_64.zip`,
    },
  },
  {
    id: "linux",
    label: "Linux",
    detail: "x64 · .tar.gz · experimental",
    url: `${RELEASE_BASE}/DesignStudioForFastLED-${VERSION}-linux-x86_64.tar.gz`,
  },
] as const;
