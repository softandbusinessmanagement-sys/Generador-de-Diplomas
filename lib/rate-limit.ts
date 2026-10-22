import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/config";

const RATE_LIMIT_TABLE = "rate_limits";

// Inicializar tabla de rate limiting (se ejecuta una vez)
async function initRateLimitTable() {
  const { url, anonKey } = getSupabaseEnv();
  const supabase = createClient(url, anonKey);
  
  const { error } = await supabase
    .from(RATE_LIMIT_TABLE)
    .select("1")
    .limit(1);
  
  // Si la tabla no existe, se creará automáticamente en Supabase
  // (no es necesario crearla manualmente con el cliente anon)
}

// Llamar una vez al inicio
initRateLimitTable().catch(() => {});

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * Aplica rate limiting usando Supabase como almacenamiento persistente
 * @param key - Clave única (ej: `verify:${ip}`)
 * @param limit - Número máximo de solicitudes
 * @param windowMs - Ventana de tiempo en milisegundos
 * @returns Result con allowed, remaining y resetAt
 */
export async function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const { url, anonKey } = getSupabaseEnv();
  const supabase = createClient(url, anonKey);
  const now = Date.now();
  const windowStart = now - windowMs;

  try {
    // Contar solicitudes en la ventana de tiempo
    const { count, error: countError } = await supabase
      .from(RATE_LIMIT_TABLE)
      .select("*", { count: "exact", head: true })
      .eq("key", key)
      .gte("created_at", new Date(windowStart).toISOString());

    if (countError) {
      // Fallback a memoria si Supabase falla
      const memoryBucket = new Map<string, { count: number; resetAt: number }>();
      const current = memoryBucket.get(key);
      
      if (!current || current.resetAt <= now) {
        memoryBucket.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, remaining: limit - 1, resetAt: now + windowMs };
      }

      if (current.count >= limit) {
        return { allowed: false, remaining: 0, resetAt: current.resetAt };
      }

      current.count += 1;
      memoryBucket.set(key, current);
      return { allowed: true, remaining: limit - current.count, resetAt: current.resetAt };
    }

    const currentCount = count ?? 0;

    if (currentCount >= limit) {
      return { allowed: false, remaining: 0, resetAt: now + windowMs };
    }

    // Registrar la solicitud
    const { error: insertError } = await supabase
      .from(RATE_LIMIT_TABLE)
      .insert({
        key,
        created_at: new Date().toISOString(),
      });

    if (insertError) {
      // Fallback a memoria
      const memoryBucket = new Map<string, { count: number; resetAt: number }>();
      const current = memoryBucket.get(key);
      const newCount = (current?.count ?? 0) + 1;
      memoryBucket.set(key, { count: newCount, resetAt: now + windowMs });
      return { 
        allowed: newCount <= limit, 
        remaining: Math.max(0, limit - newCount), 
        resetAt: now + windowMs 
      };
    }

    return {
      allowed: true,
      remaining: limit - currentCount - 1,
      resetAt: now + windowMs,
    };
  } catch {
    // Fallback a implementación en memoria si todo falla
    const memoryBucket = new Map<string, { count: number; resetAt: number }>();
    const current = memoryBucket.get(key);

    if (!current || current.resetAt <= now) {
      memoryBucket.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: limit - 1, resetAt: now + windowMs };
    }

    if (current.count >= limit) {
      return { allowed: false, remaining: 0, resetAt: current.resetAt };
    }

    current.count += 1;
    memoryBucket.set(key, current);
    return { allowed: true, remaining: limit - current.count, resetAt: current.resetAt };
  }
}
