import React, { useState } from 'react';
import { Checkbox } from '@erp/ui';
import { AlertCircle, Shield, FileText } from 'lucide-react';

/**
 * Componente de Consentimento LGPD
 * Referências:
 * - Context7: React component patterns @ 2025-09-10
 * - ScopeDoc: ref_id=68c0bd5392248191acd9a4e670ac8f29 section=LGPD
 */

interface LGPDConsentProps {
  onAccept: (accepted: boolean) => void;
  required?: boolean;
  className?: string;
}

export function LGPDConsent({ 
  onAccept, 
  required = true,
  className = '' 
}: LGPDConsentProps) {
  const [accepted, setAccepted] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const handleChange = (checked: boolean) => {
    setAccepted(checked);
    onAccept(checked);
  };

  return (
    <div className={`border rounded-lg p-4 bg-gray-50 dark:bg-gray-800 ${className}`}>
      {/* Cabeçalho */}
      <div className="flex items-center gap-2 mb-3">
        <Shield className="text-blue-600 dark:text-blue-400" size={20} />
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">
          Termos de Privacidade (LGPD)
        </h3>
        {required && (
          <span className="text-red-500 text-sm">*obrigatório</span>
        )}
      </div>

      {/* Resumo */}
      <div className="text-sm text-gray-600 dark:text-gray-300 mb-3">
        <p className="mb-2">
          Em conformidade com a Lei Geral de Proteção de Dados (LGPD), 
          informamos como coletamos e tratamos seus dados pessoais:
        </p>
        
        <ul className="list-disc ml-5 space-y-1">
          <li>
            <strong>Dados coletados:</strong> Nome, email, informações de contato
          </li>
          <li>
            <strong>Finalidade:</strong> Prestação de serviços e comunicação
          </li>
          <li>
            <strong>Compartilhamento:</strong> Não compartilhamos com terceiros
          </li>
          <li>
            <strong>Segurança:</strong> Dados criptografados e protegidos
          </li>
          <li>
            <strong>Seus direitos:</strong> Acesso, correção e exclusão a qualquer momento
          </li>
        </ul>

        {/* Botão para ver detalhes */}
        <button
          type="button"
          onClick={() => setShowDetails(!showDetails)}
          className="mt-3 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 underline text-sm flex items-center gap-1"
        >
          <FileText size={14} />
          {showDetails ? 'Ocultar' : 'Ver'} política completa
        </button>
      </div>

      {/* Detalhes expandidos */}
      {showDetails && (
        <div className="mt-3 p-3 bg-white dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600 text-sm text-gray-600 dark:text-gray-300 max-h-60 overflow-y-auto">
          <h4 className="font-semibold mb-2">Política de Privacidade Completa</h4>
          
          <section className="mb-3">
            <h5 className="font-medium mb-1">1. Coleta de Dados</h5>
            <p>
              Coletamos apenas os dados necessários para a prestação dos nossos serviços, 
              incluindo informações fornecidas durante o cadastro e uso da plataforma.
            </p>
          </section>

          <section className="mb-3">
            <h5 className="font-medium mb-1">2. Uso dos Dados</h5>
            <p>
              Seus dados são utilizados exclusivamente para:
              identificação e autenticação, comunicação sobre os serviços,
              melhorias na plataforma e cumprimento de obrigações legais.
            </p>
          </section>

          <section className="mb-3">
            <h5 className="font-medium mb-1">3. Armazenamento</h5>
            <p>
              Os dados são armazenados em servidores seguros com criptografia,
              e mantidos apenas pelo tempo necessário para cumprir as finalidades.
            </p>
          </section>

          <section className="mb-3">
            <h5 className="font-medium mb-1">4. Seus Direitos</h5>
            <p>
              Você tem direito a: confirmar a existência de tratamento,
              acessar seus dados, corrigir dados incompletos ou desatualizados,
              solicitar anonimização ou eliminação, revogar o consentimento.
            </p>
          </section>

          <section className="mb-3">
            <h5 className="font-medium mb-1">5. Contato</h5>
            <p>
              Para exercer seus direitos ou esclarecer dúvidas, entre em contato 
              através do email: privacidade@erpsistema.com.br
            </p>
          </section>
        </div>
      )}

      {/* Aviso importante */}
      <div className="flex items-start gap-2 mt-3 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded">
        <AlertCircle className="text-yellow-600 dark:text-yellow-400 mt-0.5" size={16} />
        <p className="text-xs text-yellow-700 dark:text-yellow-300">
          Ao aceitar, você concorda com o tratamento dos seus dados pessoais 
          conforme descrito acima. Você pode revogar seu consentimento a qualquer 
          momento através das configurações da sua conta.
        </p>
      </div>

      {/* Checkbox de aceitação */}
      <label className="flex items-start gap-2 mt-4 cursor-pointer">
        <Checkbox
          checked={accepted}
          onCheckedChange={handleChange}
          className="mt-1"
          aria-label="Aceitar termos de privacidade"
        />
        <span className="text-sm text-gray-700 dark:text-gray-200">
          Li e aceito os termos de privacidade e autorizo o tratamento 
          dos meus dados pessoais conforme a LGPD (Lei nº 13.709/2018)
        </span>
      </label>

      {/* Data e versão */}
      <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
        Versão 1.0 - Última atualização: {new Date().toLocaleDateString('pt-BR')}
      </div>
    </div>
  );
}

// Componente simplificado para uso inline
export function LGPDCheckbox({ 
  onChange,
  error 
}: { 
  onChange: (checked: boolean) => void;
  error?: string;
}) {
  const [checked, setChecked] = useState(false);

  const handleChange = (value: boolean) => {
    setChecked(value);
    onChange(value);
  };

  return (
    <div className="space-y-2">
      <label className="flex items-start gap-2 cursor-pointer">
        <Checkbox
          checked={checked}
          onCheckedChange={handleChange}
          className={error ? 'border-red-500' : ''}
        />
        <span className="text-sm text-gray-600 dark:text-gray-300">
          Aceito os{' '}
          <a 
            href="/privacy" 
            target="_blank" 
            className="text-blue-600 hover:underline"
          >
            termos de privacidade
          </a>{' '}
          e autorizo o tratamento dos meus dados (LGPD)
        </span>
      </label>
      {error && (
        <p className="text-xs text-red-500 ml-6">{error}</p>
      )}
    </div>
  );
}
