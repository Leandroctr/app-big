import { requireTenantAccess } from "@/lib/admin-identity.server";
import { appConfig } from "@/lib/app-config";
import { collectiveEnabled } from "@/lib/push-dispatch-policy.server";
import { checkDispatch } from "@/lib/push-dispatch.server";

export const runtime = "nodejs";

const bigPixOrigin = "https://pwa.app-bigpix.com";
const noStore = { "Cache-Control": "no-store" };

const scope = { appId: "a551-check", tenantDomain: "a551.invalid" };
const actor = "a551-check";
const content = {
  operationId: "a551-check",
  title: "A5.5.1 synthetic check",
  message: "Synthetic HMAC validation",
  targetUrl: "https://a551.invalid/",
};
const recipients = ["a551-recipient-1", "a551-recipient-2"];
const stateReader: Parameters<typeof checkDispatch>[0] = {
  async rpc(name, { p_app }) {
    if (name !== "push_dispatch_state" || p_app !== scope.appId) {
      throw new Error("Unexpected synthetic state request");
    }
    return { data: "0", error: null };
  },
};

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (process.env.VERCEL_ENV !== "production" || collectiveEnabled() ||
      appConfig.publicUrl.replace(/\/$/, "") !== bigPixOrigin ||
      url.origin !== bigPixOrigin || request.headers.get("origin") !== bigPixOrigin) {
    return new Response(null, { status: 404, headers: noStore });
  }
  const contentLength = request.headers.get("content-length");
  if (url.search || (contentLength !== null && contentLength !== "0") || (await request.text()) !== "") {
    return new Response(null, { status: 400, headers: noStore });
  }
  if (!(await requireTenantAccess().catch(() => null))) {
    return new Response(null, { status: 401, headers: noStore });
  }

  const now = Date.now();
  const clock = () => now;
  const prepared = await checkDispatch(stateReader, scope, actor, content, recipients, undefined, true, clock);
  const checks = {
    keyUsable: prepared.state === "prepared",
    validSignatureAccepted: false,
    alteredSignatureRejected: false,
    changedContentRejected: false,
    expiredConfirmationRejected: false,
  };
  if (prepared.state === "prepared") {
    const proof = prepared.confirmation;
    const alteredProof = proof.slice(0, -1) + (proof.endsWith("0") ? "1" : "0");
    const expiresAt = Number(proof.split(".", 1)[0]);
    const verify = (draft: typeof content, confirmation: string, readClock = clock) =>
      checkDispatch(stateReader, scope, actor, draft, recipients, confirmation, false, readClock);

    checks.validSignatureAccepted = (await verify(content, proof)).state === "verified";
    checks.alteredSignatureRejected = (await verify(content, alteredProof)).state === "stale";
    checks.changedContentRejected =
      (await verify({ ...content, title: "A5.5.1 changed title" }, proof)).state === "stale";
    checks.expiredConfirmationRejected = Number.isSafeInteger(expiresAt) && expiresAt > now &&
      (await verify(content, proof, () => expiresAt)).state === "stale";
  }
  return Response.json(checks, {
    status: Object.values(checks).every(Boolean) ? 200 : 503,
    headers: noStore,
  });
}
