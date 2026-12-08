# Operação Aprovação

Plataforma de preparação para o concurso da Polícia Penal de Pernambuco: diagnóstico, plano até a prova, questões comentadas, caderno de erros, desempenho, explicação de erros com IA, pagamento pelo Mercado Pago e painel do administrador.

## Como roda

- Node.js 22 ou superior, sem etapa de build. Entrada: `server.js` (`npm start`).
- Dependências: `mysql2` (banco em produção) e `nodemailer` (e-mails).
- Sem `DB_HOST`, usa o SQLite embutido do Node em `data/dev.db` (só para desenvolvimento).
- As tabelas são criadas sozinhas na primeira execução, junto com as disciplinas do edital e 27 questões iniciais.

## Variáveis de ambiente

| Variável | Obrigatória | Para que serve |
| --- | --- | --- |
| `NODE_ENV` | sim | `production` na Hostinger |
| `BASE_URL` | sim | Endereço público, ex.: `https://prontidao.com.br` |
| `SESSION_SECRET` | sim | Texto aleatório longo para assinar as sessões |
| `ADMIN_EMAILS` | sim | E-mails com acesso ao painel, separados por vírgula |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | sim | MySQL da Hostinger (host `127.0.0.1`) |
| `MP_ACCESS_TOKEN` | para vender | Access token de produção do Mercado Pago |
| `MP_WEBHOOK_SECRET` | recomendada | Assinatura secreta dos webhooks do Mercado Pago |
| `GEMINI_API_KEY` | para a IA | Chave do Google AI Studio (Gemini). Tem prioridade sobre a da Anthropic |
| `ANTHROPIC_API_KEY` | alternativa | Chave da API da Anthropic, usada se não houver `GEMINI_API_KEY` |
| `AI_MODEL` | não | Modelo da IA (padrão `gemini-3.5-flash-lite` com Gemini, `claude-haiku-5-5` com Anthropic) |
| `AI_DAILY_LIMIT` | não | Explicações por aluno por dia (padrão 20) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | para e-mails | E-mail da Hostinger (ex.: `smtp.hostinger.com`, porta 465) |
| `EXAM_DATE` | não | Data da prova (padrão `2027-03-21`) |

## Mercado Pago

1. No painel de desenvolvedor do Mercado Pago, crie uma aplicação e copie o Access Token de produção para `MP_ACCESS_TOKEN`.
2. Em Webhooks, cadastre `BASE_URL/webhooks/mercadopago` com o evento "Pagamentos" e copie a assinatura secreta para `MP_WEBHOOK_SECRET`.
3. O acesso só é liberado quando o webhook chega e o pagamento é confirmado na API do Mercado Pago.

## Administração

Entre com um e-mail listado em `ADMIN_EMAILS` e abra `/admin` para revisar questões, importar CSV, gerar rascunhos com IA, ver pedidos e liberar acesso manualmente.

As 27 questões iniciais estão marcadas como "revisar" na origem e precisam de revisão antes de abrir as vendas.
