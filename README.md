# Banco Áurea — Áurea Crédito

Aplicação acadêmica de concessão de empréstimo pessoal com React, JavaScript, Supabase e Vercel.

## 1. Configuração

1. Crie um projeto no Supabase.
2. Abra **SQL Editor** e execute todo o conteúdo de `supabase/schema.sql`.
3. Em **Project Settings → API**, copie Project URL e anon/public key.
4. Copie `.env.example` para `.env.local` e preencha as variáveis.
5. Instale e execute:

```bash
npm install
npm run dev
```

## 2. Criar o primeiro administrador

1. Cadastre uma conta normalmente pela tela de cadastro.
2. No Supabase, abra **Authentication → Users** e copie o UUID do usuário.
3. No SQL Editor, execute, substituindo o UUID:

```sql
update public.profiles
set role = 'admin'
where id = 'UUID_DO_USUARIO';
```

Não existe cadastro público de administrador. Não permita que usuários comuns alterem a própria função.

## 3. Publicar na Vercel

1. Envie este projeto para um repositório GitHub.
2. Na Vercel, importe o repositório.
3. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em Environment Variables.
4. Use `npm run build` como Build Command e `dist` como Output Directory.
5. Faça o deploy.
6. No Supabase → Authentication → URL Configuration, configure Site URL e Redirect URLs com o domínio da Vercel.

## 4. Funcionalidades

- Cadastro e login com Supabase Auth.
- Área do cliente e área administrativa.
- Solicitação, consulta, edição e exclusão de solicitações pendentes.
- Administração de solicitações e decisões de aprovação/reprovação.
- Registro de análise e geração de contrato em transação PostgreSQL via RPC.
- Políticas RLS para separar clientes e administradores.

## 5. Segurança e limites

A chave `anon/public` pode estar no frontend; a segurança depende das políticas RLS. Nunca coloque `service_role` no frontend nem no GitHub.

Este projeto é uma demonstração acadêmica. Não consulta bureaus de crédito, não movimenta dinheiro e não representa oferta real de empréstimo. Os critérios de análise e a decisão são operacionais/demonstrativos e devem ser revisados antes de qualquer uso real.

## 6. Verificação

Execute `npm run build`. Depois de configurar o Supabase e criar usuários, teste cadastro, login, solicitação, leitura, edição e exclusão como cliente. Promova uma conta a administrador e teste aprovação/reprovação, histórico e contrato. Confirme também a persistência após atualizar a página e após o deploy.

O repositório não inclui credenciais nem um projeto Supabase já criado. Portanto, o deploy público depende de você criar o projeto e preencher as variáveis.
