# listener

Projeto de exemplo usando PlatformIO para desenvolvimento embarcado.

Instalação e uso
- Instale o PlatformIO (extensão do VS Code) e as dependências do projeto.
- Para compilar: `platformio run`
- Para enviar para a placa: `platformio run -t upload`

Como atualizar o repositório no GitHub
1. Edite os arquivos localmente e salve as alterações.
2. Verifique o estado com `git status`.
3. Adicione as alterações que quer commitar, por exemplo: `git add .` ou `git add src/main.cpp`.
4. Faça o commit: `git commit -m "mensagem do commit"`.
5. Envie para o remoto: `git push` (ou `git push origin main` se necessário).

Se você só atualizou o `README.md`, use:
```
git add README.md
git commit -m "Atualiza README"
git push
```

Verificações e solução de problemas rápidas
- `git status`: mostra arquivos modificados/não comitados.
- `git log -1`: mostra o último commit local.
- `git branch`: confirma em qual branch você está; confirme que é `main` se for o caso.
- `git remote -v`: confirma o remoto configurado.
- Se o `git push` pedir autenticação, use suas credenciais do GitHub ou um token (PAT), ou configure SSH.
- Se as alterações aparecem locais mas não no GitHub, provavelmente faltou `git commit` ou `git push`.
- Atenção ao OneDrive: certifique-se de que os arquivos foram salvos e não há conflitos de sincronização.

Se quiser, posso formatar o README com mais detalhes (ex.: instruções de deploy, referência de API, screenshots).
