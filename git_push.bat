@echo off
REM Script para inicializar o repositório e mandar para o GitHub.
REM Execute este arquivo no diretório do projeto após instalar Git.

git --version >nul 2>&1
if errorlevel 1 (
  echo Git nao encontrado. Instale Git e execute este script novamente.
  exit /b 1
)

if not exist README.md (
  echo # listener>README.md
)

if not exist .git (
  git init
  git branch -M main
  git remote add origin https://github.com/Yeezzyyy/listener.git
) else (
  git remote get-url origin >nul 2>&1 || git remote add origin https://github.com/Yeezzyyy/listener.git
)

git add README.md
git commit -m "first commit"
git push -u origin main
