import { useNavigate } from 'react-router-dom';
import { ShieldX, ArrowLeft, Home } from 'lucide-react';
import { Button } from '../components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../components/ui/card';
import { useAuth } from '../hooks/useAuth';

export function AccessDeniedPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleGoBack = () => {
    navigate(-1);
  };

  const handleGoHome = () => {
    navigate('/dashboard');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="text-center">
            <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShieldX className="h-10 w-10 text-red-600 dark:text-red-400" />
            </div>
            <CardTitle className="text-2xl">Acesso Negado</CardTitle>
            <CardDescription>
              Você não tem permissão para acessar esta página
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Usuário:</strong> {user?.email || 'Não identificado'}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                <strong>Nível de acesso:</strong>{' '}
                <span className="capitalize">
                  {user?.role || 'Não definido'}
                </span>
              </p>
            </div>

            <div className="text-center text-sm text-gray-600 dark:text-gray-400">
              <p>Possíveis razões para o acesso negado:</p>
              <ul className="mt-2 space-y-1 text-left list-disc list-inside">
                <li>Seu nível de acesso é insuficiente</li>
                <li>A página requer permissões especiais</li>
                <li>Sua conta pode estar com restrições</li>
              </ul>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col space-y-2">
            <Button
              variant="default"
              className="w-full"
              onClick={handleGoHome}
            >
              <Home className="mr-2 h-4 w-4" />
              Ir para o Dashboard
            </Button>

            <Button
              variant="outline"
              className="w-full"
              onClick={handleGoBack}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar
            </Button>

            <Button
              variant="ghost"
              className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20"
              onClick={handleLogout}
            >
              Fazer logout e tentar com outra conta
            </Button>
          </CardFooter>
        </Card>

        <div className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
          <p>
            Precisa de ajuda?{' '}
            <button
              onClick={() => navigate('/support')}
              className="text-primary hover:underline font-medium"
            >
              Entre em contato com o suporte
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
