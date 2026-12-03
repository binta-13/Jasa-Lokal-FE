import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/features/auth/login-form";
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke akun JasaKita untuk memesan dan mengelola jasa.",
};

export default function LoginPage() {
  return (
    <Card as="section" aria-labelledby="login-title" className="w-full max-w-md">
      <CardHeader>
        <h1 id="login-title" className="text-2xl font-bold">
          Masuk ke JasaKita
        </h1>
        <CardDescription>Pesan jasa dan pantau pesanan Anda.</CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm />
      </CardContent>
      <CardFooter>
        <p className="text-sm text-muted-foreground">
          Belum punya akun?{" "}
          <Link href="/register" className="font-medium text-foreground underline underline-offset-4">
            Daftar
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
