"use client";

import { useEffect, useState } from "react";
import BackLink from "@/components/BackLink";
import { useT } from "@/i18n/client";
import { readOutsideSocial, SOCIAL_FALLBACK } from "@/lib/section-origin";

/**
 * Leaves Social entirely rather than stepping back through its sub-pages.
 * Resolved after mount because sessionStorage can't be read during SSR.
 */
export default function SocialBackLink() {
  const t = useT();
  const [href, setHref] = useState(SOCIAL_FALLBACK);

  useEffect(() => {
    const origin = readOutsideSocial();
    // Runs once on mount to hydrate client-only sessionStorage state, which
    // isn't readable during SSR — same exemption as AuthContext.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (origin) setHref(origin);
  }, []);

  // Not history: Social has to leave the whole section, not step back through it.
  return <BackLink label={t.common.back} href={href} useHistory={false} />;
}
