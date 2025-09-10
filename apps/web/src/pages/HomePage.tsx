export function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="container py-4">
          <h1 className="text-2xl font-bold text-gray-900">
            ERP - Sistema de Gestão
          </h1>
        </div>
      </header>
      
      <main className="container py-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg bg-white p-6 shadow">
            <h2 className="mb-2 text-lg font-semibold">Chatbot</h2>
            <p className="text-gray-600">
              Sistema de atendimento automatizado com IA
            </p>
          </div>
          
          <div className="rounded-lg bg-white p-6 shadow">
            <h2 className="mb-2 text-lg font-semibold">Multiatendimento</h2>
            <p className="text-gray-600">
              Gerencie múltiplos canais de comunicação
            </p>
          </div>
          
          <div className="rounded-lg bg-white p-6 shadow">
            <h2 className="mb-2 text-lg font-semibold">CRM Kanban</h2>
            <p className="text-gray-600">
              Organize seus clientes e oportunidades
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
