import { Suspense } from 'react';
import { LoginForm } from '@/components/login-form';

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4 py-12">
      <div className="w-full max-w-md rounded-[2px] border border-neutral-800 bg-neutral-950 p-8">
        <div className="mb-8 border-b border-neutral-800 pb-6">
          <p className="font-mono text-[10px] tracking-[0.22em] text-neutral-500 uppercase">
            Controle Operacional de Slots
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white uppercase">
            Apex Terminal
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Autenticação corporativa · Aviação Executiva
          </p>
        </div>

        <Suspense
          fallback={
            <div className="py-6 font-mono text-xs tracking-wider text-neutral-500 uppercase">
              Inicializando módulo de acesso...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
