const express = require('express');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const app = express();
const PORT = process.env.PORT || 5000;
const PHP_PORT = process.env.PHP_PORT || 8000;
const backendPath = path.join(__dirname, 'backend');
const frontendBuildPath = path.join(__dirname, 'chain-iq-frontend', 'build');

const php = spawn('php', ['-S', `127.0.0.1:${PHP_PORT}`, '-t', backendPath, path.join(backendPath, 'api.php')], {
  stdio: 'inherit',
});

php.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`PHP backend exited with code ${code}`);
  }
});

process.on('SIGTERM', () => {
  php.kill('SIGTERM');
  process.exit(0);
});

process.on('SIGINT', () => {
  php.kill('SIGINT');
  process.exit(0);
});

app.use('/api.php', (req, res) => {
  const proxyReq = http.request(
    {
      hostname: '127.0.0.1',
      port: PHP_PORT,
      path: req.originalUrl,
      method: req.method,
      headers: {
        ...req.headers,
        host: `127.0.0.1:${PHP_PORT}`,
      },
    },
    (proxyRes) => {
      res.status(proxyRes.statusCode || 500);
      Object.entries(proxyRes.headers).forEach(([key, value]) => {
        if (value !== undefined) {
          res.setHeader(key, value);
        }
      });
      proxyRes.pipe(res);
    }
  );

  proxyReq.on('error', (error) => {
    console.error('PHP proxy error:', error.message);
    res.status(502).json({ error: 'Backend service unavailable' });
  });

  req.pipe(proxyReq);
});

app.use(express.static(frontendBuildPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(frontendBuildPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Unified server running at http://localhost:${PORT}`);
  console.log(`PHP backend proxy running at /api.php on port ${PHP_PORT}`);
});
