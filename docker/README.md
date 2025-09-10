# 🐳 Docker Configuration for ERP System

This directory contains the Docker configuration for the ERP system's database infrastructure.

## 📋 Prerequisites

- Docker Desktop installed and running
- Docker Compose v2.0 or higher
- At least 2GB of free disk space

## 🚀 Quick Start

1. **Navigate to the docker directory:**
   ```bash
   cd docker
   ```

2. **Copy the environment variables (if not exists):**
   ```bash
   cp .env.example .env
   ```

3. **Start the services:**
   ```bash
   docker-compose up -d
   ```

4. **Check if services are running:**
   ```bash
   docker-compose ps
   ```

## 🛠️ Services

### MariaDB Database
- **Container Name:** erp_mariadb
- **Port:** 3306 (default)
- **Database:** erp_database
- **User:** erp_user
- **Password:** erp_pass_2024 (change in production!)

### Adminer (Database Management UI)
- **Container Name:** erp_adminer
- **Port:** 8080
- **URL:** http://localhost:8080
- **Theme:** Dracula

## 📂 Directory Structure

```
docker/
├── docker-compose.yml     # Docker Compose configuration
├── .env                    # Environment variables
├── README.md              # This file
└── mariadb/
    ├── init.sql           # Initial database schema
    ├── backup.sh          # Backup script
    └── backup/            # Backup storage directory
```

## 🔧 Common Commands

### Start services
```bash
docker-compose up -d
```

### Stop services
```bash
docker-compose down
```

### View logs
```bash
docker-compose logs -f
```

### View specific service logs
```bash
docker-compose logs -f mariadb
docker-compose logs -f adminer
```

### Restart services
```bash
docker-compose restart
```

### Remove everything (including volumes)
```bash
docker-compose down -v
```

## 💾 Database Backup

### Manual backup
```bash
docker exec erp_mariadb mysqldump -uerp_user -perp_pass_2024 erp_database > backup.sql
```

### Using the backup script
```bash
chmod +x mariadb/backup.sh
./mariadb/backup.sh
```

### Restore from backup
```bash
docker exec -i erp_mariadb mysql -uerp_user -perp_pass_2024 erp_database < backup.sql
```

## 🔐 Security Notes

⚠️ **IMPORTANT:** The default passwords are for development only!

Before deploying to production:
1. Change all default passwords in `.env`
2. Use strong, unique passwords
3. Never commit `.env` files with production credentials
4. Enable SSL/TLS for database connections
5. Restrict database access by IP when possible

## 🗄️ Database Schema

The initial schema includes:

### Tables
- **users** - User management with RBAC support
- **refresh_tokens** - JWT refresh token storage
- **audit_logs** - LGPD compliance audit trail
- **rate_limits** - API rate limiting
- **user_consents** - LGPD consent tracking

### Features
- Soft delete support
- UUID primary keys
- Automatic timestamps
- Full-text search indexes
- Stored procedures for maintenance
- Views for analytics

### Default User
- **Email:** master@erp.local
- **Password:** Master@2024 (change immediately!)
- **Role:** master

## 🔍 Accessing the Database

### Via Adminer
1. Open http://localhost:8080
2. Login with:
   - **System:** MySQL
   - **Server:** mariadb
   - **Username:** erp_user
   - **Password:** erp_pass_2024
   - **Database:** erp_database

### Via Command Line
```bash
docker exec -it erp_mariadb mysql -uerp_user -perp_pass_2024 erp_database
```

### Via Application
Use the connection string:
```
mysql://erp_user:erp_pass_2024@localhost:3306/erp_database
```

## 📊 Monitoring

### Check database status
```bash
docker exec erp_mariadb mysqladmin -uerp_user -perp_pass_2024 status
```

### View active connections
```bash
docker exec erp_mariadb mysql -uerp_user -perp_pass_2024 -e "SHOW PROCESSLIST;"
```

### Check database size
```bash
docker exec erp_mariadb mysql -uerp_user -perp_pass_2024 -e "SELECT table_schema AS 'Database', ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS 'Size (MB)' FROM information_schema.TABLES WHERE table_schema = 'erp_database' GROUP BY table_schema;"
```

## 🆘 Troubleshooting

### Container won't start
```bash
# Check logs
docker-compose logs mariadb

# Check if port is already in use
netstat -an | grep 3306
```

### Can't connect to database
```bash
# Check if container is running
docker ps | grep erp_mariadb

# Test connection
docker exec erp_mariadb mysql -uerp_user -perp_pass_2024 -e "SELECT 1;"
```

### Reset everything
```bash
# Stop and remove all containers and volumes
docker-compose down -v

# Start fresh
docker-compose up -d
```

## 📚 Additional Resources

- [MariaDB Documentation](https://mariadb.org/documentation/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Adminer Documentation](https://www.adminer.org/)

## 📝 License

This configuration is part of the ERP system project.
