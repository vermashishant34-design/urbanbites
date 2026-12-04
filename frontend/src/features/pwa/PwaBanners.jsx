import { Download, RefreshCw, Share, WifiOff, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';

import { ROUTES } from '../../constants/index.js';
import { usePwa } from './usePwa.js';

export function PwaBanners() {
  const { pathname } = useLocation();
  const {
    isOnline,
    canInstall,
    isIosInstallable,
    promptInstall,
    dismissInstall,
    updateAvailable,
    applyUpdate,
    dismissUpdate,
  } = usePwa();

  const isInTransaction =
    pathname === ROUTES.CHECKOUT || pathname === ROUTES.CART;

  return (
    <>
      {!isOnline ? (
        <div
          role="status"
          className="border-b border-amber-300/60 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 sm:text-sm"
        >
          <span className="inline-flex items-center justify-center gap-1.5">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            You&rsquo;re currently offline. Placing orders, cart updates, and payments require an internet connection.
          </span>
        </div>
      ) : null}

      {updateAvailable && !isInTransaction ? (
        <div
          role="status"
          className="border-b border-brand/20 bg-forest px-4 py-2.5 text-cream"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="font-medium">
              A new version of Urban Bites is available.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={applyUpdate}
                className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-1 text-xs font-semibold text-ink hover:bg-gold-hover"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Update Now
              </button>
              <button
                type="button"
                onClick={dismissUpdate}
                aria-label="Dismiss update notification"
                className="rounded-full p-1 text-cream/80 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {(canInstall || isIosInstallable) && !isInTransaction ? (
        <div
          role="region"
          aria-label="Install Urban Bites app"
          className="border-b border-black/[0.06] bg-card px-4 py-2.5"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink sm:text-sm">
                Install Urban Bites
              </p>
              <p className="text-[11px] text-ink-muted sm:text-xs">
                {canInstall
                  ? 'Add Urban Bites to your home screen for quick, app-like ordering.'
                  : 'In Safari, tap the Share button and choose "Add to Home Screen".'}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {canInstall ? (
                <button
                  type="button"
                  onClick={promptInstall}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-cream transition-colors hover:bg-brand/90"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Install Urban Bites
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                  <Share className="h-3.5 w-3.5" aria-hidden="true" />
                  Add to Home Screen
                </span>
              )}
              <button
                type="button"
                onClick={dismissInstall}
                aria-label="Dismiss install prompt"
                className="rounded-full p-1.5 text-ink-muted hover:bg-black/5 hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default PwaBanners;
