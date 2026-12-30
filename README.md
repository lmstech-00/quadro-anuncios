# Editor do Quadro de Anúncios

App (PWA) que monta as folhas semanais do quadro de avisos, a programação de indicadores e microfones e a programação de saídas de campo a partir dos PDFs ou fotos.

- Lê PDF ou fotos (JPG/PNG) dos documentos; o texto das fotos é reconhecido no próprio aparelho.
- Funciona no celular e no PC, inclusive sem internet.
- Instalar no celular: abra o link do site no Chrome (Android) e toque em **Instalar** / **Adicionar à tela inicial**; no iPhone, Safari > Compartilhar > **Adicionar à Tela de Início**.
- Os dados ficam só no aparelho de quem usa (nada é enviado para o servidor). Para passar de um aparelho para outro, use **Salvar projeto** e **Abrir projeto**.

Ao alterar qualquer arquivo, aumente `VERSAO` em `sw.js` e o `?v=` do `lib.js` (em `index.html` e `sw.js`) para os aparelhos receberem a atualização.
