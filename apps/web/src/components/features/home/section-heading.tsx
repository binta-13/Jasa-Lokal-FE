/** Judul section halaman home. */
export function SectionHeading({ id, title }: { id: string; title: string }) {
  return (
    <h2 id={id} className="max-w-2xl text-4xl leading-tight font-extrabold tracking-tight text-balance md:text-5xl">
      {title}
    </h2>
  );
}
