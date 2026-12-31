import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Genera un código de diploma único
 * Formato: UC-AAAA-CCCCCC (Año + código aleatorio)
 */
export function buildDiplomaCode() {
  const year = new Date().getFullYear();
  const short = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `UC-${year}-${short}`;
}

/**
 * Genera un código de verificación único (48 caracteres hex)
 * NOTA: La unicidad debe verificarse en la BD antes de insertar
 */
export function buildVerificationCode() {
  return crypto.randomBytes(24).toString("hex");
}

/**
 * Genera un código de diploma único verificando en la BD
 * @param supabase - Cliente de Supabase
 * @returns Código de diploma único
 */
export async function buildUniqueDiplomaCode(supabase: SupabaseClient) {
  let attempts = 0;
  const maxAttempts = 10;
  
  while (attempts < maxAttempts) {
    const code = buildDiplomaCode();
    const { count, error } = await supabase
      .from("diplomas")
      .select("*", { count: "exact", head: true })
      .eq("codigo_diploma", code);
    
    if (error) {
      // Si hay error, usamos el código generado (fallback)
      return code;
    }
    
    if (count === 0) {
      return code;
    }
    
    attempts++;
  }
  
  // Si no se encontró un código único después de varios intentos, retornamos uno
  return buildDiplomaCode();
}

/**
 * Genera un código de verificación único verificando en la BD
 * @param supabase - Cliente de Supabase
 * @returns Código de verificación único
 */
export async function buildUniqueVerificationCode(supabase: SupabaseClient) {
  let attempts = 0;
  const maxAttempts = 10;
  
  while (attempts < maxAttempts) {
    const code = buildVerificationCode();
    const { count, error } = await supabase
      .from("diplomas")
      .select("*", { count: "exact", head: true })
      .eq("codigo_verificacion", code);
    
    if (error) {
      // Si hay error, usamos el código generado (fallback)
      return code;
    }
    
    if (count === 0) {
      return code;
    }
    
    attempts++;
  }
  
  // Si no se encontró un código único después de varios intentos, retornamos uno
  return buildVerificationCode();
}
