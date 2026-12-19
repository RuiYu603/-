import { Readable } from 'node:stream';

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).send('Method not allowed');
  }

  try {
    const rawUrl = request.query.url;
    if (typeof rawUrl !== 'string') {
      return response.status(400).send('Missing share data URL');
    }

    const blobUrl = new URL(rawUrl);
    if (
      blobUrl.protocol !== 'https:' ||
      !blobUrl.hostname.endsWith('.public.blob.vercel-storage.com') ||
      !blobUrl.pathname.startsWith('/shares/') ||
      !blobUrl.pathname.endsWith('.txt')
    ) {
      return response.status(400).send('Invalid share data URL');
    }

    const upstream = await fetch(blobUrl, { redirect: 'error' });
    if (!upstream.ok || !upstream.body) {
      return response.status(404).send('Share page not found');
    }

    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.setHeader('Content-Disposition', 'inline');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
    response.status(200);

    return Readable.fromWeb(upstream.body).pipe(response);
  } catch (error) {
    return response.status(400).send('Unable to open this share page');
  }
}
