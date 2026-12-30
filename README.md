# My Notebook

Caderno digital em português para tablet, celular e computador: escrever, desenhar, colar post-its, adesivos e fotos, importar e baixar PDF. Funciona sem internet e pode ser instalado como app.

Endereço, depois do passo 1: https://zaraac.github.io/my-notebook/ (se não abrir, use o endereço que o GitHub mostra em Settings, Pages).

## 1. Pôr o site no ar
No GitHub, abra **Settings → Pages**. Em *Source*, escolha **Deploy from a branch**, branch **main**, pasta **/ (root)**, e salve. O site aparece em alguns minutos.

Nesse ponto o caderno já funciona, salvo só no aparelho.

## 2. Ligar a nuvem (grátis, sem cartão)
1. Entre em https://console.firebase.google.com e crie um projeto. O Google Analytics não é necessário.
2. Em **Authentication**, comece e ative o provedor **Google**.
3. Em **Authentication → Configurações → Domínios autorizados**, adicione `zaraac.github.io`.
4. Em **Firestore Database**, crie o banco em **modo de produção**. Escolha a região com calma, porque ela não muda depois (`southamerica-east1` é São Paulo).
5. Na aba **Regras** do Firestore, apague o que houver, cole o conteúdo de [`firestore.rules`](firestore.rules) e publique. **Não pule este passo:** são essas regras que deixam cada caderno visível só para o dono.
6. Em **Configurações do projeto → Seus apps**, crie um app da Web e copie `apiKey`, `authDomain`, `projectId` e `appId` para [`config.js`](config.js).

Esses quatro valores podem ficar públicos: eles identificam o projeto, não dão acesso aos cadernos. Mantenha o projeto no plano grátis (Spark). Se o limite do dia acabar, o app continua salvando no aparelho e envia depois.

## 3. Instalar como app
- **Android e computador (Chrome):** menu do navegador → *Instalar app*.
- **iPad e iPhone (Safari):** Compartilhar → *Adicionar à Tela de Início*. O app instalado guarda dados separados dos do Safari: entre com a sua conta nele também.

## Cópia de segurança
Em *Meus cadernos*, **Baixar cópia de segurança** gera um arquivo com cadernos, páginas e fotos. **Restaurar uma cópia** só acrescenta: não apaga nem substitui nada.

## Para quem mexe no código
| Arquivo | O que faz |
|---|---|
| `index.html` | O app inteiro |
| `nuvem.js` | Login e Firestore |
| `sw.js` | Uso sem internet. Se trocar biblioteca, fonte ou ícone, mude o número em `CAIXA` |
| `vendor/firebase.js` | Firebase empacotado; gere com `npm run vendor` |
| `pdf*.js` | pdf.js 3.11.174 (Apache-2.0) |

**Dados no aparelho:** IndexedDB `my-notebook`, loja `kv`. Chaves: `nb:<id>` caderno, `pg:<caderno>:<pagina>` página, `im:<ref>` foto, `up:<ref>` foto esperando envio, `h:<id>` histórico, `ui`, `uid`.

**Dados na nuvem:** `data/users/<uid>/nb_<id>`, páginas em `.../pages/<pagina>` (partes `~1`, `~2`) e fotos em `imagens/<uid>/fotos/<id>`.

**Não mude sem migrar:** o formato compacto das páginas (`enc`/`dec`), as capas `c0`, `c1`, `cy`, `cz` e a versão `u`. Se uma página mudar em dois aparelhos, o app guarda as duas.

**Testes** (precisam do Playwright com Chromium; os da nuvem também precisam de Java 21):
```
npm install
npm test
npm run test:nuvem
```
