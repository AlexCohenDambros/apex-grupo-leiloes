import { Link } from 'react-router'
import { TriangleAlert } from 'lucide-react'
import { TERMS_VERSION } from '@/auth/mockAuth'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

type Doc = 'termos' | 'privacidade'

interface Section {
  title: string
  items: string[]
}

/**
 * MINUTAS. Estruturam o que cada documento precisa cobrir, com base no plano e no escopo
 * da Apex Academy. O texto final é do jurídico do Grupo Apex antes de qualquer uso real.
 */
const DOCS: Record<Doc, { title: string; intro: string; sections: Section[] }> = {
  termos: {
    title: 'Termos de Uso',
    intro: 'Regras para usar o Apex Leilões, a ferramenta de busca de imóveis em leilão da Apex Academy.',
    sections: [
      {
        title: 'Quem pode usar',
        items: [
          'Alunos dos planos Leilões Professional e Leilões Mastermind, com 18 anos ou mais.',
          'A conta é pessoal. O acesso é liberado com um código único, usado uma vez só e intransferível.',
        ],
      },
      {
        title: 'O que a ferramenta faz',
        items: [
          'Reúne anúncios públicos de leilões da Caixa e de leiloeiros, calcula preço vigente e desconto e leva à página do lote.',
          'Os dados podem conter erros ou atrasos. O edital e o site do leiloeiro são sempre a fonte oficial.',
          'O Apex Leilões não participa do leilão, não recebe lances e não garante resultado ou lucro.',
        ],
      },
      {
        title: 'Acesso e suspensão',
        items: [
          'Reembolso ou chargeback da compra suspende o acesso automaticamente.',
          'Upgrade para o Mastermind atualiza o plano na mesma conta.',
          'Prazo de validade do acesso: a definir (vitalício, 12 meses ou enquanto durar a turma).',
        ],
      },
      {
        title: 'Uso proibido',
        items: ['Compartilhar a conta ou o código, copiar a base em massa ou tentar burlar os controles de acesso.'],
      },
    ],
  },
  privacidade: {
    title: 'Política de Privacidade',
    intro: 'Como o Apex Leilões trata dados pessoais, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).',
    sections: [
      {
        title: 'Dados coletados',
        items: [
          'No cadastro: nome, sobrenome, e-mail, data de nascimento e o código de acesso do curso.',
          'No uso: registros de acesso, buscas e cliques para o leiloeiro, para segurança e melhoria da ferramenta.',
          'Senhas são guardadas apenas como hash pelo provedor de autenticação; ninguém da equipe tem acesso a elas.',
        ],
      },
      {
        title: 'Para que usamos e base legal',
        items: [
          'Criar a conta, validar a compra do plano e liberar o acesso: execução de contrato (art. 7º, V).',
          'Confirmar a idade mínima e prevenir fraude: legítimo interesse e obrigação legal (art. 7º, II e IX).',
          'Enviar novidades por e-mail: só com consentimento, que pode ser retirado a qualquer momento (art. 7º, I).',
        ],
      },
      {
        title: 'Compartilhamento',
        items: [
          'Plataforma de venda do curso (Kiwify ou Hotmart), para confirmar a compra ligada ao seu e-mail.',
          'Provedores de infraestrutura (banco de dados, hospedagem e e-mail), como operadores, sob contrato.',
          'Não vendemos dados pessoais.',
        ],
      },
      {
        title: 'Seus direitos',
        items: [
          'Confirmar o tratamento, acessar, corrigir, pedir a portabilidade ou a exclusão dos dados e revogar consentimentos (art. 18).',
          'Encarregado de dados (DPO) e canal de contato: a definir pelo Grupo Apex.',
        ],
      },
      {
        title: 'Retenção',
        items: ['Prazo de guarda dos dados após o encerramento da conta: a definir com o jurídico.'],
      },
    ],
  },
}

export default function LegalPage({ doc }: { doc: Doc }) {
  const { title, intro, sections } = DOCS[doc]
  useDocumentTitle(title)

  return (
    <div className="wrap pt-[calc(var(--nav-h)+56px)] pb-24">
      <div className="mx-auto max-w-[760px]">
        <p className="label-caps text-gold">Apex Leilões</p>
        <h1 className="mt-3 text-[clamp(32px,4vw,46px)] leading-tight font-medium tracking-[-0.015em]">{title}</h1>
        <p className="mt-4 text-[17px] text-ivory/85">{intro}</p>

        <div className="mt-8 flex items-start gap-3 rounded-md border border-amber/50 bg-amber/10 px-5 py-4 text-[14px] text-ivory">
          <TriangleAlert size={18} className="mt-0.5 shrink-0 text-amber" aria-hidden="true" />
          <p>
            <span className="font-semibold">Minuta para revisão jurídica ({TERMS_VERSION}).</span> Este texto organiza os temas
            que o documento final precisa cobrir. Não é a versão oficial.
          </p>
        </div>

        <div className="mt-12 space-y-10">
          {sections.map((s, i) => (
            <section key={s.title}>
              <h2 className="flex items-baseline gap-3 text-[20px] font-semibold">
                <span className="tnum text-[14px] text-gold-deep">{String(i + 1).padStart(2, '0')}</span>
                {s.title}
              </h2>
              <ul className="mt-4 space-y-2.5 border-l border-line pl-6">
                {s.items.map((item) => (
                  <li key={item} className="text-[15px] leading-relaxed text-ivory/85">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <p className="mt-14 border-t border-line pt-6 text-[14px] text-warm-gray">
          Veja também:{' '}
          {doc === 'termos' ? (
            <Link to="/privacidade" className="link-draw text-gold">Política de Privacidade</Link>
          ) : (
            <Link to="/termos" className="link-draw text-gold">Termos de Uso</Link>
          )}
        </p>
      </div>
    </div>
  )
}
