import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { api, ApiClientError } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import { useTheme } from '../../lib/theme-context';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_black' | 'filled_blue';
              size?: 'large' | 'medium' | 'small';
              width?: number;
              text?: 'continue_with' | 'signin_with' | 'signup_with';
              shape?: 'rectangular' | 'pill';
              logo_alignment?: 'left' | 'center';
            }
          ) => void;
        };
      };
    };
  }
}

const GSI_SCRIPT_ID = 'google-identity-services';

function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }
    const existing = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google script')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.id = GSI_SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google script'));
    document.head.appendChild(script);
  });
}

export function GoogleSignInButton({
  onSuccess,
  onError,
  text = 'continue_with',
}: {
  onSuccess: (hasTargetRole: boolean) => void;
  onError: (message: string) => void;
  text?: 'continue_with' | 'signin_with' | 'signup_with';
}) {
  const { loginWithGoogle } = useAuth();
  const { theme } = useTheme();
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const [clientId, setClientId] = useState<string | null>(
    () => (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || null
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (clientId) return;
    api
      .getGoogleAuthConfig()
      .then((cfg) => {
        if (cfg.enabled && cfg.clientId) {
          setClientId(cfg.clientId);
        }
      })
      .catch(() => {});
  }, [clientId]);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !buttonRef.current || !window.google?.accounts?.id) return;
        buttonRef.current.innerHTML = '';

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response.credential) {
              onError('Google did not return a valid sign-in credential.');
              return;
            }
            try {
              const profile = await loginWithGoogle(response.credential);
              onSuccess(Boolean(profile.targetRoleId));
            } catch (err) {
              onError(
                err instanceof ApiClientError
                  ? err.message
                  : 'Google sign-in failed. Please try again.'
              );
            }
          },
        });

        const containerWidth = buttonRef.current.parentElement?.clientWidth || 340;
        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: theme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          width: Math.min(360, Math.max(240, containerWidth - 16)),
          text,
          shape: 'pill',
          logo_alignment: 'left',
        });

        setReady(true);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [clientId, loginWithGoogle, onError, onSuccess, text, theme]);

  if (!clientId) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border-default" aria-hidden="true" />
        <span className="text-xs font-ui text-ink-muted">or continue with</span>
        <span className="h-px flex-1 bg-border-default" aria-hidden="true" />
      </div>

      <div className="rounded-full border border-border-default bg-surface-raised/85 p-1.5 shadow-sm backdrop-blur-md transition-all duration-200 hover:border-border-strong hover:shadow-md">
        <div
          ref={buttonRef}
          className={`flex min-h-[44px] w-full items-center justify-center overflow-hidden rounded-full transition-opacity duration-300 ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      <p className="flex items-center justify-center gap-1.5 text-[11px] font-ui text-ink-muted">
        <ShieldCheck className="h-3.5 w-3.5 text-status-success" strokeWidth={1.7} aria-hidden="true" />
        <span>Verified Google OAuth 2.0 sign-in</span>
      </p>
    </div>
  );
}
