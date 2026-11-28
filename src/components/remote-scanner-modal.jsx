"use client";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertCircle,
  Check,
  Copy,
  QrCode,
  Radio,
  RefreshCw,
  Smartphone,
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
import {
  generateSessionId,
  getScannerUrl,
  isRealtimeConfigured,
  subscribeToScannerSession,
} from "@/lib/scanner-bridge";

export function RemoteScannerModal({ open, onOpenChange, onCodeReceived }) {
  const [sessionId, setSessionId] = useState(() => generateSessionId());
  const [channelStatus, setChannelStatus] = useState("CONNECTING");
  const [lastReceived, setLastReceived] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !isRealtimeConfigured) return;

    setChannelStatus("CONNECTING");
    const unsubscribe = subscribeToScannerSession(sessionId, {
      onStatusChange: (status) => setChannelStatus(status),
      onCodeReceived: (code) => {
        setLastReceived({ code, at: new Date().toLocaleTimeString("es-CO") });
        if (typeof onCodeReceived === "function") {
          onCodeReceived(code);
        }
      },
    });

    return unsubscribe;
  }, [open, sessionId, onCodeReceived]);

  const scannerUrl = getScannerUrl(sessionId);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(scannerUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignora si el navegador restringe portapapeles
    }
  };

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
            como lector inalámbrico de esta caja.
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
                onClick={() => {
                  setLastReceived(null);
                  setSessionId(generateSessionId());
                }}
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
                  ? "Canal en vivo activo · Esperando escaneos del celular"
                  : "Conectando canal en tiempo real..."}
              </span>
            </div>

            {lastReceived && (
              <div className="flex w-full items-center justify-between rounded-lg border border-emerald-600/30 bg-emerald-600/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <Smartphone className="size-4" />
                  Último recibido:{" "}
                  <strong className="font-mono">{lastReceived.code}</strong>
                </span>
                <span className="font-mono text-[11px] opacity-80">
                  {lastReceived.at}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="gap-1.5"
          >
            <X className="size-4" />
            Cerrar ventana
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}