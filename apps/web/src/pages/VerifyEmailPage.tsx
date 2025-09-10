import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuthStore } from '@/stores/authStore';
import { authService } from '@/services/authService';
import { toast } from 'sonner';

export const VerifyEmailPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const from = location.state?.from || '/dashboard';

  useEffect(() => {
    // Check if user is logged in
    if (!user) {
      navigate('/login');
      return;
    }

    // If email is already verified, redirect
    if (user.emailVerified) {
      navigate(from);
      return;
    }
  }, [user, navigate, from]);

  useEffect(() => {
    // Cooldown timer for resend button
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown(resendCooldown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleResendEmail = async () => {
    if (resendCooldown > 0) return;

    setIsResending(true);
    try {
      await authService.resendVerificationEmail();
      toast.success('Email de verificação enviado com sucesso!');
      setResendCooldown(60); // 60 second cooldown
    } catch (error: any) {
      toast.error(error.message || 'Erro ao reenviar email de verificação');
    } finally {
      setIsResending(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleCheckVerification = async () => {
    try {
      const isVerified = await authService.checkEmailVerification();
      if (isVerified) {
        toast.success('Email verificado com sucesso!');
        navigate(from);
      } else {
        toast.info('Email ainda não verificado. Por favor, verifique sua caixa de entrada.');
      }
    } catch (error: any) {
      toast.error('Erro ao verificar status do email');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Mail className="w-6 h-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">Verifique seu Email</CardTitle>
          <CardDescription>
            Enviamos um link de verificação para {user?.email}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Alert>
            <AlertDescription>
              Por favor, verifique sua caixa de entrada e clique no link de verificação 
              para ativar sua conta. Não esqueça de verificar a pasta de spam.
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Button
              onClick={handleCheckVerification}
              className="w-full"
              variant="default"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Já verifiquei meu email
            </Button>

            <Button
              onClick={handleResendEmail}
              disabled={isResending || resendCooldown > 0}
              className="w-full"
              variant="outline"
            >
              {resendCooldown > 0 ? (
                `Reenviar em ${resendCooldown}s`
              ) : (
                <>
                  <Mail className="w-4 h-4 mr-2" />
                  Reenviar email de verificação
                </>
              )}
            </Button>
          </div>

          <div className="text-center text-sm text-muted-foreground">
            Email errado?{' '}
            <button
              onClick={handleLogout}
              className="text-primary hover:underline font-medium"
            >
              Fazer logout e tentar novamente
            </button>
          </div>

          <Button
            onClick={() => navigate(-1)}
            variant="ghost"
            className="w-full"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default VerifyEmailPage;
