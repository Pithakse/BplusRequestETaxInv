// RFC7807 Problem Details helper
// Standardized error response for REST API

function buildProblem({ req, status, title, detail, type, errors }) {
  const problem = {
    type: type || 'https://example.com/errors/internal-server-error',
    title: title || 'Unexpected error',
    status,
    detail: detail || 'An unexpected error occurred',
    instance: req?.originalUrl || req?.url || ''
  };

  if (errors && Object.keys(errors).length > 0) {
    problem.errors = errors;
  }

  return problem;
}

function sendProblem(res, params) {
  const problem = buildProblem(params);
  return res.status(problem.status).json(problem);
}

module.exports = {
  buildProblem,
  sendProblem,
};

