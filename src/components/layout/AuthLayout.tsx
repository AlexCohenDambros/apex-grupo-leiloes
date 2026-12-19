import { Suspense } from 'react'
import { Link, Outlet } from 'react-router'
import { ArrowLeft, Check } from 'lucide-react'
import { BrandMark } from '@/components/ui/BrandMark'
import { ScrollManager } from './ScrollManager'
import { publicSrcSet, publicUrl } from '@/lib/basePath'
import { RecoveryRedirect } from '@/auth/RecoveryRedirect'

const POINTS = [
  'Caixa e leiloeiros do Paraná numa busca só',
  'Preço da praça vigente e desconto calculados do mesmo jeito',
  'Edital, riscos e link direto para o lote no leiloeiro',
]

/**
 * Telas de conta (entrar, criar conta, ativar, recuperar senha): sem o menu do site,
 * para o foco ficar no formulário. No desktop, a foto de Curitiba ocupa a metade esquerda.
 */
export function AuthLayout() {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <ScrollManager />
      <RecoveryRedirect />

      {/* ---------- Painel da marca (desktop) ---------- */}
      <aside className="relative isolate hidden overflow-hidden lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col" aria-label="Apex Leilões">
        <img
          className="hero-photo absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center]"
          src={publicUrl('/img/photo-f193940391-1280.jpg')}
          srcSet={publicSrcSet('/img/photo-f193940391-960.jpg 960w, /img/photo-f193940391-1280.jpg 1280w, /img/photo-f193940391.jpg 1920w')}
          sizes="52vw"
          width={1280}
          height={805}
          alt=""
          decoding="async"
        />
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              'linear-gradient(180deg, rgb(5 5 5 / 0.72) 0%, rgb(5 5 5 / 0.35) 38%, rgb(5 5 5 / 0.82) 72%, rgb(5 5 5 / 0.97) 100%), linear-gradient(90deg, transparent 70%, rgb(5 5 5 / 0.6) 100%)',
          }}
        />
        <svg className="pointer-events-none absolute right-0 bottom-0 -z-10 h-56 w-56" viewBox="0 0 192 192" aria-hidden="true">
          <path d="M40 192 192 40M96 192l96-96" stroke="#e1bc6d" strokeOpacity="0.4" strokeWidth="1" />
        </svg>

        <div className="flex flex-1 flex-col p-12 xl:p-16">
          <BrandMark />
          <div data-enter className="mt-auto max-w-[520px]">
            <p className="label-caps text-gold">Apex Academy · Leilões de Imóveis</p>
            <p className="mt-5 font-display text-[clamp(30px,2.6vw,40px)] leading-[1.12] font-medium tracking-[-0.015em] text-apex-white">
              A busca de imóveis em leilão dos alunos Apex Academy
            </p>
            <ul className="mt-8 space-y-3.5">
              {POINTS.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[15px] text-ivory/90">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-gold/70 text-gold">
                    <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
            <hr className="gold-rule mt-10" />
            <p className="mt-5 text-[14px] text-warm-gray">
              Exclusivo dos planos <span className="text-ivory">Leilões Professional</span> e{' '}
              <span className="text-ivory">Leilões Mastermind</span>.
            </p>
          </div>
        </div>
      </aside>

      {/* ---------- Formulário ---------- */}
      <div className="flex min-w-0 flex-col bg-apex-black">
        <div className="wrap flex h-[var(--nav-h)] items-center justify-between gap-4 lg:w-auto lg:px-12 xl:px-16">
          <span className="lg:invisible">
            <BrandMark />
          </span>
          <Link to="/" className="link-draw inline-flex items-center gap-2 text-[14px] font-medium text-warm-gray hover:text-ivory">
            <ArrowLeft size={16} aria-hidden="true" />
            Voltar ao início
          </Link>
        </div>

        <main id="conteudo" tabIndex={-1} className="wrap flex flex-1 items-center py-10 outline-none lg:w-auto lg:px-12 xl:px-16">
          <div className="mx-auto w-full max-w-[460px]">
            <Suspense fallback={<div className="skeleton h-[420px]" />}>
              <Outlet />
            </Suspense>
          </div>
        </main>

        <footer className="wrap flex flex-wrap items-center justify-between gap-3 py-6 text-[13px] text-warm-gray lg:w-auto lg:px-12 xl:px-16">
          <span>© {new Date().getFullYear()} Grupo Apex</span>
          <span className="flex gap-5">
            <Link to="/termos" target="_blank" className="link-draw hover:text-ivory">Termos de Uso</Link>
            <Link to="/privacidade" target="_blank" className="link-draw hover:text-ivory">Privacidade</Link>
          </span>
        </footer>
      </div>
    </div>
  )
}
