/**
 * Validates req.body, req.query, and req.params against Zod schemas.
 */
export function validate(schemas) {
  return (req, res, next) => {
    const details = {};

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        details.body = result.error.flatten().fieldErrors;
      } else {
        req.body = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        details.query = result.error.flatten().fieldErrors;
      } else {
        req.query = result.data;
      }
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        details.params = result.error.flatten().fieldErrors;
      } else {
        req.params = result.data;
      }
    }

    if (Object.keys(details).length > 0) {
      return res.status(400).json({
        error: 'Validation failed. Please check the submitted fields.',
        details,
      });
    }

    return next();
  };
}
