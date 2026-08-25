const AppError = require('../utils/AppError');

module.exports = (error, req, res, next) => {
  let err = error;



  if (!(err instanceof AppError)) {
    
    if (err.name === 'CastError') {
      err = new AppError(`Invalid value for "${err.path}"`, 400);
    }

    
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue || {})[0] || 'value';
      err = new AppError(`That ${field} is already in use`, 409);
    }

    
    if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map((e) => ({
        field: e.path,
        message: e.message,
      }));
      err = new AppError('Validation failed', 400);
      err.errors = errors;
    }

    
    if (err.name === 'JsonWebTokenError') {
      err = new AppError('Invalid token', 401);
    }
    if (err.name === 'TokenExpiredError') {
      err = new AppError('Token expired', 401);
    }
  }

  const statusCode = err.statusCode || 500;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    
    console.error('Unexpected error:', err);
  }

  const body = {
    success: false,
    
    message: isServerError ? 'Something went wrong on the server' : err.message,
  };

  
  if (err.errors && Array.isArray(err.errors)) {
    body.errors = err.errors;
  }

  res.status(statusCode).json(body);
};
