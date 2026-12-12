import { useState } from 'react';
import DeployGuide from './components/DeployGuide.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import ManagerDashboard from './components/ManagerDashboard.tsx';
import SellerAssessment from './components/SellerAssessment.tsx';

type AppView = 'avaliacao' | 'gestor' | 'publicacao';

export default function App() {
  const [view, setView] = useState<AppView>('avaliacao');
  const [refreshSignal, setRefreshSignal] = useState(0);

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        {/* 3-Zone Top Bar Contract */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
            {/* Zone 1: Single-line Brand Wordmark */}
            <button
              type="button"
              onClick={() => setView('avaliacao')}
              className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-lg"
            >
              Thermo-Iso
            </button>

            {/* Zone 2: Concise single-line nav links */}
            <nav className="flex items-center gap-5 text-sm font-medium sm:gap-7">
              <button
                type="button"
                onClick={() => setView('avaliacao')}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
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
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                  view === 'gestor'
                    ? 'border-sky-800 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Área do Gestor
              </button>
              <button
                type="button"
                onClick={() => setView('publicacao')}
                className={`hidden whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors sm:inline-block ${
                  view === 'publicacao'
                    ? 'border-sky-800 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Publicação
              </button>
            </nav>

            {/* Zone 3: 1 Primary Action */}
            <div className="shrink-0">
              {view === 'avaliacao' ? (
                <button
                  type="button"
                  onClick={() => setView('gestor')}
                  className="min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800"
                >
                  Painel da Diretoria
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setView('avaliacao')}
                  className="min-h-[40px] rounded-lg bg-sky-800 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-sky-900"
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
          {view === 'publicacao' && <DeployGuide />}
        </main>

        <footer className="no-print border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs text-slate-500 sm:px-6">
            <span>Avaliação dos Vendedores — Thermo-Iso</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setView('publicacao')}
                className="hover:text-slate-900 hover:underline"
              >
                Guia de publicação e domínio
              </button>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
