"use client";

import {
  connectProviders as providers,
  type ConnectedProvider,
} from "@/data/connect-providers";
import { useT } from "@/i18n/client";

export type { ConnectedProvider };

interface ConnectStepProps {
  connected: Set<ConnectedProvider>;
  onToggle: (provider: ConnectedProvider) => void;
}

export default function ConnectStep({ connected, onToggle }: ConnectStepProps) {
  const t = useT();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold text-white">
          {t.onboarding.connectTitle}
        </h2>
        <p className="text-sm text-text-muted">
          {t.onboarding.connectDescription}
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        {providers.map((provider) => {
          const isConnected = connected.has(provider.id);
          return (
            <button
              key={provider.id}
              type="button"
              onClick={() => onToggle(provider.id)}
              aria-pressed={isConnected}
              className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                isConnected
                  ? "border-brand bg-brand/10"
                  : "border-border-strong hover:border-white/30"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
              <img src={provider.icon} alt="" className="size-6 shrink-0" />
              <div className="flex flex-1 flex-col">
                <span className="text-sm font-bold text-white">
                  {provider.label}
                </span>
                <span className="text-xs text-text-muted">
                  {t.onboarding[provider.captionKey]}
                </span>
              </div>
              <span
                className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold ${
                  isConnected
                    ? "bg-brand text-white"
                    : "border border-border-strong text-text-muted"
                }`}
              >
                {isConnected ? t.onboarding.connected : t.onboarding.connect}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
