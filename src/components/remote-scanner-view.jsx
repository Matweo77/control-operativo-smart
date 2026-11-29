"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Radio,
  ScanBarcode,
  Smartphone,
} from "lucide-react";
import { BarcodeScannerModal } from "@/components/barcode-scanner-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createScannerEmitter } from "@/lib/scanner-bridge";

function playCheckoutBeep({ success = true } = {}) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    // Sonido corto y claro tipo lector de supermercado
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(success ? 1240 : 320, ctx.currentTime);

    gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.012);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.13);

    oscillator.onended = () => {
      ctx.close().catch(() => {});
    };
  } catch {
    // Ignora si el navegador bloquea el sonido antes de interacción
  }
}

export function RemoteScannerView({ onExit }) {
  const [sessionId, setSessionId] = useState(() => {
    if (typeof window === "undefined") return "";
    const fromUrl = new URLSearchParams(window.location.search).get("sesion");
    if (fromUrl) return fromUrl.trim().toUpperCase();
    return (localStorage.getItem("smartpos_scanner_session") || "").toUpperCase();
  });

  const [channelStatus, setChannelStatus] = useState("DISCONNECTED");
  const [unlinkedByPos, setUnlinkedByPos] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(true);
  const [lastSent, setLastSent] = useState("");
  const [sentCount, setSentCount] = useState(0);
  const [feedback, setFeedback] = useState("");
  const emitterRef = useRef(null);

  useEffect(() => {
    const clean = sessionId.trim().toUpperCase();
    if (!clean) {
      setChannelStatus("DISCONNECTED");
      return;
    }

    setUnlinkedByPos(false);
    localStorage.setItem("smartpos_scanner_session", clean);
    setChannelStatus("CONNECTING");

    const emitter = createScannerEmitter(
      clean,
      (status) => {
        setChannelStatus(status);
      },
      () => {
        emitter.disconnect();
        emitterRef.current = null;
        localStorage.removeItem("smartpos_scanner_session");
        setSessionId("");
        setChannelStatus("DISCONNECTED");
        setUnlinkedByPos(true);
        setScannerOpen(false);
        setFeedback(
          "La caja desvinculó esta sesión. Escanea un nuevo QR para volver a enlazar.",
        );
      },
      (payload) => {
        const productName = String(payload?.productName || "").trim();
        if (productName) {
          setLastSent(productName);
          setFeedback(
            payload?.found === false
              ? `${productName} (no registrado en catálogo)`
              : `Agregado en caja: ${productName}`,
          );
        }
      },
    );
    emitterRef.current = emitter;

    return () => {
      emitter.disconnect();
      emitterRef.current = null;
    };
  }, [sessionId]);

  const handlePhoneScan = useCallback(
    async (code) => {
      if (channelStatus !== "SUBSCRIBED" || !sessionId.trim()) {
        setFeedback(
          unlinkedByPos
            ? "Sesión desvinculada desde la caja. Escanea un nuevo QR para enlazar."
            : "Ingresa o escanea primero el código de sesión de la caja.",
        );
        return;
      }
      if (!emitterRef.current) return;

      playCheckoutBeep({ success: true });
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.vibrate === "function"
      ) {
        navigator.vibrate(55);
      }

      const ok = await emitterRef.current.sendCode(code);
      if (ok) {
        setLastSent(code);
        setSentCount((c) => c + 1);
        setFeedback(`Enviado a ${sessionId}`);
      } else {
        setFeedback("No se pudo enviar. Verifica internet y el código de sesión.");
      }
    },
    [channelStatus, sessionId, unlinkedByPos],
  );

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col gap-5 bg-background p-4">
      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            if (typeof onExit === "function") {
              onExit();
            } else if (typeof window !== "undefined") {
              window.location.href = "/";
            }
          }}
          className="gap-1.5"
        >
          <ArrowLeft className="size-4" />
          Volver al POS
        </Button>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-medium">
          <Radio
            className={`size-3.5 ${
              channelStatus === "SUBSCRIBED"
                ? "text-emerald-600"
                : "text-amber-500"
            }`}
          />
          {channelStatus === "SUBSCRIBED" ? "Conectado" : "Sin enlazar"}
        </span>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Smartphone className="size-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold">Escáner Remoto PWA</h1>
            <p className="text-xs text-muted-foreground">
              Apunta a los productos para sumarlos al ticket del portátil
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <label
            htmlFor="pwa-session-input"
            className="text-xs font-medium text-muted-foreground"
          >
            Sesión de caja vinculada
          </label>
          <Input
            id="pwa-session-input"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value.toUpperCase())}
            placeholder="Ej. POS-A1B2"
            className="font-mono text-sm uppercase"
          />
        </div>
      </div>

      <Button
        type="button"
        size="lg"
        onClick={() => {
          playCheckoutBeep({ success: true });
          setScannerOpen(true);
        }}
        className="w-full gap-2"
      >
        <ScanBarcode className="size-5" />
        {scannerOpen ? "Escáner continuo activo" : "Activar cámara"}
      </Button>

      {feedback && (
        <p className="text-center text-xs text-muted-foreground">{feedback}</p>
      )}

      {lastSent && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-600/30 bg-emerald-600/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-400">
          <span className="flex min-w-0 items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span className="truncate">
              Último enviado:{" "}
              <strong className="font-semibold">{lastSent}</strong>
            </span>
          </span>
          <span className="shrink-0 rounded bg-emerald-600/20 px-2 py-0.5 font-mono text-[11px]">
            {sentCount} leídos
          </span>
        </div>
      )}

      <BarcodeScannerModal
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        onDetected={handlePhoneScan}
      />
    </div>
  );
}