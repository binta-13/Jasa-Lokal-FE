import type { Metadata } from "next";
import Link from "next/link";

import { RegisterForm } from "@/components/features/auth/register-form";
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Daftar",
  description: "Buat akun JasaKita untuk mulai memesan jasa lokal terpercaya.",
};

const linkClassName = "font-medium text-foreground underline underline-offset-4";

export default function RegisterPage() {
  return (
    <Card as="section" aria-labelledby="register-title" className="w-full max-w-md">
      <CardHeader>
        <h1 id="register-title" className="text-2xl font-bold">
          Buat akun JasaKita
        </h1>
        <CardDescription>Satu akun untuk memesan jasa, dan nanti bisa diaktifkan sebagai provider.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <RegisterForm />
        <p className="text-xs text-muted-foreground">
          Dengan mendaftar, Anda menyetujui{" "}
          <Link href="/syarat" className={linkClassName}>
            Syarat &amp; Ketentuan
          </Link>{" "}
          dan{" "}
          <Link href="/privasi" className={linkClassName}>
            Kebijakan Privasi
          </Link>
          .
        </p>
      </CardContent>
      <CardFooter>
        <p className="text-sm text-muted-foreground">
          Sudah punya akun?{" "}
          <Link href="/login" className={linkClassName}>
            Masuk
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
