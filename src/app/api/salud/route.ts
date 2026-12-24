import { fondo } from "@/db/cliente";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await fondo.query("select 1");
    return Response.json({ bien: true });
  } catch {
    return Response.json({ bien: false }, { status: 503 });
  }
}
