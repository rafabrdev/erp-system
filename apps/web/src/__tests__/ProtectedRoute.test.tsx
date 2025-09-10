import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuthStore } from '@/stores/authStore';
import { User } from '@/types/auth';

// Mock the auth store
jest.mock('@/stores/authStore');

const mockUseAuthStore = useAuthStore as jest.MockedFunction<typeof useAuthStore>;

describe('ProtectedRoute', () => {
  const mockUser: User = {
    id: '1',
    email: 'test@example.com',
    name: 'Test User',
    role: 'client',
    emailVerified: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01',
    active: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Authentication checks', () => {
    it('should show loading when auth is loading', () => {
      mockUseAuthStore.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isLoading: true,
      } as any);

      render(
        <MemoryRouter>
          <ProtectedRoute>
            <div>Protected Content</div>
          </ProtectedRoute>
        </MemoryRouter>
      );

      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
      // Check for loading spinner
      expect(document.querySelector('.animate-spin')).toBeInTheDocument();
    });

    it('should redirect to login when not authenticated', () => {
      mockUseAuthStore.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Protected Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Login Page')).toBeInTheDocument();
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });

    it('should show content when authenticated', () => {
      mockUseAuthStore.mockReturnValue({
        user: mockUser,
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter>
          <ProtectedRoute requiresAuth={true} requiresEmailVerified={false}>
            <div>Protected Content</div>
          </ProtectedRoute>
        </MemoryRouter>
      );

      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });
  });

  describe('Email verification checks', () => {
    it('should redirect to verify-email when email not verified', () => {
      const unverifiedUser = { ...mockUser, emailVerified: false };
      mockUseAuthStore.mockReturnValue({
        user: unverifiedUser,
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/verify-email" element={<div>Verify Email Page</div>} />
            <Route
              path="/protected"
              element={
                <ProtectedRoute requiresEmailVerified={true}>
                  <div>Protected Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Verify Email Page')).toBeInTheDocument();
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });

    it('should show content when email is verified', () => {
      mockUseAuthStore.mockReturnValue({
        user: mockUser,
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter>
          <ProtectedRoute requiresEmailVerified={true}>
            <div>Protected Content</div>
          </ProtectedRoute>
        </MemoryRouter>
      );

      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });
  });

  describe('Role-based access control', () => {
    it('should deny access when user role is not in allowedRoles', () => {
      mockUseAuthStore.mockReturnValue({
        user: mockUser,
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/access-denied" element={<div>Access Denied</div>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin', 'master']}>
                  <div>Admin Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
    });

    it('should allow access when user role is in allowedRoles', () => {
      const adminUser = { ...mockUser, role: 'admin' as const };
      mockUseAuthStore.mockReturnValue({
        user: adminUser,
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter>
          <ProtectedRoute allowedRoles={['admin', 'master']}>
            <div>Admin Content</div>
          </ProtectedRoute>
        </MemoryRouter>
      );

      expect(screen.getByText('Admin Content')).toBeInTheDocument();
    });

    it('should deny access when user role is below minimumRole', () => {
      mockUseAuthStore.mockReturnValue({
        user: mockUser, // client role
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/access-denied" element={<div>Access Denied</div>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute minimumRole="admin">
                  <div>Admin Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
    });

    it('should allow access when user role meets minimumRole', () => {
      const adminUser = { ...mockUser, role: 'admin' as const };
      mockUseAuthStore.mockReturnValue({
        user: adminUser,
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter>
          <ProtectedRoute minimumRole="support">
            <div>Support Content</div>
          </ProtectedRoute>
        </MemoryRouter>
      );

      expect(screen.getByText('Support Content')).toBeInTheDocument();
    });

    it('should allow master role to access any minimumRole', () => {
      const masterUser = { ...mockUser, role: 'master' as const };
      mockUseAuthStore.mockReturnValue({
        user: masterUser,
        isAuthenticated: true,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter>
          <ProtectedRoute minimumRole="admin">
            <div>Admin Content</div>
          </ProtectedRoute>
        </MemoryRouter>
      );

      expect(screen.getByText('Admin Content')).toBeInTheDocument();
    });
  });

  describe('Custom redirect', () => {
    it('should redirect to custom path when specified', () => {
      mockUseAuthStore.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      } as any);

      render(
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/custom-login" element={<div>Custom Login</div>} />
            <Route
              path="/protected"
              element={
                <ProtectedRoute redirectTo="/custom-login">
                  <div>Protected Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Custom Login')).toBeInTheDocument();
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });
  });
});
