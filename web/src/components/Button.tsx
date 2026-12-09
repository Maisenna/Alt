import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "./Icons";

type Props = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
};

/** Pilleknapp med pil i sirkel (Legora-oppsettet). */
export function Button({ href, children, variant = "primary" }: Props) {
  return (
    <Link href={href} className={`btn btn-${variant}`}>
      <span className="btn-label">{children}</span>
      <span className="btn-icon">
        <ArrowRight />
      </span>
    </Link>
  );
}
