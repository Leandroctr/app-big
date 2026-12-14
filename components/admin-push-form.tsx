"use client";

import { useRef, useState } from "react";
import { AdminBrand, type AdminIdentity } from "@/components/admin-brand";
import { appConfig } from "@/lib/app-config";

type SendStatus = {
  type: "idle" | "success" | "error";
  message: string;
};

type SendResult = {
  ok?: boolean;
  error?: string;
  outcome?: "accepted" | "partial" | "unknown" | "rejected";
  targetCount?: number;
};

export function AdminPushForm({ brand, estimate }: { brand: AdminIdentity; estimate: { test: number; testConfigured: boolean; all: number | null; incomplete: boolean } | null }) {
  const [status, setStatus] = useState<SendStatus>({
    type: "idle",
    message: "",
  });
  const [isSending, setIsSending] = useState(false);
  const sending = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<{ data: FormData; operationId: string; target: "test" | "all" } | null>(null);

  function confirmSend(target: "test" | "all") {
    if (sending.current || dialog.current?.open || !estimate?.[target] || !form.current?.reportValidity()) return;
    const data = new FormData(form.current);
    if (!String(data.get("title")).trim() || !String(data.get("message")).trim()) {
      setStatus({ type: "error", message: "Preencha título e mensagem antes de enviar." });
      return;
    }
    setPending({ data, target, operationId: crypto.randomUUID() });
    dialog.current?.showModal();
  }

  function acceptSend() {
    if (!pending || sending.current || !dialog.current?.open) return;
    sending.current = true;
    const { data, target } = pending;
    setPending(null);
    dialog.current?.close();
    void sendPush(data, target, pending.operationId);
  }

  async function sendPush(formData: FormData, targetType: "test" | "all", operationId: string) {
    const title = String(formData.get("title") || "").trim();
    const message = String(formData.get("message") || "").trim();
    const targetUrl = String(formData.get("targetUrl") || "").trim();

    setIsSending(true);
    setStatus({ type: "idle", message: "" });

    try {
      const response = await fetch("/api/push/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          message,
          targetUrl,
          targetType, operationId,
        }),
      });

      const result = (await response.json().catch(() => null)) as SendResult | null;
      if (response.ok && result?.ok && (result.outcome === "accepted" || result.outcome === "partial")) {
        const warning = result.outcome === "partial";
        setStatus({
          type: warning ? "error" : "success",
          message: `Selecionados: ${result.targetCount}. Mensagem aceita pelo OneSignal${warning ? " com ressalvas" : ""}. Confira as entregas no histórico.`,
        });
      } else {
        setStatus({ type: "error", message: result?.error ?? "Resultado indeterminado. Confira o histórico antes de reenviar." });
      }
    } catch {
      setStatus({ type: "error", message: "Resultado indeterminado. Confira o OneSignal antes de reenviar." });
    } finally {
      sending.current = false;
      setIsSending(false);
    }
  }

  return (
    <>
    <form ref={form} className="grid gap-4 input-divider" onSubmit={event => event.preventDefault()}>
      <label className="grid gap-2 text-sm font-semibold text-slate-700">
        Titulo
        <input
          className="min-h-12 rounded-lg border border-slate-200 bg-white px-3 text-base font-normal text-slate-950 outline-none focus:border-slate-400"
          disabled={isSending}
          name="title"
          required
        />
      </label>

      <label className="grid gap-2 text-sm font-semibold text-slate-700">
        Mensagem
        <textarea
          className="min-h-28 rounded-lg border border-slate-200 bg-white px-3 py-3 text-base font-normal text-slate-950 outline-none focus:border-slate-400"
          disabled={isSending}
          name="message"
          required
        />
      </label>

      <label className="grid gap-2 text-sm font-semibold text-slate-700">
        URL de destino
        <input
          className="min-h-12 rounded-lg border border-slate-200 bg-white px-3 text-base font-normal text-slate-950 outline-none focus:border-slate-400"
          defaultValue={appConfig.platformUrl === "#" ? "" : appConfig.platformUrl}
          disabled={isSending}
          name="targetUrl"
          type="url"
        />
      </label>

      {!estimate?.test && <p>{estimate?.testConfigured === false
        ? "Aparelho de teste não configurado." : "Aparelho de teste indisponível."}</p>}
      {!estimate?.all && <p>{estimate?.incomplete ? "Seleção incompleta. Envio geral bloqueado."
        : estimate?.all === 0 ? "Nenhum destinatário elegível." : "Estimativa indisponível. Envio geral bloqueado."}</p>}
      <div className="grid grid-cols-2 gap-3">
        <button
          className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-sm font-bold text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSending || !estimate?.test}
          onClick={() => confirmSend("test")}
          onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
          type="button"
        >
          {isSending ? "Enviando..." : "Testar aparelho autorizado"}
        </button>
        <button
          className="primary min-h-12 rounded-lg px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSending || !estimate?.all}
          onClick={() => confirmSend("all")}
          onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
          type="button"
        >
          {isSending ? "Enviando..." : "Enviar para todos"}
        </button>
      </div>

      {status.message ? (
        <p
          role={status.type === "error" ? "alert" : "status"}
          className={
            status.type === "success"
              ? "rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800"
              : "rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800"
          }
        >
          {status.message}
        </p>
      ) : null}
    </form>
    <dialog ref={dialog} aria-labelledby="confirm-push-title" onClose={() => setPending(null)}>
      <div className="card-heading"><AdminBrand {...brand} /></div>
      <h2 id="confirm-push-title">Confirmar envio</h2>
      {pending ? (
        <>
          <p>{pending.target === "test" ? "Enviar teste ao aparelho autorizado" : "Enviar campanha de notificações"} para {brand.name}.</p>
          <p>Campanha: {String(pending.data.get("title") || "").trim()}</p>
          <p>Destinatários estimados: {new Intl.NumberFormat("pt-BR").format(estimate?.[pending.target] ?? 0)}.</p>
          <p>A elegibilidade será conferida no envio. A seleção não garante entrega.</p>
        </>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="primary" disabled={isSending || !pending} onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }} onClick={acceptSend}>Confirmar envio</button>
        <button type="button" className="subtle-link" onClick={() => dialog.current?.close()}>Cancelar</button>
      </div>
    </dialog>
    </>
  );
}
