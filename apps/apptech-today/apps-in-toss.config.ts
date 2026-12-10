import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: 'apptech-today',
  brand: {
    displayName: '앱테크 투데이', // 콘솔에 등록한 앱 이름과 맞춰주세요.
    primaryColor: '#257de0',
  },
  permissions: [],
  webBundleDir: 'dist',
});
