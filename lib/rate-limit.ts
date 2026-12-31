import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/config";

const RATE_LIMIT_TABLE = "rate_limits";

// Respaldo en memoria por proceso. Se usa únicamente si Supabase falla.
const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

function memoryRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number
): RateLimitResult {
  // Limpieza acotada para evitar crecimiento indefinido del mapa.
  if (memoryBuckets.size > 1000) {
    for (const [bucketKey, bucket] of memoryBuckets) {
      if (bucket.resetAt <= now) {
        memoryBuckets.delete(bucketKey);
      }
    }
  }

  const current = memoryBuckets.get(key);

  if (!current || current.resetAt <= now) {
    const resetAt = now + windowMs;
    memoryBuckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt };
  }

  if (current.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: current.resetAt };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: limit - current.count,
    resetAt: current.resetAt
  };
}

/**
 * Aplica rate limiting usando Supabase como almacenamiento persistente y
 * memoria del proceso como respaldo si la consulta falla.
 */
export async function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStart = now - windowMs;

  try {
    const { url, anonKey } = getSupabaseEnv();
    const supabase = createClient(url, anonKey, {
      auth: { persistSession: false }
    });

    const { count, error: countError } = await supabase
      .from(RATE_LIMIT_TABLE)
      .select("*", { count: "exact", head: true })
      .eq("key", key)
      .gte("created_at", new Date(windowStart).toISOString());

    if (countError) {
      return memoryRateLimit(key, limit, windowMs, now);
    }

    const currentCount = count ?? 0;
    if (currentCount >= limit) {
      return { allowed: false, remaining: 0, resetAt: now + windowMs };
    }

    const { error: insertError } = await supabase
      .from(RATE_LIMIT_TABLE)
      .insert({ key, created_at: new Date().toISOString() });

    if (insertError) {
      return memoryRateLimit(key, limit, windowMs, now);
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - currentCount - 1),
      resetAt: now + windowMs
    };
  } catch {
    return memoryRateLimit(key, limit, windowMs, now);
  }
}
