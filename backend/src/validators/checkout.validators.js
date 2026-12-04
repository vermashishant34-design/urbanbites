import { z } from 'zod';

import { PAYMENT_METHODS } from '../constants/index.js';

const indianMobileRegex = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;
const indianPinRegex = /^[1-9]\d{5}$/;

export const addressSchema = z.object({
  fullName: z
    .string({ required_error: 'Full name is required' })
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name is too long'),
  mobile: z
    .string({ required_error: 'Mobile number is required' })
    .trim()
    .refine(
      (val) => indianMobileRegex.test(val.replace(/\s+/g, '')),
      'Please enter a valid 10-digit Indian mobile number'
    ),
  houseNo: z
    .string({ required_error: 'House / Flat number is required' })
    .trim()
    .min(1, 'House / Flat number is required')
    .max(120),
  street: z
    .string({ required_error: 'Street / Area is required' })
    .trim()
    .min(2, 'Street / Area is required')
    .max(200),
  landmark: z.string().trim().max(200).optional().default(''),
  city: z
    .string({ required_error: 'City is required' })
    .trim()
    .min(2, 'City is required')
    .max(100),
  state: z
    .string({ required_error: 'State is required' })
    .trim()
    .min(2, 'State is required')
    .max(100),
  pinCode: z
    .string({ required_error: 'PIN code is required' })
    .trim()
    .refine((val) => indianPinRegex.test(val), 'Please enter a valid 6-digit Indian PIN code'),
});

export const createOrderSchema = z
  .object({
    addressId: z.string().trim().optional(),
    newAddress: addressSchema.optional(),
    paymentMethod: z.enum([PAYMENT_METHODS.COD, PAYMENT_METHODS.RAZORPAY], {
      required_error: 'Please select a payment method',
    }),
    idempotencyKey: z.string().trim().max(120).optional(),
  })
  .refine((data) => Boolean(data.addressId || data.newAddress), {
    path: ['addressId'],
    message: 'Please select or add a delivery address',
  });

export const verifyRazorpaySchema = z.object({
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1),
});
