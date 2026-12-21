import {defineConfig,devices} from '@playwright/test';
const executable=process.env.PLAYBOOK_CHROMIUM;
export default defineConfig({testDir:'./e2e',testMatch:'**/*.e2e.ts',timeout:45000,
 webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',url:'http://127.0.0.1:4173/playbookbaloncesto/',reuseExistingServer:!process.env.CI},
 use:{baseURL:'http://127.0.0.1:4173',trace:'retain-on-failure',launchOptions:executable?{executablePath:executable,args:['--no-sandbox','--disable-dev-shm-usage']}:undefined},
 projects:[{name:'desktop',use:{...devices['Desktop Chrome']}},{name:'mobile',use:executable?{...devices['Pixel 7']}:{...devices['iPhone 13']}}]});
