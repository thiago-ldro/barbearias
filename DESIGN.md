---
name: Turno
colors:
  fundo: "#f6f3ed"
  superficie: "#fdfbf6"
  rebaixo: "#eee9dd"
  tinta: "#22211d"
  tinta-2: "#514b41"
  tinta-3: "#6c6256"
  linha: "#dcd4c5"
  linha-forte: "#857864"
  acao: "#aa3a23"
  acao-texto: "#fffaf1"
  ok: "#365642"
  alerta: "#755519"
  erro: "#963521"
  info: "#4e5c5f"
  dark-fundo: "#22231f"
  dark-superficie: "#2a2b25"
  dark-tinta: "#f7eddb"
  dark-acao: "#f1a486"
---

# Design do Turno

## Contexto

- O Turno é o caderno de agendamentos de uma barbearia.
- O dono consulta a agenda e registra mudanças no celular entre cortes.
- A primeira leitura mostra quem é o próximo cliente e a que horas ele chega.
- A ação principal abre o formulário de agendamento.
- A interface mostra os registros locais e identifica os atendimentos de exemplo no rodapé.

## Atmosfera

Papel quente de caderno de balcão, com tinta de impressão e detalhes de tíquete recortado. A profundidade vem da diferença entre superfícies e dos filetes de 1 px. Terracota sinaliza a ação principal e a data selecionada. Barlow Condensed traz o peso de letreiro aos horários. DM Sans mantém os nomes e campos fáceis de ler. O tema inicial segue a preferência do sistema e a escolha manual fica no navegador.

## Cor

Os valores completos estão em `app/tokens.css`. O tema escuro redefine os mesmos papéis.

| Tokens | Papel |
|---|---|
| `--fundo`, `--superficie`, `--rebaixo` | Folha, calendário e campos, área de encaixes |
| `--tinta`, `--tinta-2`, `--tinta-3` | Texto principal, apoio e metadados |
| `--linha`, `--linha-forte` | Separação de linhas e contorno de controles |
| `--acao`, `--acao-texto`, `--acao-suave`, `--foco` | Ação principal, seleção e foco |
| `--cartaz` e seus complementos | Tíquete do próximo atendimento |
| `--ok`, `--alerta`, `--erro`, `--info` e seus fundos | Confirmado, pendente, cancelado e concluído |

## Tipografia e componentes

- Barlow Condensed 600 e 700 nos títulos, dias e horas. Tracking de −0,02 a −0,03 em títulos principais, com espaço suficiente para leitura em uma olhada.
- DM Sans no corpo de 16 px. Escala de 1,25 com degraus de 20, 25, 31, 39, 49, 61 e 76 px aproximados. Metadados e rótulos usam 12 px. Rótulos em caixa alta têm tracking de 0,12 em.
- Horários usam números tabulares. Estados têm ícone e texto, com cor auxiliar. Todos os ícones vêm do Lucide.
- Campos e botões têm raio de 4 px. Painéis têm raio de 8 px. Selos têm raio de pílula. A ação principal e os campos têm altura mínima de 48 px. Demais alvos têm pelo menos 44 px.
- Ações secundárias ficam contornadas ou na própria linha. Estados vazios explicam o que falta. Evite fotos decorativas, enfeites sobre os dados e sombras em painéis.

## Composição

| Superfície | Estrutura dominante | Motivo |
|---|---|---|
| Agenda | Linha do tempo do dia, com o próximo horário em formato de tíquete | Dá para ler a sequência de atendimentos e abrir um registro com um toque |
| Atendimento | Formulário em gaveta | O registro pode ser editado enquanto a data continua visível ao fundo |
| Seleção de data | Seletor de data | Acesso direto a uma data distante em um passo |

A moldura combina sobrelinha, título com ponto final, data e ação principal. No celular a ação aparece abaixo da data e as seções ocupam uma coluna. No desktop, a lista usa oito das 12 colunas e os horários livres usam quatro. A agenda ganha barra lateral a partir de 1024 px. O tíquete usa traço diagonal inspirado no poste de barbeiro e um recorte na junção de suas partes.

A base de espaço é 8 px, com ajustes menores dentro de componentes. A cor de ação preenche o botão principal de cada superfície. O foco tem anel de 2 px com deslocamento de 2 px. As transições de 150 ms seguem a preferência de movimento reduzido.

## Verificação visual

1. Execute `node <pasta-da-skill>/scripts/varredura.mjs .`.
2. Rode o app e abra em 360, 390 e 1440 px nos temas claro e escuro.
3. Rode `medir-no-navegador.js` da skill para conferir largura, texto, alvos de toque e contraste. Confira AA para texto e elementos de interface.
4. Revise as capturas com a lista anti-IA da skill. Mantenha os arquivos de conferência fora do repositório.
5. Crie um atendimento, tente sobrepor um horário, recarregue e atualize o status. Confira a lista de encaixes, o filtro e a troca de data.
