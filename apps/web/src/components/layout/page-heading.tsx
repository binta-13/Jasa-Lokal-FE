import type { RefObject } from "react";

type PageHeadingProps = {
  title: string;
  description?: string;
  /** Isi bila judul menjadi tujuan fokus; -1 agar tidak masuk urutan Tab. */
  titleRef?: RefObject<HTMLHeadingElement | null>;
};

/** Judul halaman dasbor dan halaman pesan. */
export function PageHeading({ title, description, titleRef }: PageHeadingProps) {
  return (
    <div className="space-y-1.5">
      <h1
        ref={titleRef}
        tabIndex={titleRef && -1}
        className="text-3xl leading-tight font-extrabold tracking-tighter text-balance focus:outline-hidden md:text-5xl"
      >
        {title}
      </h1>
      {description && <p className="text-muted-foreground md:text-lg">{description}</p>}
    </div>
  );
}
