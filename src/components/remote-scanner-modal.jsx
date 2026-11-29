"use client";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertCircle,
  Check,
  Copy,
  QrCode,
  Radio,
  RefreshCw,
  Smartphone,
  Unplug,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getScannerUrl, isRealtimeConfigured } from "@/lib/scanner-bridge";

export function RemoteScannerModal({
  open,
  onOpenChange,
  sessionId,
  channelStatus,
  lastReceived,
  onRegenerateSession,
  onDisconnectSession,
}) {
  const [copied, setCopied] = useState(false);

  const hasSession = Boolean(String(sessionId || "").trim());
  const scannerUrl = hasSession ? getScannerUrl(sessionId) : "";

  const handleCopyUrl = async () => {
    if (!scannerUrl) return;
    try {
      await navigator.clipboard.writeText(scannerUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignora si el navegador restringe portapapeles
    }
  };

  const displayLabel = lastReceived
    ? lastReceived.productName || lastReceived.code
    : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="size-5" />
            Vincular celular como escáner PWA
          </DialogTitle>
          <DialogDescription>
            Escanea este código QR con tu celular para usar la cámara móvil
            como lector inalámbrico de esta caja. La sesión seguirá activa al
            cerrar esta ventana.
          </DialogDescription>
        </DialogHeader>

        {!isRealtimeConfigured ? (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-semibold">Faltan variables de Supabase</p>
              <p className="mt-1">
                Configura <code>VITE_SUPABASE_URL</code> y{" "}
                <code>VITE_SUPABASE_ANON_KEY</code> en tu <code>.env</code> y
                en Vercel.
              </p>
            </div>
          </div>
        ) : !hasSession ? (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              La sesión del escáner remoto está desvinculada.
            </p>
            <Button
              type="button"
              onClick={onRegenerateSession}
              className="gap-2"
            >
              <RefreshCw className="size-4" />
              Generar nueva sesión QR
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-2">
            <div className="rounded-2xl border border-border bg-white p-4 shadow-xs">
              <QRCodeSVG value={scannerUrl} size={190} level="M" />
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-md border border-border bg-muted px-3 py-1 font-mono text-sm font-semibold tracking-wider">
                {sessionId}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onRegenerateSession}
                title="Generar nuevo código de sesión"
              >
                <RefreshCw className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleCopyUrl}
                title="Copiar enlace de escáner"
              >
                {copied ? (
                  <Check className="size-4 text-emerald-600" />
                ) : (
                  <Copy className="size-4" />
                )}
              </Button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <Radio
                className={`size-3.5 ${
                  channelStatus === "SUBSCRIBED"
                    ? "text-emerald-600"
                    : "text-amber-500"
                }`}
              />
              <span className="text-muted-foreground">
                {channelStatus === "SUBSCRIBED"
                  ? "Canal en vivo activo · Sigue escuchando aunque cierres el modal"
                  : "Conectando canal en tiempo real..."}
              </span>
            </div>

            {lastReceived && (
              <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-emerald-600/30 bg-emerald-600/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
                <span className="flex min-w-0 items-center gap-1.5">
                  <Smartphone className="size-4 shrink-0" />
                  <span className="truncate">
                    Último recibido:{" "}
                    <strong className="font-semibold">{displayLabel}</strong>
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[11px] opacity-80">
                  {lastReceived.at}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          {hasSession && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={onDisconnectSession}
              className="gap-1.5"
            >
              <Unplug className="size-4" />
              Desvincular sesión
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="ml-auto gap-1.5"
          >
            <X className="size-4" />
            Cerrar ventana
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}