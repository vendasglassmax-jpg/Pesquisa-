import { BookOpenCheck, Database, Globe, Shield } from 'lucide-react';

export default function DeployGuide() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-sky-800">
          Guia Operacional e de Publicação · Thermo-Iso
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Como Aplicar, Configurar e Publicar no Seu Domínio
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Os vendedores respondem apenas informando o nome e a região — sem precisar fazer login — e
          todas as respostas ficam salvas no servidor em banco de dados para a diretoria avaliar.
        </p>
      </div>

      <div className="mt-8 space-y-6">
        <article className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-800">
            <BookOpenCheck className="h-4 w-4" />
            <span>1. Roteiro Recomendado para Aplicar ao Time</span>
          </div>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>
              Antes de enviar o link aos vendedores, entre na <strong>Área do Gestor</strong> com a
              sua senha, acesse <strong>Validar Fichas &amp; Senha</strong> e confira as densidades
              comerciais (Moldura, Shaft, Lajota, Placa, Colchão, Telha e IsoBaldrame).
            </li>
            <li>
              Aplique a avaliação <strong>identificada por nome, em horário marcado</strong> e{' '}
              <strong>sem consulta aos sites</strong> durante os Blocos 1 e 2 (produto).
            </li>
            <li>
              Para apresentar à diretoria, exporte o relatório PDF na ordem recomendada: primeiro as{' '}
              <strong>notas por bloco e o ranking</strong>, depois as{' '}
              <strong>lacunas mais comuns</strong> e por fim o{' '}
              <strong>plano de ação com responsáveis e data de reavaliação</strong>.
            </li>
          </ol>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <Database className="h-4 w-4" />
            <span>2. Salvamento no Servidor (Sem Login para Vendedores)</span>
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
            <li>
              O vendedor apenas escolhe o nome na lista (ou informa nome e região na opção Outro) e
              envia diretamente — sem necessidade de criar conta ou fazer login.
            </li>
            <li>
              Cada envio é gravado no banco de dados SQLite no servidor (
              <code className="font-mono text-xs">data/avaliacoes.db</code>) e fica disponível na
              Área do Gestor protegida pela sua senha.
            </li>
            <li>
              Ao hospedar em VPS, Railway ou Render, monte um volume persistente para{' '}
              <code className="font-mono text-xs">/app/data</code> ou defina{' '}
              <code className="font-mono text-xs">DATABASE_PATH</code> para manter os registros
              salvos entre atualizações.
            </li>
          </ul>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <Shield className="h-4 w-4" />
            <span>3. Variáveis de Ambiente (.env)</span>
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800">
{`PORT=3000
NODE_ENV=production
MANAGER_PASSWORD="sua-senha-forte-da-diretoria"
SESSION_SECRET="chave-aleatoria-longa-minimo-32-caracteres"
DATABASE_PATH="./data/avaliacoes.db"`}
          </pre>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <Globe className="h-4 w-4" />
            <span>4. Publicação no Seu Domínio Próprio com HTTPS</span>
          </div>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>
              Rode <code className="font-mono text-xs">npm install</code>,{' '}
              <code className="font-mono text-xs">npm run build</code> e inicie com{' '}
              <code className="font-mono text-xs">npm start</code> (
              <code className="font-mono text-xs">node server.ts</code>).
            </li>
            <li>
              Configure registro DNS (A ou CNAME) do seu subdomínio (ex.:{' '}
              <code className="font-mono text-xs">avaliacao.thermoiso.com.br</code>) com certificado
              SSL/HTTPS (Cloud Run, Render, Railway ou VPS com Nginx + Certbot).
            </li>
          </ol>
        </article>
      </div>
    </section>
  );
}
