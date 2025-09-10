import {
  Model,
  DataTypes,
  Optional,
  Association,
  HasManyGetAssociationsMixin,
  HasManyAddAssociationMixin,
  HasManyHasAssociationMixin,
  HasManyCountAssociationsMixin,
  HasManyCreateAssociationMixin
} from 'sequelize';
import { sequelize } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

// User role enum
export enum UserRole {
  CLIENT = 'client',
  SUPPORT = 'support',
  ADMIN = 'admin',
  MASTER = 'master'
}

// User attributes interface
export interface UserAttributes {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  emailVerificationToken?: string | null;
  passwordResetToken?: string | null;
  passwordResetExpires?: Date | null;
  lastLogin?: Date | null;
  loginAttempts: number;
  lockedUntil?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

// User creation attributes (optional fields for creation)
export interface UserCreationAttributes extends Optional<UserAttributes, 
  'id' | 'isActive' | 'emailVerified' | 'emailVerificationToken' | 
  'passwordResetToken' | 'passwordResetExpires' | 'lastLogin' | 
  'loginAttempts' | 'lockedUntil' | 'createdAt' | 'updatedAt' | 'deletedAt'
> {}

// User model class
export class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  public id!: string;
  public name!: string;
  public email!: string;
  public password!: string;
  public role!: UserRole;
  public isActive!: boolean;
  public emailVerified!: boolean;
  public emailVerificationToken?: string | null;
  public passwordResetToken?: string | null;
  public passwordResetExpires?: Date | null;
  public lastLogin?: Date | null;
  public loginAttempts!: number;
  public lockedUntil?: Date | null;
  
  // Timestamps
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
  public readonly deletedAt?: Date | null;
  
  // Associations will be defined here
  public static associations: {
    // Define associations here when needed
  };
  
  // Helper methods
  
  /**
   * Check if user account is locked
   */
  public isLocked(): boolean {
    if (!this.lockedUntil) return false;
    return this.lockedUntil > new Date();
  }
  
  /**
   * Lock user account for specified minutes
   */
  public async lockAccount(minutes: number = 30): Promise<void> {
    const lockUntil = new Date();
    lockUntil.setMinutes(lockUntil.getMinutes() + minutes);
    
    this.lockedUntil = lockUntil;
    this.loginAttempts = 0;
    await this.save();
  }
  
  /**
   * Reset login attempts
   */
  public async resetLoginAttempts(): Promise<void> {
    this.loginAttempts = 0;
    this.lockedUntil = null;
    await this.save();
  }
  
  /**
   * Increment login attempts
   */
  public async incrementLoginAttempts(): Promise<void> {
    this.loginAttempts += 1;
    
    // Lock account after 5 failed attempts
    if (this.loginAttempts >= 5) {
      await this.lockAccount(30); // Lock for 30 minutes
    } else {
      await this.save();
    }
  }
  
  /**
   * Update last login timestamp
   */
  public async updateLastLogin(): Promise<void> {
    this.lastLogin = new Date();
    await this.save();
  }
  
  /**
   * Check if user has higher or equal role
   */
  public hasRole(role: UserRole): boolean {
    const roleHierarchy: Record<UserRole, number> = {
      [UserRole.CLIENT]: 1,
      [UserRole.SUPPORT]: 2,
      [UserRole.ADMIN]: 3,
      [UserRole.MASTER]: 4
    };
    
    return roleHierarchy[this.role] >= roleHierarchy[role];
  }
  
  /**
   * Get user's public profile (without sensitive data)
   */
  public toPublicJSON(): Partial<UserAttributes> {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      role: this.role,
      isActive: this.isActive,
      emailVerified: this.emailVerified,
      lastLogin: this.lastLogin,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

// Initialize the User model
User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: () => uuidv4(),
      primaryKey: true,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'Name is required'
        },
        len: {
          args: [2, 255],
          msg: 'Name must be between 2 and 255 characters'
        }
      }
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: {
        name: 'users_email_unique',
        msg: 'Email address already in use'
      },
      validate: {
        isEmail: {
          msg: 'Invalid email address'
        },
        notEmpty: {
          msg: 'Email is required'
        }
      }
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'Password is required'
        },
        len: {
          args: [60, 255],
          msg: 'Password hash must be between 60 and 255 characters'
        }
      }
    },
    role: {
      type: DataTypes.ENUM(...Object.values(UserRole)),
      allowNull: false,
      defaultValue: UserRole.CLIENT,
      validate: {
        isIn: {
          args: [Object.values(UserRole)],
          msg: 'Invalid role'
        }
      }
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    emailVerified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    emailVerificationToken: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    passwordResetToken: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    passwordResetExpires: {
      type: DataTypes.DATE,
      allowNull: true
    },
    lastLogin: {
      type: DataTypes.DATE,
      allowNull: true
    },
    loginAttempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    lockedUntil: {
      type: DataTypes.DATE,
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    timestamps: true,
    paranoid: true, // Enable soft deletes
    indexes: [
      {
        fields: ['email']
      },
      {
        fields: ['role']
      },
      {
        fields: ['deletedAt']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['email', 'isActive']
      }
    ],
    hooks: {
      // Hook to convert email to lowercase before saving
      beforeSave: (user: User) => {
        if (user.email) {
          user.email = user.email.toLowerCase().trim();
        }
      },
      
      // Hook to clean up sensitive tokens after certain operations
      afterUpdate: (user: User) => {
        // Clear verification token after email is verified
        if (user.emailVerified && user.emailVerificationToken) {
          user.emailVerificationToken = null;
        }
        
        // Clear password reset token if it has expired
        if (user.passwordResetExpires && user.passwordResetExpires < new Date()) {
          user.passwordResetToken = null;
          user.passwordResetExpires = null;
        }
      }
    }
  }
);

export default User;
