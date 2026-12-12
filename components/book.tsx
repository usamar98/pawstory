import { PawPrint } from "lucide-react";
import type { ReactNode } from "react";

export function Hardcover({ children }: { children: ReactNode }) {
  return (
    <span className="book-case">
      <span className="book-volume">
        <span className="book-edges" aria-hidden="true" />
        <span className="book-jacket">{children}</span>
      </span>
    </span>
  );
}

export function BookSpread({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div className={`book-spread${right ? "" : " book-single"}`}>
      <div className="book-leaf">{left}</div>
      {right && <div className="book-leaf">{right}</div>}
    </div>
  );
}

export function BookIntro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="book-intro">
      <span className="book-ornament" aria-hidden="true"><PawPrint size={23} /></span>
      <h2>{title}</h2>
      {children}
    </div>
  );
}
