'use strict';

const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT = __dirname;

const PUBLIC_FILES = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/site.css', 'site.css'],
  ['/site.js', 'site.js'],
  ['/portrait.js', 'portrait.js'],
]);

app.use('/assets', express.static(path.join(ROOT, 'assets')));

app.get('*', (req, res, next) => {
  const file = PUBLIC_FILES.get(req.path);
  if (file) {
    return res.sendFile(path.join(ROOT, file));
  }
  return next();
});

app.use((req, res) => {
  res.status(404).send('Not found');
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
