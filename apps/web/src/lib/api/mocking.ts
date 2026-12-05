let mockingReady: Promise<void> | undefined;

/**
 * Menyalakan MSW di browser sekali, lalu menunggu worker siap sebelum request
 * pertama (mencegah race dengan query awal).
 *
 * Kondisi memakai `process.env.*` literal agar di-inline saat build. Di `next build`
 * NODE_ENV adalah "production", sehingga cabang ini konstan false dan
 * `import("@/mocks/browser")` tidak ikut ke bundle.
 */
export function ensureMocking(): Promise<void> {
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_API_MOCKING === "enabled" &&
    typeof window !== "undefined"
  ) {
    mockingReady ??= import("@/mocks/browser").then(async ({ worker }) => {
      await worker.start({ onUnhandledRequest: "bypass" });
    });
    return mockingReady;
  }
  return Promise.resolve();
}
