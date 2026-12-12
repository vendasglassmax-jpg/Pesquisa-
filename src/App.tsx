import { useState } from 'react';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import ManagerDashboard from './components/ManagerDashboard.tsx';
import SellerAssessment from './components/SellerAssessment.tsx';

type AppView = 'avaliacao' | 'gestor';

export default function App() {
  const [view, setView] = useState<AppView>('avaliacao');
  const [refreshSignal, setRefreshSignal] = useState(0);

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen flex-col overflow-x-hidden bg-slate-50 text-slate-900">
        {/* 3-Zone Top Bar Contract (360px safe) */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-6 sm:px-6 sm:py-3.5">
            {/* Zone 1: Single-line Brand Wordmark */}
            <button
              type="button"
              onClick={() => setView('avaliacao')}
              className="font-display shrink-0 text-base font-bold tracking-tight whitespace-nowrap text-slate-900 sm:text-lg"
            >
              Thermo-Iso
            </button>

            {/* Zone 2: Concise single-line nav links */}
            <nav className="flex items-center gap-4 text-sm font-medium sm:gap-7">
              <button
                type="button"
                onClick={() => setView('avaliacao')}
                className={`min-h-[40px] shrink-0 border-b-2 px-1 py-1 whitespace-nowrap transition-colors ${
                  view === 'avaliacao'
                    ? 'border-sky-800 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Avaliação
              </button>
              <button
                type="button"
                onClick={() => setView('gestor')}
                className={`min-h-[40px] shrink-0 border-b-2 px-1 py-1 whitespace-nowrap transition-colors ${
                  view === 'gestor'
                    ? 'border-sky-800 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Área do Gestor
              </button>
            </nav>

            {/* Zone 3: 1 Primary Action (desktop/tablet) */}
            <div className="hidden shrink-0 sm:block">
              {view === 'avaliacao' ? (
                <button
                  type="button"
                  onClick={() => setView('gestor')}
                  className="min-h-[40px] shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-slate-800"
                >
                  Painel da Diretoria
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setView('avaliacao')}
                  className="min-h-[40px] shrink-0 rounded-lg bg-sky-800 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-sky-900"
                >
                  Voltar à Avaliação
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1">
          {view === 'avaliacao' && (
            <SellerAssessment onSubmitted={() => setRefreshSignal((prev) => prev + 1)} />
          )}
          {view === 'gestor' && <ManagerDashboard refreshSignal={refreshSignal} />}
        </main>

        <footer className="no-print border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-4 text-xs text-slate-500 sm:px-6">
            <span>Avaliação dos Vendedores — Thermo-Iso</span>
            <span>Diagnóstico Comercial e Técnico</span>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
