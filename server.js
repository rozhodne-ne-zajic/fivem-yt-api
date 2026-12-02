const http = require('http');
const { execFile } = require('child_process');
const fs = require('fs');

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY || 'moje-tajne-heslo-123';

const streamCache = new Map();
const CACHE_TTL = 2 * 60 * 60 * 1000;

let activeJobs = 0;
const MAX_CONCURRENT_JOBS = 3;
const jobQueue = [];

function processNextJob() {
    if (activeJobs >= MAX_CONCURRENT_JOBS || jobQueue.length === 0) return;

    const { ytUrl, res } = jobQueue.shift();
    activeJobs++;

    const baseArgs = [
        '--js-runtimes', 'node',
        '--extractor-args', 'youtube:player_client=mweb;youtubepot-bgutilhttp:base_url=http://127.0.0.1:4416',
        '--no-playlist',
        '--no-warnings'
    ];

    // Přidáme vaše cookies z /etc/secrets/cookies.txt (přes zapisovatelnou kopii v /tmp)
    if (fs.existsSync('/etc/secrets/cookies.txt')) {
        fs.copyFileSync('/etc/secrets/cookies.txt', '/tmp/cookies.txt');
        baseArgs.push('--cookies', '/tmp/cookies.txt');
    }

    const args = [...baseArgs, '-f', 'bestaudio/best', '-g', ytUrl];

    execFile('yt-dlp', args, { timeout: 20000 }, (err, stdout, stderr) => {
        activeJobs--;
        processNextJob();

        if (err) {
            console.error(`[Chyba yt-dlp] ${ytUrl}:`, stderr || err.message);
            // Diagnostika přesně se stejnými parametry (POT server + mweb)
            execFile('yt-dlp', [...baseArgs, '-F', ytUrl], (e2, out2, err2) => {
                if (out2) console.log(`[Dostupne formaty s POT]\n${out2}`);
                if (err2) console.log(`[Chyba formatu s POT]\n${err2}`);
            });
            if (!res.headersSent) {
                res.writeHead(500);
                res.end('Error');
            }
            return;
        }

        const streamUrl = stdout.split(/\r?\n/).find(l => l.startsWith('http'));
        if (streamUrl) {
            const cleanStream = streamUrl.trim();
            streamCache.set(ytUrl, { url: cleanStream, expires: Date.now() + CACHE_TTL });

            if (!res.headersSent) {
                res.writeHead(200, { 'Content-Type': 'text/plain' });
                res.end(cleanStream);
            }
        } else {
            if (!res.headersSent) {
                res.writeHead(404);
                res.end('Not found');
            }
        }
    });
}

setInterval(() => {
    const now = Date.now();
    for (const [key, val] of streamCache.entries()) {
        if (now > val.expires) streamCache.delete(key);
    }
}, 30 * 60 * 1000);

http.createServer((req, res) => {
    const urlObj = new URL(req.url, `http://localhost:${PORT}`);
    
    if (urlObj.pathname === '/health') {
        res.writeHead(200);
        return res.end('OK');
    }

    const key = urlObj.searchParams.get('key');
    if (key !== API_KEY) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    const ytUrl = urlObj.searchParams.get('url');
    if (!ytUrl) {
        res.writeHead(400);
        return res.end('Missing url');
    }

    const cached = streamCache.get(ytUrl);
    if (cached && Date.now() < cached.expires) {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        return res.end(cached.url);
    }

    if (jobQueue.length > 30) {
        res.writeHead(503);
        return res.end('Server busy');
    }

    jobQueue.push({ ytUrl, res });
    processNextJob();

}).listen(PORT, '0.0.0.0', () => {
    console.log(`Soukrome YouTube Audio API bezi na portu ${PORT}`);
});
