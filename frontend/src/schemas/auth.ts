import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters.')
      .max(32, 'Username must be 32 characters or fewer.')
      .regex(/^[a-zA-Z0-9_.-]+$/, 'Username may only contain letters, numbers, underscores, dots, or hyphens.'),
    fullName: z.string().trim().min(2, 'Full name is required.').max(80),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(8, 'Confirm password must be at least 8 characters.'),
    preferredLanguage: z.string().default('java'),
    experienceLevel: z.string().default('Intermediate'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const discussionSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters.').max(180),
  category: z.string().min(2),
  body: z.string().trim().min(10, 'Write at least 10 characters.').max(4000),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type DiscussionFormValues = z.infer<typeof discussionSchema>;
