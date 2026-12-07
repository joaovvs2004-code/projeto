# Área de Membros

Leia este arquivo ao construir ou melhorar uma plataforma de cursos, comunidade ou área de alunos. Pense como desenvolvedor de SaaS: cada tela precisa de estado real, não apenas aparência.

## 1. Mapa de telas

- **Dashboard do aluno.** Continuar de onde parou (aula atual com botão de retomar), progresso geral, próximos passos, atividades recentes.
- **Biblioteca de cursos.** Cards com capa, progresso, duração e status (não iniciado, em andamento, concluído). Busca e filtros por tema, nível e status.
- **Página do curso.** Descrição, objetivo de aprendizagem, lista de módulos e aulas com estado, botão de início ou continuação.
- **Player de aula.** Vídeo ou conteúdo, lista de aulas lateral (recolhível no mobile), materiais para download, marcar como concluída, navegar para anterior e próxima.
- **Exercícios e questionários.** Enunciado, envio, feedback, tentativas.
- **Certificados.** Lista de certificados emitidos e página de visualização para download.
- **Perfil e configurações.** Dados, senha, preferências de notificação.
- **Notificações e favoritos.** Central simples, com marcação de lida.

## 2. Estado e dados

Antes de desenhar a tela, defina o modelo de dados. Exemplo mínimo:

```ts
type Course = { id: string; title: string; slug: string; coverUrl: string; modules: Module[] };
type Module = { id: string; title: string; order: number; lessons: Lesson[] };
type Lesson = { id: string; title: string; order: number; durationSec: number; kind: 'video' | 'text' | 'quiz' | 'file' };
type Progress = { userId: string; lessonId: string; completedAt: string | null; lastPositionSec?: number };
```

Regras:
- Progresso é dado do usuário, não do componente. Persista no banco (ex.: Supabase/Postgres ou Firestore) e carregue no servidor quando possível.
- "Continuar de onde parou" depende de `lastPositionSec` e da última aula concluída. Sem backend, isso só funciona em `localStorage` e deve ser sinalizado como limitação.
- Ordem das aulas vem de `order`, nunca da ordem de inserção.

## 3. O que depende de backend (sinalize)

Ao entregar, diga claramente quais itens são apenas visuais e quais funcionam de fato:

| Funcionalidade | Depende de |
|---|---|
| Login, perfil, área restrita | Autenticação (Supabase Auth, Firebase Auth, NextAuth) |
| Progresso salvo entre dispositivos | Banco de dados |
| Acesso pago ao curso | Pagamento e regra de liberação (webhook) |
| Certificado com validação | Geração no servidor, registro e identificador único |
| Vídeo protegido | Serviço de vídeo com URL assinada ou DRM |
| Notificações por e-mail | Serviço de e-mail |
| Busca em grande volume | Índice (banco ou serviço dedicado) |

Não implemente a tela de certificado como se a validação existisse. Se não há backend, deixe a estrutura pronta e marque a dependência.

## 4. Player de aula

- Controles nativos acessíveis (ou biblioteca de player acessível). Evite player feito do zero sem necessidade.
- Salve a posição a cada 5 a 10 segundos, com debounce, e ao sair da página.
- Ao terminar o vídeo, ofereça marcar como concluída, sem marcar automaticamente se o usuário pulou para o final (ou use regra explícita).
- Atalhos de teclado: espaço para play/pause, setas para avançar ou voltar. Documente-os.
- Mobile: o vídeo ocupa a largura total, a lista de aulas vira uma gaveta (drawer) com foco preso enquanto aberta.

## 5. Progresso

- Calcule progresso como aulas concluídas sobre total de aulas obrigatórias. Diga na interface se há aulas opcionais.
- Barra de progresso com `role="progressbar"`, `aria-valuenow`, `aria-valuemin` e `aria-valuemax`.
- Evite recalcular o progresso no cliente a cada render em cursos grandes. Use `useMemo` ou valor persistido.

## 6. Menu lateral e navegação

- Desktop: sidebar fixa, com item ativo destacado, agrupamento por seção.
- Tablet e mobile: sidebar vira menu sobreposto com botão claro, fecha ao navegar e ao pressionar Escape, e devolve o foco ao botão que a abriu.
- Breadcrumb em páginas de curso e aula.

## 7. Busca e filtros

- Busca com debounce de 250 a 400 ms.
- Filtros refletidos na URL (`?status=in-progress&tema=design`) para que links sejam compartilháveis e o botão voltar funcione.
- Estado vazio explicativo, com ação para limpar filtros.

## 8. Certificados

- Só emita quando as condições definidas pelo produto forem cumpridas (ex.: 100% das aulas obrigatórias e nota mínima em um questionário). Essa regra precisa estar em código no servidor.
- Certificado visual: layout limpo, nome, curso, data, identificador. Gere em PDF ou imagem no servidor para evitar adulteração no cliente.

## 9. Mobile

- Alvos de toque de pelo menos 44 px.
- Não dependa de hover para revelar ações. No toque, mostre as ações diretamente ou por menu.
- Teste em tela de 360 px de largura, a menor comum em Android.
- Player em modo retrato e paisagem.

## 10. Checklist da área de membros

- [ ] Dashboard mostra "continuar" com a aula correta.
- [ ] Marcar concluída atualiza progresso em todas as telas.
- [ ] Estados vazios, de carregamento e de erro existem em cada lista.
- [ ] Filtros funcionam com URL e botão voltar.
- [ ] Sidebar mobile fecha com Escape e devolve o foco.
- [ ] Limitações de backend estão listadas na entrega.
