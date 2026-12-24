import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const derivar = (clave: string, sal: Buffer) =>
  new Promise<Buffer>((bien, mal) => scrypt(clave.normalize("NFKC"), sal, 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? mal(e) : bien(k))));

export async function cifrarClave(clave: string) {
  const sal = randomBytes(16);
  return `${sal.toString("base64url")}.${(await derivar(clave, sal)).toString("base64url")}`;
}

export async function claveCorrecta(clave: string, guardada: string | null) {
  // Aunque el usuario no exista se hace el mismo trabajo, para no revelarlo por el tiempo de respuesta.
  const [sal, esperado] = (guardada ?? "AAAAAAAAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA").split(".");
  const k = await derivar(clave, Buffer.from(sal!, "base64url"));
  const e = Buffer.from(esperado!, "base64url");
  return k.length === e.length && timingSafeEqual(k, e) && guardada !== null;
}
