import express from 'express';
import request from 'supertest';
import * as userController from '../src/controllers/user.controller';
import * as jwt from '../src/middleware/jwt';
import userRouter from '../src/routes/user.route';

// Mock the dependencies
jest.mock('../src/controllers/user.controller');
jest.mock('../src/middleware/jwt');

const mockedUserController = userController as jest.Mocked<typeof userController>;
const mockedJwt = jwt as jest.Mocked<typeof jwt>;

describe('User Routes', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/users', userRouter);

    // Reset mocks
    jest.clearAllMocks();
  });

  describe('GET /', () => {
    it('returns all users successfully', async () => {
      const mockUsers = [
        {
          id: '1',
          username: 'testuser1',
          firstName: 'Test',
          lastName: 'User1',
          email: 'test1@example.com',
          birthday: '1990-01-01T00:00:00.000Z',
          phone: '5551234567',
          dateCreated: '2023-01-01T00:00:00.000Z',
          lastUpdate: '2023-01-01T00:00:00.000Z'
        },
        {
          id: '2',
          username: 'testuser2',
          firstName: 'Test',
          lastName: 'User2',
          email: 'test2@example.com',
          birthday: '1995-05-15T00:00:00.000Z',
          phone: '5559876543',
          dateCreated: '2023-01-02T00:00:00.000Z',
          lastUpdate: '2023-01-02T00:00:00.000Z'
        }
      ];

      mockedUserController.getUsers.mockResolvedValue(mockUsers);

      const response = await request(app).get('/users');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockUsers);
      expect(mockedUserController.getUsers).toHaveBeenCalledTimes(1);
    });

    it('returns 500 when getUsers returns null', async () => {
      mockedUserController.getUsers.mockResolvedValue(null as any);

      const response = await request(app).get('/users');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ message: 'Users not found.' });
    });
  });

  describe('GET /:id', () => {
    it('returns a specific user successfully', async () => {
      const mockUser = {
        id: '1',
        username: 'testuser',
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        birthday: '1990-01-01T06:00:00.000Z',
        phone: '5551234567',
        dateCreated: '2023-01-01T00:00:00.000Z',
        lastUpdate: '2023-01-01T00:00:00.000Z'
      };

      mockedUserController.getUser.mockResolvedValue(mockUser);

      const response = await request(app).get('/users/1');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockUser);
      expect(mockedUserController.getUser).toHaveBeenCalledWith('1');
    });

    it('returns 404 when user not found', async () => {
      mockedUserController.getUser.mockResolvedValue(null as any);

      const response = await request(app).get('/users/999');

      expect(response.status).toBe(404);
      expect(mockedUserController.getUser).toHaveBeenCalledWith('999');
    });
  });

  describe('POST /register', () => {
    it('registers a new user successfully', async () => {
      const newUser = {
        username: 'newuser',
        hashedPassword: 'password123',
        firstName: 'New',
        lastName: 'User',
        email: 'new@example.com',
        birthday: '1992-03-10T00:00:00.000Z',
        phone: '5551112222'
      };

      const registeredUser = {
        id: '3',
        username: 'newuser',
        firstName: 'New',
        lastName: 'User',
        email: 'new@example.com',
        birthday: '1992-03-10T00:00:00.000Z',
        phone: '5551112222',
        dateCreated: '2023-01-03T00:00:00.000Z',
        lastUpdate: '2023-01-03T00:00:00.000Z'
      };

      mockedUserController.register.mockResolvedValue(registeredUser);

      const response = await request(app)
        .post('/users/register')
        .send(newUser);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(registeredUser);
      expect(mockedUserController.register).toHaveBeenCalledWith(newUser);
    });

    it('returns 500 when registration fails', async () => {
      const newUser = {
        username: 'failuser',
        hashedPassword: 'password123',
        firstName: 'Fail',
        lastName: 'User',
        email: 'fail@example.com'
      };

      mockedUserController.register.mockResolvedValue(null as any);

      const response = await request(app)
        .post('/users/register')
        .send(newUser);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ message: 'User not created. Please try again.' });
    });
  });

  describe('POST /login', () => {
    it('logs in successfully and returns JWT token', async () => {
      const loginData = {
        username: 'testuser',
        password: 'password123'
      };

      const mockUser = {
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

      const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';

      mockedUserController.login.mockResolvedValue(mockUser);
      mockedJwt.generateJWT.mockReturnValue(mockToken);

      const response = await request(app)
        .post('/users/login')
        .send(loginData);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockUser);
      expect(response.headers.authorization).toBe(`Bearer ${mockToken}`);
      expect(mockedUserController.login).toHaveBeenCalledWith('testuser', 'password123');
    });

    it('returns 404 when login fails', async () => {
      const loginData = {
        username: 'wronguser',
        password: 'wrongpassword'
      };

      mockedUserController.login.mockResolvedValue(null);

      const response = await request(app)
        .post('/users/login')
        .send(loginData);

      expect(response.status).toBe(404);
      expect(mockedUserController.login).toHaveBeenCalledWith('wronguser', 'wrongpassword');
    });
  });

  describe('POST /update', () => {
    beforeEach(() => {
      // Mock authenticateJWT middleware to call next() and set req.jwtUser
      mockedJwt.authenticateJWT.mockImplementation((req: any, res: any, next: any) => {
        req.jwtUser = {
          id: '1',
          username: 'testuser',
          firstName: 'Test',
          lastName: 'User',
          email: 'test@example.com'
        };
        next();
      });
    });

    it('updates user successfully when user updates own account', async () => {
      const updateData = {
        user: {
          id: '1',
          email: 'updated@example.com',
          phone: '5559999999',
          hashedPassword: 'newpassword123'
        }
      };

      const updatedUser = {
        id: '1',
        username: 'testuser',
        firstName: 'Test',
        lastName: 'User',
        email: 'updated@example.com',
        birthday: '1990-01-01T00:00:00.000Z',
        phone: '5559999999',
        dateCreated: '2023-01-01T00:00:00.000Z',
        lastUpdate: '2023-01-04T00:00:00.000Z'
      };

      mockedUserController.isAdmin.mockResolvedValue(false);
      mockedUserController.updateUser.mockResolvedValue(updatedUser);

      const response = await request(app)
        .post('/users/update')
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(updatedUser);
      expect(mockedUserController.updateUser).toHaveBeenCalledWith(updateData.user);
    });

    it('updates user successfully when admin updates any account', async () => {
      const updateData = {
        user: {
          id: '2',
          email: 'updated@example.com',
          phone: '5559999999',
          hashedPassword: 'newpassword123'
        }
      };

      const updatedUser = {
        id: '2',
        username: 'otheruser',
        firstName: 'Other',
        lastName: 'User',
        email: 'updated@example.com',
        birthday: '1990-01-01T00:00:00.000Z',
        phone: '5559999999',
        dateCreated: '2023-01-01T00:00:00.000Z',
        lastUpdate: '2023-01-04T00:00:00.000Z'
      };

      mockedUserController.isAdmin.mockResolvedValue(true);
      mockedUserController.updateUser.mockResolvedValue(updatedUser);

      const response = await request(app)
        .post('/users/update')
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(updatedUser);
    });

    it('returns 403 when user tries to update another user account', async () => {
      const updateData = {
        user: {
          id: '2',
          email: 'hacker@example.com',
          phone: '5559999999'
        }
      };

      mockedUserController.isAdmin.mockResolvedValue(false);

      const response = await request(app)
        .post('/users/update')
        .send(updateData);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ error: 'Authorization is required.' });
      expect(mockedUserController.updateUser).not.toHaveBeenCalled();
    });
  });

  describe('DELETE /:id', () => {
    beforeEach(() => {
      // Mock authenticateJWT middleware to call next() and set req.jwtUser
      mockedJwt.authenticateJWT.mockImplementation((req: any, res: any, next: any) => {
        req.jwtUser = {
          id: '1',
          username: 'testuser'
        };
        next();
      });
    });

    it('deletes user successfully when user deletes own account', async () => {
      mockedUserController.isAdmin.mockResolvedValue(false);
      mockedUserController.deleteUser.mockResolvedValue(true);

      const response = await request(app).delete('/users/1');

      expect(response.status).toBe(204);
      expect(mockedUserController.deleteUser).toHaveBeenCalledWith('1');
    });

    it('deletes user successfully when admin deletes any account', async () => {
      mockedUserController.isAdmin.mockResolvedValue(true);
      mockedUserController.deleteUser.mockResolvedValue(true);

      const response = await request(app).delete('/users/2');

      expect(response.status).toBe(204);
      expect(mockedUserController.deleteUser).toHaveBeenCalledWith('2');
    });

    it('returns 403 when user tries to delete another user account', async () => {
      mockedUserController.isAdmin.mockResolvedValue(false);

      const response = await request(app).delete('/users/2');

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ error: 'Authorization is required.' });
      expect(mockedUserController.deleteUser).not.toHaveBeenCalled();
    });

    it('returns 404 when user to delete is not found', async () => {
      mockedUserController.isAdmin.mockResolvedValue(false);
      mockedUserController.deleteUser.mockResolvedValue(false);

      const response = await request(app).delete('/users/1');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: 'User not found.' });
    });

    it('returns 500 when deletion throws an error', async () => {
      mockedUserController.isAdmin.mockResolvedValue(false);
      mockedUserController.deleteUser.mockRejectedValue(new Error('Database error'));

      const response = await request(app).delete('/users/1');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Delete failed.' });
    });
  });
});
