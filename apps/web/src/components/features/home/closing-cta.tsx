import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";

/** Penutup malam: ajakan untuk calon provider, menyambung ke footer yang lebih gelap. */
export function ClosingCta() {
  return (
    <section aria-labelledby="cta-title" className="relative bg-night pt-26 text-night-foreground">
      <svg aria-hidden="true" viewBox="0 0 120 120" className="absolute top-8 right-6 w-16 md:top-5 md:w-24 lg:top-14 lg:right-[9%]">
        <path d="M78 12a50 50 0 1 0 30 70A42 42 0 0 1 78 12Z" fill="#ffc531" />
      </svg>
      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 sm:px-6 md:items-center md:text-center">
        <h2 id="cta-title" className="text-5xl leading-none font-extrabold tracking-tight text-balance md:text-6xl">
          Punya keahlian? Buka lapak di sini.
        </h2>
        <p className="max-w-lg text-lg text-night-muted">
          Pakai akun yang sama untuk memesan jasa dan menerima pesanan dari tetangga sekitar.
        </p>
        <Link href="/jadi-provider" className={buttonClassName({ variant: "highlight", size: "lg", shape: "pill" })}>
          Gabung jadi provider
        </Link>
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 1280 230"
        preserveAspectRatio="xMinYMax slice"
        className="mt-12 block h-42 w-full md:h-auto"
      >
        <g fill="#091628">
          <path d="M0 110 90 40l90 70v120H0ZM196 60h170v170H196ZM380 120l96-58 96 58v110H380ZM588 80h180v150H588Z" />
          <path d="M784 100l60-54h56l60 54v130H784ZM976 130l70-50 70 50v100H976ZM1150 140h14v90h-14Z" />
          <circle cx="1157" cy="112" r="52" />
          <circle cx="1212" cy="140" r="34" />
        </g>
        <path
          d="M40 136h34v38H40ZM104 136h34v38h-34ZM222 88h32v42h-32ZM306 150h32v42h-32ZM430 142h38v36h-38ZM616 150h124v46H616ZM820 124h32v38h-32ZM884 124h32v38h-32ZM1024 152h32v32h-32Z"
          fill="#ffc531"
        />
        <path d="M580 128h196" stroke="#dc2626" strokeWidth="16" />
        <path d="M0 222h1280v8H0Z" fill="#050d18" />
      </svg>
    </section>
  );
}
