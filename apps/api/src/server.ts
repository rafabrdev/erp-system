import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import 'express-async-errors';

// Importação de configuração do banco de dados
import { connectDatabase } from './config/database';

// Importação de utilitários e middlewares
import { errorHandler } from './middlewares/errorHandler';
import { logger } from './utils/logger';
import { apiLimiter } from './middlewares/rateLimiter';

// Importação de rotas
import authRoutes from './routes/auth';

// Configuração do ambiente
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares de segurança
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// Middlewares de parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Rate limiting global para API
app.use('/api/', apiLimiter);

// Logging de requisições
app.use((req, _res, next) => {
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  next();
});

// Rota de health check
app.get('/health', (_req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Rota de teste da API
app.get('/api', (_req, res) => {
  res.json({ 
    message: 'API do ERP está funcionando!',
    version: '1.0.0'
  });
});

// Rotas da aplicação
app.use('/api/auth', authRoutes);

// TODO: Adicionar outras rotas
// app.use('/api/users', userRoutes);
// app.use('/api/tickets', ticketRoutes);
// app.use('/api/chat', chatRoutes);

// Middleware de tratamento de erros (deve ser o último)
app.use(errorHandler);

// Função para iniciar o servidor
async function startServer() {
  try {
    // Conectar ao MongoDB
    await connectDatabase();
    
    // Iniciar servidor Express
    app.listen(PORT, () => {
      console.log(`🚀 Servidor rodando na porta ${PORT}`);
      console.log(`📍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 URL: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Erro ao iniciar servidor:', error);
    process.exit(1);
  }
}

// Iniciar aplicação
startServer();
