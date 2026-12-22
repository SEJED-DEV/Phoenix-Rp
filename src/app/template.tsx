import type { ReactNode } from "react";
import { ViewTransition } from "react";

export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition name="page-swap">
      <div className="page-transition">{children}</div>
    </ViewTransition>
  );
}
