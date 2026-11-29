import { createClient } from "@supabase/supabase-js";

const viteUrl =
  typeof import.meta !== "undefined" && import.meta.env
    ? import.meta.env.VITE_SUPABASE_URL
    : "";

const viteAnonKey =
  typeof import.meta !== "undefined" && import.meta.env
    ? import.meta.env.VITE_SUPABASE_ANON_KEY
    : "";

const processUrl =
  typeof process !== "undefined" && process.env
    ? process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL
    : "";

const processAnonKey =
  typeof process !== "undefined" && process.env
    ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY
    : "";

const supabaseUrl = String(viteUrl || processUrl || "").trim();
const supabaseAnonKey = String(viteAnonKey || processAnonKey || "").trim();

export const isRealtimeConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isRealtimeConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      realtime: { params: { eventsPerSecond: 10 } },
    })
  : null;

export function generateSessionId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `POS-${code}`;
}

export function getScannerUrl(sessionId) {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/escaner?sesion=${encodeURIComponent(sessionId)}`;
}

/**
 * Suscribe la caja del portátil a los códigos enviados desde el celular
 * y expone sendFeedback para devolver el nombre del producto a la PWA.
 */
export function subscribeToScannerSession(
  sessionId,
  { onCodeReceived, onStatusChange } = {},
) {
  const cleanSession = String(sessionId || "").trim().toUpperCase();
  if (!supabase || !cleanSession) {
    return {
      unsubscribe: () => {},
      sendFeedback: async () => false,
    };
  }

  let isSubscribed = false;
  const channel = supabase.channel(`smartpos-scan-${cleanSession}`, {
    config: { broadcast: { ack: true } },
  });

  channel
    .on("broadcast", { event: "barcode_scanned" }, (message) => {
      const code = String(message?.payload?.code || "").trim();
      if (code && typeof onCodeReceived === "function") {
        onCodeReceived(code, message.payload);
      }
    })
    .subscribe((status) => {
      isSubscribed = status === "SUBSCRIBED";
      if (typeof onStatusChange === "function") {
        onStatusChange(status);
      }
    });

  return {
    unsubscribe: () => {
      isSubscribed = false;
      supabase.removeChannel(channel);
    },
    sendFeedback: async (feedbackPayload) => {
      if (!isSubscribed) return false;
      const res = await channel.send({
        type: "broadcast",
        event: "scan_feedback",
        payload: {
          ...feedbackPayload,
          sentAt: Date.now(),
        },
      });
      return res === "ok";
    },
  };
}

/**
 * Envía un aviso por el canal para informar a la PWA móvil que la caja desvinculó la sesión.
 */
export async function notifyScannerSessionUnlinked(sessionId) {
  const cleanSession = String(sessionId || "").trim().toUpperCase();
  if (!supabase || !cleanSession) return false;

  const tempChannel = supabase.channel(`smartpos-scan-${cleanSession}`, {
    config: { broadcast: { ack: true } },
  });

  await new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };

    tempChannel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        tempChannel
          .send({
            type: "broadcast",
            event: "session_unlinked",
            payload: { sessionId: cleanSession, sentAt: Date.now() },
          })
          .finally(() => setTimeout(finish, 120));
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        finish();
      }
    });

    setTimeout(finish, 2000);
  });

  supabase.removeChannel(tempChannel);
  return true;
}

/**
 * Crea un emisor persistente para la PWA móvil (evita reconectar en cada escaneo).
 */
export function createScannerEmitter(
  sessionId,
  onStatusChange,
  onSessionUnlinked,
  onScanFeedback,
) {
  const cleanSession = String(sessionId || "").trim().toUpperCase();
  if (!supabase || !cleanSession) {
    return {
      sendCode: async () => false,
      disconnect: () => {},
    };
  }

  let isSubscribed = false;
  const channel = supabase.channel(`smartpos-scan-${cleanSession}`, {
    config: { broadcast: { ack: true } },
  });

  channel.on("broadcast", { event: "session_unlinked" }, (message) => {
    if (typeof onSessionUnlinked === "function") {
      onSessionUnlinked(message?.payload);
    }
  });

  channel.on("broadcast", { event: "scan_feedback" }, (message) => {
    if (typeof onScanFeedback === "function") {
      onScanFeedback(message?.payload);
    }
  });

  const readyPromise = new Promise((resolve) => {
    channel.subscribe((status) => {
      isSubscribed = status === "SUBSCRIBED";
      if (typeof onStatusChange === "function") {
        onStatusChange(status);
      }
      if (isSubscribed) resolve(true);
    });
  });

  return {
    async sendCode(code) {
      const cleanCode = String(code || "").trim();
      if (!cleanCode) return false;
      if (!isSubscribed) {
        await Promise.race([
          readyPromise,
          new Promise((r) => setTimeout(r, 3000)),
        ]);
      }
      if (!isSubscribed) return false;

      const res = await channel.send({
        type: "broadcast",
        event: "barcode_scanned",
        payload: {
          code: cleanCode,
          sentAt: Date.now(),
        },
      });
      return res === "ok";
    },
    disconnect() {
      isSubscribed = false;
      supabase.removeChannel(channel);
    },
  };
}