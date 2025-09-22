import { NextFunction, Request, Response } from 'express';
import * as jwt from 'jsonwebtoken';
import { User } from '../models/user.model';

// Extend Express Request interface to include JWT properties
declare global {
  namespace Express {
    interface Request {
      jwtUser?: any;
      jwtToken?: string;
      userRoles?: string[];
    }
  }
}

export function generateJWT(user: Omit<User, 'hashedPassword'>): string {
  const secret = process.env.JWT_SECRET ?? 'dolphin glove rapid brown sandwich conspiracy';
  const data = {
    time: new Date(),
    user: user,
  };

  return jwt.sign(data, secret);
}

export function validateJWT(token: string): Omit<User, 'hashedPassword'> {
  const secret = process.env.JWT_SECRET ?? 'dolphin glove rapid brown sandwich conspiracy';

  try {
    // Verify the token
    const decoded = jwt.verify(token, secret) as jwt.JwtPayload;

    if (!decoded.sub) {
      throw new Error('Authorization is required.');
    }

    // Parse the user data from the sub field
    const userData = typeof decoded.sub === 'string' ? JSON.parse(decoded.sub) : decoded.sub;

    // Validate that required User properties exist
    if (!userData.id || !userData.firstName || !userData.lastName || !userData.email) {
      throw new Error('Authorization is required.');
    }

    // Return the user object without hashedPassword
    return {
      id: userData.id,
      username: userData.username,
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: userData.email,
      birthday: userData.birthday,
      phone: userData.phone,
      dateCreated: userData.dateCreated ? new Date(userData.dateCreated) : new Date(),
      lastUpdate: userData.lastUpdate ? new Date(userData.lastUpdate) : new Date()
    };

  } catch (error) {
    // Generic error message for all JWT validation failures
    throw new Error('Authorization is required.');
  }
}

export function authenticateJWT(req: Request, res: Response, next: NextFunction): void {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      res.status(401).json({ error: 'Authorization is required.' });
      return;
    }

    // validateJWT now returns the user object directly or throws an error
    const jwtUser = validateJWT(token);

    // Augment request with JWT data
    req.jwtUser = jwtUser;

    next();

  } catch (error) {
    res.status(401).json({ error: 'Authorization is required.' });
    return;
  }
}
