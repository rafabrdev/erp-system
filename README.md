# 🚀 ERP System - Multi-channel Support Platform

![Node.js](https://img.shields.io/badge/Node.js-20+-green)
![React](https://img.shields.io/badge/React-18.3-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)
![MongoDB](https://img.shields.io/badge/MongoDB-7.0-green)
![Docker](https://img.shields.io/badge/Docker-Ready-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

## 📋 Overview

A modern, scalable ERP system with real-time chat support, multi-channel integration (WhatsApp), and a Kanban-style CRM. Built with a microservices architecture using Turborepo for monorepo management.

### ✨ Key Features

- 🔐 **Advanced RBAC System** - 4-tier role hierarchy (Client, Support, Admin, Master)
- 💬 **Real-time Chat** - Socket.IO powered live communication
- 📱 **WhatsApp Integration** - Multi-channel support capabilities
- 📊 **Kanban CRM** - Visual pipeline management
- 🔒 **LGPD Compliant** - Full data privacy compliance
- 🎨 **Modern UI** - Built with shadcn/ui and Tailwind CSS
- 🚀 **High Performance** - Optimized with Turborepo caching
- 🧪 **Comprehensive Testing** - Jest & Playwright with 80%+ coverage

## 🏗️ Architecture

```
erp/
├── apps/
│   ├── api/              # Express.js + Socket.IO backend
│   └── web/              # React + Vite frontend
├── packages/
│   ├── ui/               # Shared UI components
│   ├── eslint-config/    # Shared ESLint configurations
│   ├── tailwind-config/  # Shared Tailwind configuration
│   └── typescript-config/# Shared TypeScript configurations
└── docker/               # Docker configurations
```

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **Database**: MongoDB 7.0 with Mongoose ODM
- **Real-time**: Socket.IO
- **Authentication**: JWT + bcrypt
- **Validation**: Zod

### Frontend
- **Framework**: React 18.3
- **Build Tool**: Vite
- **UI Library**: shadcn/ui
- **Styling**: Tailwind CSS v4
- **State Management**: Context API + React Query
- **Router**: React Router v6

### DevOps & Tools
- **Monorepo**: Turborepo
- **Package Manager**: pnpm 9.0
- **Containerization**: Docker & Docker Compose
- **CI/CD**: GitHub Actions
- **Testing**: Jest + Playwright
- **Code Quality**: ESLint + Prettier + Husky

## 🚀 Getting Started

### Prerequisites

- Node.js >= 20.0.0
- pnpm >= 9.0.0
- Docker Desktop
- Git

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/erp-system.git
cd erp-system
```

2. **Install dependencies**
```bash
pnpm install
```

3. **Setup environment variables**
```bash
cp .env.example .env
# Edit .env with your configurations
```

4. **Start Docker services**
```bash
docker-compose -f docker-compose.dev.yml up -d
```

5. **Run development servers**
```bash
pnpm dev
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- MongoDB: mongodb://localhost:27017

## 📝 Development

### Available Scripts

```bash
# Development
pnpm dev          # Start all services in development mode
pnpm build        # Build all packages
pnpm test         # Run tests
pnpm lint         # Run linting
pnpm format       # Format code with Prettier

# Docker
pnpm docker:up    # Start Docker services
pnpm docker:down  # Stop Docker services
pnpm docker:logs  # View Docker logs

# Individual workspaces
pnpm --filter @erp/api dev    # Start only API
pnpm --filter @erp/web dev    # Start only Web
```

### Git Workflow

We follow Git Flow:
- `main` - Production-ready code
- `develop` - Development branch
- `feature/*` - Feature branches
- `hotfix/*` - Hotfix branches
- `release/*` - Release branches

### Commit Convention

We use [Conventional Commits](https://www.conventionalcommits.org/):
```
feat(scope): add new feature
fix(scope): fix bug
docs(scope): update documentation
chore(scope): maintenance tasks
test(scope): add tests
```

## 🧪 Testing

### Unit Tests
```bash
pnpm test              # Run all tests
pnpm test:watch        # Watch mode
pnpm test:coverage     # Coverage report
```

### E2E Tests
```bash
pnpm test:e2e          # Run Playwright tests
pnpm test:e2e:ui       # Interactive mode
pnpm test:e2e:debug    # Debug mode
```

### Coverage Requirements
- Minimum: 80% for all metrics
- Unit Tests: Business logic, utilities, hooks
- Integration Tests: API endpoints, database operations
- E2E Tests: Critical user flows, RBAC scenarios

## 🔒 Security

### Authentication & Authorization
- JWT-based authentication with refresh tokens
- bcrypt password hashing (rounds >= 12)
- Role-based access control (RBAC)
- Rate limiting on sensitive endpoints

### Data Protection (LGPD)
- Explicit consent management
- Data minimization principles
- Encryption for sensitive data
- Right to erasure implementation
- Audit logging for compliance

### Security Features
- Helmet.js for secure headers
- CORS properly configured
- Input validation with Zod
- XSS protection
- CSRF protection
- SQL injection prevention (using ODM)

## 📊 Project Status

### Current Sprint Progress
```
Sprint 1 ✅ Foundation & Setup
Sprint 2 ✅ Authentication & Authorization
Sprint 3 🔄 Real-time Chat Engine (In Progress)
Sprint 4 🔒 WhatsApp Integration
Sprint 5 🔒 Kanban CRM System
Sprint 6 🔒 Analytics Dashboard
Sprint 7 🔒 Production Deployment
```

**Overall Progress**: 40% Complete

## 🤝 Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

### Development Guidelines

1. **Code Quality**
   - Follow ESLint rules
   - Write tests for new features
   - Maintain >80% test coverage
   - Document complex logic

2. **Pull Request Process**
   - Create feature branch from `develop`
   - Write descriptive commit messages
   - Update documentation
   - Request review from team members
   - Ensure CI/CD passes

## 📈 Performance Targets

### Frontend
- Page Load: < 2s
- API Response: < 200ms
- Bundle Size: < 500KB
- Lighthouse Score: > 90

### Backend
- API Latency: p95 < 200ms
- Concurrent Users: 1000+
- Message Throughput: 10k/min
- Database Queries: < 50ms

## 🐳 Docker Support

### Development Environment
```bash
docker-compose -f docker-compose.dev.yml up -d
```

### Production Build
```bash
docker build -t erp-api ./apps/api
docker build -t erp-web ./apps/web
```

## 📚 Documentation

- [API Documentation](./docs/API.md)
- [Architecture Guide](./docs/ARCHITECTURE.md)
- [Development Guide](./WARP.md)
- [Deployment Guide](./docs/DEPLOYMENT.md)

## 🆘 Troubleshooting

### Common Issues

**Port Already in Use**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**MongoDB Connection Issues**
```bash
docker-compose -f docker-compose.dev.yml restart mongodb
docker-compose -f docker-compose.dev.yml logs mongodb
```

**pnpm Install Failures**
```bash
pnpm store prune
Remove-Item -Recurse -Force node_modules
pnpm install
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Team

- **Rafael França** - Lead Developer - [@rafapokasdev](https://github.com/rafapokasdev)

## 🙏 Acknowledgments

- shadcn/ui for the beautiful component library
- Turborepo team for the amazing monorepo tool
- The open-source community for continuous inspiration

---

Built with ❤️ using modern web technologies

**Need help?** Check our [documentation](./docs) or open an [issue](https://github.com/yourusername/erp-system/issues)
