const { validationResult } = require('express-validator');

function isApiRequest(req) {
  return req.originalUrl.startsWith('/api') || req.xhr;
}

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const errorList = errors.array();
  const message = errorList.map((e) => e.msg).join(', ');

  if (isApiRequest(req)) {
    return res.status(400).json({
      success: false,
      message: message || 'Validation failed',
      errors: errorList
    });
  }

  req.flash('error', message || 'Please check the submitted form fields.');
  return res.redirect('back');
}

module.exports = { handleValidationErrors, isApiRequest };
