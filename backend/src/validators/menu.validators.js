import { z } from 'zod';

export const createFoodItemSchema = z.object({
  name: z
    .string({ required_error: 'Food name is required' })
    .trim()
    .min(2, 'Food name must be at least 2 characters')
    .max(100, 'Food name must be under 100 characters'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be under 500 characters')
    .optional()
    .default(''),
  price: z.coerce
    .number({ invalid_type_error: 'Price must be a valid number' })
    .min(1, 'Price must be at least ₹1')
    .max(50000, 'Price cannot exceed ₹50,000'),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(1, 'Category is required'),
  image: z
    .string({ required_error: 'Food image is required' })
    .trim()
    .min(1, 'Food image is required'),
  isVeg: z.boolean().optional().default(true),
  prepTime: z
    .string()
    .trim()
    .min(2, 'Preparation time is required')
    .max(40, 'Preparation time is too long')
    .optional()
    .default('15-20 mins'),
  isAvailable: z.boolean().optional().default(true),
});

export const updateFoodItemSchema = createFoodItemSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

export const updateAvailabilitySchema = z.object({
  isAvailable: z.boolean({ required_error: 'isAvailable boolean is required' }),
});

export const createCategorySchema = z.object({
  name: z
    .string({ required_error: 'Category name is required' })
    .trim()
    .min(2, 'Category name must be at least 2 characters')
    .max(50, 'Category name must be under 50 characters'),
});

export const updateCategorySchema = z.object({
  name: z
    .string({ required_error: 'Category name is required' })
    .trim()
    .min(2, 'Category name must be at least 2 characters')
    .max(50, 'Category name must be under 50 characters'),
});

export const uploadImageSchema = z.object({
  filename: z.string().trim().optional().default('dish.jpg'),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp'], {
    errorMap: () => ({ message: 'Only JPEG, PNG, and WEBP images are allowed' }),
  }),
  data: z
    .string({ required_error: 'Image data is required' })
    .min(10, 'Invalid image payload'),
});
