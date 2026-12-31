import { DashboardClient } from "@/app/dashboard/dashboard-client";

export const dynamic = "force-dynamic";

export default function PanelPage() {
  return (
    <main className="container grid" style={{ gap: "1rem" }}>
      <section className="card">
        <p className="eyebrow">Panel administrativo · acceso directo</p>
        <h1>Gestión de diplomas</h1>
        <p className="muted">
          Acceso abierto sin inicio de sesión. La protección de este panel depende de la URL y del entorno de despliegue.
        </p>
      </section>
      <DashboardClient />
    </main>
  );
}
