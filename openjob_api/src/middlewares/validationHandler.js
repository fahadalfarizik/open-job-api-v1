import InvariantError from '../exceptions/InvariantError.js';

const validationHandler = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    allowUnknown: false,
    stripUnknown: true,
  });

  if (error) {
    return next(new InvariantError(error.details[0].message));
  }

  req.body = value;
  return next();
};

export default validationHandler;