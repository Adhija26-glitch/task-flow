const mongoose = require('mongoose');

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = 'Server error';

  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
  } else if (err && err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate entry';
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 404;
    message = 'Resource not found';
  } else if (err && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')) {
    statusCode = 401;
    message = 'Invalid token';
  }

  return res.status(statusCode).json({ message });
}

module.exports = errorHandler;
