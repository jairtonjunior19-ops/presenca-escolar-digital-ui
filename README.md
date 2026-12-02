# Presença Escolar Digital — Front-end

HTML, CSS e JavaScript puros. Os dados ficam no banco, através da API
(`presenca-escolar-digital-back`). O navegador guarda só a sessão de login.

## Como rodar

1. Suba a API (veja o README do back). Por padrão ela fica em `http://localhost:8080`.
2. Confira o endereço da API em `assets/js/config.js`:
   ```js
   const URL_API = 'http://localhost:8080';
   ```
   Em produção, troque pela URL do servidor publicado.
3. Abra o `index.html` com o **Live Server** do VS Code (ou publique a pasta no GitHub Pages, Vercel, Netlify...).
4. Primeiro acesso: perfil **Gestor**, `gestor@uapi.edu.br` / `gestor123`.

## Arquivos principais

- `assets/js/config.js` — endereço da API.
- `assets/js/api.js` — sessão (token), todas as chamadas à API e utilidades (`escaparHtml`, `formatarData`). Substituiu o antigo `armazenamento.js`, que guardava tudo no `localStorage`.
- `assets/js/navegacao-gestor.js` — menu e proteção das telas do gestor.
- `pages/gestor/*` — cadastros e relatórios do gestor.
- `pages/professor/*` — chamada do professor.

## O que mudou

- Tudo que era `localStorage` virou requisição à API (dados compartilhados entre todos os computadores).
- Senha do professor não é mais exibida na edição (fica só como hash no banco). Em branco = manter a atual.
- Todo texto vindo do banco passa por `escaparHtml` antes de ir para a tela: como os dados agora são compartilhados, um nome com HTML/JS não pode executar código no navegador de outra pessoa.
- Se a sessão expirar (12 h) ou o gestor trocar a senha do professor, a pessoa volta para o login.
- Mensagens de erro vêm do servidor (ex.: "Já existe um aluno cadastrado com esta matrícula.").
