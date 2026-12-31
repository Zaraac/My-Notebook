# Visual moderno: a lombada

Aprovado em 31/12/2026, no lugar da mesa e do estojo de `2026-12-31-visual-design.md`.

- **Cor:** o app usa a cor da capa do caderno aberto. `tone()` calcula fundo, texto e barra, e escurece a barra até o branco ter contraste de 4,5:1.
- **Barra de ferramentas:** é a lombada. Fica na lateral em tela larga (mais altura para a folha) e embaixo no celular.
- **Capas:** cor cheia, título grande, elástico, estampa e **texturas** (pedido do dono).
- **Meus cadernos:** o último caderno aparece em destaque, com a página em que parou.
- **Claro e escuro:** automático, claro ou escuro, por aparelho (`ui.escuro`). No escuro a folha fica menos brilhante.
- **Letra da interface:** Gabarito. As letras das páginas não mudam.
- **Saem da tela:** mesa, prateleira, espiral e lombada costurada. O campo `bind` das capas salvas é mantido, sem uso.
