// Logs every request: time, method, URL, status code and how long it took
function logger(req, res, next) {
    const start = Date.now();

    // 'finish' fires after the response is sent, so the status code is already known
    res.on('finish', () => {
        const ms = Date.now() - start;
        console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} - ${ms}ms`);
    });

    next();
}

module.exports = logger;
