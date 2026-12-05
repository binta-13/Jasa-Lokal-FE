// Untuk test (Vitest). Jangan di-import dari kode aplikasi.
import { setupServer } from "msw/node";

import { handlers } from "./handlers";

export const server = setupServer(...handlers);
