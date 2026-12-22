"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { getPostLoginPath, useRegister } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

import { registerSchema, type RegisterValues } from "./auth-schemas";

export function RegisterForm() {
  const { toast } = useToast();
  const router = useRouter();
  const registerMutation = useRegister();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", phone: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async ({ name, email, phone, password }: RegisterValues) => {
    // confirmPassword hanya untuk validasi di FE dan tidak ikut dikirim.
    try {
      await registerMutation.mutateAsync({ name, email, phone, password });
    } catch (error) {
      if (error instanceof ApiError && error.code === "EMAIL_ALREADY_REGISTERED") {
        setError("email", { message: error.message }, { shouldFocus: true });
        return;
      }
      toast({
        variant: "error",
        title: "Gagal mendaftar",
        description: error instanceof ApiError ? error.message : "Terjadi kesalahan. Coba lagi.",
      });
      return;
    }
    // BE langsung membuat sesi setelah daftar, jadi tidak perlu login ulang.
    router.replace(getPostLoginPath(window.location.search));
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
