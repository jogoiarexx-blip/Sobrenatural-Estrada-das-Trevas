import { defineConfig } from '@playwright/test'

const browser = process.env.QA_BROWSER
const firefox = browser === 'firefox'
const channel = browser === 'chrome' || browser === 'msedge' ? browser : undefined

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173/sobrenatural/',
    viewport: { width: 1280, height: 720 },
    browserName: firefox ? 'firefox' : 'chromium',
    channel,
    launchOptions: firefox ? {
      firefoxUserPrefs: { 'webgl.force-enabled': true },
    } : {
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
