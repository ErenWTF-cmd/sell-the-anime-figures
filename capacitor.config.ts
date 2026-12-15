import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.selltheanimefigures.game',
  appName: 'Sell the Anime Figures',
  webDir: 'dist',
  android: { allowMixedContent: true }
};
export default config;
