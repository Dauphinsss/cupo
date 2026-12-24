import { aHtml } from "@/dominio/texto";
export const Texto = ({ children, className }: { children: string; className?: string }) => <span className={className} dangerouslySetInnerHTML={{ __html: aHtml(children) }} />;
