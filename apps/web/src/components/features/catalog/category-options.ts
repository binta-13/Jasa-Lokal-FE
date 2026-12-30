import type { SelectOption } from "@/components/ui/select";
import type { Category } from "@/lib/api/search-types";

/** "Induk › Anak" agar sub-kategori dengan nama mirip bisa dibedakan. */
export function toCategoryOptions(categories: Category[]): SelectOption[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  return categories
    .map((category) => {
      const parent = category.parentId ? byId.get(category.parentId) : undefined;
      return { value: category.id, label: parent ? `${parent.name} › ${category.name}` : category.name };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "id"));
}
