// Hanya di-import dinamis oleh lib/api/mocking.ts saat `next dev` dengan mock aktif.
import { setupWorker } from "msw/browser";

import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);
