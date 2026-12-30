import type { Metadata } from "next";
import Link from "next/link";

import { AuthHouse } from "@/components/features/auth/auth-house";
import { LoginForm } from "@/components/features/auth/login-form";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke akun JasaKita untuk memesan dan mengelola jasa.",
};

export default function LoginPage() {
  return (
    <AuthHouse variant="login" title="Masuk ke JasaKita" description="Pesan jasa dan pantau pesanan Anda.">
      <LoginForm />
      <p className="text-center">
        Belum punya akun?{" "}
        <Link href="/register" className="inline-block py-2.5 font-extrabold underline underline-offset-4 hover:text-primary-hover">
          Daftar
        </Link>
      </p>
    </AuthHouse>
  );
}
