import { useEffect } from "react";
import { useLocation } from "react-router";
import { linkWhatsApp } from "../lib/loja";

/** Logo original com o raio pulsando e um brilho girando no anel (sentido anti-horário). */
export function LogoAnimado({ className = "" }: { className?: string }) {
  return (
    <div className={`logo-animado ${className}`} role="img" aria-label="X-Tron Mobilidade Elétrica">
      <span className="logo-aura" aria-hidden="true" />
      <img src="/logo-xtron-512.png" alt="" width={512} height={512} />
      <span className="logo-anel" aria-hidden="true"><span /></span>
      <img className="logo-raio" src="/logo-xtron-raio-512.png" alt="" aria-hidden="true" width={512} height={512} />
    </div>
  );
}

/** Faixa de texto rolando continuamente. */
export function Letreiro({ itens }: { itens: string[] }) {
  const sequencia = [...itens, ...itens];
  return (
    <div className="letreiro" aria-label={itens.join(", ")}>
      <div className="letreiro-trilho" aria-hidden="true">
        {[0, 1].map((copia) => (
          <div className="letreiro-grupo" key={copia}>
            {sequencia.map((t, i) => (
              <span key={i}>
                {t}
                <svg className="letreiro-raio" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
                </svg>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BotaoWhatsFlutuante() {
  return (
    <a className="whats-flutuante" href={linkWhatsApp("Olá! Vim pelo site da X-Tron.")} target="_blank" rel="noopener noreferrer"
      aria-label="Falar com a X-Tron no WhatsApp">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.5A8.4 8.4 0 1 1 21 11.5z" />
      </svg>
      <span>WhatsApp</span>
    </a>
  );
}

/**
 * Faz os blocos com data-revelar surgirem ao rolar a página.
 * Sem JavaScript (ou com "reduzir movimento" ligado) tudo aparece normalmente.
 */
export function useRevelar() {
  const { pathname } = useLocation();
  useEffect(() => {
    const raiz = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    raiz.classList.add("anima");
    const alvos = Array.from(document.querySelectorAll<HTMLElement>("[data-revelar]:not(.visivel)"));
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            e.target.classList.add("visivel");
            observador.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    alvos.forEach((el, i) => {
      el.style.setProperty("--atraso", `${(i % 4) * 90}ms`);
      observador.observe(el);
    });
    return () => observador.disconnect();
  }, [pathname]);
}
