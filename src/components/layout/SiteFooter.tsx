import { Link } from 'react-router'
import { BrandMark } from '@/components/ui/BrandMark'
import { useAuth } from '@/auth/context'

type Column = { title: string; links: { to: string; label: string }[] }

const LEGAL: Column = {
  title: 'Legal',
  links: [
    { to: '/termos', label: 'Termos de Uso' },
    { to: '/privacidade', label: 'Privacidade' },
  ],
}

const COLUMNS: Record<'guest' | 'member', Column[]> = {
  guest: [
    {
      title: 'Apex Leilões',
      links: [
        { to: '/#ferramenta', label: 'A ferramenta' },
        { to: '/#exemplos', label: 'Exemplos' },
        { to: '/#acesso', label: 'Como acessar' },
      ],
    },
    {
      title: 'Conta',
      links: [
        { to: '/entrar', label: 'Entrar' },
        { to: '/cadastro', label: 'Criar conta' },
        { to: '/#planos', label: 'Planos do curso' },
      ],
    },
    LEGAL,
  ],
  member: [
    {
      title: 'Busca',
      links: [
        { to: '/busca', label: 'Todos os imóveis' },
        { to: '/busca?praca=7&ordem=praca-asc', label: 'Praças da semana' },
        { to: '/busca?desconto=40&ordem=desconto-desc', label: 'Desconto acima de 40%' },
      ],
    },
    {
      title: 'Ferramenta',
      links: [
        { to: '/#como-funciona', label: 'Como funciona' },
        { to: '/fontes', label: 'Fontes e coleta' },
      ],
    },
    LEGAL,
  ],
}

/** Rodapé com a assinatura "GRUPO APEX" entre linhas douradas, como nas artes do grupo. */
export function SiteFooter() {
  const { status } = useAuth()
  const year = new Date().getFullYear()
  return (
    <footer className="border-t border-line bg-apex-black">
      <div className="wrap py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandMark />
            <p className="mt-5 max-w-sm text-[15px] text-warm-gray">
              Busca diária de imóveis em leilão no Paraná, exclusiva dos alunos Apex Academy. O lance acontece sempre no
              site do leiloeiro.
            </p>
          </div>
          <nav aria-label="Rodapé" className="grid grid-cols-2 gap-8 md:col-span-7 md:grid-cols-3">
            {COLUMNS[status === 'active' ? 'member' : 'guest'].map((col) => (
              <div key={col.title}>
                <h3 className="label-caps text-warm-gray">{col.title}</h3>
                <ul className="mt-4 space-y-3 text-[15px]">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link className="link-draw" to={l.to}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-14 flex items-center gap-6" aria-hidden="true">
          <hr className="gold-rule flex-1" />
          <span className="label-caps text-[11px] tracking-[0.5em] text-gold">Grupo Apex</span>
          <hr className="gold-rule flex-1" />
        </div>

        <div className="mt-8 flex flex-col gap-3 text-[13px] text-warm-gray md:flex-row md:items-center md:justify-between">
          <p>© {year} Grupo Apex. Protótipo interno com imóveis fictícios.</p>
          <p>
            Foto de Curitiba:{' '}
            <a
              className="link-draw text-ivory/80"
              href="https://commons.wikimedia.org/wiki/File:Curitiba_Skyline_2.jpg"
              target="_blank"
              rel="noopener noreferrer"
            >
              Wilfredor, Wikimedia Commons (CC0)
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
