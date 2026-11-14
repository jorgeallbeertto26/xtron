const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatarPreco(centavos: number | null | undefined): string {
  if (centavos == null) return "Consulte";
  return BRL.format(centavos / 100);
}

/** Aceita "12.990", "12990", "12.990,00", "R$ 12.990,50". Vazio = sem preço (Consulte). */
export function lerPreco(texto: string): number | null | "invalido" {
  let t = texto.replace(/R\$|\s/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return "invalido";
  const valor = Math.round(Number(t) * 100);
  return valor >= 0 && valor <= 100_000_000 ? valor : "invalido";
}

export function precoParaCampo(centavos: number | null): string {
  if (centavos == null) return "";
  return (centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function gerarSlug(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "moto";
}

export function formatarBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(bytes < 100 * 1024 * 1024 ? 1 : 0)} MB`;
}

export const fotoUrl = (caminho: string) => `/img/${caminho}`;
