import { z } from "zod";

// SEMENTARA: kontrak auth belum ada di packages/shared. Pindahkan schema ini ke sana
// saat JK-04 dan selaraskan aturan validasinya dengan BE (JK-09). Jangan diduplikasi.

const email = z.string().trim().min(1, "Email wajib diisi").pipe(z.email("Format email tidak valid"));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama minimal 2 karakter")
      .max(100, "Nama maksimal 100 karakter"),
    email,
    phone: z
      .string()
      .trim()
      .regex(/^(?:\+62|0)8\d{8,13}$/, "Nomor HP harus diawali 08 atau +628, total 10–15 digit"),
    password: z.string().min(8, "Kata sandi minimal 8 karakter"),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    error: "Konfirmasi kata sandi tidak cocok",
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
