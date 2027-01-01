import { defineConfig, devices } from '@playwright/test'

// Optional: eigener Chromium-Pfad (z. B. in der Cloud-Sandbox). In der CI installiert Playwright den Browser selbst.
const executablePath = process.env.PW_CHROMIUM

/** Tests, die die lokale Supabase brauchen; sie laufen nur gegen die Fassung mit Datenbank. */
const MIT_DATENBANK =
  /(anmeldung|kunden|verkauf|offerten|integrationen|ausschreibungen|projekte|einkauf|baustelle|finanzen|marketing|automationen|ki|heute|handbuch|betrieb|ressourcen|grossprojekte|monteur|posteingang|aufgaben|ausgangskorb|zeiterfassung)\.spec/

/** Tests des Kundenportals: laufen gegen den Portal-Server, nicht gegen die App. */
const PORTAL = /portal\.spec/

/**
 * Zwei Fassungen der App:
 * - Port 4173 ohne Datenbank (Vorschau): prüft Rahmen, Navigation und Bedienung ohne Anmeldung.
 * - Port 4174 mit der lokalen Supabase: prüft Anmeldung und Rechte mit echten Testpersonen aus seed.sql.
 *   Läuft keine lokale Supabase, werden diese Tests übersprungen (siehe e2e/anmeldung.spec.ts).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Anmeldung mit Code aus Mailpit plus Prüfung der Barrierefreiheit braucht unter Last mehr als die üblichen 30 s.
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
    locale: 'de-CH',
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: [MIT_DATENBANK, PORTAL],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    { name: 'handy', testIgnore: [MIT_DATENBANK, PORTAL], use: { ...devices['Pixel 7'] } },
    {
      // Kundenportal «Mein Halora» (Ordner portal/): eigener kleiner Server mit erfundenen Daten, ohne Supabase.
      // Die Tests setzen die Bildschirmgrösse selbst und laufen nacheinander (gemeinsamer Zustand der Attrappe).
      // Ohne Bewegung: Die Barriere-Prüfung (Kontrast) misst die stehende Seite, nicht das kurze Einblenden.
      name: 'portal',
      testMatch: PORTAL,
      fullyParallel: false,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://localhost:8788',
        contextOptions: { reducedMotion: 'reduce' },
      },
    },
    {
      name: 'anmeldung',
      testMatch: /anmeldung\.spec/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      // Nach der Anmeldung, damit sich die beiden nicht gleichzeitig mit derselben Testperson anmelden.
      name: 'kunden',
      testMatch: /kunden\.spec/,
      dependencies: ['anmeldung'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'verkauf',
      testMatch: /verkauf\.spec/,
      dependencies: ['kunden'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'offerten',
      testMatch: /offerten\.spec/,
      dependencies: ['verkauf'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'integrationen',
      testMatch: /integrationen\.spec/,
      dependencies: ['offerten'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'ausschreibungen',
      testMatch: /ausschreibungen\.spec/,
      dependencies: ['integrationen'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'projekte',
      testMatch: /(^|\/)projekte\.spec/,
      dependencies: ['ausschreibungen'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'einkauf',
      testMatch: /einkauf\.spec/,
      dependencies: ['projekte'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      // Baustelle läuft am Handy: der ganze Ablauf in der Grösse eines Pixel 7, mit Funkloch.
      name: 'baustelle',
      testMatch: /baustelle\.spec/,
      dependencies: ['einkauf'],
      use: { ...devices['Pixel 7'], baseURL: 'http://localhost:4174' },
    },
    {
      // Monteur-Version am Handy: nur Zeit, Spesen und Plan.
      name: 'monteur',
      testMatch: /monteur\.spec/,
      dependencies: ['baustelle'],
      use: { ...devices['Pixel 7'], baseURL: 'http://localhost:4174' },
    },
    {
      name: 'finanzen',
      testMatch: /finanzen\.spec/,
      dependencies: ['baustelle'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'marketing',
      testMatch: /marketing\.spec/,
      dependencies: ['finanzen'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'automationen',
      testMatch: /automationen\.spec/,
      dependencies: ['marketing'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'ki',
      testMatch: /ki\.spec/,
      dependencies: ['automationen'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'heute',
      testMatch: /heute\.spec/,
      dependencies: ['ki'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'handbuch',
      testMatch: /handbuch\.spec/,
      dependencies: ['heute'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'betrieb',
      testMatch: /betrieb\.spec/,
      dependencies: ['handbuch'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'ressourcen',
      testMatch: /ressourcen\.spec/,
      dependencies: ['betrieb'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'grossprojekte',
      testMatch: /grossprojekte\.spec/,
      dependencies: ['ressourcen'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'posteingang',
      testMatch: /posteingang\.spec/,
      dependencies: ['grossprojekte'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'aufgaben',
      testMatch: /aufgaben\.spec/,
      dependencies: ['posteingang'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'ausgangskorb',
      testMatch: /ausgangskorb\.spec/,
      dependencies: ['aufgaben'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
    {
      name: 'zeiterfassung',
      testMatch: /zeiterfassung\.spec/,
      dependencies: ['ausgangskorb'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4174' },
    },
  ],
  webServer: [
    {
      // Leere Werte gehen vor .env.local: diese Fassung läuft bewusst ohne Datenbank.
      command: 'npm run build && npm run preview -- --port 4173',
      port: 4173,
      // Erst bauen (tsc + vite), das dauert auf dem CI-Rechner inzwischen über eine Minute.
      timeout: 300_000,
      reuseExistingServer: !process.env.CI,
      env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
    },
    {
      command: 'npx vite build --outDir dist-db && npx vite preview --outDir dist-db --port 4174',
      port: 4174,
      timeout: 300_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      // Portal-Server des Kundenportals mit Attrappe der Edge Function (Ports 8788 und 8799).
      command: 'node --experimental-transform-types portal/dev.mjs --attrappe',
      port: 8788,
      timeout: 60_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
})
