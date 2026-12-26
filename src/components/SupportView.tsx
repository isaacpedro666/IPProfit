import React, { useState } from 'react';
import {
  ChevronDown,
  Headphones,
  Mail,
  MessageCircle,
  PlayCircle,
  Send,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildWhatsAppUrl, isWhatsAppChannelReady } from '../config/commercial';
import { formatTimestampPt } from '../types';

const FAQ_ITEMS = [
  {
    q: 'Qual é a diferença entre Margem de Lucro e Markup?',
    a: 'A Margem divide o lucro pelo preço de venda final (ex.: comprar por 10.000 Kz e vender por 20.000 Kz dá 50% de margem). O Markup divide o lucro pelo custo total (no mesmo exemplo, 100% de markup).',
  },
  {
    q: 'Porque é que o preço do ouro 24K começa a zero?',
    a: 'Para manter total transparência financeira, o IP PROFIT nunca inventa cotações. Pode definir manualmente o preço por grama no Modo Ourivesaria ou nas Configurações.',
  },
  {
    q: 'Os meus dados ficam guardados se fechar o navegador?',
    a: 'Actualmente os registos permanecem disponíveis apenas durante a sessão aberta. Utilize a exportação CSV ou PDF nos Relatórios para guardar cópias de segurança.',
  },
  {
    q: 'Como diferenciar despesas directas de despesas operacionais?',
    a: 'Despesas directas variam directamente com cada venda (embalagens, transporte de entregas, matéria-prima). Despesas operacionais mantêm-se para o funcionamento geral (renda, energia, água, salários).',
  },
  {
    q: 'Como exportar um relatório em PDF?',
    a: 'Aceda à secção Relatórios, seleccione o período pretendido e clique em "Exportar PDF". O navegador abrirá a vista formatada pronta para guardar como PDF ou imprimir.',
  },
];

export function SupportView() {
  const { setTutorialOpen, supportTickets, submitSupportTicket, commercialSettings, pushToast } =
    useApp();

  const whatsappReady = isWhatsAppChannelReady(commercialSettings);
  const supportWhatsappUrl = whatsappReady
    ? buildWhatsAppUrl(commercialSettings, 'Olá, preciso de apoio com o IP PROFIT.')
    : null;

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Dúvida de utilização');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      pushToast('error', 'Campos obrigatórios', 'Preencha o assunto e a mensagem.');
      return;
    }
    submitSupportTicket(subject.trim(), category, message.trim());
    setSubject('');
    setMessage('');
  };

  return (
    <div className="animate-view-enter space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#17213A] dark:text-white">
            Suporte
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ajuda rápida, perguntas frequentes e registo de pedidos para a equipa IP DIGITAL AO.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTutorialOpen(true)}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5249F5] sm:self-auto"
        >
          <PlayCircle className="h-4 w-4" />
          <span>Abrir tutorial interactivo</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* FAQ + Contact info */}
        <div className="space-y-5 xl:col-span-7">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
            <h2 className="mb-4 text-base font-bold text-[#17213A] dark:text-white">
              Perguntas frequentes
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#17213A] dark:text-white"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                          isOpen ? 'rotate-180 text-[#635BFF]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#C9F3E6] bg-[#EAFBF5] p-4 dark:border-[#1B4A41] dark:bg-[#102926]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00C9A7]/20 text-[#008C75] dark:text-[#00C9A7]">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#17213A] dark:text-white">
                    Atendimento Directo
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    IP DIGITAL AO · Angola
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                Use o formulário ao lado para registar dúvidas técnicas ou sugestões de melhoria para
                o IP PROFIT.
              </p>
              {supportWhatsappUrl && (
                <a
                  href={supportWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#00A88C] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#008C75]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Abrir WhatsApp oficial</span>
                </a>
              )}
            </div>

            <div className="rounded-2xl border border-[#DCE6FF] bg-[#EFF4FF] p-4 dark:border-[#24375C] dark:bg-[#15223C]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA]">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#17213A] dark:text-white">
                    Equipa IP PROFIT
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Gestão Inteligente. Lucros Reais.
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                {whatsappReady
                  ? 'Atendimento disponível através do contacto oficial de WhatsApp da IP DIGITAL AO.'
                  : 'O contacto directo via WhatsApp estará disponível assim que o número oficial da IP DIGITAL AO for activado.'}
              </p>
            </div>
          </div>
        </div>

        {/* Support Form */}
        <div className="space-y-5 xl:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]"
          >
            <div className="flex items-center gap-2">
              <Headphones className="h-5 w-5 text-[#635BFF]" />
              <h2 className="text-base font-bold text-[#17213A] dark:text-white">
                Enviar mensagem de suporte
              </h2>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
              >
                <option>Dúvida de utilização</option>
                <option>Modo Ourivesaria</option>
                <option>Relatórios e exportação</option>
                <option>Sugestão de funcionalidade</option>
                <option>Reportar problema</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Assunto *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex.: Dúvida sobre cálculo de markup"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Mensagem *
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Descreva em detalhe como podemos ajudar..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-[#F7F9FE] px-3.5 py-2.5 text-sm text-[#17213A] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#182640] dark:text-white"
                required
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5249F5]"
            >
              <Send className="h-4 w-4" />
              <span>Registar pedido</span>
            </button>
          </form>

          {supportTickets.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#131E33]">
              <h3 className="mb-3 text-sm font-bold text-[#17213A] dark:text-white">
                Pedidos registados nesta sessão ({supportTickets.length})
              </h3>
              <div className="space-y-2.5">
                {supportTickets.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-100 bg-[#F8FAFE] p-3 text-xs dark:border-slate-700 dark:bg-[#182640]"
                  >
                    <p className="font-bold text-[#17213A] dark:text-white">{t.subject}</p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                      {t.category} · {formatTimestampPt(t.createdAt)} · {t.status}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
