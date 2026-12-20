import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User, IUser } from './user.model';
import { signToken } from '../../utils/jwt';
import { AuthRequest } from '../../middleware/auth.middleware';
import { escapeRegex } from '../../utils/query';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['admin', 'manager', 'viewer']).optional().default('manager'),
});

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function formatUserResponse(user: Pick<IUser, '_id' | 'name' | 'email' | 'role'>) {
  const parts = user.name.split(' ');
  return {
    _id: user._id,
    name: user.name,
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' ') || '',
    email: user.email,
    role: user.role,
  };
}

function setAuthCookie(res: Response, token: string): void {
  const isSecure =
    process.env.COOKIE_SECURE === 'true' ||
    (process.env.FRONTEND_URL?.startsWith('https://') ?? false);

  res.cookie('token', token, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    maxAge: ONE_DAY_MS,
  });
}

async function findUserByEmail(normalizedEmail: string): Promise<IUser | null> {
  const exactMatch = await User.findOne({ email: normalizedEmail });
  if (exactMatch) return exactMatch;

  return User.findOne({
    email: { $regex: new RegExp(`^${escapeRegex(normalizedEmail)}$`, 'i') },
  });
}

export const signup = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, role } = signupSchema.parse(req.body);
    const normalizedEmail = email.trim().toLowerCase();

    const [existingUser, totalUsers] = await Promise.all([
      findUserByEmail(normalizedEmail),
      User.countDocuments(),
    ]);

    if (existingUser) {
      res.status(400).json({ message: 'Email is already registered' });
      return;
    }

    const assignedRole = totalUsers === 0 ? 'admin' : (role || 'manager');
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: assignedRole,
    });

    const token = signToken({ userId: user._id, role: user.role });
    setAuthCookie(res, token);

    res.status(201).json({
      ...formatUserResponse(user),
      token,
      message: 'Account created successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.issues.map((e) => e.message).join(', ') || 'Validation error';
      res.status(400).json({ message: messages, errors: error.issues });
      return;
    }
    res.status(500).json({ message: 'Server error during registration' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const normalizedEmail = email.trim().toLowerCase();
    const user = await findUserByEmail(normalizedEmail);

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }

    const token = signToken({ userId: user._id, role: user.role });
    setAuthCookie(res, token);

    res.json({
      ...formatUserResponse(user),
      token,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.issues });
      return;
    }
    res.status(500).json({ message: 'Server error' });
  }
};

export const logout = (req: Request, res: Response): void => {
  res.cookie('token', '', {
    httpOnly: true,
    expires: new Date(0)
  });
  res.json({ message: 'Logged out successfully' });
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  if (req.user) {
    res.json(formatUserResponse(req.user));
  } else {
    res.status(404).json({ message: 'User not found' });
  }
};

export const updatePassword = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { newPassword } = req.body;
    
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      res.status(400).json({ message: 'New password must be at least 6 characters long' });
      return;
    }

    const user = await User.findById(req.user?._id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { firstName, lastName } = req.body;
    
    const user = await User.findById(req.user?._id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    if (firstName !== undefined || lastName !== undefined) {
      const f = firstName !== undefined ? firstName : (user.name.split(' ')[0] || '');
      const l = lastName !== undefined ? lastName : (user.name.split(' ').slice(1).join(' ') || '');
      user.name = `${f} ${l}`.trim();
    }
    
    await user.save();
    
    res.json(formatUserResponse(user));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
