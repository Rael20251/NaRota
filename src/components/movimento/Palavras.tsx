import { Children, cloneElement, isValidElement, type CSSProperties, type ReactNode } from "react";

/**
 * Separa o texto em palavras já no servidor, para o título subir palavra por palavra só com CSS (globals.css, .palavra).
 * Assim o título aparece junto com a página, sem esperar nenhum JavaScript. Aceita texto, <br> e <span> dentro.
 */
export function Palavras({ children }: { children: ReactNode }) {
  let i = 0;
  const abrir = (no: ReactNode): ReactNode =>
    Children.map(no, (f) => {
      if (typeof f === "string" || typeof f === "number")
        return String(f)
          .split(/(\s+)/)
          .map((t) => (t.trim() ? <span key={i} className="palavra"><span style={{ "--i": i++ } as CSSProperties}>{t}</span></span> : t));
      if (isValidElement<{ children?: ReactNode }>(f) && f.props.children) return cloneElement(f, undefined, abrir(f.props.children));
      return f;
    });
  return <>{abrir(children)}</>;
}
