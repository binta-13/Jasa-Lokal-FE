import type { ReactNode } from "react";

import { HouseIllustration, type HouseSlug } from "@/components/features/street/house-illustrations";
import { cn } from "@/lib/utils/cn";

type AuthHouseVariant = "login" | "register";

type VariantStyle = {
  width: string;
  /** Warna atap dan cerobong: bagian dari gambar, bukan token UI. */
  roof: string;
  chimney: string;
  neighborWidth: string;
  /** Jarak tetangga dari tengah layar: setengah lebar rumah ditambah 16px. */
  leftSide: string;
  rightSide: string;
  left: HouseSlug[];
  right: HouseSlug[];
};

const variants: Record<AuthHouseVariant, VariantStyle> = {
  login: {
    width: "max-w-140",
    roof: "#dc2626",
    chimney: "#b91c1c",
    neighborWidth: "w-44",
    leftSide: "right-[calc(50%+18.5rem)]",
    rightSide: "left-[calc(50%+18.5rem)]",
    left: ["kebersihan-rumah", "servis-ac"],
    right: ["elektronik", "taman"],
  },
  register: {
    width: "max-w-160",
    roof: "#1f7a70",
    chimney: "#16574f",
    neighborWidth: "w-36.5",
    leftSide: "right-[calc(50%+21rem)]",
    rightSide: "left-[calc(50%+21rem)]",
    left: ["perbaikan-rumah", "pindahan"],
    right: ["taman", "elektronik"],
  },
};

type RoofProps = { roof: string; chimney: string; className: string };

/** Atap HP lebih curam agar jendelanya tetap terbaca di rumah yang sempit. */
function SteepRoof({ roof, chimney, className }: RoofProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 560 150" className={className}>
      <path d="M404 16h44v80h-44Z" fill={chimney} />
      <path d="M398 8h56v14h-56Z" fill="#0a0a0a" />
      <path d="M280 14 36 150h488Z" fill="#ffffff" />
      <path d="M12 140 280 14l268 126" fill="none" stroke={roof} strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="280" cy="92" r="32" fill="#ffc531" stroke="#0a0a0a" strokeWidth="6" />
      <path d="M280 60v64M248 92h64" stroke="#0a0a0a" strokeWidth="5" />
    </svg>
  );
}

function WideRoof({ roof, chimney, className }: RoofProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 560 130" className={className}>
      <path d="M404 16h44v80h-44Z" fill={chimney} />
      <path d="M398 8h56v14h-56Z" fill="#0a0a0a" />
      <path d="M280 14 36 130h488Z" fill="#ffffff" />
      <path d="M12 122 280 14l268 108" fill="none" stroke={roof} strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="280" cy="82" r="26" fill="#ffc531" stroke="#0a0a0a" strokeWidth="6" />
      <path d="M280 56v52M254 82h52" stroke="#0a0a0a" strokeWidth="5" />
    </svg>
  );
}

/** Dua rumah tetangga di satu sisi. Hanya di layar lebar: di bawah xl tidak ada ruang di samping rumah form. */
function Neighbors({ slugs, side, width }: { slugs: HouseSlug[]; side: string; width: string }) {
  return (
    <div aria-hidden="true" className={cn("absolute bottom-0 hidden items-end xl:flex", side)}>
      {slugs.map((slug) => (
        <HouseIllustration key={slug} slug={slug} className={cn("block shrink-0", width)} />
      ))}
    </div>
  );
}

export type AuthHouseProps = {
  variant: AuthHouseVariant;
  title: string;
  description: string;
  children: ReactNode;
};

/** Rumah berisi form Masuk atau Daftar. Dindingnya memanjang mengikuti isi, mis. saat pesan error muncul. */
export function AuthHouse({ variant, title, description, children }: AuthHouseProps) {
  const style = variants[variant];
  const titleId = `${variant}-title`;
  const roof = { roof: style.roof, chimney: style.chimney };

  return (
    <>
      <Neighbors slugs={style.left} side={style.leftSide} width={style.neighborWidth} />
      <Neighbors slugs={style.right} side={style.rightSide} width={style.neighborWidth} />
      <div className={cn("relative mx-auto w-full", style.width)}>
        {/* -mb-px: menutup celah subpiksel antara atap dan dinding. */}
        <SteepRoof {...roof} className="-mb-px block w-full overflow-visible md:hidden" />
        <WideRoof {...roof} className="-mb-px hidden w-full overflow-visible md:block" />
        {/* 6,43% = 36/560: dinding sejajar kaki segitiga putih di gambar atap. */}
        <section
          aria-labelledby={titleId}
          className="relative mx-[6.43%] flex flex-col gap-4.5 bg-background px-5 pt-3.5 pb-4.5 text-foreground md:px-10 md:pt-4.5 md:pb-6.5"
        >
          <div className="flex flex-col gap-1.5 text-center">
            <h1 id={titleId} className="text-3xl leading-tight font-extrabold tracking-tight text-balance md:text-4xl">
              {title}
            </h1>
            <p className="text-balance text-muted-foreground">{description}</p>
          </div>
          {children}
        </section>
      </div>
    </>
  );
}
