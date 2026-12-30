# My Notebook como site próprio

Aprovado em 30/12/2026.

**Por quê:** um caderno pessoal, instalável no tablet e no celular, que não dependa do Claude.

## Abordagens
- **Firestore + login Google (escolhida):** API quase igual à atual e plano grátis sem cartão. As fotos ficam no próprio Firestore, em partes, porque o Firebase Storage exige conta de cobrança.
- **Supabase:** exigiria reescrever a sincronização em tempo real.
- **Sem nuvem:** mais simples, mas não junta tablet e celular.

## Regras
- Site estático no GitHub Pages, sem etapa de build. Bibliotecas e fontes ficam no repositório.
- Sem `config.js` preenchido, ou sem login, o app funciona só no aparelho.
- O formato de página não muda.
- Só o dono lê e grava os próprios dados (`firestore.rules`).
- Uma gravação nunca passa por cima de versão mais nova na nuvem: a transação confere `u` antes. Em conflito, o app guarda as duas páginas.
- Foto sobe antes da página que a usa.
- Restaurar cópia nunca apaga nem substitui caderno existente.
- Fora do escopo: migrar dados do Claude (eram testes), compartilhar cadernos, buscar manuscrito.

## Etapas
1. App fora do Claude: fontes locais, baixar PDF, cópia de segurança. Teste: `tests/app.test.js`.
2. Instalável e offline: `manifest.webmanifest`, `sw.js`, ícones. Teste: abrir sem rede.
3. Nuvem: `nuvem.js`, `vendor/firebase.js`, regras. Teste: `tests/nuvem.test.js`, nos emuladores do Firebase.
4. README com o roteiro do GitHub Pages e do Firebase.
