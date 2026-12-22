import { requireMethod, setApiSecurityHeaders } from './_security.js';

const packageId = 'com.lockdownstudios.pawzulle';
const listing = 'https://play.google.com/store/apps/details?id=' + packageId + '&hl=en&gl=ZA';

function hasPublicOffer(html) {
    const blocks = html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
    for (const [, body] of blocks) {
        try {
            const app = JSON.parse(body);
            if (app?.['@type'] !== 'SoftwareApplication' ||
                app.name !== 'PawZulle' ||
                app.offers?.availability !== 'https://schema.org/InStock') continue;
            const url = new URL(app.url);
            if (url.origin === 'https://play.google.com' &&
                /^\/store\/apps\/details(?:\/|$)/.test(url.pathname) &&
                url.searchParams.get('id') === packageId) return true;
        } catch {
            // Skip unrelated or malformed metadata.
        }
    }
    return false;
}

export default async function handler(req, res) {
    setApiSecurityHeaders(res);
    if (!requireMethod(req, res, 'GET')) return;
    if (req.url.includes('?')) return res.status(400).json({ available: false });

    // This is one fixed public listing. Never pass visitor headers or query parameters to Play.
    let available = false;
    try {
        const response = await fetch(listing, {
            headers: { Accept: 'text/html' },
            credentials: 'omit',
            redirect: 'error',
            signal: AbortSignal.timeout(4000)
        });
        if (response.status === 200 && /^text\/html\b/i.test(response.headers.get('content-type') || '')) {
            available = hasPublicOffer(await response.text());
        }
    } catch {
        // Keep the launch notice when Play is unreachable.
    }

    res.removeHeader('Vary');
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=1200');
    return res.status(200).json({ available });
}
