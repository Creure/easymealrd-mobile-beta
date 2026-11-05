import type { CapacitorConfig } from '@capacitor/cli'
const config: CapacitorConfig = { appId: 'com.easymealrd.app', appName: 'Easy Meal', webDir: 'dist', bundledWebRuntime: false, ios: { contentInset: 'automatic', appendUserAgent: 'EasyMealRD/0.1 (+https://emhub.app)' }, android: { allowMixedContent: false, appendUserAgent: 'EasyMealRD/0.1 (+https://emhub.app)' } }
export default config
