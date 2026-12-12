import { Request, Response } from 'express';
import { z } from 'zod';
import { parseWithSchema } from '../http/parse';
import { AuthService } from '../services/AuthService';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const body = parseWithSchema(registerSchema, req.body);
    const result = await this.authService.register(body);
    res.status(201).json(result);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const body = parseWithSchema(loginSchema, req.body);
    const result = await this.authService.login(body);
    res.status(200).json(result);
  };
}
