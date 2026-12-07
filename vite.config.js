import { defineConfig } from 'vite';

function getBasePath() {
  if (process.env.VITE_BASE_PATH) {
    return process.env.VITE_BASE_PATH;
  }

  const repository = process.env.GITHUB_REPOSITORY;

  if (!repository) {
    return './';
  }

  const repositoryName = repository.split('/')[1];

  return repositoryName ? `/${repositoryName}/` : './';
}

export default defineConfig({
  base: getBasePath(),

  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1600
  },

  server: {
    host: true
  }
});
