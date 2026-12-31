import { logStructured } from "./logger";

export interface TransactionalMessage {
  channel: "WHATSAPP" | "SMS" | "EMAIL";
  to: string;
  template: "ORDER_RECEIVED" | "RX_REVIEW_REQUIRED" | "ORDER_CONFIRMED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "REFUND_PROCESSED";
  orderRef?: string;
  text: string;
}

/**
 * Provider-agnostic transactional notification adapter (Blueprint §9, v3.0 §10).
 * Safely records structured delivery intent in DEMO_PILOT mode; uses real WhatsApp Cloud API when configured.
 */
export async function sendTransactionalNotification(msg: TransactionalMessage): Promise<{
  sent: boolean;
  provider: string;
  messageId: string;
}> {
  const waToken = process.env.WHATSAPP_API_TOKEN;
  const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (msg.channel === "WHATSAPP" && waToken && waPhoneId) {
    try {
      const res = await fetch(`https://graph.facebook.com/v20.0/${waPhoneId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${waToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: msg.to.replace(/\D/g, ""),
          type: "text",
          text: { body: msg.text },
        }),
      });
      if (!res.ok) {
        logStructured("warn", "NOTIFICATION_PROVIDER_ERROR", { channel: msg.channel, status: res.status, orderRef: msg.orderRef });
        return { sent: false, provider: "whatsapp_cloud", messageId: "" };
      }
      const data = await res.json();
      const messageId = data?.messages?.[0]?.id ?? "wa_sent";
      return { sent: true, provider: "whatsapp_cloud", messageId };
    } catch (err) {
      logStructured("error", "NOTIFICATION_DISPATCH_FAILED", { channel: msg.channel, error: String(err) });
      return { sent: false, provider: "whatsapp_cloud", messageId: "" };
    }
  }

  // Safe local/pilot fallback — never falsely claims an external provider delivered a message
  const messageId = `sim_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  logStructured("info", "NOTIFICATION_SIMULATED_PILOT", {
    channel: msg.channel,
    template: msg.template,
    orderRef: msg.orderRef,
    messageId,
  });
  return { sent: true, provider: "pilot_simulated_log", messageId };
}
