import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
  fullName: z.string().min(2).max(120),
  studentId: z.string().max(50).optional().nullable()
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(100)
});

export const productSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().min(2).max(150),
  description: z.string().max(1000).optional().default(""),
  price: z.number().nonnegative(),
  stock: z.number().int().nonnegative().default(0),
  sku: z.string().min(2).max(50),
  courseCodes: z.array(z.string().max(30)).default([]),
  isActive: z.boolean().default(true),
  isPreorder: z.boolean().default(false),
  releaseDate: z.string().datetime().optional().nullable()
});

export const productPatchSchema = productSchema.partial();

export const cartItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99)
});

export const checkoutSchema = z.object({
  items: z.array(cartItemSchema).min(1),
  couponCode: z.string().max(50).optional().nullable(),
  pickupSlotId: z.string().uuid().optional().nullable(),
  idempotencyKey: z.string().min(8).max(100)
});

export const buyNowSchema = checkoutSchema.omit({ items: true }).extend(cartItemSchema.shape);

export const cartUpdateSchema = z.object({
  quantity: z.number().int().min(0).max(99)
});

export const pickupReserveSchema = z.object({
  slotId: z.string().uuid()
});

export const statusSchema = z.object({
  status: z.enum(["pending","paid","processing","ready","completed","cancelled"])
});

export const aiSchema = z.object({
  message: z.string().min(1).max(2000),
  courseCode: z.string().max(30).optional().nullable()
});

const couponFields = z.object({
  code: z.string().min(2).max(40),
  discountPercent: z.number().min(0).max(100).optional().nullable(),
  discountAmount: z.number().min(0).optional().nullable(),
  minOrderAmount: z.number().min(0).default(0),
  maxUses: z.number().int().positive().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  isActive: z.boolean().default(true)
});
export const couponSchema = couponFields.refine(v => v.discountPercent != null || v.discountAmount != null, { message: "Provide discountPercent or discountAmount." });
// Zod 4 cannot call .partial() on a refined schema. Patch validation must
// permit updating only one field (e.g. isActive) without supplying a discount.
export const couponPatchSchema = couponFields.partial().refine(v => Object.keys(v).length > 0, { message: "Provide at least one field." });
