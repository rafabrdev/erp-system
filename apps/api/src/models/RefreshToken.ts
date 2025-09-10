import {
  Model,
  DataTypes,
  Optional,
  BelongsToGetAssociationMixin,
  BelongsToSetAssociationMixin,
  BelongsToCreateAssociationMixin
} from 'sequelize';
import { sequelize } from '../config/database';
import { v4 as uuidv4 } from 'uuid';
import User from './User';

// RefreshToken attributes interface
export interface RefreshTokenAttributes {
  id: string;
  token: string;
  userId: string;
  expiresAt: Date;
  createdByIp?: string | null;
  revokedAt?: Date | null;
  revokedByIp?: string | null;
  replacedByToken?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

// RefreshToken creation attributes
export interface RefreshTokenCreationAttributes extends Optional<RefreshTokenAttributes,
  'id' | 'createdByIp' | 'revokedAt' | 'revokedByIp' | 'replacedByToken' | 'createdAt' | 'updatedAt'
> {}

// RefreshToken model class
export class RefreshToken extends Model<RefreshTokenAttributes, RefreshTokenCreationAttributes> implements RefreshTokenAttributes {
  public id!: string;
  public token!: string;
  public userId!: string;
  public expiresAt!: Date;
  public createdByIp?: string | null;
  public revokedAt?: Date | null;
  public revokedByIp?: string | null;
  public replacedByToken?: string | null;
  
  // Timestamps
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
  
  // Associations
  public readonly user?: User;
  public getUser!: BelongsToGetAssociationMixin<User>;
  public setUser!: BelongsToSetAssociationMixin<User, string>;
  public createUser!: BelongsToCreateAssociationMixin<User>;
  
  // Helper methods
  
  /**
   * Check if token is expired
   */
  public isExpired(): boolean {
    return this.expiresAt < new Date();
  }
  
  /**
   * Check if token is revoked
   */
  public isRevoked(): boolean {
    return this.revokedAt !== null;
  }
  
  /**
   * Check if token is active (not expired and not revoked)
   */
  public isActive(): boolean {
    return !this.isExpired() && !this.isRevoked();
  }
  
  /**
   * Revoke the token
   */
  public async revoke(ipAddress?: string, replacedByToken?: string): Promise<void> {
    this.revokedAt = new Date();
    this.revokedByIp = ipAddress || null;
    this.replacedByToken = replacedByToken || null;
    await this.save();
  }
  
  /**
   * Get token info for response
   */
  public toJSON(): Partial<RefreshTokenAttributes> {
    return {
      id: this.id,
      token: this.token,
      expiresAt: this.expiresAt,
      createdByIp: this.createdByIp,
      revokedAt: this.revokedAt,
      revokedByIp: this.revokedByIp,
      replacedByToken: this.replacedByToken,
      createdAt: this.createdAt
    };
  }
}

// Initialize the RefreshToken model
RefreshToken.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: () => uuidv4(),
      primaryKey: true,
      allowNull: false
    },
    token: {
      type: DataTypes.STRING(500),
      allowNull: false,
      unique: {
        name: 'refresh_tokens_token_unique',
        msg: 'Token must be unique'
      }
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false
    },
    createdByIp: {
      type: DataTypes.STRING(45),
      allowNull: true
    },
    revokedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    revokedByIp: {
      type: DataTypes.STRING(45),
      allowNull: true
    },
    replacedByToken: {
      type: DataTypes.STRING(500),
      allowNull: true
    }
  },
  {
    sequelize,
    modelName: 'RefreshToken',
    tableName: 'refresh_tokens',
    timestamps: true,
    indexes: [
      {
        fields: ['token']
      },
      {
        fields: ['userId']
      },
      {
        fields: ['expiresAt']
      },
      {
        fields: ['userId', 'expiresAt']
      }
    ]
  }
);

// Define associations
RefreshToken.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user'
});

User.hasMany(RefreshToken, {
  foreignKey: 'userId',
  as: 'refreshTokens'
});

export default RefreshToken;
