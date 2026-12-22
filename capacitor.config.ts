import type { CapacitorConfig } from "@capacitor/cli";

// The native apps are a thin shell around the live web app (server-rendered
// Next.js can't be bundled statically). CAP_SERVER_URL points at production;
// for local dev on a phone use your machine's LAN url, e.g. http://192.168.1.20:3000.
const url = process.env.CAP_SERVER_URL ?? "https://thefundador.com";

const config: CapacitorConfig = {
  appId: "com.thefundador.app",
  appName: "fundador",
  webDir: "native-shell", // offline page only (server.errorPath)
  // lets the server tell the native shell apart (billing + push UI)
  appendUserAgent: "FundadorApp/1",
  server: {
    url,
    errorPath: "index.html", // no connection: branded page with a retry button
    cleartext: url.startsWith("http://"),
    allowNavigation: ["thefundador.com", "www.thefundador.com", "*.supabase.co"],
  },
  ios: { contentInset: "never" },
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 800, backgroundColor: "#ffffff", showSpinner: false },
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
  },
};

export default config;
