# Fechou

Controle de gastos por mês e categoria, com contas recorrentes, parcelas e dívidas.

Site: https://brunoverteiro.github.io/fechou/

## O que tem

- Lançamento de gastos e receitas, uma vez, parcelado ou todo mês
- Contas mensais com marcação de paga
- Cartões de crédito com fatura, limite e parcelas
- Dívidas com pagamento parcial e quitação automática
- Limite por categoria, gráficos do mês e dos últimos seis meses
- Login e dados sincronizados entre aparelhos
- Tema claro e escuro, nas cores grafite ou azul
- Planilha CSV e backup

## Feito com

React, Tailwind CSS, Vite e Supabase.

## Rodar no computador

```bash
npm install
npm run dev
```

## Como está organizado

| Pasta | O que tem |
| --- | --- |
| `src/lib` | Contas, datas, regras de cada ação, login e leitura do banco |
| `src/partes` | Botões, formulários e gráficos |
| `src/telas` | Login, Início, Extrato, Contas e Ajustes |
| `public/icones` | Ícone de cada tema, gerado por `ferramentas/icones.py` |
| `supabase.sql` | Tabela e regras de acesso do banco |

Cada envio para a `main` monta e publica o site pelo GitHub Actions. Outra tarefa consulta o banco uma vez por dia, para o projeto grátis do Supabase não pausar.
