"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { getPostLoginPath, useLogin } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

import { loginSchema, type LoginValues } from "./auth-schemas";

export function LoginForm() {
  const { toast } = useToast();
  const router = useRouter();
  const loginMutation = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginValues) => {
    try {
      await loginMutation.mutateAsync(values);
    } catch (error) {
      toast({
        variant: "error",
        title: "Gagal masuk",
        description: error instanceof ApiError ? error.message : "Terjadi kesalahan. Coba lagi.",
      });
      return;
    }
    // Dibaca saat submit, bukan lewat useSearchParams, agar halaman tetap bisa dirender statis.
    router.replace(getPostLoginPath(window.location.search));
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
