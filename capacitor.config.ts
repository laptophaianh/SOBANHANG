import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'vn.vietsale.tax',
  appName: 'VIETSALE TAX',
  webDir: 'app/www',
  bundledWebRuntime: false,
  android: { allowMixedContent: false }
};
export default config;
