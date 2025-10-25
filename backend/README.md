# 🏰 Tribal Wars - Backend

Backend completo para o jogo Tribal Wars com Node.js, Express e MongoDB.

## 🚀 Deploy no Railway (GRÁTIS)

### Passo 1: Criar conta MongoDB Atlas (Database GRÁTIS)

1. Vai para [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)
2. Cria uma conta grátis
3. Cria um novo Cluster (escolhe FREE tier M0)
4. Vai em "Database Access" → "Add New Database User"
   - Username: `tribal_admin`
   - Password: (gera uma password forte e guarda!)
5. Vai em "Network Access" → "Add IP Address" → "Allow Access from Anywhere" (0.0.0.0/0)
6. Vai em "Database" → "Connect" → "Connect your application"
7. Copia a Connection String: `mongodb+srv://tribal_admin:<password>@...`

### Passo 2: Deploy no Railway

1. Vai para [Railway.app](https://railway.app/)
2. Faz login com GitHub
3. Clica em "New Project" → "Deploy from GitHub repo"
4. Seleciona este repositório (ou faz upload dos arquivos)
5. Vai em "Variables" e adiciona:
   ```
   MONGODB_URI=mongodb+srv://tribal_admin:SUA_PASSWORD@cluster.mongodb.net/tribalwars
   JWT_SECRET=tribal_wars_secret_key_super_seguro_2024
   NODE_ENV=production
   ```
6. Clica em "Deploy"
7. Depois do deploy, copia a URL (ex: `https://seu-app.railway.app`)

### Passo 3: Testar API

Abre no browser: `https://seu-app.railway.app/`

Deves ver:
```json
{
  "message": "⚔️ Tribal Wars API está rodando!",
  "version": "1.0.0"
}
```

## 📡 Endpoints da API

### Autenticação
- `POST /api/auth/register` - Criar conta
- `POST /api/auth/login` - Fazer login
- `GET /api/auth/me` - Obter dados do usuário

### Aldeia
- `GET /api/village` - Ver aldeia
- `POST /api/village/build` - Construir edifício
- `GET /api/village/map` - Ver mapa
- `POST /api/village/daily-bonus` - Coletar bônus diário

### Tropas
- `GET /api/troops` - Ver tropas
- `POST /api/troops/train` - Treinar tropas

### Batalha
- `GET /api/battle/npc-villages` - Ver aldeias NPC
- `POST /api/battle/attack-npc` - Atacar NPC
- `POST /api/battle/attack-player` - Atacar jogador
- `GET /api/battle/history` - Histórico de batalhas

### Rankings
- `GET /api/ranking/points` - Top por pontos
- `GET /api/ranking/attackers` - Top atacantes
- `GET /api/ranking/defenders` - Top defensores
- `GET /api/ranking/level` - Top níveis

## ⏱️ Cron Jobs Automáticos

- **A cada 1 minuto**: Produção de recursos + Atualizar construções/tropas
- **A cada 30 minutos**: Eventos aleatórios
- **A cada dia (00:00)**: Reset de bônus diário

## 🛠️ Desenvolvimento Local

```bash
# Instalar dependências
npm install

# Criar arquivo .env
cp .env.example .env
# (Edita o .env com tuas credenciais)

# Rodar servidor
npm start

# Ou com hot-reload
npm run dev
```

## 📦 Tecnologias

- **Node.js** + **Express** - Backend
- **MongoDB** + **Mongoose** - Database
- **JWT** - Autenticação
- **node-cron** - Jobs automáticos
- **bcryptjs** - Hash de passwords

## 🔒 Segurança

- Passwords encriptadas com bcrypt
- Autenticação JWT
- Validação de inputs
- CORS configurado
- Helmet para headers de segurança

---

**Pronto! Backend completo e rodando! 🎉**

Agora vai para a pasta `frontend/` para fazer deploy do site!
