import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5200'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 3,
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure', actionTimeout: 5_000 },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 5200 --strictPort',
    url: baseURL,
  },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
})
