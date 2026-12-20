"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { privateSurface } from "@/lib/client/meta-pixel";

// Once a third-party script has loaded it cannot be unloaded on a soft
// navigation. Open the private creator in a fresh document in that case.
export default function StoreLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: string }) {
  return <Link {...props} href={href} onNavigate={event => {
    if (window.fbq && privateSurface(href)) {
      event.preventDefault();
      location.assign(href);
    }
  }} />;
}
