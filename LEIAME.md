# X-Tron — Site + Painel (Marco 1: catálogo de motos)

## Arquitetura (custo R$ 0, sem cartão)

| Parte | Serviço | Limite grátis | Proteção |
|---|---|---|---|
| Site e painel | Cloudflare Workers (`*.workers.dev`) | 100 mil acessos/dia | — |
| Banco (motos, preços) | Supabase Free · `xtron-site` · São Paulo | 500 MB | RLS: só a equipe edita |
| Fotos | Supabase Storage (bucket `motos`) | 1 GB · 5 GB/mês de tráfego | Fotos otimizadas no celular (~200 KB); upload bloqueado aos 80% (≈820 MB) |
| Entrega das fotos | Cache da Cloudflare (`/img/...`) | grátis | Cada foto sai do Supabase ~1x por região; navegador guarda 1 ano |
| Vídeos | Links do YouTube/Instagram | — | Não ocupam espaço |

## Instalar (uma vez)

Pré-requisito: Node.js 20 ou mais novo (https://nodejs.org).

```powershell
cd "D:\J+ Tecnologias\xtron\site"
powershell -ExecutionPolicy Bypass -File .\instalar.ps1
```

O script instala as bibliotecas, cria o `.env` e confere o código. Se algo falhar, ele **para e mostra o erro**.

## Criar o primeiro usuário do painel

1. Supabase → projeto **xtron-site** → Authentication → Users → **Add user** (e-mail + senha forte, marque "Auto Confirm").
2. Avise o Claude o e-mail, ou rode no SQL Editor:
   ```sql
   insert into public.admins (user_id, papel)
   select id, 'admin' from auth.users where email = 'SEU-EMAIL@exemplo.com';
   ```
3. Authentication → Sign In / Providers → desligue **Allow new users to sign up** (ninguém se cadastra sozinho).

## Testar no computador

```powershell
cd "D:\J+ Tecnologias\xtron\site"
npm run dev
```
Abra o endereço mostrado (ex.: http://localhost:5173) e o painel em `/admin`.

## Publicar (workers.dev)

```powershell
npx wrangler login     # abre o navegador; conta Cloudflare gratuita, sem cartão
npm run deploy
```
O endereço final será `https://xtron.<seu-subdominio>.workers.dev` (o nome vem de `"name"` em `wrangler.jsonc`).

## Como a equipe cadastra uma moto (pelo celular)

Painel → **Cadastrar moto** → **Adicionar fotos** (câmera ou galeria) → nome, preço, descrição, especificações (uma por linha) → **Mostrar no site** → **Salvar**.
A moto aparece no site em até 1 minuto. Vendeu? Marque **Vendida** (fica com selo) ou exclua para liberar espaço.

## Ainda não incluído (próximos marcos)

- Backup externo automático do banco + teste de restauração
- Monitor de atividade (aviso antes da pausa de 7 dias do Supabase)
- Recuperação de senha por e-mail, cadastro de peças, página de privacidade (LGPD)
