import { Router } from 'express';
import { authController } from '../controllers/authController';
import { authenticate } from '../middlewares/auth';
import { createRateLimiter } from '../middlewares/rateLimiter';

const router = Router();

/**
 * Rate limiters específicos para diferentes endpoints
 */
const authRateLimiter = createRateLimiter({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 5, // 5 tentativas por minuto
  message: 'Muitas tentativas. Por favor, tente novamente mais tarde.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false
});

const strictRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 3, // 3 tentativas por 15 minutos
  message: 'Muitas tentativas. Por favor, aguarde 15 minutos.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false
});

const generalRateLimiter = createRateLimiter({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 20, // 20 requisições por minuto
  message: 'Muitas requisições. Por favor, tente novamente mais tarde.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
});

/**
 * Rotas públicas (não requerem autenticação)
 */

// Registro de novo usuário
router.post(
  '/register',
  authRateLimiter,
  authController.register.bind(authController)
);

// Login
router.post(
  '/login',
  authRateLimiter,
  authController.login.bind(authController)
);

// Renovação de token
router.post(
  '/refresh',
  generalRateLimiter,
  authController.refreshToken.bind(authController)
);

// Solicitação de redefinição de senha
router.post(
  '/forgot-password',
  strictRateLimiter,
  authController.forgotPassword.bind(authController)
);

// Redefinição de senha com token
router.post(
  '/reset-password',
  strictRateLimiter,
  authController.resetPassword.bind(authController)
);

// Verificação de email
router.post(
  '/verify-email',
  generalRateLimiter,
  authController.verifyEmail.bind(authController)
);

/**
 * Rotas protegidas (requerem autenticação)
 */

// Obter perfil do usuário autenticado
router.get(
  '/me',
  authenticate,
  generalRateLimiter,
  authController.getProfile.bind(authController)
);

// Atualizar perfil
router.put(
  '/profile',
  authenticate,
  generalRateLimiter,
  authController.updateProfile.bind(authController)
);

// Alterar senha
router.post(
  '/change-password',
  authenticate,
  authRateLimiter,
  authController.changePassword.bind(authController)
);

// Reenviar email de verificação
router.post(
  '/resend-verification',
  authenticate,
  strictRateLimiter,
  authController.resendVerification.bind(authController)
);

// Logout
router.post(
  '/logout',
  generalRateLimiter,
  authController.logout.bind(authController)
);

/**
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Auth service is running',
    timestamp: new Date().toISOString()
  });
});

export default router;
