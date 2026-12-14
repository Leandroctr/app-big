import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseVisualSnapshot, resolvePwaIdentity } from "../lib/pwa-identity.ts";
import sharp from "sharp";
import { bigPixInstallIcons, getPwaInstallIcons } from "../lib/pwa-install-icons.ts";
import { completeVipActivation, getCommercialDestination, getLaunchPhase, getVipWindow } from "../lib/splash-launcher.ts";
import {
  detectInstallPlatform,
  getInstallUrl,
  getReadableTextColor,
  getTaglineColor,
  isIosSafari,
  isStandaloneMode,
} from "../lib/pwa-install.ts";

const installPageSource = readFileSync("app/instalar/page.tsx", "utf8");
const installComponentSource = readFileSync("components/pwa-install-page.tsx", "utf8");
const homeSource = readFileSync("components/pwa-launcher.tsx", "utf8");
const layoutSource = readFileSync("app/layout.tsx", "utf8");
const adminFormSource = readFileSync("components/admin-settings-form.tsx", "utf8");
const splashSource = readFileSync("components/native-splash.tsx", "utf8");
const splashStyles = readFileSync("components/native-splash.module.css", "utf8");
const manifestSource = readFileSync("app/manifest.ts", "utf8");
const serviceWorkerSource = readFileSync("public/sw.js", "utf8");
const notificationBannerSource = readFileSync("components/notification-vip-banner.tsx", "utf8");
const oneSignalInitializerSource = readFileSync("components/onesignal-initializer.tsx", "utf8");

test("installation tagline uses the brand background and keeps the generic fallback", () => {
  assert.equal(getTaglineColor("#061946"), "#ffffff");
  assert.equal(getTaglineColor("#fff"), "#000000");
  assert.equal(getTaglineColor("#F0F4FA"), "#000000");
  assert.equal(getTaglineColor("#777777"), "#000000");
  assert.equal(getTaglineColor("#757575"), "#ffffff");
  assert.match(installComponentSource, /tagline \|\| "Central de instalação"/);
});

function launchPhase(overrides = {}) {
  return getLaunchPhase({
    online: true,
    settings: "ready",
    hasDestination: true,
    notificationsEnabled: true,
    vip: "idle",
    availability: "eligible",
    sdkExpired: false,
    ...overrides,
  });
}

test("the launcher opens immediately for a user without a VIP decision to make", () => {
  assert.equal(launchPhase({ notificationsEnabled: false, availability: "pending" }), "open");
  assert.equal(launchPhase({ availability: "bypass" }), "open");
  assert.equal(launchPhase({ vip: "done" }), "open");
  assert.equal(launchPhase({ settings: "loading" }), "loading");
  assert.equal(launchPhase({ settings: "failed" }), "settings-error");
  assert.equal(launchPhase({ hasDestination: false }), "destination-error");
  assert.equal(launchPhase({ online: false, vip: "sync" }), "offline");
});

test("SDK readiness gets its own budget and the offer has a bounded visible window", () => {
  assert.equal(launchPhase({ availability: "pending" }), "sdk");
  assert.equal(launchPhase({ availability: "eligible" }), "offer");
  assert.equal(launchPhase({ availability: "pending", sdkExpired: true }), "open");
  assert.equal(launchPhase({ availability: "eligible", sdkExpired: true }), "open");
  assert.equal(getVipWindow(0), 4000);
  assert.equal(getVipWindow(8000), 8000);
  assert.equal(getVipWindow(Infinity), 4000);
  assert.equal(getVipWindow(60000), 20000);
});

test("a user-initiated VIP attempt owns the decision until the permission and sync finish", () => {
  for (const stage of ["permission", "sync"]) {
    assert.equal(launchPhase({ availability: "bypass", sdkExpired: true, vip: stage }), stage);
  }
  assert.equal(launchPhase({ vip: "failed" }), "vip-error");
  assert.equal(launchPhase({ vip: "done" }), "open");
});

test("the commercial destination requires an external HTTPS origin without credentials", () => {
  const origin = "https://pwa.app-bigpix.com";
  for (const url of ["#", "/instalar", "javascript:alert(1)", "http://app-bigpix.com", "https://x:y@app-bigpix.com", origin + "/other"]) {
    assert.equal(getCommercialDestination(url, origin), undefined);
  }
  assert.equal(getCommercialDestination(" https://app-bigpix.com ", origin), "https://app-bigpix.com/");
});

function deferred() {
  let finish;
  const promise = new Promise(resolve => { finish = resolve; });
  return { promise, finish: value => finish(value) };
}

function fakeVip() {
  const permission = deferred(), send = deferred();
  const changes = new Set();
  const synced = [];
  const stage = [];
  let id = null;
  return {
    permission, send, stage, synced, changes,
    change(value) {
      id = value;
      for (const notify of changes) notify();
    },
    adapter: {
      requestPermission: () => permission.promise,
      activeSubscription: () => id,
      subscribe: notify => { changes.add(notify); return () => changes.delete(notify); },
      synchronize: id => { synced.push(id); return send.promise; },
    },
    onSync: () => stage.push("sync"),
  };
}

const advance = () => new Promise(resolve => setImmediate(resolve));

test("an early SDK event does not finish a prompt or count as backend confirmation", async () => {
  const f = fakeVip(), abort = new AbortController();
  const result = completeVipActivation(f.adapter, abort.signal, f.onSync);
  f.change("active");
  await advance();
  assert.deepEqual(f.stage, []);
  assert.deepEqual(f.synced, []);
  f.permission.finish(true);
  await advance();
  assert.deepEqual(f.stage, ["sync"]);
  assert.deepEqual(f.synced, ["active"]);
  f.change("active");
  f.send.finish(true);
  assert.equal(await result, "confirmed");
  assert.deepEqual(f.synced, ["active"]);
  assert.equal(f.changes.size, 0);
});

test("out-of-order, negative and aborted synchronization do not confirm the attempt", async () => {
  for (const mode of ["other-id", "failure", "abort"]) {
    const f = fakeVip(), abort = new AbortController();
    const result = completeVipActivation(f.adapter, abort.signal, f.onSync);
    f.permission.finish(true);
    await advance();
    assert.deepEqual(f.synced, []);
    f.change("initial");
    await advance();
    if (mode === "other-id") f.change("different");
    if (mode === "abort") abort.abort();
    f.send.finish(mode !== "failure");
    assert.equal(await result, mode === "abort" ? "cancelled" : "failed");
    assert.equal(f.changes.size, 0);
  }
});

test("permission cancellation or timeout cannot trigger a late confirmation", async () => {
  for (const mode of ["dismissed", "permission-timeout", "sync-timeout"]) {
    const f = fakeVip(), abort = new AbortController();
    const result = completeVipActivation(f.adapter, abort.signal, f.onSync, { permission: 20, synchronization: 20 });
    if (mode === "dismissed") f.permission.finish(false);
    if (mode === "sync-timeout") f.permission.finish(true);
    assert.equal(await result, mode === "dismissed" ? "cancelled" : "failed");
    f.permission.finish(true);
    f.change("late");
    await advance();
    assert.deepEqual(f.synced, []);
    assert.equal(f.changes.size, 0);
  }
});

test("the offline launcher revalidates the destination after reconnection", () => {
  assert.match(homeSource, /window\.addEventListener\("online", update\)/);
  assert.match(homeSource, /window\.addEventListener\("offline", update\)/);
  assert.match(homeSource, /loaded\?\.key === requestKey/);
  assert.match(homeSource, /if \(hasRedirected\.current \|\| !online \|\| !navigator\.onLine \|\| getConnection\(\)\.epoch !== epoch\) return;[\s\S]*fetch\("\/api\/settings"[\s\S]*\}, \[epoch, online, requestKey, tenantDomain\]\)/);
  assert.match(homeSource, /!navigator\.onLine \|\| getConnection\(\)\.epoch !== epoch \|\| hasRedirected\.current/);
});

test("the splash uses the original transparent logo and its exact offline cache URL", async () => {
  const logo = await sharp("public/pwa/bigpix-blue-offline.png").metadata();
  assert.deepEqual([logo.format, logo.width, logo.height, logo.hasAlpha], ["png", 1086, 362, true]);
  assert.ok(readFileSync("public/pwa/bigpix-blue-offline.png").length <= 500 * 1024);
  assert.match(splashSource, /if \(offline \|\| !configured/);
  assert.match(splashSource, /overrideSrc=\{source === splashLogoUrl \|\| isBundledMark \? source : undefined\}/);
  assert.match(serviceWorkerSource, /const SPLASH_LOGO_URL = "\/pwa\/bigpix-blue-offline\.png"/);
});

test("a failed premium logo uses only transparent signature variants", () => {
  assert.match(splashSource, /const nextSource = source === splashLogoUrl \? bundledSplashMark : splashLogoUrl/);
  assert.match(splashSource, /onError=\{isBundledMark \? undefined/);
  assert.match(splashSource, /setSource\(\(current\) => current === source \? nextSource : current\)/);
});

test("Safari instructions use the four approved steps and the direct Share alternative", () => {
  const steps = installComponentSource.match(/ios: \{[\s\S]*?steps: \[([\s\S]*?)\n\s*\],/)?.[1] ?? "";
  const lines = [...steps.matchAll(/\["([^"]+)", "([^"]+)", "([^"]+)"\]/g)].map((match) => match.slice(1));
  assert.deepEqual(lines, [
    ["safari", "Abra esta página no Safari.", "Mantenha esta página aberta no Safari do iPhone."],
    ["safariMenu", "Abra o menu do Safari.", "Toque nos três risquinhos ao lado do endereço da página."],
    ["share", "Toque em Compartilhar.", "No menu que abrir, selecione a opção Compartilhar."],
    ["add", "Adicionar à Tela de Início.", "Role a tela para baixo e toque em “Adicionar à Tela de Início”. Ative “Abrir como App da Web”, se aparecer, e toque em Adicionar."],
  ]);
  assert.ok(installComponentSource.includes("Se o botão Compartilhar já estiver visível, vá diretamente ao passo 3."));
  assert.match(installComponentSource, /icon === "safariMenu"/);
});

test("the Android guide preserves the three existing steps and icons", () => {
  const steps = installComponentSource.match(/android: \{[\s\S]*?steps: \[([\s\S]*?)\n\s*\],/)?.[1] ?? "";
  const lines = [...steps.matchAll(/\["([^"]+)", "([^"]+)", "([^"]+)"\]/g)].map((match) => match.slice(1));
  assert.deepEqual(lines, [
    ["menu", "Abra o menu do navegador", "Use os três pontos no Chrome ou em outro navegador compatível."],
    ["add", "Escolha a opção de instalação", "Toque em “Instalar aplicativo” ou “Adicionar à tela inicial”."],
    ["check", "Confirme e abra pelo ícone", "Encontre o aplicativo na sua tela inicial."],
  ]);
  assert.match(installComponentSource, /menu: "M12 5h\.01M12 12h\.01M12 19h\.01"/);
});

test("platform detection covers Android, iOS including iPad desktop mode, and desktop", () => {
  assert.equal(detectInstallPlatform("Mozilla/5.0 (Linux; Android 15) Chrome/140"), "android");
  assert.equal(detectInstallPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)"), "ios");
  assert.equal(detectInstallPlatform("Mozilla/5.0 (Macintosh)", "MacIntel", 5), "ios");
  assert.equal(detectInstallPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "desktop");
});

test("standalone detection accepts both display-mode and the iOS navigator flag", () => {
  assert.equal(isStandaloneMode(true, false), true);
  assert.equal(isStandaloneMode(false, true), true);
  assert.equal(isStandaloneMode(false, false), false);
});

test("iOS Safari detection excludes other browsers and embedded browsers", () => {
  const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0) Version/26.0 Mobile/15E148 Safari/604.1";
  assert.equal(isIosSafari(safari), true);
  assert.equal(isIosSafari(safari.replace("Version/26.0", "CriOS/140.0")), false);
  assert.equal(isIosSafari(`${safari} Instagram 400`), false);
});

test("the manual install address uses the configured PWA origin and dedicated route", () => {
  assert.equal(getInstallUrl("https://pwa.example.com/landing?campaign=a"), "https://pwa.example.com/instalar");
  assert.equal(getInstallUrl("http://localhost:3000/"), "http://localhost:3000/instalar");
  assert.equal(getInstallUrl("ftp://example.com/"), undefined);
  assert.equal(getInstallUrl(""), undefined);
});

test("brand button text keeps readable contrast for light and dark colors", () => {
  assert.equal(getReadableTextColor("#ffffff"), "#111827");
  assert.equal(getReadableTextColor("#000000"), "#ffffff");
  assert.equal(getReadableTextColor("#fff"), "#111827");
  assert.equal(getReadableTextColor("not-a-color"), "#ffffff");
});

test("the dedicated install route is isolated from the public launcher redirect", () => {
  assert.match(installPageSource, /PwaInstallPage/);
  assert.doesNotMatch(installPageSource, /NEXT_PUBLIC_PLATFORM_URL|window\.location|redirectToPlatform|activateVip/);
  assert.equal((homeSource.match(/window\.location\.assign\(/g) ?? []).length, 1);
  assert.match(homeSource, /hasRedirected\.current = true;\s+try \{\s+window\.location\.assign\(url\)/);
  assert.match(homeSource, /setTimeout\(openDestination, phase === "open" \? 0 : splashTiming\.failureNotice\)/);
  assert.doesNotMatch(homeSource, /animationend|onAnimationEnd|transitionend/);
});

test("the launcher renders native splash and leaves historical HTML inert", () => {
  assert.match(homeSource, /<NativeSplash\b/);
  assert.doesNotMatch(homeSource + splashSource, /splashHtmlUrl|<iframe|srcDoc|dangerouslySetInnerHTML|\bBlob\b/);
  assert.doesNotMatch(adminFormSource, /href=\{settings\.splashHtmlUrl\}|continua ativa|Splash HTML ativa/);
  assert.match(adminFormSource, /Registro histórico inerte/);
});

test("the VIP offer follows actual visibility and is opened only by a voluntary click", () => {
  assert.doesNotMatch(layoutSource, /NotificationVipBanner/);
  assert.match(homeSource, /if \(phase !== "offer" \|\| !visible\) return/);
  assert.match(homeSource, /activeAttempt\.current !== attempt \|\| attempt\.signal\.aborted/);
  assert.match(notificationBannerSource, /onClick=\{onActivate\}/);
  assert.doesNotMatch(homeSource, /push-sync-settled/);
  assert.match(oneSignalInitializerSource, /Notification\.permission === "granted"\) \{\s+await OneSignal\.User\.PushSubscription\.optIn\(\)/);
  assert.match(oneSignalInitializerSource, /return OneSignal\.Notifications\.requestPermission\(\)/);
});

test("the splash is a visual transition with accessible messaging and reduced motion", () => {
  assert.match(splashSource, /imageSource\(identity\.splashImageUrl\)/);
  assert.match(splashSource, /<SplashMark[^>]+logo=\{logo\}/);
  assert.match(splashSource, /role=\{preview \? undefined : "status"\}/);
  assert.match(splashSource, /onOpen && <button[^>]+>Abrir agora</);
  assert.doesNotMatch(splashSource + homeSource, />Suporte<|<details|<canvas|<video/);
  assert.doesNotMatch(splashStyles.match(/\.mark\s*\{[^}]+\}/)?.[0] ?? "", /background|border|shadow/);
  assert.match(splashStyles, /\.primary:focus-visible/);
  assert.match(splashStyles, /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*animation: none/);
});

test("the administrative preview shares the presentation with the current form and no operational callbacks", () => {
  assert.match(adminFormSource, /<NativeSplash identity=\{settings\} preview \/>/);
  assert.doesNotMatch(splashSource, /activateVip|OneSignal|fetch\(|location\.assign|useEffect/);
  assert.match(oneSignalInitializerSource, /pathname === "\/admin" \|\| pathname\?\.startsWith\("\/admin\/"\)/);
});

test("installation is requested only from the explicit user action", () => {
  assert.match(installComponentSource, /addEventListener\("beforeinstallprompt"/);
  assert.match(installComponentSource, /event\.preventDefault\(\)/);
  assert.match(installComponentSource, /onClick=\{requestInstall\}/);
  assert.match(installComponentSource, /await installPrompt\.prompt\(\)/);
  assert.match(installComponentSource, /await installPrompt\.userChoice/);
  assert.match(installComponentSource, /addEventListener\("appinstalled"/);
});

test("standalone and no-prompt states have explicit safe fallbacks", () => {
  assert.match(installComponentSource, /display-mode: standalone/);
  assert.match(installComponentSource, /Abrir aplicativo/);
  assert.match(installComponentSource, /Ver como instalar/);
  assert.match(installComponentSource, /Copie este endereço e cole no Safari/);
  assert.match(installComponentSource, /Adicionar à Tela de Início/);
});

test("the installation center uses the supplied brand's icon and signature", () => {
  assert.doesNotMatch(installComponentSource, /bigpix|apkbig|placeholder/i);
  assert.match(installPageSource, /installBrandByDomain/);
  assert.match(installPageSource, /name: settings[.]appShortName/);
  assert.match(installPageSource, /themeColor: identity[.]themeColor/);
  assert.match(installPageSource, /backgroundColor: identity[.]backgroundColor/);
  assert.match(installPageSource, /logoUrl: identity[.]logoUrl/);
  assert.match(installPageSource, /iconUrl: getPwaInstallIcons\(settings\)\.icon192/);
  const images = installComponentSource.match(/<Image\b[^>]*>/g) ?? [];
  assert.equal(images.length, 2);
  assert.match(images[0], /src=\{brand\.iconUrl\}/);
  assert.match(images[1], /src=\{brand\.logoUrl\}/);
});

test("manifest, service worker and OneSignal integration invariants remain intact", () => {
  assert.doesNotMatch(oneSignalInitializerSource, /serviceWorkerOverrideForTypical/);
  assert.match(oneSignalInitializerSource, /serviceWorkerParam: \{ scope: "\/onesignal\/" \}/);
  assert.match(oneSignalInitializerSource, /serviceWorkerPath: "onesignal\/OneSignalSDKWorker\.js"/);
  assert.match(manifestSource, /start_url: "\/"/);
  assert.match(manifestSource, /display: "standalone"/);
  assert.match(manifestSource, /src: icon512Src,\s*sizes: "512x512",\s*type: getMimeType\(icon512Src\),\s*purpose: "any"/);
  assert.match(serviceWorkerSource, /const CACHE_NAME = "bigpix-offline-v5"/);
  assert.match(serviceWorkerSource, /const PREVIOUS_CACHE_NAME = "app-big-v3"/);
  assert.match(serviceWorkerSource, /const LEGACY_CACHE_NAME = "app-big-v2"/);
  assert.match(serviceWorkerSource, /const OFFLINE_FALLBACK_URL = "\/pwa-offline-v5"/);
  assert.match(serviceWorkerSource, /const MANIFEST_URL = "\/manifest\.webmanifest"/);
});

test("BigPix keeps installation icons separate from its horizontal signature", () => {
  const legacyLogo = "https://assets.example.test/logo/123-bigpix-512x512.png";
  const settings = {
    logoUrl: legacyLogo,
    icon192Url: "/icons/bigpix-blue-192.png",
    icon512Url: "/icons/bigpix-blue-512.png",
    faviconUrl: "/icons/bigpix-blue-favicon.png",
  };
  const identity = resolvePwaIdentity(settings);
  assert.equal(identity.logoUrl, "/pwa/bigpix-blue-logo.png");
  assert.equal(identity.icon192Url, settings.icon192Url);
  assert.equal(identity.icon512Url, settings.icon512Url);
  assert.equal(identity.faviconUrl, settings.faviconUrl);
  assert.equal(parseVisualSnapshot(JSON.stringify(settings), identity).logoUrl, identity.logoUrl);
  assert.equal(resolvePwaIdentity({ ...settings, logoUrl: settings.icon512Url + "?v=2" }).logoUrl, identity.logoUrl);
  assert.equal(resolvePwaIdentity({ ...settings, logoUrl: "/pwa/horizontal.webp" }).logoUrl, "/pwa/horizontal.webp");
});

test("the first frame and root metadata do not read operational settings", () => {
  for (const source of ["app/page.tsx", "app/layout.tsx"].map((file) => readFileSync(file, "utf8"))) {
    assert.match(source, /getFallbackAppSettings/);
    assert.doesNotMatch(source, /getAppSettings|await |app-settings.server/);
  }
  assert.ok(homeSource.includes('payload.source === "database" && payload.settings?.tenantDomain === tenantDomain'));
});

test("BigPix handles administrative callbacks before launcher or OneSignal work", () => {
  const callback = homeSource.indexOf("getRootAdminAuthCallbackTarget(search, hash)");
  const fetchSettings = homeSource.indexOf('fetch("/api/settings"');
  assert.ok(callback >= 0 && callback < fetchSettings);
  assert.match(homeSource, /location\.replace\(authCallbackTarget \+ search \+ hash\);\s+return;/);
  const guard = 'if (pathname === "/" && getRootAdminAuthCallbackTarget(search, hash)) return;';
  const skip = oneSignalInitializerSource.indexOf(guard);
  assert.ok(skip >= 0 && skip < oneSignalInitializerSource.indexOf("window.__ONESIGNAL_INITED__ = true"));
  assert.ok(skip < oneSignalInitializerSource.indexOf("OneSignal.init({"));
});

test("BigPix delivers one versioned set from current settings and the known prerendered aliases", () => {
  const origin = "https://pwa.app-bigpix.com";
  const tenant = "pwa.app-bigpix.com";
  const storage = "https://myivwdbnpbuooncehwds.supabase.co/storage/v1/object/public/app-assets";
  const expected = {
    icon192: bigPixInstallIcons.icon192,
    icon512: bigPixInstallIcons.icon512,
    favicon: bigPixInstallIcons.favicon,
    apple: { href: bigPixInstallIcons.apple, sizes: "180x180" },
  };
  assert.deepEqual(getPwaInstallIcons({
    tenantDomain: tenant,
    icon192Url: origin + "/icons/bigpix-blue-192.png",
    icon512Url: origin + "/icons/bigpix-blue-512.png",
    faviconUrl: origin + "/icons/bigpix-blue-favicon.png",
  }), expected);
  assert.deepEqual(getPwaInstallIcons({
    tenantDomain: tenant,
    icon192Url: storage + "/icon192/1783369725829-776f71a5-6163-493e-9a90-32531b303e55-android-chrome-192x192.png",
    icon512Url: "/icons/bigpix-icon-512.png",
    faviconUrl: storage + "/favicon/1783369720664-b01fb403-2b71-4bfe-8e3a-120fab3caf40-favicon-32x32.png",
  }), expected);
  assert.deepEqual(getPwaInstallIcons({
    tenantDomain: tenant, icon192Url: "", icon512Url: "", faviconUrl: "",
  }), expected);
  const custom = { icon192Url: "/custom-192.png", icon512Url: "/custom-512.png", faviconUrl: "/custom-favicon.png" };
  for (const tenantDomain of [tenant, "pwa.example.test"]) {
    assert.deepEqual(getPwaInstallIcons({ tenantDomain, ...custom }), {
      icon192: custom.icon192Url, icon512: custom.icon512Url, favicon: custom.faviconUrl,
      apple: { href: custom.icon192Url, sizes: "192x192" },
    });
  }
  for (const source of [layoutSource, installPageSource]) {
    assert.match(source, /const \{ favicon, apple \} = getPwaInstallIcons\(settings\)/);
    assert.equal((source.match(/\bapple:\s*\{/g) ?? []).length, 1);
    assert.match(source, /apple: \{ url: apple\.href, sizes: apple\.sizes \}/);
    assert.doesNotMatch(source, /rel="apple-touch-icon"/);
  }
  assert.match(manifestSource, /export const dynamic = "force-dynamic"/);
  assert.match(manifestSource, /getPwaInstallIcons\(settings\)/);
});

test("BigPix installation icons ship the approved opaque PNGs and a 180px Apple derivative", async () => {
  for (const [file, approved, size] of [
    [bigPixInstallIcons.icon192, "/icons/bigpix-blue-192.png", 192],
    [bigPixInstallIcons.icon512, "/icons/bigpix-blue-512.png", 512],
    [bigPixInstallIcons.favicon, "/icons/bigpix-blue-favicon.png", 32],
    [bigPixInstallIcons.apple, "/apple-touch-icon.png", 180],
  ]) {
    const bytes = readFileSync("public" + file);
    assert.deepEqual(bytes, readFileSync("public" + approved));
    const image = sharp(bytes);
    const { width, height, format } = await image.metadata();
    assert.deepEqual([width, height, format], [size, size, "png"]);
    assert.ok((await image.stats()).isOpaque);
  }
  const approved = readFileSync("public" + bigPixInstallIcons.icon512);
  const derived = await sharp(approved).resize(180, 180, { kernel: "lanczos3" }).removeAlpha().raw().toBuffer();
  assert.deepEqual(await sharp("public" + bigPixInstallIcons.apple).raw().toBuffer(), derived);
  const ico = readFileSync("public/favicon.ico");
  assert.equal(ico.readUInt32LE(0), 65536);
  assert.equal(ico.readUInt16LE(4), 3);
  for (const [index, size] of [16, 32, 48].entries()) {
    const offset = 6 + index * 16;
    assert.equal(ico[offset], size);
    assert.equal(ico[offset + 1], size);
    const start = ico.readUInt32LE(offset + 12);
    const length = ico.readUInt32LE(offset + 8);
    const frame = ico.subarray(start, start + length);
    assert.equal((await sharp(frame).metadata()).width, size);
  }
});
