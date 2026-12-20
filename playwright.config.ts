import { defineConfig } from '@playwright/test';

const SERVER_PORT: number = 4322;
// 테스트용 글(fixture)이 dist/에 섞이지 않도록 별도 폴더에 빌드한다.
const TEST_OUT_DIR: string = 'dist-test';
const SERVER_COMMAND: string = `npm run build -- --outDir ${TEST_OUT_DIR} && npm run preview -- --outDir ${TEST_OUT_DIR} --port ${SERVER_PORT}`;
const BASE_URL: string = `http://localhost:${SERVER_PORT}`;
const SERVER_TIMEOUT_MS: number = 120 * 1000;
const VIEWPORT_WIDTH: number = 1280;
const VIEWPORT_HEIGHT: number = 800;

export default defineConfig({
  webServer: {
    command: SERVER_COMMAND,
    url: BASE_URL,
    timeout: SERVER_TIMEOUT_MS,
    env: { USE_FIXTURE_POSTS: 'true', POSTS_PER_PAGE: '2' },
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: BASE_URL,
    viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
  },
});
