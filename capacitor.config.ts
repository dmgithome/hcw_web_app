import type { CapacitorConfig } from '@capacitor/cli';

// Allow dynamic dev server URL via env to avoid hardcoding in repo.
// When CAP_SERVER_URL is provided (e.g. http://localhost:3200),
// Capacitor will load resources from that server (good for live dev).
// In production builds leave it undefined so app uses bundled web assets.
const devUrl = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: 'com.hv.cabinet',
  appName: 'HV Cabinet',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'http',
    ...(devUrl ? { url: devUrl } : {})
  }
};

export default config;
