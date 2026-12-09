import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173/sobrenatural/',
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      args: process.env.CP00_HARDWARE === '1'
        ? []
        : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
      executablePath: process.env.CP00_CHROMIUM_PATH,
    },
  },
  webServer: {
    command: 'npm run preview -- --base /sobrenatural/ --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/sobrenatural/',
    reuseExistingServer: false,
  },
})
