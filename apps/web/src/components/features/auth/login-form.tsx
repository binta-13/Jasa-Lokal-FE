"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

import { loginSchema, type LoginValues } from "./auth-schemas";

export function LoginForm() {
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = () => {
    // JK-15b: kirim ke POST /auth/login lewat src/lib/api setelah API auth (JK-09) atau mock MSW (JK-07) ada.
    toast({
      title: "Belum terhubung ke server",
      description: "Login aktif setelah API auth (JK-09) tersedia.",
    });
  };

  return (
    // noValidate: validasi oleh Zod agar pesan error konsisten, bukan bubble bawaan browser.
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
        label="Kata sandi"
        type="password"
        autoComplete="current-password"
        required
        error={errors.password?.message}
        {...register("password")}
      />
      <Button type="submit" loading={isSubmitting} className="w-full">
        Masuk
      </Button>
    </form>
  );
}
