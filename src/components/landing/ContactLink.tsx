"use client";

import { useLandingContent } from "./LandingLocaleContext";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

type ContactLinkProps = {
  className?: string;
  children?: ReactNode;
  onClick?: () => void;
};

/**
 * Renders the contact email without ever placing the literal address in the
 * server-rendered HTML. Cloudflare Email Obfuscation only rewrites addresses it
 * finds in the HTML response, so deferring assembly to the client keeps
 * email-decode.min.js out of the landing page's critical request chain.
 */
export function ContactLink({ className, children, onClick }: ContactLinkProps) {
  const { social } = useLandingContent();
  const [href, setHref] = useState<string | undefined>(undefined);

  useEffect(() => {
    setHref(`mailto:${social.emailUser}@${social.emailDomain}`);
  }, [social.emailDomain, social.emailUser]);

  const handleClick = () => {
    if (!href) {
      window.location.href = `mailto:${social.emailUser}@${social.emailDomain}`;
    }
    onClick?.();
  };

  const label =
    children ??
    (href
      ? `${social.emailUser}@${social.emailDomain}`
      : `${social.emailUser} [at] ${social.emailDomain}`);

  return (
    <a className={className} href={href} onClick={handleClick}>
      {label}
    </a>
  );
}