# X-Tron — instala as bibliotecas e confere o código.
# Uso (PowerShell, dentro desta pasta):  powershell -ExecutionPolicy Bypass -File .\instalar.ps1
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Parar($msg) {
  Write-Host ""
  Write-Host "PAROU: $msg" -ForegroundColor Red
  Write-Host "Copie as mensagens acima e envie para o Claude." -ForegroundColor Red
  exit 1
}

$versao = (node -v) 2>$null
if (-not $versao) { Parar "Node.js não encontrado. Instale a versão LTS em https://nodejs.org" }
if ([int]($versao.TrimStart('v').Split('.')[0]) -lt 20) { Parar "Node.js $versao é antigo. Instale a versão 20 ou mais nova." }

Write-Host "1/3  Instalando bibliotecas (pode levar alguns minutos)..." -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { Parar "falha no npm install." }

Write-Host "2/3  Preparando o arquivo .env..." -ForegroundColor Cyan
if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env"; Write-Host "     .env criado a partir do .env.example" }

Write-Host "3/3  Conferindo o código (typecheck)..." -ForegroundColor Cyan
npm run typecheck
if ($LASTEXITCODE -ne 0) { Parar "o código tem erros de tipo." }

Write-Host ""
Write-Host "Tudo certo! Para abrir o site no seu computador:  npm run dev" -ForegroundColor Green
