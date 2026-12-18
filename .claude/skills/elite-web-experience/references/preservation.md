# Preservação de Projetos Existentes

Leia este arquivo sempre que o projeto já existir e tiver funcionalidades em uso. O risco principal não é deixar o site feio; é quebrar algo que já funciona.

## 1. Antes de editar

1. Confirme que o projeto roda: instale dependências com o gerenciador que o projeto usa (lockfile define qual), rode o build e o test, se existirem.
2. Anote o estado atual. Se o build já falha, registre isso antes de começar. Não atribua a falha a você.
3. Se houver git, verifique `git status` e trabalhe em branch separada ou com alterações commitadas, para que o usuário possa reverter.
4. Identifique o que é público: rotas, props de componentes exportados, endpoints de API, eventos, nomes de classes ou IDs usados por scripts externos (ex.: rastreamento, analytics, testes e2e).

## 2. Regras

- **Não remova sem justificativa.** Um componente só sai se estiver sem uso (confirme com busca no projeto) ou se a remoção foi pedida.
- **Não troque estrutura inteira quando um ajuste basta.** Trocar um CSS por outro, ou uma biblioteca de animação inteira, precisa de motivo claro e aprovação.
- **Mantenha contratos.** Props, nomes de funções exportadas, rotas e formatos de dados não mudam sem atualizar todos os consumidores.
- **Uma mudança visual por vez.** Facilita revisão e rollback.
- **Preserve dados e comportamento.** Formulários continuam enviando os mesmos campos, links continuam apontando para o mesmo destino, SEO (título, meta, hierarquia de headings, URLs) não muda sem aviso.
- **Respeite a convenção.** Mesmo estilo de código, mesma forma de organizar pastas, mesmo sistema de estilo (se é Tailwind, não introduza CSS-in-JS).
- **Dependências.** Adicione apenas o necessário. Verifique se a versão é compatível com o framework atual e se já existe alternativa instalada.

## 3. Como verificar que nada quebrou

- Build e lint passam, sem novos avisos.
- Testes existentes passam. Se não há testes, teste manualmente os fluxos principais: navegação, formulários, links, login (se houver).
- Console do navegador sem novos erros.
- Comparação visual antes e depois nas telas alteradas, em pelo menos mobile e desktop.
- Lighthouse ou equivalente: performance e acessibilidade não piorarão sem motivo.

## 4. Quando o pedido conflita com a preservação

Se o usuário pede uma reestruturação que quebra algo existente, não execute em silêncio. Explique o impacto em uma frase, proponha a alternativa que preserva o comportamento e pergunte qual seguir.

## 5. Entrega

Liste os arquivos modificados, o motivo de cada mudança e o que foi verificado. Se algo ficou sem verificar, diga.
