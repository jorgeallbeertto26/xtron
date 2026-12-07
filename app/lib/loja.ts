// Dados da loja. Preencha no arquivo .env (veja .env.example).
export const LOJA = {
  nome: "X-Tron Nova Iguaçu",
  slogan: "Mobilidade Elétrica · Motos e Peças",
  cidade: "Nova Iguaçu – RJ",
  cnpj: "60.751.999/0001-32",
  instagram: "https://www.instagram.com/xtron.novaiguacu/",
  instagramUsuario: "@xtron.novaiguacu",
  whatsapp: (import.meta.env.VITE_WHATSAPP ?? "").replace(/\D/g, ""), // DDI+DDD+número, ex.: 5521999999999
  endereco: import.meta.env.VITE_ENDERECO ?? "",
  horario: import.meta.env.VITE_HORARIO ?? "",
};

/** Link do WhatsApp com mensagem pronta. Sem número cadastrado, cai no Instagram. */
export function linkWhatsApp(mensagem: string): string {
  if (!LOJA.whatsapp) return LOJA.instagram;
  return `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(mensagem)}`;
}
