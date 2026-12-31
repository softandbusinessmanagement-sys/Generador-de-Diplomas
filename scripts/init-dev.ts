/**
 * Script para crear el primer administrador en un proyecto Supabase.
 * Requiere SUPABASE_SERVICE_ROLE_KEY (solo para uso local; nunca en NEXT_PUBLIC_*).
 */

import { createClient } from "@supabase/supabase-js";
import * as readline from "node:readline/promises";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      "❌ Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el entorno (.env.local)."
    );
    return;
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  const email = (await rl.question("Email: ")).trim();
  const password = await rl.question("Contraseña (mínimo 8 caracteres): ");
  const nombres = (await rl.question("Nombres: ")).trim();
  const apellidos = (await rl.question("Apellidos: ")).trim();
  const rolInput = ((await rl.question("Rol (principal/secundario) [principal]: ")) || "principal").trim();
  const rol = rolInput === "secundario" ? "secundario" : "principal";

  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true
  });

  if (authError || !authData.user) {
    console.error("❌ Error al crear usuario:", authError?.message ?? "sin detalle");
    return;
  }

  const { error: adminError } = await supabase.from("administradores").insert({
    id: authData.user.id,
    nombres,
    apellidos,
    correo: email,
    rol,
    activo: true
  });

  if (adminError) {
    console.error("❌ Usuario Auth creado, pero falló el perfil administrador:", adminError.message);
    console.error(`   Cree el perfil manualmente para el UUID ${authData.user.id}.`);
    return;
  }

  console.log("✅ Administrador creado correctamente.");
  console.log(`   Email: ${email}`);
  console.log(`   Rol: ${rol}`);
  console.log("   Abra el panel en http://localhost:3000/panel");
}

main()
  .catch((error) => {
    console.error("❌ Error inesperado:", error instanceof Error ? error.message : String(error));
  })
  .finally(() => {
    rl.close();
  });
