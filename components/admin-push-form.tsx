"use client";

import { useRef, useState } from "react";
import { AdminBrand, type AdminIdentity } from "@/components/admin-brand";
import { appConfig } from "@/lib/app-config";

type SendStatus = {
  type: "idle" | "success" | "error";
  message: string;
};

type SendResult = {
  error?: string;
  recipients?: number;
  targetCount?: number;
};

export function AdminPushForm({ brand, estimate }: { brand: AdminIdentity; estimate: number | null }) {
  const [status, setStatus] = useState<SendStatus>({
    type: "idle",
    message: "",
  });
  const [isSending, setIsSending] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<{ data: FormData; target: "test" | "all" } | null>(null);

  function confirmSend(data: FormData, target: "test" | "all") {
    setPending({ data, target });
    dialog.current?.showModal();
  }

  function acceptSend() {
    if (!pending || isSending) return;
    const { data, target } = pending;
    setPending(null);
    dialog.current?.close();
    void sendPush(data, target);
  }

  async function sendPush(formData: FormData, targetType: "test" | "all") {
    const title = String(formData.get("title") || "").trim();
    const message = String(formData.get("message") || "").trim();
    const targetUrl = String(formData.get("targetUrl") || "").trim();

    if (!title || !message) {
      setStatus({
        type: "error",
        message: "Preencha titulo e mensagem antes de enviar.",
      });
      return;
    }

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
          targetType,
        }),
      });

      const result = (await response.json().catch(() => null)) as SendResult | null;
      const recipientCount = result?.recipients ?? result?.targetCount;

      setStatus({
        type: response.ok ? "success" : "error",
        message:
          result?.error ||
          (response.ok
            ? recipientCount === undefined ? "Envio confirmado. Total de destinatários indisponível." : `Push enviado para ${recipientCount} inscrito(s).`
            : "Falha ao enviar push."),
      });
    } catch {
      setStatus({
        type: "error",
        message: "Nao foi possivel conectar com a API de envio.",
      });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <>
    <form className="grid gap-4 input-divider" onSubmit={(event) => {
      event.preventDefault();
      const submitter = (event.nativeEvent as SubmitEvent).submitter;
      const target = submitter?.getAttribute("value") === "all" ? "all" : "test";
      const data = new FormData(event.currentTarget);
      if (!String(data.get("title") ?? "").trim() || !String(data.get("message") ?? "").trim()) {
        setStatus({ type: "error", message: "Preencha título e mensagem antes de enviar." });
        return;
      }
      confirmSend(data, target);
    }}>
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

      <div className="grid grid-cols-2 gap-3">
        <button
          className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-sm font-bold text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSending}
          value="test"
          type="submit"
        >
          {isSending ? "Enviando..." : "Enviar teste"}
        </button>
        <button
          className="primary min-h-12 rounded-lg px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSending}
          value="all"
          type="submit"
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
          <p>{pending.target === "test" ? "Enviar notificação de teste" : "Enviar campanha de notificações"} para {brand.name}.</p>
          <p>Campanha: {String(pending.data.get("title") || "").trim()}</p>
          <p>Destinatários estimados: {estimate === null ? "indisponível" : new Intl.NumberFormat("pt-BR").format(Math.min(estimate, pending.target === "test" ? 1 : 10000))}.</p>
          <p>A estimativa usa registros com permissão concedida. O total final é calculado no envio.</p>
        </>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="primary" onClick={acceptSend}>Confirmar envio</button>
        <button type="button" className="subtle-link" onClick={() => dialog.current?.close()}>Cancelar</button>
      </div>
    </dialog>
    </>
  );
}
