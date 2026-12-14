const TEN_MINUTES = 10 * 60 * 1000;

// Calls our own public /health URL so Render sees traffic and does not spin the service down.
// Render sets RENDER_EXTERNAL_URL automatically
export function startKeepAlive(baseUrl = process.env.RENDER_EXTERNAL_URL, intervalMs = TEN_MINUTES) {
    if (!baseUrl) return null;

    const ping = async () => {
        try {
            const res = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(30_000) });
            if (!res.ok) console.error(`Keep-alive failed: ${res.status}`);
        } catch (err) {
            console.error('Keep-alive failed:', err.message);
        }
    };

    console.log(`Keep-alive started for ${baseUrl}/health`);
    return setInterval(ping, intervalMs).unref();
}