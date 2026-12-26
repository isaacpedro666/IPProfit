/**
 * Centralised Supabase client for IP PROFIT.
 *
 * Security rules:
 * - Single client instance shared across the entire frontend.
 * - Uses ONLY public frontend variables: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
 *   (Publishable / Anon key). NEVER use a Secret Key or service_role key in client code.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConfigStatus {
  url: string | null;
  hasUrl: boolean;
  hasAnonKey: boolean;
  isConfigured: boolean;
  configError: string | null;
}

function readEnv(key: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY'): string {
  const value =
    typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env[key] : undefined;
  return typeof value === 'string' ? value.trim() : '';
}

function isValidSupabaseUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function isForbiddenSecretKey(key: string): boolean {
  const normalized = key.trim().toLowerCase();
  return normalized.startsWith('sb_secret_') || normalized.includes('service_role');
}

function buildConfigStatus(rawUrl: string, rawAnonKey: string): SupabaseConfigStatus {
  const hasUrl = rawUrl.length > 0;
  const hasAnonKey = rawAnonKey.length > 0;

  if (!hasUrl && !hasAnonKey) {
    return {
      url: null,
      hasUrl: false,
      hasAnonKey: false,
      isConfigured: false,
      configError:
        'Supabase não configurado: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no ambiente.',
    };
  }

  if (!hasUrl) {
    return {
      url: null,
      hasUrl: false,
      hasAnonKey: true,
      isConfigured: false,
      configError: 'Configuração incompleta do Supabase: falta VITE_SUPABASE_URL.',
    };
  }

  if (!isValidSupabaseUrl(rawUrl)) {
    return {
      url: null,
      hasUrl: true,
      hasAnonKey,
      isConfigured: false,
      configError:
        'Configuração inválida do Supabase: VITE_SUPABASE_URL deve ser um URL HTTPS válido.',
    };
  }

  if (!hasAnonKey) {
    return {
      url: rawUrl,
      hasUrl: true,
      hasAnonKey: false,
      isConfigured: false,
      configError: 'Configuração incompleta do Supabase: falta VITE_SUPABASE_ANON_KEY.',
    };
  }

  if (isForbiddenSecretKey(rawAnonKey)) {
    return {
      url: rawUrl,
      hasUrl: true,
      hasAnonKey: true,
      isConfigured: false,
      configError:
        'Bloqueado por segurança: não utilize uma Secret Key ou service_role key no frontend. Utilize apenas a Publishable Key / Anon Key.',
    };
  }

  return {
    url: rawUrl,
    hasUrl: true,
    hasAnonKey: true,
    isConfigured: true,
    configError: null,
  };
}

const rawSupabaseUrl = readEnv('VITE_SUPABASE_URL');
const rawSupabaseAnonKey = readEnv('VITE_SUPABASE_ANON_KEY');

export const supabaseConfig: Readonly<SupabaseConfigStatus> = Object.freeze(
  buildConfigStatus(rawSupabaseUrl, rawSupabaseAnonKey)
);

export const isSupabaseConfigured: boolean = supabaseConfig.isConfigured;

export const supabase: SupabaseClient | null = supabaseConfig.isConfigured
  ? createClient(rawSupabaseUrl, rawSupabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Returns the initialised Supabase client or throws a clear error
 * if the environment configuration is missing or invalid.
 */
export function requireSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      supabaseConfig.configError ??
        'Cliente Supabase indisponível. Verifique as variáveis de ambiente.'
    );
  }
  return supabase;
}

if (!supabaseConfig.isConfigured && typeof console !== 'undefined' && import.meta.env?.DEV) {
  console.warn(`[IP PROFIT] ${supabaseConfig.configError}`);
}
