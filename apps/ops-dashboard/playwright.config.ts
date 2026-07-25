import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const appDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  testDir: './src/tests/reference',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4317',
    trace: 'on-first-retry'
  },
  webServer: {
    command: 'pnpm exec vite --host 127.0.0.1 --port 4317 --strictPort',
    cwd: appDir,
    reuseExistingServer: false,
    timeout: 120_000,
    url: 'http://127.0.0.1:4317'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ]
});
