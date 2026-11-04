import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const title = searchParams.get('title') || 'KAYALAMI';
  const subtitle =
    searchParams.get('subtitle') ||
    'Associação de Artistas de Moçambique · Cultura, Comunidade e Direitos';
  const badge = searchParams.get('badge') || 'REPERTÓRIO E CULTURA';

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0f1813',
          backgroundImage:
            'radial-gradient(circle at 85% 15%, rgba(0, 135, 81, 0.4) 0%, transparent 60%), radial-gradient(circle at 10% 90%, rgba(252, 209, 22, 0.15) 0%, transparent 50%)',
          padding: '60px 70px',
          fontFamily: 'sans-serif',
          color: '#ffffff',
          border: '12px solid #008751',
          boxSizing: 'border-box',
        }}
      >
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '8px',
                backgroundColor: '#008751',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                fontWeight: '900',
                color: '#fcd116',
              }}
            >
              K
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '22px', fontWeight: '800', letterSpacing: '2px', color: '#ffffff' }}>
                KAYALAMI
              </span>
              <span style={{ fontSize: '12px', letterSpacing: '1px', color: '#a3b899' }}>
                MOÇAMBIQUE
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'rgba(252, 209, 22, 0.15)',
              border: '1px solid #fcd116',
              borderRadius: '20px',
              padding: '6px 18px',
              fontSize: '13px',
              fontWeight: '700',
              color: '#fcd116',
              letterSpacing: '1.5px',
            }}
          >
            {badge.toUpperCase()}
          </div>
        </div>

        {/* Center Content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '1000px' }}>
          <h1
            style={{
              fontSize: title.length > 40 ? '48px' : '58px',
              fontWeight: '900',
              lineHeight: 1.15,
              color: '#ffffff',
              margin: 0,
            }}
          >
            {title}
          </h1>
          <p
            style={{
              fontSize: '22px',
              color: '#c4d6cb',
              margin: 0,
              lineHeight: 1.4,
              maxHeight: '70px',
              overflow: 'hidden',
            }}
          >
            {subtitle}
          </p>
        </div>

        {/* Bottom Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255, 255, 255, 0.15)',
            paddingTop: '24px',
          }}
        >
          <span style={{ fontSize: '15px', color: '#8c9e94' }}>
            Associação de Artistas de Moçambique · Direitos e Difusão Cultural
          </span>
          <span style={{ fontSize: '16px', fontWeight: '700', color: '#008751' }}>
            kayalami.co.mz
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
