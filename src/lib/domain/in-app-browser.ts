/**
 * Browser di dalam aplikasi (Instagram, Facebook, TikTok, dan WebView Android lain). Google menolak
 * login dari sini, jadi calon owner perlu diarahkan ke Chrome atau Safari lebih dulu.
 */
const IN_APP_BROWSER =
  /\b(?:FBAN|FBAV|FB_IAB|FBIOS|Instagram|Threads|Barcelona|TikTok|musical_ly|BytedanceWebview|Snapchat|Line\/|Twitter(?:Android)?\/)|;\s*wv\)/i;

export function isInAppBrowser(userAgent: string | null | undefined): boolean {
  return !!userAgent && IN_APP_BROWSER.test(userAgent);
}
