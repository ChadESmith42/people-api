import { NextFunction, Request, Response } from 'express';
import * as jwt from 'jsonwebtoken';
import * as jwtMiddleware from '../src/middleware/jwt';
import { User } from '../src/models/user.model';

// Mock jsonwebtoken
jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(),
  verify: jest.fn()
}));

const mockSign = (jwt.sign as any);
const mockVerify = (jwt.verify as any);

describe('JWT Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;

  const mockUser: Omit<User, 'hashedPassword'> = {
    id: '1',
    username: 'testuser',
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.com',
    birthday: '1990-01-01T00:00:00.000Z',
    phone: '5551234567',
    dateCreated: '2023-01-01T00:00:00.000Z',
    lastUpdate: '2023-01-01T00:00:00.000Z'
  };

  beforeEach(() => {
    mockRequest = {};
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    nextFunction = jest.fn();
    jest.clearAllMocks();
    mockSign.mockClear();
    mockVerify.mockClear();

    // Set a default JWT_SECRET for tests
    process.env.JWT_SECRET = 'test-secret-key';
  });

  afterEach(() => {
    delete process.env.JWT_SECRET;
  });

  describe('generateJWT', () => {
    it('generates a JWT token with user data', () => {
      const expectedToken = 'mocked.jwt.token';
      mockSign.mockReturnValue(expectedToken);

      const result = jwtMiddleware.generateJWT(mockUser);

      expect(result).toBe(expectedToken);
      expect(mockSign).toHaveBeenCalledWith(
        {
          time: expect.any(Date),
          user: mockUser
        },
        'test-secret-key'
      );
    });

    it('uses default secret when JWT_SECRET is not set', () => {
      delete process.env.JWT_SECRET;
      const expectedToken = 'mocked.jwt.token';
      mockSign.mockReturnValue(expectedToken);

      const result = jwtMiddleware.generateJWT(mockUser);

      expect(result).toBe(expectedToken);
      expect(mockSign).toHaveBeenCalledWith(
        expect.any(Object),
        'dolphin glove rapid brown sandwich conspiracy'
      );
    });

    it('includes current timestamp in token data', () => {
      const beforeTime = new Date();
      jwtMiddleware.generateJWT(mockUser);
      const afterTime = new Date();

      const callArgs = mockSign.mock.calls[0][0] as any;
      const tokenTime = callArgs.time;

      expect(tokenTime).toBeInstanceOf(Date);
      expect(tokenTime.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
      expect(tokenTime.getTime()).toBeLessThanOrEqual(afterTime.getTime());
    });
  });

  describe('validateJWT', () => {
    const validToken = 'valid.jwt.token';

    it('validates and returns user data from valid token', () => {
      const mockDecodedToken = {
        sub: JSON.stringify(mockUser)
      };

      mockVerify.mockReturnValue(mockDecodedToken);

      const result = jwtMiddleware.validateJWT(validToken);

      expect(result).toEqual({
        id: mockUser.id,
        username: mockUser.username,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        email: mockUser.email,
        birthday: mockUser.birthday,
        phone: mockUser.phone,
        dateCreated: expect.any(Date),
        lastUpdate: expect.any(Date)
      });
      expect(mockVerify).toHaveBeenCalledWith(validToken, 'test-secret-key');
    });

    it('handles user data as object instead of string', () => {
      const mockDecodedToken = {
        sub: mockUser
      };

      mockVerify.mockReturnValue(mockDecodedToken);

      const result = jwtMiddleware.validateJWT(validToken);

      expect(result).toEqual(expect.objectContaining({
        id: mockUser.id,
        username: mockUser.username,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        email: mockUser.email
      }));
    });

    it('converts date strings to Date objects', () => {
      const userWithStringDates = {
        ...mockUser,
        dateCreated: '2023-01-01T00:00:00.000Z',
        lastUpdate: '2023-01-02T00:00:00.000Z'
      };

      const mockDecodedToken = {
        sub: userWithStringDates
      };

      mockVerify.mockReturnValue(mockDecodedToken);

      const result = jwtMiddleware.validateJWT(validToken);

      expect(result.dateCreated).toBeInstanceOf(Date);
      expect(result.lastUpdate).toBeInstanceOf(Date);
      expect(result.dateCreated).toEqual(new Date('2023-01-01T00:00:00.000Z'));
      expect(result.lastUpdate).toEqual(new Date('2023-01-02T00:00:00.000Z'));
    });

    it('throws error when token has no sub field', () => {
      const mockDecodedToken = {};

      mockVerify.mockReturnValue(mockDecodedToken);

      expect(() => jwtMiddleware.validateJWT(validToken)).toThrow('Authorization is required.');
    });

    it('throws error when user data is missing required fields', () => {
      const incompleteUser = {
        id: '1',
        // missing firstName, lastName, email
      };

      const mockDecodedToken = {
        sub: incompleteUser
      };

      mockVerify.mockReturnValue(mockDecodedToken);

      expect(() => jwtMiddleware.validateJWT(validToken)).toThrow('Authorization is required.');
    });

    it('throws error when JWT verification fails', () => {
      mockVerify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      expect(() => jwtMiddleware.validateJWT('invalid.token')).toThrow('Authorization is required.');
    });

    it('uses default secret when JWT_SECRET is not set', () => {
      delete process.env.JWT_SECRET;
      const mockDecodedToken = {
        sub: mockUser
      };

      mockVerify.mockReturnValue(mockDecodedToken);

      jwtMiddleware.validateJWT(validToken);

      expect(mockVerify).toHaveBeenCalledWith(validToken, 'dolphin glove rapid brown sandwich conspiracy');
    });
  });

  describe('authenticateJWT', () => {
    it('authenticates valid JWT and calls next', () => {
      mockRequest.headers = {
        authorization: 'Bearer valid.jwt.token'
      };

      const mockDecodedToken = {
        sub: mockUser
      };

      mockVerify.mockReturnValue(mockDecodedToken);

      jwtMiddleware.authenticateJWT(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(mockRequest.jwtUser).toEqual(expect.objectContaining({
        id: mockUser.id,
        username: mockUser.username,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        email: mockUser.email
      }));
      expect(nextFunction).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('returns 401 when no authorization header is present', () => {
      mockRequest.headers = {};

      jwtMiddleware.authenticateJWT(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Authorization is required.' });
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('returns 401 when authorization header is malformed', () => {
      mockRequest.headers = {
        authorization: 'InvalidFormat'
      };

      jwtMiddleware.authenticateJWT(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Authorization is required.' });
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('returns 401 when JWT validation fails', () => {
      mockRequest.headers = {
        authorization: 'Bearer invalid.jwt.token'
      };

      mockVerify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      jwtMiddleware.authenticateJWT(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Authorization is required.' });
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('returns 401 when Bearer token has extra spaces', () => {
      mockRequest.headers = {
        authorization: 'Bearer  valid.jwt.token' // Extra space between Bearer and token
      };

      jwtMiddleware.authenticateJWT(mockRequest as Request, mockResponse as Response, nextFunction);

      // With extra space, split(' ')[1] will be empty string, causing 401
      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Authorization is required.' });
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('extracts token correctly from Bearer authorization header', () => {
      const testToken = 'test.jwt.token.value';
      mockRequest.headers = {
        authorization: `Bearer ${testToken}`
      };

      const mockDecodedToken = {
        sub: mockUser
      };

      mockVerify.mockReturnValue(mockDecodedToken);

      jwtMiddleware.authenticateJWT(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(mockVerify).toHaveBeenCalledWith(testToken, 'test-secret-key');
    });

    it('returns 401 when token is empty string', () => {
      mockRequest.headers = {
        authorization: 'Bearer '
      };

      jwtMiddleware.authenticateJWT(mockRequest as Request, mockResponse as Response, nextFunction);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({ error: 'Authorization is required.' });
      expect(nextFunction).not.toHaveBeenCalled();
    });
  });
});
