import { execSync } from 'node:child_process'
import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

/** The commit this build comes from, shown in the footer (empty outside a git checkout). */
function commit(): string {
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return process.env.GITHUB_SHA ?? ''
  }
}

export default defineConfig(({ mode }) => {
  // Env files next to this config, not in process.cwd(): `vite <dir>` can be started from another folder.
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '')
  // In production vex-gallery answers these on the site's own address. It answers /p/ and /cats/ there too, with this
  // site's index.html and the page's preview tags; in dev those are plain pages of the app.
  const gallery = env.VITE_DEV_GALLERY_TARGET || 'http://127.0.0.1:8091'
  return {
    define: { __COMMIT__: JSON.stringify(commit()) },
    plugins: [vue()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: { port: 5178, proxy: { '/api': gallery, '/photos': gallery } },
    test: { include: ['tests/**/*.test.ts'] },
  }
})
