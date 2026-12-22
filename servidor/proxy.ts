/**
 * Cabeçalhos de segurança (SEGURANCA_E_PRIVACIDADE seção 2).
 *
 * Aplicados em todas as respostas pelo proxy. CSP sem unsafe-inline e sem
 * fontes externas, HSTS apenas em produção, e proibição de enquadramento.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { origemPara } from './lib/cors';

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co https://api.asaas.com https://api-sandbox.asaas.com https://api.resend.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export function proxy(requisicao: NextRequest): NextResponse {
  const resposta = NextResponse.next();
  resposta.headers.set('Access-Control-Allow-Origin', origemPara(requisicao.headers.get('origin'), requisicao.nextUrl.pathname));
  resposta.headers.set('Content-Security-Policy', CSP);
  resposta.headers.set('X-Content-Type-Options', 'nosniff');
  resposta.headers.set('X-Frame-Options', 'DENY');
  resposta.headers.set('Referrer-Policy', 'no-referrer');
  resposta.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  if (process.env.NODE_ENV === 'production') {
    resposta.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  }
  return resposta;
}

export const config = {
  matcher: ['/api/:path*'],
};
