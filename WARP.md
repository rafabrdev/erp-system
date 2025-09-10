# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## 🚀 Quick Start Commands

### Essential Development Commands
```bash
# Install dependencies (first time setup)
pnpm install

# Start all services in development mode
pnpm dev

# Start Docker services (MongoDB)
docker-compose -f docker-compose.dev.yml up -d

# Run tests across all workspaces
pnpm test

# Run linting
pnpm lint

# Build all packages
pnpm build

# Type checking
pnpm check-types
```

### Individual Workspace Commands
```bash
# API Backend
cd apps/api && pnpm dev           # Start API server (port 3001)
cd apps/api && pnpm test          # Run API tests
cd apps/api && pnpm build         # Build API

# Web Frontend
cd apps/web && pnpm dev           # Start Vite dev server (port 3000)
cd apps/web && pnpm test          # Run Jest unit tests
cd apps/web && pnpm test:e2e      # Run Playwright E2E tests
cd apps/web && pnpm test:coverage # Run tests with coverage report
cd apps/web && pnpm build         # Build React app
```

### Docker & Database Commands
```bash
# Docker Compose operations
docker-compose -f docker-compose.dev.yml up -d    # Start services
docker-compose -f docker-compose.dev.yml down     # Stop services
docker-compose -f docker-compose.dev.yml logs -f  # View logs
docker-compose -f docker-compose.dev.yml down -v  # Reset everything

# MongoDB access
docker exec -it erp-mongodb mongosh -u root -p rootpassword
# Then: use erp_dev
```

### Testing Commands
```bash
# Unit tests with Jest
pnpm test                          # Run all tests
pnpm test:watch                    # Watch mode
pnpm test:coverage                 # Coverage report

# E2E tests with Playwright
pnpm test:e2e                      # Headless mode
pnpm test:e2e:headed               # Headed mode (see browser)
pnpm test:e2e:ui                   # Interactive UI mode
pnpm test:e2e:debug                # Debug mode
pnpm test:e2e:codegen              # Generate test code
```

## 🏗️ Architecture Overview

### Monorepo Structure
This is a **Turborepo** monorepo using **pnpm workspaces**:

```
erp/
├── apps/
│   ├── api/           # Express.js backend with Socket.IO
│   └── web/           # React + Vite frontend with shadcn/ui
├── packages/
│   ├── ui/            # Shared React components
│   ├── eslint-config/ # Shared ESLint configurations
│   ├── tailwind-config/ # Shared Tailwind CSS config
│   └── typescript-config/ # Shared TypeScript configs
└── docker/            # Docker configurations
```

### Tech Stack
- **Backend**: Node.js + Express + Socket.IO (real-time)
- **Frontend**: React 18 + Vite + shadcn/ui + TailwindCSS
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT + bcrypt + refresh tokens
- **Testing**: Jest (unit) + Playwright (E2E)
- **Build**: Turborepo + pnpm + TypeScript

### Key Architectural Decisions

#### API Structure (`apps/api/src/`)
```
src/
├── config/        # Database and app configuration
├── controllers/   # Request handlers
├── middlewares/   # Auth, rate limiting, error handling
├── models/        # Mongoose schemas
├── routes/        # Express route definitions
├── services/      # Business logic layer
├── utils/         # Helpers and utilities
└── validators/    # Input validation schemas
```

#### Frontend Structure (`apps/web/src/`)
```
src/
├── components/    # React components (organized by feature)
├── contexts/      # React Context providers
├── hooks/         # Custom React hooks
├── services/      # API client services
├── stores/        # State management (Zustand/Context)
├── types/         # TypeScript type definitions
└── utils/         # Helper functions
```

## 🔐 RBAC System & Security

### Role Hierarchy
```typescript
// Role levels (ascending order of permissions)
type Role = 'client' | 'support' | 'admin' | 'master';

// Permission hierarchy:
// master > admin > support > client
```

### Authentication Flow
1. **Login**: POST `/api/auth/login` → JWT + Refresh Token
2. **Token Storage**: JWT in memory, Refresh in httpOnly cookie
3. **Route Protection**: 
   - Backend: `authenticate` middleware checks JWT
   - Frontend: `ProtectedRoute` component checks role permissions
4. **Token Refresh**: Auto-refresh when JWT expires

### Rate Limiting Strategy
```javascript
// Different limits for different endpoints
authRateLimiter:    5 req/min   // Login, register
strictRateLimiter:  3 req/15min // Password reset
generalRateLimiter: 20 req/min  // General API calls
```

### Frontend Route Protection
```typescript
// Using ProtectedRoute component
<ProtectedRoute 
  requiresAuth={true}
  requiresEmailVerified={true}
  allowedRoles={['admin', 'master']}
  minimumRole="support"
>
  <AdminDashboard />
</ProtectedRoute>
```

## 💬 Real-Time Chat Architecture (Sprint 3-4)

### Socket.IO Implementation Plan
```typescript
// Room-based architecture
// Room ID = Ticket ID
socket.join(`ticket:${ticketId}`);

// Event structure
{
  'message:send': { content, attachments },
  'message:delivered': { messageId, timestamp },
  'user:typing': { userId, isTyping },
  'user:presence': { userId, status }
}
```

### Message Persistence
- MongoDB collections: `messages`, `conversations`, `attachments`
- Soft delete for LGPD compliance
- Message encryption for sensitive data
- Read receipts tracking

### File Upload System
- Multer for multipart handling
- Local storage or S3 for production
- Virus scanning middleware
- Thumbnail generation for images
- Max file size: 5MB (configurable)

## 🧪 Testing Strategy

### Coverage Requirements
- **Minimum**: 80% for all metrics
- **Unit Tests**: Business logic, utilities, hooks
- **Integration Tests**: API endpoints, database operations
- **E2E Tests**: Critical user flows, RBAC scenarios

### Test File Patterns
```bash
# Unit/Integration tests (Jest)
src/**/*.test.ts
src/**/*.test.tsx
src/__tests__/**/*

# E2E tests (Playwright)
tests/**/*.spec.ts
```

### Mocking Strategy
```typescript
// API mocking for frontend tests
jest.mock('@/services/api');

// Auth store mocking
jest.mock('@/stores/authStore');
```

## 🐳 Docker Development Environment

### Services Configuration
```yaml
# docker-compose.dev.yml services:
- mongodb:  MongoDB 7.0 on port 27017
- api:      Node.js API on port 3001
- web:      React app on port 3000
```

### Environment Variables
```bash
# Copy .env.example to .env
cp .env.example .env

# Key variables:
MONGODB_URI=mongodb://localhost:27017/erp_dev
JWT_SECRET=your_secret_key
FRONTEND_URL=http://localhost:3000
```

### Health Checks
- MongoDB: `db.runCommand("ping")`
- API: GET `/health`
- Web: Vite dev server status

## 📈 Sprint Development Workflow

### Current Progress: Sprint 2 Complete (40%)

#### Sprint Breakdown
1. **Sprint 1** ✅: Foundation & Setup
2. **Sprint 2** ✅: Authentication & Authorization
3. **Sprint 3** 🔄: Real-time Chat Engine
4. **Sprint 4** 🔒: WhatsApp Integration
5. **Sprint 5** 🔒: Kanban CRM System
6. **Sprint 6** 🔒: Analytics Dashboard
7. **Sprint 7** 🔒: Production Deploy

### Branch Strategy
```bash
# Feature branches
git checkout -b sprint-3-chat
git checkout -b sprint-4-whatsapp

# Commit convention
feat(sprint-3): add Socket.IO server
fix(sprint-3): resolve chat room bug
test(sprint-3): add chat component tests
```

## 🔧 Common Development Tasks

### Adding a New API Endpoint
```typescript
// 1. Create controller (apps/api/src/controllers/featureController.ts)
export class FeatureController {
  async create(req: Request, res: Response) { }
}

// 2. Create route (apps/api/src/routes/feature.ts)
router.post('/', authenticate, authorize(['admin']), controller.create);

// 3. Register in server.ts
app.use('/api/feature', featureRoutes);
```

### Adding a Protected Frontend Route
```tsx
// In App.tsx or routes file
<Route 
  path="/admin" 
  element={
    <ProtectedRoute minimumRole="admin">
      <AdminPanel />
    </ProtectedRoute>
  } 
/>
```

### Creating a shadcn/ui Component
```bash
# shadcn/ui components should be added to packages/ui
cd packages/ui
# Then import and customize the component
```

## ⚠️ Known Issues & Troubleshooting

### Port Already in Use
```bash
# Kill process on port 3000 (Windows)
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Kill process on port 3001
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

### MongoDB Connection Issues
```bash
# Check if MongoDB container is running
docker ps | Select-String "mongodb"

# Restart MongoDB
docker-compose -f docker-compose.dev.yml restart mongodb

# Check logs
docker-compose -f docker-compose.dev.yml logs mongodb
```

### pnpm Install Failures
```bash
# Clear cache and reinstall
pnpm store prune
Remove-Item -Recurse -Force node_modules
pnpm install
```

### TypeScript Errors in Monorepo
```bash
# Rebuild TypeScript configs
pnpm clean
pnpm build --filter=@erp/typescript-config
pnpm dev
```

## 📚 Project Conventions

### API Response Format
```typescript
// Success response
{
  success: true,
  data: { ... },
  message: "Operation successful"
}

// Error response
{
  success: false,
  error: "Error message",
  details: { ... }
}
```

### Error Handling Pattern
```typescript
// Use express-async-errors
// Errors automatically caught by errorHandler middleware
throw new AppError('Message', 400);
```

### Database Schema Patterns
- Always include `createdAt`, `updatedAt`
- Use soft deletes with `deletedAt`
- UUID for public-facing IDs
- Indexes on frequently queried fields

### Frontend State Management
- Context API for auth state
- React Query for server state
- Local state for UI state
- Consider Zustand for complex client state

## 🔗 Important Resources

### Internal Documentation
- Sprint planning: `README_GAMIFIED.md`
- Docker setup: `docker/README.md`
- API routes: `apps/api/src/routes/`

### External Documentation
- [Turborepo Docs](https://turbo.build/repo/docs)
- [shadcn/ui Components](https://ui.shadcn.com)
- [Socket.IO Guide](https://socket.io/docs/v4/)
- [Playwright Testing](https://playwright.dev)
- [MongoDB with Mongoose](https://mongoosejs.com/docs/)

### Key Dependencies Versions
- Node.js: >=20.0.0
- pnpm: 9.0.0
- React: 18.3.1
- Express: 4.19.2
- MongoDB: 7.0
- TypeScript: 5.4.5

## 🎯 Performance Targets

### Frontend Performance
- Page Load: < 2s
- API Response: < 200ms
- Bundle Size: < 500KB
- Lighthouse Score: > 90

### Backend Performance
- API Latency: p95 < 200ms
- Concurrent Users: 1000+
- Message Throughput: 10k/min
- Database Queries: < 50ms

## 🚨 Security Checklist

### Authentication
- [x] JWT with secure secret
- [x] Refresh token rotation
- [x] bcrypt rounds >= 12
- [x] Rate limiting on auth endpoints

### API Security
- [x] Helmet.js for headers
- [x] CORS properly configured
- [x] Input validation with Zod
- [x] SQL injection prevention (using ODM)

### Frontend Security
- [x] XSS protection
- [x] HTTPS only in production
- [x] Secure cookie flags
- [x] Content Security Policy

## 💡 Development Tips

1. **Always run tests before committing**
   ```bash
   pnpm test && pnpm lint
   ```

2. **Use Turborepo's caching**
   - Builds are cached automatically
   - Use `--force` to bypass cache

3. **Monitor bundle size**
   ```bash
   cd apps/web && pnpm build
   # Check dist folder size
   ```

4. **Database migrations**
   - Create migration files in `apps/api/src/migrations/`
   - Run migrations before starting development

5. **API Documentation**
   - Document new endpoints in code comments
   - Update Postman/Insomnia collection

6. **Component Development**
   - Develop in isolation when possible
   - Consider Storybook for complex components

7. **Performance Monitoring**
   - Use React DevTools Profiler
   - Monitor API response times in logs
   - Check MongoDB query performance

<citations>
<document>
<document_type>RULE</document_type>
<document_id>KWCCf0CE6aNBIkafBFznx0</document_id>
</document>
</citations>
