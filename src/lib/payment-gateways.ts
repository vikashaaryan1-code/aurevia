import type { PrismaClient } from "@prisma/client";

export type PaymentMethodCode =
  | "UPI"
  | "UPI_INTENT"
  | "UPI_QR"
  | "CARD"
  | "NETBANKING"
  | "WALLET"
  | "EMI"
  | "INTL_CARD"
  | "MANDATE";

export interface GatewayCatalogEntry {
  provider: string;
  label: string;
  region: "INDIA" | "INTERNATIONAL" | "CUSTOM";
  supportsQr: boolean;
  supportsUpi: boolean;
  supportedMethods: PaymentMethodCode[];
  currencies: string[];
  apiVersion: string;
  docsUrl: string;
  docsHint: string;
  typicalFeeNote: string;
}

export const SUPPORTED_GATEWAY_CATALOG: GatewayCatalogEntry[] = [
  {
    provider: "RAZORPAY",
    label: "Razorpay PG",
    region: "INDIA",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "UPI_INTENT", "UPI_QR", "CARD", "NETBANKING", "WALLET", "EMI", "INTL_CARD", "MANDATE"],
    currencies: ["INR", "USD"],
    apiVersion: "v1",
    docsUrl: "https://razorpay.com/docs/api/",
    docsHint: "Key ID (rzp_test_... / rzp_live_...) + Key Secret + Webhook Secret",
    typicalFeeNote: "Verify current merchant TDR & UPI slab directly on Razorpay pricing",
  },
  {
    provider: "SOUPAY",
    label: "Soupay Gateway",
    region: "INDIA",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "UPI_INTENT", "UPI_QR", "CARD", "NETBANKING"],
    currencies: ["INR"],
    apiVersion: "v1",
    docsUrl: "https://soupay.in",
    docsHint: "Merchant ID + API Key + Salt/Secret",
    typicalFeeNote: "Subject to merchant agreement",
  },
  {
    provider: "UPI_QR",
    label: "Direct Dynamic UPI QR",
    region: "INDIA",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "UPI_QR", "UPI_INTENT"],
    currencies: ["INR"],
    apiVersion: "NPCI-UPI-2.0",
    docsUrl: "https://www.npci.org.in/what-we-do/upi/product-overview",
    docsHint: "Verified Merchant VPA (e.g. vikashaaryan@ptaxis)",
    typicalFeeNote: "As per acquiring bank / NPCI UPI circular",
  },
  {
    provider: "CASHFREE",
    label: "Cashfree Payments",
    region: "INDIA",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "UPI_INTENT", "UPI_QR", "CARD", "NETBANKING", "WALLET", "EMI"],
    currencies: ["INR"],
    apiVersion: "2023-08-01",
    docsUrl: "https://docs.cashfree.com/reference/pg-new-apis-endpoint",
    docsHint: "App ID + Secret Key + Webhook Signature",
    typicalFeeNote: "Verify live merchant pricing on Cashfree",
  },
  {
    provider: "PAYU",
    label: "PayU India",
    region: "INDIA",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "UPI_QR", "CARD", "NETBANKING", "WALLET", "EMI"],
    currencies: ["INR"],
    apiVersion: "v2",
    docsUrl: "https://docs.payu.in/",
    docsHint: "Merchant Key + Salt (SHA-512 hash verification)",
    typicalFeeNote: "Subject to PayU merchant onboarding",
  },
  {
    provider: "PHONEPE",
    label: "PhonePe Payment Gateway",
    region: "INDIA",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "UPI_INTENT", "UPI_QR", "CARD", "NETBANKING"],
    currencies: ["INR"],
    apiVersion: "pg-v1",
    docsUrl: "https://developer.phonepe.com/v1/docs/payment-gateway",
    docsHint: "Merchant ID + Salt Key + Salt Index",
    typicalFeeNote: "Subject to PhonePe PG commercial terms",
  },
  {
    provider: "CCAVENUE",
    label: "CCAvenue India",
    region: "INDIA",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "UPI_QR", "CARD", "NETBANKING", "WALLET", "EMI"],
    currencies: ["INR", "USD", "AED"],
    apiVersion: "v2",
    docsUrl: "https://www.ccavenue.com/ccavenue_index.jsp",
    docsHint: "Merchant ID + Access Code + Working Key",
    typicalFeeNote: "Subject to CCAvenue merchant agreement",
  },
  {
    provider: "BILLDESK",
    label: "BillDesk PG",
    region: "INDIA",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "CARD", "NETBANKING"],
    currencies: ["INR"],
    apiVersion: "v2-JOSE",
    docsUrl: "https://docs.billdesk.io/",
    docsHint: "Merchant ID + Client ID + HMAC/JOSE Signing Key",
    typicalFeeNote: "Enterprise / institutional onboarding",
  },
  {
    provider: "PAYTM",
    label: "Paytm for Business PG",
    region: "INDIA",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "UPI_INTENT", "UPI_QR", "CARD", "NETBANKING", "WALLET"],
    currencies: ["INR"],
    apiVersion: "v1",
    docsUrl: "https://business.paytm.com/docs/",
    docsHint: "MID + Merchant Key (subject to current merchant onboarding availability)",
    typicalFeeNote: "Verify current Paytm Payments Services availability",
  },
  {
    provider: "WORLDLINE",
    label: "Worldline India (Ingenico)",
    region: "INDIA",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "UPI_QR", "CARD", "NETBANKING"],
    currencies: ["INR"],
    apiVersion: "v2",
    docsUrl: "https://www.worldline.com/en-in/home.html",
    docsHint: "Merchant Code + Encryption Key (subject to product availability)",
    typicalFeeNote: "Enterprise POS + online gateway terms",
  },
  {
    provider: "STRIPE",
    label: "Stripe Global",
    region: "INTERNATIONAL",
    supportsQr: false,
    supportsUpi: false,
    supportedMethods: ["CARD", "INTL_CARD", "WALLET", "MANDATE"],
    currencies: ["USD", "EUR", "GBP", "INR"],
    apiVersion: "2024-06-20",
    docsUrl: "https://docs.stripe.com/api",
    docsHint: "Publishable Key + Secret Key + Webhook Signing Secret (whsec_...)",
    typicalFeeNote: "Subject to country & merchant eligibility",
  },
  {
    provider: "ADYEN",
    label: "Adyen Global",
    region: "INTERNATIONAL",
    supportsQr: false,
    supportsUpi: true,
    supportedMethods: ["CARD", "INTL_CARD", "UPI", "WALLET"],
    currencies: ["USD", "EUR", "GBP", "SGD", "INR"],
    apiVersion: "v71",
    docsUrl: "https://docs.adyen.com/api-explorer/",
    docsHint: "Merchant Account + X-API-Key + HMAC Key",
    typicalFeeNote: "Enterprise global eligibility",
  },
  {
    provider: "PAYPAL",
    label: "PayPal Commerce",
    region: "INTERNATIONAL",
    supportsQr: false,
    supportsUpi: false,
    supportedMethods: ["INTL_CARD", "WALLET"],
    currencies: ["USD", "EUR", "GBP"],
    apiVersion: "v2-orders",
    docsUrl: "https://developer.paypal.com/api/rest/",
    docsHint: "Client ID + Client Secret + Webhook ID",
    typicalFeeNote: "Cross-border international payouts where supported",
  },
  {
    provider: "CUSTOM",
    label: "Custom Payment Gateway API",
    region: "CUSTOM",
    supportsQr: true,
    supportsUpi: true,
    supportedMethods: ["UPI", "UPI_QR", "CARD", "NETBANKING"],
    currencies: ["INR", "USD"],
    apiVersion: "custom-v1",
    docsUrl: "https://aureviahealth.demo/docs/custom-gateway",
    docsHint: "Any REST/Webhook Payment API with HMAC-SHA256 verification",
    typicalFeeNote: "Configured per merchant agreement",
  },
];

export interface ConfiguredGatewayLite {
  provider: string;
  isEnabled: boolean;
  isDefault: boolean;
  priority?: number;
}

/**
 * Smart Payment Routing Engine:
 * Selects eligible Primary -> Secondary -> Fallback gateway for a method + currency.
 * Blocks automatic fallback if prior attempt is PAID or PENDING_UNRECONCILED (prevents duplicate charges).
 */
export function selectSmartGatewayRoute(params: {
  configured: ConfiguredGatewayLite[];
  method: PaymentMethodCode;
  currency?: string;
  priorAttemptStatus?: string | null;
}): {
  allowed: boolean;
  selectedProvider: string | null;
  fallbackChain: string[];
  reason?: string;
} {
  if (params.priorAttemptStatus && ["PAID", "SUCCESS", "PENDING"].includes(params.priorAttemptStatus)) {
    return {
      allowed: false,
      selectedProvider: null,
      fallbackChain: [],
      reason: `Fallback blocked: prior attempt is in ${params.priorAttemptStatus} state. Reconcile before retrying to prevent duplicate charges.`,
    };
  }

  const currency = (params.currency || "INR").toUpperCase();
  const isIntl = currency !== "INR";
  const compatible = params.configured
    .filter((g) => {
      if (!g.isEnabled) return false;
      const spec = SUPPORTED_GATEWAY_CATALOG.find((c) => c.provider === g.provider);
      if (!spec) return false;
      return spec.supportedMethods.includes(params.method) && spec.currencies.includes(currency);
    })
    .sort((a, b) => {
      if (isIntl) {
        const aIntl = SUPPORTED_GATEWAY_CATALOG.find((c) => c.provider === a.provider)?.region === "INTERNATIONAL" ? 0 : 1;
        const bIntl = SUPPORTED_GATEWAY_CATALOG.find((c) => c.provider === b.provider)?.region === "INTERNATIONAL" ? 0 : 1;
        if (aIntl !== bIntl) return aIntl - bIntl;
      }
      return a.isDefault === b.isDefault ? (a.priority ?? 10) - (b.priority ?? 10) : a.isDefault ? -1 : 1;
    });

  if (compatible.length === 0) {
    return {
      allowed: false,
      selectedProvider: null,
      fallbackChain: [],
      reason: `No enabled gateway supports ${params.method} in ${currency}.`,
    };
  }

  return {
    allowed: true,
    selectedProvider: compatible[0].provider,
    fallbackChain: compatible.map((c) => c.provider),
  };
}

/**
 * Shared idempotent bootstrapper for Razorpay, Soupay, and Direct Dynamic UPI QR sandbox configs.
 * Ensures /platform/gateways, /platform/integrations, and /subscribe always see default sandbox gateways.
 */
export async function ensureDefaultPaymentGateways(prismaClient: PrismaClient) {
  const count = await prismaClient.paymentGatewayConfig.count();
  if (count > 0) return;
  await prismaClient.paymentGatewayConfig.createMany({
    data: [
      {
        tenantId: null,
        provider: "RAZORPAY",
        displayName: "Razorpay Checkout (UPI / Cards / NetBanking)",
        merchantId: "rzp_merchant_aurevia",
        apiKeyId: "rzp_test_aurevia_demo_key",
        apiSecretMasked: "••••demo",
        webhookSecretMasked: "••••rzp",
        upiVpa: "vikashaaryan@ptaxis",
        mode: "SANDBOX",
        apiVersion: "v1",
        priority: 1,
        kycStatus: "PENDING",
        docsUrl: "https://razorpay.com/docs/api/",
        isEnabled: true,
        isDefault: true,
      },
      {
        tenantId: null,
        provider: "SOUPAY",
        displayName: "Soupay Instant UPI & PG",
        merchantId: "soupay_aurevia_01",
        apiKeyId: "sp_test_aurevia_key",
        apiSecretMasked: "••••sp99",
        webhookSecretMasked: "••••spwh",
        upiVpa: "vikashaaryan@ptaxis",
        mode: "SANDBOX",
        apiVersion: "v1",
        priority: 2,
        kycStatus: "PENDING",
        docsUrl: "https://soupay.in",
        isEnabled: true,
        isDefault: false,
      },
      {
        tenantId: null,
        provider: "UPI_QR",
        displayName: "Direct Dynamic UPI QR (Paytm / BHIM / GPay / PhonePe)",
        merchantId: "VPA-DIRECT",
        apiKeyId: "BHIM-UPI-2.0",
        upiVpa: "vikashaaryan@ptaxis",
        mode: "SANDBOX",
        apiVersion: "NPCI-UPI-2.0",
        priority: 3,
        kycStatus: "PENDING",
        docsUrl: "https://www.npci.org.in/what-we-do/upi/product-overview",
        isEnabled: true,
        isDefault: false,
      },
    ],
  });
}
