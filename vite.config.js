const path = require('node:path');
const { defineConfig } = require('vite');

const projectRoot = __dirname;

module.exports = defineConfig({
  root: path.resolve(projectRoot, 'public'),
  publicDir: false,
  plugins: [{
    name: 'admin-route',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url === '/admin' || request.url === '/admin/') {
          request.url = '/admin.html';
        }
        next();
      });
    }
  }],
  server: {
    fs: {
      allow: [projectRoot]
    }
  },
  build: {
    outDir: path.resolve(projectRoot, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(projectRoot, 'public/index.html'),
        admin: path.resolve(projectRoot, 'public/admin.html')
      }
    }
  }
});
