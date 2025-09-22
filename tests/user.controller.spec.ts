import * as userController from '../src/controllers/user.controller';
import * as db from '../src/db/index';
import * as passwordMiddleware from '../src/middleware/password';
import { User } from '../src/models/user.model';

// Mock the dependencies
jest.mock('../src/db/index');
jest.mock('../src/middleware/password');

const mockedDb = db as jest.Mocked<typeof db>;
const mockedPasswordMiddleware = passwordMiddleware as jest.Mocked<typeof passwordMiddleware>;

describe('User Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getUsers', () => {
    it('returns all users without passwords', async () => {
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

      mockedDb.query.mockResolvedValue({ rows: mockUsers } as any);

      const result = await userController.getUsers();

      expect(result).toEqual(mockUsers);
      expect(mockedDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT id, username, firstName, lastName, email, birthday, phone, dateCreated, lastUpdate from users')
      );
    });

    it('returns empty array when no users exist', async () => {
      mockedDb.query.mockResolvedValue({ rows: [] } as any);

      const result = await userController.getUsers();

      expect(result).toEqual([]);
      expect(mockedDb.query).toHaveBeenCalledTimes(1);
    });
  });

  describe('getUser', () => {
    it('returns a specific user by id', async () => {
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

      mockedDb.query.mockResolvedValue({ rows: [mockUser] } as any);

      const result = await userController.getUser('1');

      expect(result).toEqual(mockUser);
      expect(mockedDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT id, username, firstName, lastName, email, birthday, phone, dateCreated, lastUpdate from users WHERE id = $1'),
        ['1']
      );
    });

    it('returns undefined when user not found', async () => {
      mockedDb.query.mockResolvedValue({ rows: [] } as any);

      const result = await userController.getUser('999');

      expect(result).toBeUndefined();
      expect(mockedDb.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE id = $1'),
        ['999']
      );
    });
  });

  describe('register', () => {
    it('successfully registers a new user', async () => {
      const newUser: User = {
        id: '3',
        username: 'newuser',
        hashedPassword: 'password123',
        firstName: 'New',
        lastName: 'User',
        email: 'new@example.com',
        birthday: '1992-03-10T00:00:00.000Z',
        phone: '5551112222',
        dateCreated: '2023-01-03T00:00:00.000Z',
        lastUpdate: '2023-01-03T00:00:00.000Z'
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

      mockedPasswordMiddleware.hashPassword.mockResolvedValue('hashed_password123');
      mockedDb.query.mockResolvedValue({ rows: [registeredUser] } as any);

      const result = await userController.register(newUser);

      expect(result).toEqual(registeredUser);
      expect(mockedPasswordMiddleware.hashPassword).toHaveBeenCalledWith('password123');
      expect(mockedDb.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO users'),
        expect.arrayContaining([
          'hashed_password123',
          'New',
          'User',
          'new@example.com',
          '1992-03-10T00:00:00.000Z',
          '5551112222',
          expect.any(Date),
          expect.any(Date)
        ])
      );
    });

    it('handles registration failure', async () => {
      const newUser: User = {
        id: '3',
        username: 'newuser',
        hashedPassword: 'password123',
        firstName: 'New',
        lastName: 'User',
        email: 'duplicate@example.com',
        birthday: '1992-03-10T00:00:00.000Z',
        phone: '5551112222',
        dateCreated: '2023-01-03T00:00:00.000Z',
        lastUpdate: '2023-01-03T00:00:00.000Z'
      };

      mockedPasswordMiddleware.hashPassword.mockResolvedValue('hashed_password123');
      mockedDb.query.mockRejectedValue(new Error('Duplicate email'));

      await expect(userController.register(newUser)).rejects.toThrow('Duplicate email');
      expect(mockedPasswordMiddleware.hashPassword).toHaveBeenCalledWith('password123');
    });
  });

  describe('login', () => {
    it('successfully logs in with correct credentials', async () => {
      const mockUser = {
        id: '1',
        username: 'testuser',
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        birthday: '1990-01-01T00:00:00.000Z',
        phone: '5551234567',
        dateCreated: '2023-01-01T00:00:00.000Z',
        lastUpdate: '2023-01-01T00:00:00.000Z',
        hashedPassword: 'hashed_password123'
      };

      mockedDb.query.mockResolvedValue({ rows: [mockUser] } as any);
      mockedPasswordMiddleware.comparePassword.mockResolvedValue(true);

      const result = await userController.login('testuser', 'password123');

      expect(result).toEqual({
        id: '1',
        username: 'testuser',
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        birthday: '1990-01-01T00:00:00.000Z',
        phone: '5551234567',
        dateCreated: '2023-01-01T00:00:00.000Z',
        lastUpdate: '2023-01-01T00:00:00.000Z',
        hashedPassword: 'hashed_password123'
      });
      expect(mockedDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT id, username, firstName, lastName, email, birthday, phone, dateCreated, lastUpdate'),
        ['testuser']
      );
      expect(mockedPasswordMiddleware.comparePassword).toHaveBeenCalledWith('password123', 'hashed_password123');
    });

    it('returns null with incorrect password', async () => {
      const mockUser = {
        id: '1',
        username: 'testuser',
        hashedPassword: 'hashed_password123'
      };

      mockedDb.query.mockResolvedValue({ rows: [mockUser] } as any);
      mockedPasswordMiddleware.comparePassword.mockResolvedValue(false);

      const result = await userController.login('testuser', 'wrongpassword');

      expect(result).toBeNull();
      expect(mockedPasswordMiddleware.comparePassword).toHaveBeenCalledWith('wrongpassword', 'hashed_password123');
    });

    it('handles user not found', async () => {
      mockedDb.query.mockResolvedValue({ rows: [] } as any);

      // This will throw an error because user is undefined when trying to access user.hashedPassword
      await expect(userController.login('nonexistent', 'password')).rejects.toThrow();
    });
  });

  describe('updateUser', () => {
    it('successfully updates user information', async () => {
      const userToUpdate: User = {
        id: '1',
        username: 'testuser',
        hashedPassword: 'newpassword123',
        firstName: 'Test',
        lastName: 'User',
        email: 'updated@example.com',
        birthday: '1990-01-01T00:00:00.000Z',
        phone: '5559999999',
        dateCreated: '2023-01-01T00:00:00.000Z',
        lastUpdate: '2023-01-04T00:00:00.000Z'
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

      mockedPasswordMiddleware.hashPassword.mockResolvedValue('hashed_newpassword123');
      mockedDb.query.mockResolvedValue({ rows: [updatedUser] } as any);

      const result = await userController.updateUser(userToUpdate);

      expect(result).toEqual(updatedUser);
      expect(mockedPasswordMiddleware.hashPassword).toHaveBeenCalledWith('newpassword123');
      expect(mockedDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        [
          'updated@example.com',
          '5559999999',
          'hashed_newpassword123',
          '1'
        ]
      );
    });

    it('handles update failure', async () => {
      const userToUpdate: User = {
        id: '999',
        username: 'nonexistent',
        hashedPassword: 'password123',
        firstName: 'Non',
        lastName: 'Existent',
        email: 'nonexistent@example.com',
        birthday: '1990-01-01T00:00:00.000Z',
        phone: '5555555555',
        dateCreated: '2023-01-01T00:00:00.000Z',
        lastUpdate: '2023-01-01T00:00:00.000Z'
      };

      mockedPasswordMiddleware.hashPassword.mockResolvedValue('hashed_password123');
      mockedDb.query.mockRejectedValue(new Error('User not found'));

      await expect(userController.updateUser(userToUpdate)).rejects.toThrow('User not found');
    });
  });

  describe('deleteUser', () => {
    it('successfully deletes a user', async () => {
      mockedDb.query.mockResolvedValue({ rowCount: 1 } as any);

      const result = await userController.deleteUser('1');

      expect(result).toBe(true);
      expect(mockedDb.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM users'),
        ['1']
      );
    });

    it('returns false when user not found', async () => {
      mockedDb.query.mockResolvedValue({ rowCount: 0 } as any);

      const result = await userController.deleteUser('999');

      expect(result).toBe(false);
      expect(mockedDb.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM users'),
        ['999']
      );
    });

    it('returns false when rowCount is null', async () => {
      mockedDb.query.mockResolvedValue({ rowCount: null } as any);

      const result = await userController.deleteUser('1');

      expect(result).toBe(false);
    });

    it('handles database errors', async () => {
      mockedDb.query.mockRejectedValue(new Error('Database connection error'));

      await expect(userController.deleteUser('1')).rejects.toThrow('Database connection error');
    });
  });

  describe('isAdmin', () => {
    it('returns true for admin user', async () => {
      mockedDb.query.mockResolvedValue({ rowCount: 1 } as any);

      const result = await userController.isAdmin('1');

      expect(result).toBe(true);
      expect(mockedDb.query).toHaveBeenCalledWith(
        expect.stringContaining('JOIN roles on users.id = roles.user_id'),
        ['1']
      );
    });

    it('returns false for non-admin user', async () => {
      mockedDb.query.mockResolvedValue({ rowCount: 0 } as any);

      const result = await userController.isAdmin('2');

      expect(result).toBe(false);
      expect(mockedDb.query).toHaveBeenCalledWith(
        expect.stringContaining("roles.role = 'admin'"),
        ['2']
      );
    });

    it('returns false when rowCount is null', async () => {
      mockedDb.query.mockResolvedValue({ rowCount: null } as any);

      const result = await userController.isAdmin('1');

      expect(result).toBe(false);
    });

    it('handles database errors', async () => {
      mockedDb.query.mockRejectedValue(new Error('Database error'));

      await expect(userController.isAdmin('1')).rejects.toThrow('Database error');
    });
  });
});
