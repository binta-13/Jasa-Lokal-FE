import type { ReactNode } from "react";

import { Card, CardContent } from "./card";

export type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
  /** Elemen judul. Default `p`; pakai heading bila state ini mengisi satu bagian halaman. */
  headingAs?: "p" | "h2" | "h3";
};

/** State kosong: data berhasil dimuat tetapi tidak ada isinya. */
export function EmptyState({ title, description, action, headingAs: Heading = "p" }: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-2 pt-6">
        <Heading className="font-semibold text-foreground">{title}</Heading>
        <p className="text-sm text-muted-foreground">{description}</p>
        {action && <div className="pt-2">{action}</div>}
      </CardContent>
    </Card>
  );
}
