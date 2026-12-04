import { z } from 'zod';

export const addCartItemSchema = z.object({
  dishId: z
    .string({ required_error: 'Dish ID is required' })
    .trim()
    .min(1, 'Dish ID is required'),
  quantity: z
    .number({ invalid_type_error: 'Quantity must be a number' })
    .int('Quantity must be a whole number')
    .min(1, 'Minimum quantity is 1')
    .max(50, 'Maximum quantity per addition is 50')
    .optional()
    .default(1),
  customizations: z.record(z.any()).nullable().optional().default(null),
});

export const updateCartItemSchema = z.object({
  quantity: z
    .number({
      required_error: 'Quantity is required',
      invalid_type_error: 'Quantity must be a number',
    })
    .int('Quantity must be a whole number')
    .min(1, 'Minimum quantity is 1')
    .max(50, 'Maximum quantity per item is 50'),
});
