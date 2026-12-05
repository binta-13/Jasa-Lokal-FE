// SEMENTARA, ganti dengan packages/contracts setelah JK-04.
//
// Kickoff hanya menyebut response `{ data, error, meta }` dan "error code konsisten".
// Asumsi: `error` berisi `{ code, message }`.
import { z } from "zod";

export const apiErrorBodySchema = z.object({
  data: z.null(),
  error: z.object({ code: z.string(), message: z.string() }),
});
export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;
