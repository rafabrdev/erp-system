import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useAuthStore } from './stores/authStore';

// Páginas públicas
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { AccessDeniedPage } from './pages/AccessDeniedPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';

// Componentes de proteção de rotas
import {
  ProtectedRoute,
  AuthRequired,
  SupportRoute,
  AdminRoute,
  MasterRoute,
} from './components/auth/ProtectedRoute';

// Páginas protegidas (placeholder por enquanto)
function DashboardPage() {
  const { user } = useAuthStore();
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p>Bem-vindo, {user?.name}!</p>
      <p>Role: {user?.role}</p>
    </div>
  );
}

function ProfilePage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Meu Perfil</h1>
    </div>
  );
}

function TicketsPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Tickets de Suporte</h1>
    </div>
  );
}

function AdminPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Painel Administrativo</h1>
    </div>
  );
}

function MasterPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Configurações Master</h1>
    </div>
  );
}

export function App() {
  const { initialize } = useAuthStore();

  // Inicializa o auth store na montagem do app
  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <>
      <BrowserRouter>
        <Routes>
          {/* Rotas públicas */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/access-denied" element={<AccessDeniedPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />

          {/* Rotas protegidas - Requer autenticação */}
          <Route
            path="/dashboard"
            element={
              <AuthRequired>
                <DashboardPage />
              </AuthRequired>
            }
          />
          <Route
            path="/profile"
            element={
              <AuthRequired>
                <ProfilePage />
              </AuthRequired>
            }
          />

          {/* Rotas para Suporte ou superior */}
          <Route
            path="/tickets"
            element={
              <SupportRoute>
                <TicketsPage />
              </SupportRoute>
            }
          />

          {/* Rotas para Admin ou superior */}
          <Route
            path="/admin/*"
            element={
              <AdminRoute>
                <Routes>
                  <Route index element={<AdminPage />} />
                  <Route path="users" element={<div>Gerenciar Usuários</div>} />
                  <Route path="reports" element={<div>Relatórios</div>} />
                </Routes>
              </AdminRoute>
            }
          />

          {/* Rotas exclusivas para Master */}
          <Route
            path="/master/*"
            element={
              <MasterRoute>
                <Routes>
                  <Route index element={<MasterPage />} />
                  <Route path="system" element={<div>Configurações do Sistema</div>} />
                  <Route path="logs" element={<div>Logs do Sistema</div>} />
                </Routes>
              </MasterRoute>
            }
          />

          {/* Redirect padrão para login */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>

      {/* Toast notifications */}
      <Toaster 
        position="top-right"
        richColors
        closeButton
        expand={false}
        theme="system"
      />
    </>
  );
}
