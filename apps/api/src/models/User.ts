import { Schema, model, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

// Interface para o documento do usuário
export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: 'client' | 'support' | 'admin' | 'master';
  emailVerified: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  active: boolean;
  lastLogin?: Date;
  loginAttempts: number;
  lockUntil?: Date;
  // LGPD
  lgpdConsent: {
    accepted: boolean;
    acceptedAt?: Date;
    ip?: string;
    userAgent?: string;
    version: string;
  };
  dataRetentionDate?: Date;
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  // Métodos
  comparePassword(candidatePassword: string): Promise<boolean>;
  isLocked(): boolean;
  incLoginAttempts(): Promise<void>;
  resetLoginAttempts(): Promise<void>;
}

// Schema do usuário
const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Nome é obrigatório'],
      trim: true,
      minlength: [2, 'Nome deve ter pelo menos 2 caracteres'],
      maxlength: [100, 'Nome deve ter no máximo 100 caracteres'],
    },
    email: {
      type: String,
      required: [true, 'Email é obrigatório'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/,
        'Por favor, forneça um email válido',
      ],
    },
    password: {
      type: String,
      required: [true, 'Senha é obrigatória'],
      minlength: [6, 'Senha deve ter pelo menos 6 caracteres'],
      select: false, // Não retorna por padrão
    },
    role: {
      type: String,
      enum: {
        values: ['client', 'support', 'admin', 'master'],
        message: 'Role inválido',
      },
      default: 'client',
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    active: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
    },
    // LGPD - Lei Geral de Proteção de Dados
    lgpdConsent: {
      accepted: {
        type: Boolean,
        required: [true, 'Consentimento LGPD é obrigatório'],
      },
      acceptedAt: Date,
      ip: String,
      userAgent: String,
      version: {
        type: String,
        default: '1.0',
      },
    },
    dataRetentionDate: {
      type: Date,
      default: function() {
        // Define retenção para 1 ano após criação
        const date = new Date();
        date.setFullYear(date.getFullYear() + 1);
        return date;
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Índices para performance
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ active: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ dataRetentionDate: 1 });

// Virtual para verificar se conta está bloqueada
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > new Date());
});

// Middleware: Hash da senha antes de salvar
userSchema.pre('save', async function(next) {
  // Só faz hash se a senha foi modificada
  if (!this.isModified('password')) return next();
  
  try {
    const rounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
    this.password = await bcrypt.hash(this.password, rounds);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Middleware: Atualizar LGPD consent timestamp
userSchema.pre('save', function(next) {
  if (this.isModified('lgpdConsent.accepted') && this.lgpdConsent.accepted) {
    this.lgpdConsent.acceptedAt = new Date();
  }
  next();
});

// Método: Comparar senhas
userSchema.methods.comparePassword = async function(
  candidatePassword: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    return false;
  }
};

// Método: Verificar se está bloqueado
userSchema.methods.isLocked = function(): boolean {
  return !!(this.lockUntil && this.lockUntil > new Date());
};

// Método: Incrementar tentativas de login
userSchema.methods.incLoginAttempts = async function(): Promise<void> {
  // Se já expirou o bloqueio, resetar
  if (this.lockUntil && this.lockUntil < new Date()) {
    return await this.updateOne({
      $set: { loginAttempts: 1 },
      $unset: { lockUntil: 1 },
    });
  }
  
  const updates: any = { $inc: { loginAttempts: 1 } };
  
  // Bloquear após 5 tentativas por 2 horas
  const maxAttempts = 5;
  const lockTime = 2 * 60 * 60 * 1000; // 2 horas
  
  if (this.loginAttempts + 1 >= maxAttempts && !this.isLocked()) {
    updates.$set = { lockUntil: new Date(Date.now() + lockTime) };
  }
  
  return await this.updateOne(updates);
};

// Método: Resetar tentativas de login
userSchema.methods.resetLoginAttempts = async function(): Promise<void> {
  return await this.updateOne({
    $set: { loginAttempts: 0, lastLogin: new Date() },
    $unset: { lockUntil: 1 },
  });
};

// Método estático: Encontrar usuários para exclusão (LGPD)
userSchema.statics.findUsersForDeletion = function() {
  return this.find({
    dataRetentionDate: { $lte: new Date() },
    active: false,
  });
};

// Método estático: Anonimizar dados do usuário (LGPD)
userSchema.statics.anonymizeUser = async function(userId: string) {
  return await this.findByIdAndUpdate(userId, {
    name: 'Usuário Removido',
    email: `removed_${userId}@anonymous.com`,
    password: 'REMOVED',
    active: false,
    lgpdConsent: {
      accepted: false,
      version: '1.0',
    },
  });
};

// Criar e exportar o modelo
export const User = model<IUser>('User', userSchema);

export default User;
