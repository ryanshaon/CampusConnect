import jwt from 'jsonwebtoken';

/**
 * @description Authentication middleware to verify JWT token and attach user ID to the request.
 * @param {import('express').Request} req 
 * @param {import('express').Response} res 
 * @param {import('express').NextFunction} next 
 */
const auth = (req, res, next) => {
  // Extract token from the Authorization header (format: Bearer <token>)
  const authHeader = req.header('Authorization');
  const token = authHeader?.startsWith('Bearer ') 
    ? authHeader.replace('Bearer ', '') 
    : null;

  if (!token) {
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }

  try {
    // Verify the token using the secret key
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Attach the user ID from the token payload to the request object
    req.userId = decoded.userId;
    next();
  } catch (err) {
    // Log the error for server-side debugging
    console.error("JWT Verification failed:", err.message);
    // Token is invalid (e.g., expired or tampered with)
    res.status(401).json({ msg: 'Token is not valid or expired' });
  }
};

export default auth;
