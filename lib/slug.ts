/**
 * ID do documento na coleção `gifts`, derivado do nome do presente.
 *
 * Fonte única: o painel (`app/admin/actions.ts`) e o seed (`scripts/seed-gifts.mts`)
 * precisam concordar, senão o mesmo presente ganha dois documentos com IDs diferentes.
 * Por isso este arquivo não importa nada — o script roda em Node puro, sem o alias `@/`.
 */
export function slug(texto: string): string {
  const limpo = texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "") // remove os acentos que o NFD separou
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return limpo.length > 0 ? limpo : "presente";
}
