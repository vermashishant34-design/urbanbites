import { z } from 'zod';

const phoneDigitsRegex = /^\d{10,15}$/;

export const signupSchema = z
  .object({
    fullName: z
      .string({ required_error: 'Full name is required' })
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name must be under 100 characters'),
    email: z
      .string({ required_error: 'Email address is required' })
      .trim()
      .toLowerCase()
      .email('Please enter a valid email address'),
    phone: z
      .string({ required_error: 'Phone number is required' })
      .trim()
      .refine(
        (val) => phoneDigitsRegex.test(val.replace(/[\s\-()+]/g, '')),
        'Please enter a valid 10 to 15 digit phone number'
      ),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password is too long')
      .refine(
        (val) => /[a-zA-Z]/.test(val) && /\d/.test(val),
        'Password must include at least one letter and one number'
      ),
    confirmPassword: z.string({ required_error: 'Please confirm your password' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email address is required' })
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
});
