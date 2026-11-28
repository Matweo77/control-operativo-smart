"use client";
import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { CameraOff, CheckCircle2, ScanBarcode, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const DUPLICATE_COOLDOWN_MS = 1500;

export function BarcodeScannerModal({ open, onOpenChange, onDetected }) {
  const [errorMsg, setErrorMsg] = useState("");
  const [starting, setStarting] = useState(false);
  const [lastScanned, setLastScanned] = useState("");
  const scannerRef = useRef(null);
  const lastCodeRef = useRef("");
  const lastScanAtRef = useRef(0);
  const onDetectedRef = useRef(onDetected);
  const regionId = "smartpos-qr-reader";

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    lastCodeRef.current = "";
    lastScanAtRef.current = 0;
    setLastScanned("");
    setErrorMsg("");
    setStarting(true);

    const startScanner = async () => {
      try {
        const html5QrCode = new Html5Qrcode(regionId);
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 240, height: 140 },
            aspectRatio: 1.5,
          },
          (decodedText) => {
            if (cancelled) return;
            const cleanCode = String(decodedText || "").trim();
            if (!cleanCode) return;

            const now = Date.now();
            const isSameRecentScan =
              lastCodeRef.current === cleanCode &&
              now - lastScanAtRef.current < DUPLICATE_COOLDOWN_MS;

            if (isSameRecentScan) return;

            lastCodeRef.current = cleanCode;
            lastScanAtRef.current = now;
            setLastScanned(cleanCode);

            if (typeof navigator !== "undefined" && navigator.vibrate) {
              navigator.vibrate(80);
            }
            if (typeof onDetectedRef.current === "function") {
              onDetectedRef.current(cleanCode);
            }
          },
          () => {
            // Lectura en curso: se ignora cada frame sin código detectado
          },
        );
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err?.message ||
              "No se pudo acceder a la cámara. Verifica permisos y que estés usando HTTPS o localhost.",
          );
        }
      } finally {
        if (!cancelled) {
          setStarting(false);
        }
      }
    };

    const timer = setTimeout(startScanner, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        instance
          .stop()
          .then(() => instance.clear())
          .catch(() => {});
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <aside
      aria-label="Escáner de código de barras"
      className="fixed bottom-4 right-4 z-40 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3 rounded-xl border border-border bg-background p-4 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <ScanBarcode className="size-4" />
            Escanear código de barras
          </h2>
          <p className="text-xs text-muted-foreground">
            El ticket y el catálogo quedan visibles mientras escaneas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Cerrar cámara"
          className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      {errorMsg ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-center text-xs text-destructive">
          <CameraOff className="size-5" />
          <p>{errorMsg}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-black">
          <div id={regionId} className="min-h-[200px] w-full" />
        </div>
      )}

      {starting && !errorMsg && (
        <p className="text-center text-xs text-muted-foreground">
          Iniciando cámara...
        </p>
      )}

      {lastScanned && !errorMsg && (
        <div className="flex items-center gap-1.5 rounded-md border border-emerald-600/30 bg-emerald-600/10 px-2.5 py-1.5 text-xs text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="size-4 shrink-0" />
          <span className="truncate">
            Último: <strong className="font-mono">{lastScanned}</strong>
          </span>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onOpenChange(false)}
          className="gap-1.5"
        >
          <X className="size-3.5" />
          Cerrar cámara
        </Button>
      </div>
    </aside>
  );
}