export function errorHandler(error, _req, res, _next) {
  console.error(error);

  const status =
    error.code === 11000
      ? 409
      : error.name === 'CastError'
        ? 400
        : error.statusCode ?? error.status ?? 500;

  const message =
    status >= 500 ? 'Internal server error.' : error.message || 'Request failed.';

  res.status(status).json({ error: message });
}
