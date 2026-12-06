// Lance Chromium : celui de Playwright s'il est installé, sinon le Chrome du système (CHROME=…).
import { chromium } from 'playwright';
export const lancer = () =>
  chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
