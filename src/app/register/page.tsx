import { RegisterForm } from "@/components/auth/register-form";
import type { SubscriptionPlanId } from "@/lib/plans";

function parsePlanParam(raw?: string): SubscriptionPlanId {
  if (raw === "RETENTION" || raw === "FULL_POS" || raw === "CUSTOM") {
    return raw;
  }
  return "FULL_POS";
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  return <RegisterForm initialPlan={parsePlanParam(plan)} />;
}
