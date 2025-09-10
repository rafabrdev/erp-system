// Script de inicialização do MongoDB
// Cria usuário específico para a aplicação com permissões limitadas

db = db.getSiblingDB('erp_dev');

// Criar usuário da aplicação
db.createUser({
  user: 'erpuser',
  pwd: 'erppass',
  roles: [
    {
      role: 'readWrite',
      db: 'erp_dev'
    }
  ]
});

// Criar coleções iniciais
db.createCollection('users');
db.createCollection('messages');
db.createCollection('conversations');
db.createCollection('tickets');

// Criar índices importantes
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ createdAt: -1 });
db.messages.createIndex({ conversationId: 1, createdAt: -1 });
db.tickets.createIndex({ status: 1, priority: -1, createdAt: -1 });

// Inserir usuário master inicial (senha: master123)
db.users.insertOne({
  name: 'Master Admin',
  email: 'master@erp.com',
  password: '$2a$12$LQKpQ8hBqK7EhG4M2Z9hXuFl1hYPeO8l9JgN9V5MNhSZ5dFJN8D9a',
  role: 'master',
  emailVerified: true,
  lgpdConsent: {
    accepted: true,
    acceptedAt: new Date(),
    ip: '127.0.0.1',
    userAgent: 'Initial Setup'
  },
  createdAt: new Date(),
  updatedAt: new Date()
});

print('✅ Banco de dados ERP inicializado com sucesso!');
print('📧 Usuário master criado: master@erp.com');
print('🔑 Senha inicial: master123');
print('⚠️  IMPORTANTE: Altere a senha após o primeiro login!');
