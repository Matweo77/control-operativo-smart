export function createScannerEmitter(
  sessionId,
  onStatusChange,
  onSessionUnlinked,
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