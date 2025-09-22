import { Request, Response, Router } from 'express';
import { deleteUser, getUser, getUsers, isAdmin, login, register, updateUser } from '../controllers/user.controller';
import { authenticateJWT, generateJWT } from '../middleware/jwt';
import { User } from '../models/user.model';


const router = Router();

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const users: Omit<User, 'hashedPassword'>[] = await getUsers();
  if(!users) {
    res.status(500).json({ message: 'Users not found.' }).end();
    return;
  }
  res.json(users);
  return;
});

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id;
  const user: Omit<User, 'hashedPassword'> = await getUser(id);
  if(!user) {
    res.status(404).end();
    return;
  }
  res.json(user).end();
  return;
});

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const user: Omit<User, 'hashedPassword'> = await register(req.body);
  if(!user) {
    res.status(500).json({ message: 'User not created. Please try again.' });
    return;
  }
  res.json(user);
  return;
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const username: string = req.body.username;
  const password: string = req.body.password;
  const user = await login(username, password);
  if(!user) {
    res.status(404).end();
    return;
  }
  const token = generateJWT(user as User);
  res.setHeader('Authorization', `Bearer ${token}`);
  res.status(200).json(user);
});

router.post('/update', authenticateJWT, async (req: Request, res: Response): Promise<void> => {
  try {

    const canUpdate = (req.jwtUser.id === req.body.user.id) || (await isAdmin(req.jwtUser.id));

    if (!canUpdate) {
      res.status(403).json({
        error: 'Authorization is required.'
      });
      return;
    }

    const updatedUser = await updateUser(req.body.user);
    res.json(updatedUser);
    return;
  } catch (error) {
    res.status(403).json({
      error: 'Authorization is required.'
    });
    return;
  }
});

router.delete('/:id', authenticateJWT, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    const canUpdate = (userId === req.jwtUser.id || (await isAdmin(req.jwtUser.id)));

    if(!canUpdate) {
      res.status(403).json({
        error: 'Authorization is required.',
      });
      return;
    }

    const response = await deleteUser(userId);
    response ? res.status(204).end() : res.status(404).json({ message: 'User not found.' });
    return;
  } catch (error) {
    res.status(500).json({
      error: 'Delete failed.',
    });
  }
});

export default router;
