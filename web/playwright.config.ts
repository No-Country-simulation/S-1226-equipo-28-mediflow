import { defineConfig, devices } from "@playwright/test";

const PUERTO = 4329;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
    // Permite usar un Chromium ya instalado en vez de descargar otro.
    launchOptions: { executablePath: process.env.CHROMIUM || undefined },
  },
  // Sirve web/dist: hay que correr antes «npm run build».
  webServer: {
    command: `npx astro preview --port ${PUERTO} --ignore-lock`,
    url: `http://localhost:${PUERTO}`,
    env: { ASTRO_TELEMETRY_DISABLED: "1" },
  },
});
