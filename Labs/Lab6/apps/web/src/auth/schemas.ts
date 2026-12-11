import { z } from 'zod';

export const LoginSchema = z.object({
  email: z.email('Email chưa đúng định dạng'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});

export type LoginInput = z.infer<typeof LoginSchema>;

export const RegisterSchema = LoginSchema.extend({
  username: z
    .string()
    .trim()
    .min(3, 'Tên người dùng tối thiểu 3 ký tự')
    .max(30, 'Tên người dùng tối đa 30 ký tự'),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
