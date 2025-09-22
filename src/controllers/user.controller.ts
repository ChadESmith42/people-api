import * as db from '../db/index';
import { comparePassword, hashPassword } from '../middleware/password';
import { User } from '../models/user.model';

export async function getUsers(): Promise<Omit<User, 'hashedPassword'>[]> {
  const queryText = `
    SELECT id, username, firstName, lastName, email, birthday, phone, dateCreated, lastUpdate from users;
    `;
  return (await db.query(queryText)).rows;
}

export async function getUser(id: string): Promise<Omit<User, 'hashedPassword'>> {
  const queryText = `SELECT id, username, firstName, lastName, email, birthday, phone, dateCreated, lastUpdate from users WHERE id = $1;`;
  return (await db.query(queryText, [id])).rows[0];
}

export async function register(user: User): Promise<Omit<User, 'hashedPassword'>> {
  const now: Date = new Date();
  const hashedPassword: string = await hashPassword(user.hashedPassword);
  const queryText = `
    INSERT INTO users (hashedPassword, firstName, lastName, email, birthday, phone, dateCreated, lastUpdate)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING id, username, firstName, lastName, email, birthday, phone, dateCreated, lastUpdate;
  `;

  const values = [
    hashedPassword,
    user.firstName,
    user.lastName,
    user.email,
    user.birthday,
    user.phone,
    now,
    now,
  ];
  return (await db.query(queryText, values)).rows[0];
}

export async function login(username: string, password: string): Promise<Omit<User, 'hashedPassword'> | null> {
  const queryText = `
    SELECT id, username, firstName, lastName, email, birthday, phone, dateCreated, lastUpdate
    FROM users
    WHERE username = $1;
  `;
  const user = (await db.query(queryText, [username])).rows[0];
  if(!await comparePassword(password, user.hashedPassword)) {
    return null;
  }
  return user;
}

export async function updateUser(user: User): Promise<Omit<User, 'hashedPassword'>> {
  const { id, email, phone, hashedPassword } = user;
  const password: string = await hashPassword(hashedPassword);
  const queryText = `
    UPDATE users
    SET email = $1, phone = $2, hashedPassword = $3, lastUpdate = CURRENT_TIMESTAMP
    WHERE id = $4
    RETURNING id, username, firstName, lastName, email, birthday, phone, dateCreated, lastUpdate;
  `;
  const values = [
    email,
    phone,
    password,
    id,
  ];

  return (await db.query(queryText, values)).rows[0];
}

export async function deleteUser(userId: string): Promise<boolean> {
  const queryText = `
    DELETE FROM users
    WHERE id = $1
  `;
  const result = await db.query(queryText, [userId]);
  return result.rowCount !== null && result.rowCount > 0;
}

export async function isAdmin(userId: string): Promise<boolean> {
  const queryText = `
    SELECT *
    FROM users
    JOIN roles on users.id = roles.user_id
    WHERE users.id = $1 AND roles.role = 'admin';
  `;
  const isAdmin = await (await db.query(queryText, [userId])).rowCount;
  return Boolean(isAdmin && isAdmin > 0);
}
