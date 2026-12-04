const REPO = "stevenmunn312-tech/Design-Studio-for-FastLED";
const VERSION = "1.1.0";
// The Store submission follows the GitHub release; until it does, the Store serves an older version.
const STORE_VERSION: string = "1.0.4";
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
  releasedOn: "December 5, 2026",
  releasesUrl: `https://github.com/${REPO}/releases`,
  releaseUrl: `https://github.com/${REPO}/releases/tag/v${VERSION}`,
  sourceUrl: `https://github.com/${REPO}`,
  highlights: [
    "The parts library reaches new kinds of hardware: push buttons, potentiometers, GPIO and ADC expanders, I2C multiplexers, and more clock modules and sensors.",
    "24 V LEDs on a rail of their own, mixed LED rails around converters, plain LED strips on a power switch or PWM driver, and a DMX Fixture node for lights.",
    "A clearer Build Diagram: each button gets its own switch, and supply and ground symbols no longer print over each other.",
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
