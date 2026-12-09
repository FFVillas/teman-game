import { getDictionary } from "@/i18n/server";
import { format } from "@/i18n/format";

interface LfgHeroProps {
  gameIcon: string;
  gameName: string;
}

export default async function LfgHero({ gameIcon, gameName }: LfgHeroProps) {
  const t = await getDictionary();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG icon, no benefit from next/image optimization */}
        <img src={gameIcon} alt="" className="h-5 w-6 object-contain" />
        <h1 className="text-xl font-extrabold text-white sm:text-2xl">
          {format(t.lfg.heroTitle, { game: gameName })}
        </h1>
      </div>
      <p className="max-w-2xl text-sm text-text-muted sm:text-base">
        {t.lfg.heroDescription}
      </p>
    </div>
  );
}
