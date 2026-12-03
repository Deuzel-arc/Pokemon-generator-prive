import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { timingSafeEqual } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

function sameSecret(candidate, expected) {
  const left = Buffer.from(candidate, 'utf8');
  const right = Buffer.from(expected, 'utf8');
  return left.length === right.length && timingSafeEqual(left, right);
}

function authorized(request, username, password) {
  const header = request.headers.authorization ?? '';
  if (!header.startsWith('Basic ')) return false;
  const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  const separator = decoded.indexOf(':');
  if (separator < 0) return false;
  return sameSecret(decoded.slice(0, separator), username)
    && sameSecret(decoded.slice(separator + 1), password);
}

export function createPrivateServer({
  htmlPath = fileURLToPath(new URL('./generateur-autonome.html', import.meta.url)),
  username = process.env.ACCESS_USERNAME,
  password = process.env.ACCESS_PASSWORD,
} = {}) {
  if (!username || !password || password.length < 20) {
    throw new Error('ACCESS_USERNAME and an ACCESS_PASSWORD of at least 20 characters are required.');
  }

  return createServer(async (request, response) => {
    const requestUrl = new URL(request.url ?? '/', 'http://localhost');
    const path = requestUrl.pathname;
    if (path === '/healthz' && ['GET', 'HEAD'].includes(request.method ?? '')) {
      response.writeHead(200, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      response.end(request.method === 'HEAD' ? undefined : 'ok');
      return;
    }

    if (!authorized(request, username, password)) {
      response.writeHead(401, {
        'WWW-Authenticate': 'Basic realm="Generateur Pokemon", charset="UTF-8"',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      response.end('Authentification requise.');
      return;
    }

    if (!['GET', 'HEAD'].includes(request.method ?? '') || !['/', '/generateur-autonome.html'].includes(path)) {
      response.writeHead(404, {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      response.end('Not found.');
      return;
    }

    try {
      const html = await readFile(htmlPath);
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': html.byteLength,
        'Cache-Control': 'no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
      });
      response.end(request.method === 'HEAD' ? undefined : html);
    } catch {
      response.writeHead(500, {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      response.end('Le generateur est temporairement indisponible.');
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createPrivateServer();
  const port = Number(process.env.PORT) || 10000;
  server.listen(port, '0.0.0.0', () => {
    console.log('Protected Pokémon generator is listening on port ' + port + '.');
  });
}
