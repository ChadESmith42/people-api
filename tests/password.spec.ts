import bcrypt from 'bcrypt';
import * as passwordMiddleware from '../src/middleware/password';

// Mock bcrypt
jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn()
}));

const mockHash = (bcrypt.hash as any);
const mockCompare = (bcrypt.compare as any);

describe('Password Middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHash.mockClear();
    mockCompare.mockClear();
  });

  afterEach(() => {
    delete process.env.BCRYPT_SALT_ROUNDS;
  });

  describe('hashPassword', () => {
    it('hashes a password using bcrypt with default salt rounds', async () => {
      const plainPassword = 'mySecretPassword123';
      const hashedPassword = '$2b$12$mockedHashedPasswordValue';

      mockHash.mockResolvedValue(hashedPassword);

      const result = await passwordMiddleware.hashPassword(plainPassword);

      expect(mockHash).toHaveBeenCalledWith(plainPassword, 12);
      expect(result).toBe(hashedPassword);
    });

    it('uses custom salt rounds from environment variable', async () => {
      process.env.BCRYPT_SALT_ROUNDS = '10';
      const plainPassword = 'anotherPassword456';
      const hashedPassword = '$2b$10$anotherMockedHashedValue';

      mockHash.mockResolvedValue(hashedPassword);

      const result = await passwordMiddleware.hashPassword(plainPassword);

      expect(mockHash).toHaveBeenCalledWith(plainPassword, 10);
      expect(result).toBe(hashedPassword);
    });

    it('handles invalid salt rounds environment variable by passing NaN to bcrypt', async () => {
      process.env.BCRYPT_SALT_ROUNDS = 'invalid';
      const plainPassword = 'testPassword789';
      const hashedPassword = '$2b$12$invalidSaltRoundsHash';

      mockHash.mockResolvedValue(hashedPassword);

      const result = await passwordMiddleware.hashPassword(plainPassword);

      // parseInt('invalid') returns NaN, which gets passed to bcrypt.hash
      expect(mockHash).toHaveBeenCalledWith(plainPassword, NaN);
      expect(result).toBe(hashedPassword);
    });

    it('handles empty password string', async () => {
      const plainPassword = '';
      const hashedPassword = '$2b$12$emptyPasswordHash';

      mockHash.mockResolvedValue(hashedPassword);

      const result = await passwordMiddleware.hashPassword(plainPassword);

      expect(mockHash).toHaveBeenCalledWith('', 12);
      expect(result).toBe(hashedPassword);
    });

    it('handles bcrypt hash rejection', async () => {
      const plainPassword = 'failingPassword';
      const errorMessage = 'Bcrypt hashing failed';

      mockHash.mockRejectedValue(new Error(errorMessage));

      await expect(passwordMiddleware.hashPassword(plainPassword))
        .rejects
        .toThrow(errorMessage);

      expect(mockHash).toHaveBeenCalledWith(plainPassword, 12);
    });

    it('handles special characters in password', async () => {
      const plainPassword = 'p@ssw0rd!#$%^&*()';
      const hashedPassword = '$2b$12$specialCharsHash';

      mockHash.mockResolvedValue(hashedPassword);

      const result = await passwordMiddleware.hashPassword(plainPassword);

      expect(mockHash).toHaveBeenCalledWith(plainPassword, 12);
      expect(result).toBe(hashedPassword);
    });

    it('handles very long password', async () => {
      const plainPassword = 'a'.repeat(200); // 200 character password
      const hashedPassword = '$2b$12$longPasswordHash';

      mockHash.mockResolvedValue(hashedPassword);

      const result = await passwordMiddleware.hashPassword(plainPassword);

      expect(mockHash).toHaveBeenCalledWith(plainPassword, 12);
      expect(result).toBe(hashedPassword);
    });
  });

  describe('comparePassword', () => {
    it('returns true when passwords match', async () => {
      const plainPassword = 'correctPassword123';
      const hashedPassword = '$2b$12$hashedVersionOfCorrectPassword';

      mockCompare.mockResolvedValue(true);

      const result = await passwordMiddleware.comparePassword(plainPassword, hashedPassword);

      expect(mockCompare).toHaveBeenCalledWith(plainPassword, hashedPassword);
      expect(result).toBe(true);
    });

    it('returns false when passwords do not match', async () => {
      const plainPassword = 'wrongPassword456';
      const hashedPassword = '$2b$12$hashedVersionOfDifferentPassword';

      mockCompare.mockResolvedValue(false);

      const result = await passwordMiddleware.comparePassword(plainPassword, hashedPassword);

      expect(mockCompare).toHaveBeenCalledWith(plainPassword, hashedPassword);
      expect(result).toBe(false);
    });

    it('handles empty plain password', async () => {
      const plainPassword = '';
      const hashedPassword = '$2b$12$someHashedPassword';

      mockCompare.mockResolvedValue(false);

      const result = await passwordMiddleware.comparePassword(plainPassword, hashedPassword);

      expect(mockCompare).toHaveBeenCalledWith('', hashedPassword);
      expect(result).toBe(false);
    });

    it('handles empty hashed password', async () => {
      const plainPassword = 'somePassword';
      const hashedPassword = '';

      mockCompare.mockResolvedValue(false);

      const result = await passwordMiddleware.comparePassword(plainPassword, hashedPassword);

      expect(mockCompare).toHaveBeenCalledWith(plainPassword, '');
      expect(result).toBe(false);
    });

    it('handles both passwords empty', async () => {
      const plainPassword = '';
      const hashedPassword = '';

      mockCompare.mockResolvedValue(false);

      const result = await passwordMiddleware.comparePassword(plainPassword, hashedPassword);

      expect(mockCompare).toHaveBeenCalledWith('', '');
      expect(result).toBe(false);
    });

    it('handles bcrypt compare rejection', async () => {
      const plainPassword = 'testPassword';
      const hashedPassword = '$2b$12$validHash';
      const errorMessage = 'Bcrypt comparison failed';

      mockCompare.mockRejectedValue(new Error(errorMessage));

      await expect(passwordMiddleware.comparePassword(plainPassword, hashedPassword))
        .rejects
        .toThrow(errorMessage);

      expect(mockCompare).toHaveBeenCalledWith(plainPassword, hashedPassword);
    });

    it('handles special characters in plain password comparison', async () => {
      const plainPassword = 'p@ssw0rd!#$%^&*()';
      const hashedPassword = '$2b$12$specialCharsHash';

      mockCompare.mockResolvedValue(true);

      const result = await passwordMiddleware.comparePassword(plainPassword, hashedPassword);

      expect(mockCompare).toHaveBeenCalledWith(plainPassword, hashedPassword);
      expect(result).toBe(true);
    });

    it('handles malformed hash gracefully', async () => {
      const plainPassword = 'validPassword';
      const hashedPassword = 'not-a-valid-bcrypt-hash';

      mockCompare.mockResolvedValue(false);

      const result = await passwordMiddleware.comparePassword(plainPassword, hashedPassword);

      expect(mockCompare).toHaveBeenCalledWith(plainPassword, hashedPassword);
      expect(result).toBe(false);
    });

    it('handles very long passwords in comparison', async () => {
      const plainPassword = 'a'.repeat(200);
      const hashedPassword = '$2b$12$longPasswordHash';

      mockCompare.mockResolvedValue(true);

      const result = await passwordMiddleware.comparePassword(plainPassword, hashedPassword);

      expect(mockCompare).toHaveBeenCalledWith(plainPassword, hashedPassword);
      expect(result).toBe(true);
    });

    it('handles unicode characters in password', async () => {
      const plainPassword = 'пароль123🔐';
      const hashedPassword = '$2b$12$unicodePasswordHash';

      mockCompare.mockResolvedValue(true);

      const result = await passwordMiddleware.comparePassword(plainPassword, hashedPassword);

      expect(mockCompare).toHaveBeenCalledWith(plainPassword, hashedPassword);
      expect(result).toBe(true);
    });
  });
});
