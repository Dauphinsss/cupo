export default function Esqueleto() {
  return (
    <div role="status" aria-label="Abriendo la página" style={{ display: "grid", gap: 20 }}>
      <div className="hueso" style={{ height: 54, width: "min(100%, 420px)" }} />
      <div className="hueso" style={{ height: 210 }} />
      <div className="hueso" style={{ height: 96 }} />
      <div className="hueso" style={{ height: 96 }} />
    </div>
  );
}
