import type { Metadata } from "next";
import Link from "next/link";

import { AuthHouse } from "@/components/features/auth/auth-house";
import { RegisterForm } from "@/components/features/auth/register-form";

export const metadata: Metadata = {
  title: "Daftar",
  description: "Buat akun JasaKita untuk mulai memesan jasa lokal terpercaya.",
};

const legalLinkClassName = "font-bold text-foreground underline underline-offset-4 hover:text-primary-hover";

export default function RegisterPage() {
  return (
    <AuthHouse
      variant="register"
      title="Buat akun JasaKita"
      description="Satu akun untuk memesan jasa, dan nanti bisa diaktifkan sebagai provider."
    >
      <RegisterForm />
      <div className="flex flex-col gap-1 text-center">
        <p className="text-sm text-muted-foreground">
          Dengan mendaftar, Anda menyetujui{" "}
          <Link href="/syarat" className={legalLinkClassName}>
            Syarat &amp; Ketentuan
          </Link>{" "}
          dan{" "}
          <Link href="/privasi" className={legalLinkClassName}>
            Kebijakan Privasi
          </Link>
          .
        </p>
        <p>
          Sudah punya akun?{" "}
          <Link href="/login" className="inline-block py-2.5 font-extrabold underline underline-offset-4 hover:text-primary-hover">
            Masuk
          </Link>
        </p>
      </div>
    </AuthHouse>
  );
}
