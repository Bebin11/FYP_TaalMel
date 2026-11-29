function requestLogger(req, res, next) {
  if (process.env.NODE_ENV === 'test') return next();

  const start = Date.now();
  res.on('finish', () => {
    const safePath = req.path || '/';
    console.log(`[http] ${req.method} ${safePath} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
}

module.exports = { requestLogger };
