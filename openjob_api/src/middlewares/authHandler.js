import TokenManager from '../tokenize/TokenManager.js';
import AuthenticationError from '../exceptions/AuthenticationError.js';

const authHandler = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AuthenticationError('Missing or invalid authentication token'));
  }
  const token = authHeader.split(' ')[1];
  try {
    const user = TokenManager.verifyAccessToken(token);
    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

export default authHandler;