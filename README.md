# Turno · Agenda da barbearia

Painel de agendamentos em Next.js e Tailwind CSS, com interface em português e foco no uso pelo celular.

## Rodar localmente

Requer Node.js 20.9 ou superior.

```sh
npm ci
npm run dev
```

Abra `http://localhost:3000`. Para compilar e rodar a versão de produção, use `npm run build` e `npm start`.

## Usar a agenda

Escolha um dia na semana ou toque no mês para abrir uma data específica. Crie um atendimento pelo botão **Novo agendamento** ou toque em um horário livre para preenchê-lo. Toque em um atendimento para editar, confirmar, concluir ou cancelar.

O painel abre com exemplos. Use **Remover dados de exemplo** no rodapé para começar a usar a agenda. A agenda é de uma cadeira e guarda os registros no navegador, com os períodos de atendimento das 09:00 às 12:00 e das 13:00 às 19:00. Cada navegador e endereço mantém sua própria agenda local.

As decisões de interface estão em [DESIGN.md](DESIGN.md).
