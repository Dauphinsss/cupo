import katex from "katex";

/** Se convierte en el servidor: al navegador solo llega HTML. */
export function Formula({ children }: { children: string }) {
  return <span dangerouslySetInnerHTML={{ __html: katex.renderToString(children, { throwOnError: true, output: "htmlAndMathml" }) }} />;
}
