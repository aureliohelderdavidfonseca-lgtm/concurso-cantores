# Sistema de Votação - Concurso de Cantores de Igrejas

Sistema profissional de votação web para concursos de cantores de igrejas, desenvolvido com Next.js 14, TypeScript, Tailwind CSS e Supabase.

## 🚀 Funcionalidades

### Página Pública
- ✅ Design premium tipo The Voice (fundo escuro, detalhes dourados)
- ✅ 100% responsivo para telemóvel
- ✅ Grelha de cantores com fotos, vídeos e descrições
- ✅ Sistema de votação com validação de telefone (Angola: 9 dígitos, começar com 9)
- ✅ Modal de vídeo do YouTube
- ✅ **Gráfico de barras ao vivo com ranking em tempo real**
- ✅ Confetti ao votar com sucesso
- ✅ Proteção contra votos duplicados (1 voto por telefone por cantor)
- ✅ Estado de votação (aberta/fechada) controlado pelo admin
- ✅ Exibição da igreja de cada cantor

### Página de Resultados Finais (/resultados)
- ✅ Só acessível quando a votação está fechada
- ✅ **Secção do VENCEDOR com foto grande, coroa e confetti**
- ✅ **Pódio visual com 1º, 2º e 3º lugar**
- ✅ **Gráfico de barras completo com todos os candidatos**
- ✅ Tabela oficial de resultados para exibição na gala
- ✅ Exportar resultados para CSV
- ✅ Funcionalidade de impressão
- ✅ Atualização em tempo real

### Painel Admin
- ✅ Login seguro com Supabase Auth
- ✅ Dashboard com estatísticas (total de votos, candidatos, estado)
- ✅ CRUD completo de candidatos (criar, editar, apagar, ativar/desativar)
- ✅ Upload de fotos para Supabase Storage ou URL externa
- ✅ Controlo da votação (abrir/fechar)
- ✅ Controlo da visibilidade do ranking
- ✅ **Gráfico de barras em tempo real (sempre visível para admin)**
- ✅ **Botão para pré-visualizar página de resultados**
- ✅ Ranking em tempo real (só admin)
- ✅ Destaque automático do vencedor quando votação fechada
- ✅ Zerar todos os votos com confirmação
- ✅ Exportar resultados para CSV
- ✅ Atualização em tempo real com Supabase Realtime
- ✅ Campo "Igreja" em vez de "Província"

### Segurança
- ✅ Row Level Security (RLS) no Supabase
- ✅ Políticas de acesso granulares
- ✅ Validação no servidor (não só no frontend)
- ✅ 1 voto por telefone por cantor (UNIQUE constraint)
- ✅ Apenas NEXT_PUBLIC_SUPABASE_ANON_KEY no frontend

## 📋 Pré-requisitos

- Node.js 18+ instalado
- Conta no [Supabase](https://supabase.com) (grátis)
- Conta na [Vercel](https://vercel.com) (opcional, para deploy)

## 🛠️ Instalação

### 1. Criar Projeto no Supabase

1. Aceda a [https://supabase.com](https://supabase.com)
2. Clique em "New Project"
3. Preencha:
   - **Name**: concurso-cantores (ou o nome que preferir)
   - **Database Password**: escolha uma senha forte e guarde-a
   - **Region**: escolha a região mais próxima de Angola (ex: South Africa)
4. Clique em "Create new project"
5. Aguarde o projeto ser criado (pode demorar 1-2 minutos)

### 2. Configurar a Base de Dados

1. No painel do Supabase, aceda a **SQL Editor** (ícone de terminal no menu lateral)
2. Clique em "New Query"
3. Copie todo o conteúdo do arquivo `supabase/schema.sql`
4. Cole no SQL Editor
5. Clique em **RUN** (botão azul no canto inferior direito)
6. Verifique se aparece "Success. No rows returned"

### 3. Criar Bucket de Storage

1. No painel do Supabase, aceda a **Storage** (ícone de disco no menu lateral)
2. Clique em "Create a new bucket"
3. Preencha:
   - **Name**: `fotos-cantores`
   - **Public bucket**: marque a caixa (para permitir acesso público às fotos)
4. Clique em "Create bucket"
5. Clique no bucket criado
6. Vá para **Policies**
7. Clique em "New Policy"
8. Selecione "For full customization" e clique em "Next"
9. Crie a seguinte política para leitura pública:

```sql
-- Política para leitura pública
CREATE POLICY "Público pode ver fotos"
ON storage.objects FOR SELECT
TO anon
USING (bucket_id = 'fotos-cantores');
```

10. Crie a política para upload apenas pelo admin:

```sql
-- Política para upload pelo admin
CREATE POLICY "Admin pode fazer upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'fotos-cantores');

-- Política para update/delete pelo admin
CREATE POLICY "Admin pode gerir fotos"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'fotos-cantores');

CREATE POLICY "Admin pode apagar fotos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'fotos-cantores');
```

### 4. Criar Utilizador Admin

1. No painel do Supabase, aceda a **Authentication** (ícone de chave no menu lateral)
2. Clique em "Add User"
3. Preencha:
   - **Email**: o email do admin (ex: admin@seusite.com)
   - **Password**: uma senha forte
   - **Auto Confirm User**: marque a caixa
4. Clique em "Add User"
5. **IMPORTANTE**: Guarde o email e senha do admin - vai precisar deles!

### 5. Copiar Chaves do Supabase

1. No painel do Supabase, aceda a **Project Settings** (ícone de engrenagem no menu lateral)
2. Clique em **API**
3. Copie:
   - **Project URL**: algo como `https://xxxxxxxxxxxxx.supabase.co`
   - **anon public**: algo como `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

### 6. Configurar o Projeto Local

1. Clone ou baixe este projeto
2. Navegue até a pasta do projeto:
   ```bash
   cd concurso-cantores
   ```
3. Instale as dependências:
   ```bash
   npm install
   ```
4. Crie o arquivo `.env.local` (veja abaixo) e cole as chaves do Supabase
5. Execute o projeto em desenvolvimento:
   ```bash
   npm run dev
   ```
6. Aceda a [http://localhost:3000](http://localhost:3000)

### 7. Configurar Variáveis de Ambiente

Crie um arquivo `.env.local` na raiz do projeto com o seguinte conteúdo:

```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon-aqui
```

Substitua os valores pelos que copiou do Supabase.

## 🌐 Deploy na Vercel

### 1. Preparar para Deploy

1. No terminal, pare o servidor (Ctrl+C)
2. Faça build do projeto:
   ```bash
   npm run build
   ```
3. Verifique se não há erros

### 2. Deploy na Vercel

1. Aceda a [https://vercel.com](https://vercel.com)
2. Faça login ou crie uma conta
3. Clique em "Add New" > "Project"
4. Conecte com o seu repositório (GitHub, GitLab, etc.) ou faça upload manual
5. Configure:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
6. Clique em "Add Environment Variables" e adicione:
   - `NEXT_PUBLIC_SUPABASE_URL`: seu Project URL do Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: sua anon key do Supabase
7. Clique em "Deploy"
8. Aguarde o deploy (pode demorar 2-3 minutos)

### 3. Após o Deploy

1. A Vercel vai fornecer um URL público (ex: `https://concurso-cantores.vercel.app`)
2. Teste o site público
3. Teste o painel admin em `https://seu-site.vercel.app/admin/login`
4. Faça login com o email e senha do admin que criou no Supabase

## 📦 Entrega ao Cliente

### Informações a Fornecer

**Link Público:**
```
https://seu-site.vercel.app
```

**Link do Painel Admin:**
```
https://seu-site.vercel.app/admin/login
```

**Credenciais do Admin:**
```
Email: admin@seusite.com
Senha: [a senha que definiu]
```

### Instruções para o Cliente

1. **Aceder ao Painel Admin:**
   - Vá ao link `/admin/login`
   - Faça login com as credenciais fornecidas

2. **Cadastrar Candidatos:**
   - No painel admin, clique em "+ Cadastrar Novo Candidato"
   - Preencha os dados (nome, foto, vídeo, descrição, **igreja**)
   - Pode fazer upload da foto ou colar uma URL
   - Defina a ordem de exibição
   - Marque "Ativo" para aparecer na página pública

3. **Controlar a Votação:**
   - Clique em "Abrir Votação" para permitir votos
   - Clique em "Fechar Votação" para impedir novos votos e publicar resultados
   - Use "Mostrar/Ocultar Ranking" para controlar a visibilidade
   - Quando a votação estiver fechada, o vencedor aparece automaticamente

4. **Ver Resultados Finais:**
   - Quando a votação estiver fechada, acesse `/resultados`
   - O vencedor é destacado com coroa e confetti
   - O pódio mostra 1º, 2º e 3º lugar
   - O gráfico completo mostra todos os candidatos
   - Use "Exportar CSV" ou "Imprimir" para os resultados da gala

5. **Gerir Candidatos:**
   - Edite informações de qualquer candidato
   - Ative/desative candidatos sem apagar
   - Apague candidatos se necessário

6. **Pré-visualizar Resultados:**
   - No painel admin, clique em "Ver Página de Resultados"
   - Isto abre a página de resultados em nova aba
   - Útil para verificar antes de publicar

## 🎨 Personalização

### Alterar Cores

Edite `tailwind.config.ts` para alterar as cores:

```typescript
colors: {
  gold: {
    // Altere os valores hexadecimais
    500: '#f59e0b', // Cor principal
    // ...
  },
}
```

### Alterar Título do Concurso

1. Faça login no painel admin
2. O título pode ser alterado diretamente na interface (funcionalidade a implementar)
3. Ou altere diretamente no Supabase SQL Editor:

```sql
UPDATE configuracoes 
SET titulo_concurso = 'Seu Título Aqui' 
WHERE id = 1;
```

## 🔧 Troubleshooting

### Erro: "Já votaste neste cantor com este número"

- Isto é normal - é a proteção contra votos duplicados
- Cada número só pode votar uma vez em cada cantor

### Erro: "Telefone inválido"

- O telefone deve ter exatamente 9 dígitos
- Deve começar com 9 (ex: 923456789)

### Fotos não aparecem

- Verifique se o bucket `fotos-cantores` está público
- Verifique as políticas de storage no Supabase
- Verifique se a URL da foto está correta

### Votação não funciona

- Verifique se a votação está aberta no painel admin
- Verifique se o cantor está ativo
- Verifique as políticas RLS na tabela votos

### Erro ao fazer upload

- Verifique se o bucket `fotos-cantores` existe
- Verifique as políticas de storage para upload
- Verifique se o usuário está autenticado como admin

## 📝 Estrutura do Projeto

```
concurso-cantores/
├── app/
│   ├── admin/
│   │   ├── login/
│   │   │   └── page.tsx          # Página de login admin
│   │   └── page.tsx              # Painel admin
│   ├── globals.css               # Estilos globais
│   ├── layout.tsx                # Layout principal
│   └── page.tsx                  # Página pública
├── components/
│   ├── CantorForm.tsx            # Formulário de cantor
│   ├── VideoModal.tsx            # Modal de vídeo
│   └── VotarModal.tsx            # Modal de votação
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Client Supabase browser
│   │   └── server.ts             # Funções server Supabase
│   ├── types.ts                  # Tipos TypeScript
│   └── utils.ts                  # Utilitários
├── supabase/
│   └── schema.sql                # Schema da base de dados
├── .env.local                    # Variáveis de ambiente (não commitar)
├── .env.example                  # Exemplo de variáveis de ambiente
├── package.json                  # Dependências
├── tsconfig.json                 # Configuração TypeScript
├── tailwind.config.ts            # Configuração Tailwind
├── next.config.mjs               # Configuração Next.js
└── README.md                     # Este arquivo
```

## 🤝 Suporte

Se precisar de ajuda:
- Verifique a documentação do [Supabase](https://supabase.com/docs)
- Verifique a documentação do [Next.js](https://nextjs.org/docs)
- Verifique a documentação do [Tailwind CSS](https://tailwindcss.com/docs)

## 📄 Licença

Este projeto foi desenvolvido para uso comercial. Todos os direitos reservados.

---

Desenvolvido com ❤️ usando Next.js, Supabase e Tailwind CSS
