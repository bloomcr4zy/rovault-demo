# RoVault — demonstração interativa

**[Experimentar no navegador](https://bloomcr4zy.github.io/rovault-demo/)** · [Regras de negócio](src/domain.ts) · [Testes](src/domain.test.ts) · [Vitrine original](#vitrine)

Simule uma negociação do convite ao repasse ou reembolso. Cada perfil controla uma etapa. O saldo inicial de Ana é de R$ 500 fictícios.

1. Como **Ana**, informe o item e o preço e crie a negociação.
2. Selecione **Bruno** para aceitar. Volte para **Ana** e simule o Pix.
3. Como **Bruno**, marque a entrega. Como **Ana**, confirme ou abra uma disputa.
4. Em caso de disputa, selecione **Lia** para reembolsar Ana ou liberar o saldo para Bruno.

O total entre comprador, custódia e vendedor se conserva. O cenário simplifica o produto e não cobra taxas, não integra o Discord e não processa pagamentos reais.

## Como funciona

O GitHub Pages executa as regras no navegador e salva o cenário apenas na aba atual. A versão local usa a mesma interface React e as mesmas regras TypeScript com API Node.js, Fastify e PostgreSQL. Os perfis são uma simulação de papéis, sem autenticação real. Use apenas dados inventados. Não exponha a API local à internet.

```mermaid
flowchart LR
  UI[React] -->|Pages| Local[Regras na aba]
  UI -->|Local| API[Fastify]
  API --> Regras[Domínio TypeScript]
  Regras --> PG[(PostgreSQL)]
```

## Executar localmente

Com Docker Compose, rode `docker compose up --build` e acesse [a aplicação](http://localhost:3000) ou [Swagger UI](http://localhost:3000/docs/). Encerre com `docker compose down`.

Com Node.js 24, o modo padrão usa PostgreSQL em memória via PGlite. Reiniciar o servidor limpa os cenários. Para PostgreSQL externo, configure `DATABASE_URL` para um banco de testes.

```sh
npm ci
npm run check
npm test
npm run build
npm start
```

## API

1. `POST /api/sessions` sem corpo cria o cenário e retorna `id`, `rev` e `data`.
2. `GET /api/sessions/{id}` consulta o estado.
3. `POST /api/sessions/{id}/actions` recebe `rev`, `action`, `role` e os campos da operação. Use o nome completo do perfil conforme o [exemplo](src/domain.ts) ou [OpenAPI](http://localhost:3000/docs/json).

| Ação | Perfil | Dados ou condição |
| --- | --- | --- |
| create | Ana | item (texto), amount (centavos, 100 a 50000) |
| accept | Bruno | após convite |
| pay | Ana | após aceite |
| deliver | Bruno | após pagamento |
| confirm ou dispute | Ana | após entrega |
| refund ou release | Lia | em disputa |

Cada cenário é um registro JSONB. A escrita compara a revisão na mesma instrução SQL que atualiza os dados. Duas ações concorrentes na mesma revisão resultam em um único sucesso. Em caso de conflito (409), consulte novamente o cenário. Outros erros incluem corpo inválido (400), cenário inexistente (404) e regra de negócio violada (422).

O [workflow](.github/workflows/pages.yml) verifica os tipos, testa a API contra PostgreSQL 16 e publica apenas o frontend no Pages. Para gerar esse frontend use `npm run build -- --pages`.

## Vitrine

As funcionalidades e imagens a seguir documentam o produto original. A implementação aberta acima é independente e usa apenas dados fictícios.

<p align="center">
  <img src="screenshots/inicio.png" alt="RoVault com o cofre em destaque e acesso pelo Discord" width="100%">
</p>

<h1 align="center">RoVault</h1>
<p align="center">Intermediação de trocas combinadas pelo Discord, com pagamento via Pix e taxa fixa de R$ 1,00 por negociação.</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-20232a?style=flat&logo=react&logoColor=61DAFB">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-0F172A?style=flat&logo=tailwindcss&logoColor=38BDF8">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-1f2a1f?style=flat&logo=nodedotjs&logoColor=5FA04E">
  <img alt="Discord" src="https://img.shields.io/badge/Bot_Discord-5865F2?style=flat&logo=discord&logoColor=white">
</p>

---

## Sobre

Quem entrega primeiro em uma troca pelo Discord? No RoVault, o comprador e o vendedor acertam os termos antes do pagamento. O valor fica retido enquanto o vendedor faz a entrega. Na sala da negociação, os dois acompanham o prazo e veem quem precisa agir.

As imagens mostram o sistema original. A demo acima reproduz o fluxo principal com uma interface independente.

## Destaques

- **Convite individual.** O criador informa o item, o valor, quem paga a taxa e o ID da outra pessoa. Só a conta indicada pode aceitar.
- **Integração com o Discord.** Os comandos `/negociar` e `/negociacao` permitem iniciar e consultar uma troca pelo bot.
- **Confirmação e disputa.** O saldo é liberado quando o comprador confirma o recebimento ou quando o prazo termina sem disputa. Se houver um problema, a equipe pode analisar o caso antes da liberação.

## Telas

### Da proposta à entrega

![As quatro etapas da negociação, do convite à confirmação](screenshots/etapas.png)

### Central de dúvidas

As perguntas estão agrupadas por assunto, incluindo pagamentos, segurança e disputas.

![Central de dúvidas com categorias e respostas expansíveis](screenshots/duvidas.png)

### No celular

<p align="center">
  <img src="screenshots/mobile-inicio.png" width="31%" alt="Página inicial no celular">
  <img src="screenshots/mobile-etapas.png" width="31%" alt="Passo a passo no celular">
  <img src="screenshots/mobile-duvidas.png" width="31%" alt="Dúvidas no celular">
</p>

---

<p align="center">© 2026 RoVault. Todos os direitos reservados.</p>
