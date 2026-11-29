function requestLogger(req, res, next) {
  if (process.env.NODE_ENV === 'test') return next();

  const start = Date.now();
  res.on('finish', () => {
    console.log(`[http] ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
}

module.exports = { requestLogger };
