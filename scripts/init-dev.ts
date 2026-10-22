/**
 * Script para inicializar el entorno de desarrollo
 * Crea un usuario administrador de prueba en Supabase
 * 
 * ⚠️  SOLO PARA DESARROLLO LOCAL
 * NO USAR EN PRODUCCIÓN
 */

import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "../lib/supabase/config";
import * as readline from "node:readline/promises";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function main() {
  console.log("🔧 Inicializando entorno de desarrollo...\n");

  try {
    const { url, anonKey } = getSupabaseEnv();
    const supabase = createClient(url, anonKey);

    // Verificar si ya existe un usuario
    const { data: { user: existingUser }, error: userError } = await supabase.auth.getUser();
    
    if (existingUser) {
      console.log("⚠️  Ya hay una sesión activa:");
      console.log(`   Email: ${existingUser.email}`);
      console.log(`   ID: ${existingUser.id}\n`);
      
      const { data: admin } = await supabase
        .from("administradores")
        .select("*")
        .eq("id", existingUser.id)
        .single();
      
      if (admin) {
        console.log("✅ Este usuario ya es administrador:");
        console.log(`   Rol: ${admin.rol}`);
        console.log(`   Activo: ${admin.activo}\n`);
        return;
      }
    }

    console.log("📝 Por favor, proporcióname los siguientes datos para el usuario administrador:\n");

    const email = await rl.question("Email: ");
    const password = await rl.question("Contraseña: ");
    const nombres = await rl.question("Nombres: ");
    const apellidos = await rl.question("Apellidos: ");
    const rol = await rl.question("Rol (principal/secundario): [principal] ") || "principal";

    console.log("\n🔐 Creando usuario en Supabase Auth...");
    
    // Crear usuario
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError || !authData.user) {
      console.error("❌ Error al crear usuario:", authError?.message);
      return;
    }

    console.log(`✅ Usuario creado: ${authData.user.id}\n`);

    console.log("📋 Añadiendo perfil de administrador...");
    
    // Añadir a administradores
    const { error: adminError } = await supabase
      .from("administradores")
      .insert({
        id: authData.user.id,
        nombres,
        apellidos,
        correo: email,
        rol,
        activo: true,
      });

    if (adminError) {
      console.error("❌ Error al añadir administrador:", adminError.message);
      return;
    }

    console.log("✅ Administrador creado correctamente!\n");
    console.log("📋 Resumen:");
    console.log(`   Email: ${email}`);
    console.log(`   Contraseña: ${password}`);
    console.log(`   Rol: ${rol}`);
    console.log(`\n⚠️  GUARDA ESTAS CREDENCIALES EN UN LUGAR SEGURO\n`);
    console.log("🚀 Puedes iniciar sesión en http://localhost:3000/login");

  } catch (error: any) {
    console.error("❌ Error:", error.message);
  } finally {
    rl.close();
  }
}

main();
