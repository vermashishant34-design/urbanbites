import { z } from 'zod';

import { ORDER_STATUS_VALUES } from '../constants/index.js';

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUS_VALUES, {
    required_error: 'Order status is required',
  }),
});

export const assignRiderSchema = z.object({
  riderId: z
    .string({ required_error: 'Rider ID is required' })
    .trim()
    .min(1, 'Rider ID is required'),
});

export const createRiderSchema = z
  .object({
    fullName: z
      .string({ required_error: 'Rider full name is required' })
      .trim()
      .min(2, 'Full name must be at least 2 characters'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .email('Please enter a valid email address')
      .toLowerCase(),
    phone: z
      .string({ required_error: 'Phone number is required' })
      .trim()
      .min(10, 'Phone number must be at least 10 digits')
      .max(15, 'Phone number must be at most 15 digits'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => data.confirmPassword === undefined || data.confirmPassword === data.password,
    {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    }
  );
