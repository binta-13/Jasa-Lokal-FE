import { errorMessage } from "@/lib/api/error-message";

import { Button } from "./button";
import { Card, CardContent } from "./card";

export type ErrorStateProps = {
  error: unknown;
  onRetry: () => void;
  /** Judul opsional; hanya tampil bila diisi. */
  title?: string;
  /** Class tambahan untuk tombol coba lagi. */
  actionClassName?: string;
};

/** State error saat memuat data, dengan aksi coba lagi. */
export function ErrorState({ error, onRetry, title, actionClassName }: ErrorStateProps) {
  return (
    <Card role="alert">
      <CardContent className="flex flex-col items-start gap-3 pt-6">
        {title && <p className="font-semibold text-foreground">{title}</p>}
        <p className="text-sm text-foreground">{errorMessage(error)}</p>
        <Button variant="outline" size="sm" className={actionClassName} onClick={onRetry}>
          Coba lagi
        </Button>
      </CardContent>
    </Card>
  );
}
