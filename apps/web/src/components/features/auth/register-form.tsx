"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

import { registerSchema, type RegisterValues } from "./auth-schemas";

export function RegisterForm() {
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", phone: "", password: "", confirmPassword: "" },
  });

  const onSubmit = () => {
    // JK-15b: kirim ke POST /auth/register lewat src/lib/api setelah API auth (JK-09) atau mock MSW (JK-07) ada.
    // confirmPassword hanya untuk validasi di FE dan tidak ikut dikirim.
    toast({
      title: "Belum terhubung ke server",
      description: "Pendaftaran aktif setelah API auth (JK-09) tersedia.",
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input label="Nama lengkap" autoComplete="name" required error={errors.name?.message} {...register("name")} />
      <Input
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        error={errors.email?.message}
        {...register("email")}
      />
      <Input
        label="Nomor HP"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="08xxxxxxxxxx"
        required
        error={errors.phone?.message}
        {...register("phone")}
      />
      <Input
        label="Kata sandi"
        type="password"
        autoComplete="new-password"
        helperText="Minimal 8 karakter."
        required
        error={errors.password?.message}
        {...register("password")}
      />
      <Input
        label="Konfirmasi kata sandi"
        type="password"
        autoComplete="new-password"
        required
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <Button type="submit" loading={isSubmitting} className="w-full">
        Daftar
      </Button>
    </form>
  );
}
