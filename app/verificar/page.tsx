import { VerifyClient } from "@/app/verificar/verify-client";

export default async function VerifyPage({
  searchParams
}: {
  searchParams?: Promise<{
    token?: string;
    dni?: string;
  }>;
}) {
  const params = (await searchParams) ?? {};
  const initialQuery = params.token ?? params.dni ?? "";
  return <VerifyClient initialQuery={initialQuery} />;
}
