import type { NavIconName } from "./nav-config";

const paths: Record<NavIconName, string> = {
  home: "M4 11 12 4l8 7M6 10v10h12V10",
  orders: "M7 3v3M17 3v3M4 8h16M4 5h16v15H4ZM8 13l3 3 5-5",
  services: "M12 3H4v8l9 9 8-8ZM8 8h.01",
  stall: "M4 9 6 4h12l2 5M4 9h16M5 9v11h14V9M10 20v-6h4v6",
};

export function NavIcon({ name }: { name: NavIconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5.5 shrink-0"
    >
      <path d={paths[name]} />
    </svg>
  );
}
