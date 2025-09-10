import mongoose from 'mongoose';

/**
 * Conecta ao banco de dados MongoDB
 * Implementa retry logic e tratamento de erros
 */
export async function connectDatabase(): Promise<void> {
  const maxRetries = 5;
  let retries = 0;

  const connect = async (): Promise<void> => {
    try {
      const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/erp_dev';
      
      // Configurações recomendadas para produção
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 10,
        minPoolSize: 2,
        socketTimeoutMS: 45000,
      });
      
      console.log('✅ MongoDB conectado com sucesso');
      console.log(`📍 Database: ${mongoose.connection.db?.databaseName}`);
      
      // Event listeners para monitoramento
      mongoose.connection.on('error', (err) => {
        console.error('❌ Erro no MongoDB:', err);
      });
      
      mongoose.connection.on('disconnected', () => {
        console.warn('⚠️ MongoDB desconectado');
        
        // Tentar reconectar se não estiver em shutdown
        if (process.env.NODE_ENV === 'production' && retries < maxRetries) {
          retries++;
          console.log(`🔄 Tentando reconectar... (${retries}/${maxRetries})`);
          setTimeout(connect, 5000);
        }
      });
      
      mongoose.connection.on('reconnected', () => {
        console.log('✅ MongoDB reconectado');
        retries = 0;
      });
      
    } catch (error) {
      console.error('❌ Erro ao conectar MongoDB:', error);
      
      if (retries < maxRetries) {
        retries++;
        console.log(`🔄 Tentando reconectar em 5 segundos... (${retries}/${maxRetries})`);
        setTimeout(connect, 5000);
      } else {
        console.error('❌ Falha ao conectar ao MongoDB após múltiplas tentativas');
        process.exit(1);
      }
    }
  };

  await connect();
}

/**
 * Desconecta do banco de dados MongoDB
 */
export async function disconnectDatabase(): Promise<void> {
  try {
    await mongoose.connection.close();
    console.log('👋 MongoDB desconectado');
  } catch (error) {
    console.error('❌ Erro ao desconectar MongoDB:', error);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 SIGINT recebido: fechando conexão MongoDB...');
  await disconnectDatabase();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 SIGTERM recebido: fechando conexão MongoDB...');
  await disconnectDatabase();
  process.exit(0);
});

export default {
  connectDatabase,
  disconnectDatabase,
};
