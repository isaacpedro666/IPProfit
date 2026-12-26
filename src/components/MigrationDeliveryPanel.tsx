import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  FileCode2,
  X,
} from 'lucide-react';
import migrationSql from '../../supabase/migrations/20261225000001_initial_schema.sql?raw';

const DELIVERY_FILENAME = 'IP_PROFIT_INITIAL_MIGRATION.sql';
const SOURCE_PATH = 'supabase/migrations/20261225000001_initial_schema.sql';

function formatBytesPt(bytes: number): string {
  const formattedBytes = bytes.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const kb = (bytes / 1024).toFixed(1).replace('.', ',');
  return `${kb} KB (${formattedBytes} bytes)`;
}

function formatIntegerPt(value: number): string {
  return value.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function MigrationDeliveryPanel() {
  const [open, setOpen] = useState(true);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [copyError, setCopyError] = useState<string | null>(null);
  const [downloadState, setDownloadState] = useState<'idle' | 'downloaded' | 'error'>('idle');

  const meta = useMemo(() => {
    const lineCount = migrationSql.split('\n').length;
    const byteSize = new TextEncoder().encode(migrationSql).length;
    const hasBegin = /^\s*BEGIN;/m.test(migrationSql);
    const hasCommit = /^\s*COMMIT;/m.test(migrationSql);
    return {
      lineCount,
      byteSize,
      ready: migrationSql.length > 0 && hasBegin && hasCommit,
    };
  }, []);

  const fallbackCopy = (text: string): boolean => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    let success = false;
    try {
      success = document.execCommand('copy');
    } catch {
      success = false;
    } finally {
      document.body.removeChild(textarea);
    }
    return success;
  };

  const handleCopySql = async () => {
    setCopyError(null);
    setCopyState('idle');

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(migrationSql);
        setCopyState('copied');
        return;
      }
      if (fallbackCopy(migrationSql)) {
        setCopyState('copied');
        return;
      }
      throw new Error('A área de transferência não está disponível neste navegador.');
    } catch {
      // Fallback para ambientes iframe onde navigator.clipboard pode ser bloqueado
      if (fallbackCopy(migrationSql)) {
        setCopyState('copied');
        return;
      }
      setCopyState('error');
      setCopyError(
        'Não foi possível copiar automaticamente o SQL. Utilize o botão DESCARREGAR SQL para obter o ficheiro integral.'
      );
    }
  };

  const handleDownloadSql = () => {
    setDownloadState('idle');
    try {
      const blob = new Blob([migrationSql], { type: 'text/sql;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = DELIVERY_FILENAME;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloadState('downloaded');
    } catch {
      setDownloadState('error');
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="no-print fixed bottom-20 left-4 z-40 inline-flex items-center gap-2 rounded-xl border border-[#635BFF]/30 bg-[#101C38] px-3.5 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-[#1A2A52] lg:bottom-5 lg:left-5"
      >
        <Database className="h-4 w-4 text-[#00C9A7]" />
        <span>Migration SQL</span>
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="migration-delivery-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#101C38]/70 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#131E33]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#101C38] px-6 py-5 text-white dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#635BFF]/20 text-[#00C9A7]">
              <FileCode2 className="h-6 w-6" />
            </div>
            <div>
              <h2 id="migration-delivery-title" className="text-lg font-extrabold tracking-tight">
                IP PROFIT — Migration SQL
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">
                Conteúdo integral do ficheiro original preservado sem alterações
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Minimizar painel"
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Metadata */}
        <div className="p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-[#F4F6FC] p-3.5 sm:col-span-2 dark:border-slate-700 dark:bg-[#0F192E]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Nome do ficheiro
              </p>
              <p className="mt-1 break-all font-mono text-sm font-bold text-[#17213A] dark:text-white">
                {DELIVERY_FILENAME}
              </p>
              <p className="mt-1 break-all text-[11px] text-slate-500 dark:text-slate-400">
                Origem: {SOURCE_PATH}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F4F6FC] p-3.5 dark:border-slate-700 dark:bg-[#0F192E]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Quantidade total de linhas
              </p>
              <p className="mt-1 text-lg font-extrabold text-[#17213A] dark:text-white">
                {formatIntegerPt(meta.lineCount)} linhas
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F4F6FC] p-3.5 dark:border-slate-700 dark:bg-[#0F192E]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Tamanho do ficheiro
              </p>
              <p className="mt-1 text-lg font-extrabold text-[#17213A] dark:text-white">
                {formatBytesPt(meta.byteSize)}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#00C9A7]/30 bg-[#00C9A7]/10 p-3.5 sm:col-span-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#008F78] dark:text-[#00C9A7]">
                  Estado de preparação
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#17213A] dark:text-white">
                  {meta.ready ? 'Pronto para copiar' : 'Verificar integridade do ficheiro'}
                </p>
              </div>
              <CheckCircle2 className="h-6 w-6 shrink-0 text-[#00C9A7]" />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleCopySql}
              disabled={!meta.ready}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#5249F5] focus:outline-none focus:ring-2 focus:ring-[#635BFF]/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {copyState === 'copied' ? (
                <Check className="h-4 w-4 text-[#00C9A7]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>COPIAR SQL</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadSql}
              disabled={!meta.ready}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#101C38] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1A2A52] focus:outline-none focus:ring-2 focus:ring-[#101C38]/40 disabled:cursor-not-allowed disabled:opacity-50 dark:border dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4" />
              <span>DESCARREGAR SQL</span>
            </button>
          </div>

          {/* Feedback messages */}
          {copyState === 'copied' && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-xl border border-[#00C9A7]/40 bg-[#00C9A7]/10 px-4 py-3 text-sm font-bold text-[#007A66] dark:text-[#00C9A7]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>SQL copiado com sucesso!</span>
            </div>
          )}

          {copyState === 'error' && copyError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{copyError}</span>
            </div>
          )}

          {downloadState === 'downloaded' && (
            <div
              role="status"
              className="mt-3 flex items-center gap-2 rounded-xl border border-[#635BFF]/30 bg-[#635BFF]/10 px-4 py-2.5 text-xs font-semibold text-[#4840C4] dark:text-[#A8A3FF]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Transferência iniciada: {DELIVERY_FILENAME}</span>
            </div>
          )}

          {downloadState === 'error' && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Não foi possível descarregar o ficheiro. Utilize o botão COPIAR SQL.</span>
            </div>
          )}

          <p className="mt-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
            Inclui integralmente BEGIN, COMMIT, 17 tabelas, funções, triggers, índices e 51
            políticas RLS. Nenhuma instrução foi executada no Supabase.
          </p>
        </div>
      </div>
    </div>
  );
}
