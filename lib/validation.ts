import { z } from "zod";

export const newPassword = z.string("Nhập mật khẩu mới.").min(6, "Mật khẩu tối thiểu 6 ký tự.").max(100, "Mật khẩu quá dài.");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập họ tên").max(100),
  email: z.string().trim().toLowerCase().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});
