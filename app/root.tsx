import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import type { Route } from "./+types/root";
import { useRevelar } from "./components/Efeitos";

// Fontes hospedadas no próprio site (sem Google Fonts: melhor para LGPD e velocidade)
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/saira/600.css";
import "@fontsource/saira/700.css";
import "@fontsource/saira/800-italic.css";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "icon", type: "image/png", href: "/favicon.png" },
  { rel: "apple-touch-icon", href: "/logo-xtron-256.png" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#050608" />
        {/* Link de "esqueci minha senha" que caia em outra página do site vai para a tela de senha nova */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'if(/type=(recovery|invite)/.test(location.hash)&&location.pathname!=="/admin/nova-senha")location.replace("/admin/nova-senha"+location.hash);',
          }}
        />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  useRevelar();
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let titulo = "Algo deu errado";
  let detalhe = "Tente novamente em instantes.";
  if (isRouteErrorResponse(error) && error.status === 404) {
    titulo = "Página não encontrada";
    detalhe = "Esta moto pode ter sido removida do catálogo.";
  }
  return (
    <main className="container secao" style={{ minHeight: "60vh" }}>
      <h1 className="titulo">{titulo}</h1>
      <p className="texto-apoio">{detalhe}</p>
      <p>
        <a className="botao" href="/">Voltar ao início</a>
      </p>
    </main>
  );
}
