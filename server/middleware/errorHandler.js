const config = require('../config/config');

function isApiRequest(req) {
  return req.originalUrl.startsWith('/api') || req.xhr;
}

function notFoundHandler(req, res) {
  if (isApiRequest(req)) {
    return res.status(404).json({ success: false, message: 'Route not found' });
  }
  return res.status(404).render('errors/404', {
    title: 'Page Not Found',
    requestedPath: req.originalUrl
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.status || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'SequelizeUniqueConstraintError') {
    status = 409;
    message = err.errors?.[0]?.message || 'A duplicate record already exists.';
  } else if (err.name === 'SequelizeValidationError') {
    status = 400;
    message = err.errors?.map((e) => e.message).join(', ') || 'Validation failed.';
  } else if (err.name === 'MulterError') {
    status = 400;
  }

  console.error('[Error]', err.stack || err.message);

  if (isApiRequest(req)) {
    return res.status(status).json({
      success: false,
      message,
      ...(config.env === 'development' && { stack: err.stack })
    });
  }

  return res.status(status).render('errors/500', {
    title: status >= 500 ? 'Server Error' : 'Request Error',
    status,
    message,
    stack: config.env === 'development' ? err.stack : null
  });
}

module.exports = { notFoundHandler, errorHandler };
