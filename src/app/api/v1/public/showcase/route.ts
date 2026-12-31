import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, apiOk } from "@/lib/api";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

/**
 * Public Dynamic Banner & Announcement Showcase API (Zero PHI)
 * Powers Homepage (src/app/page.tsx) and Android/iOS Mobile App Home Feed.
 */
export async function GET(req: NextRequest) {
  try {
    const slot = req.nextUrl.searchParams.get("slot")?.trim() || "HOMEPAGE";
    const track = req.nextUrl.searchParams.get("track") === "1";

    const banners = await prisma.sponsoredPlacement.findMany({
      where: {
        status: "ACTIVE",
        ...(slot !== "ALL" ? { placementSlot: slot } : {}),
      },
      select: {
        id: true,
        advertiserName: true,
        campaignName: true,
        destinationUrl: true,
        creativeImageUrl: true,
        placementSlot: true,
        sponsoredLabel: true,
        impressions: true,
        clicks: true,
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    });

    if (track && banners.length > 0) {
      await prisma.sponsoredPlacement.updateMany({
        where: { id: { in: banners.map((b) => b.id) } },
        data: { impressions: { increment: 1 } },
      });
    }

    return apiOk({
      banners,
      announcements: [
        {
          id: "ann-v8-abdm",
          badge: "LIVE ECOSYSTEM",
          title: "AUREVIA HEALTH Connected Care • Web + Android + iOS Sync Active",
          ctaLabel: "Open Mobile PWA",
          href: "/mobile",
        },
        {
          id: "ann-v8-batch",
          badge: "SAFETY",
          title: "Verify every medicine batch QR before dispensing or consumption",
          ctaLabel: "Verify Batch",
          href: "/verify-batch",
        },
      ],
    });
  } catch (err) {
    return apiError(
      "SHOWCASE_READ_ERROR",
      err instanceof Error ? err.message : "Failed to load dynamic banners.",
      500
    );
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`showcase:${getClientIp(req.headers)}`, 30, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many requests.", 429);
  }
  try {
    const body = (await req.json()) as { kind?: string; placementId?: string };
    if (body.kind === "TRACK_CLICK" && body.placementId) {
      await prisma.sponsoredPlacement.updateMany({
        where: { id: String(body.placementId), status: "ACTIVE" },
        data: { clicks: { increment: 1 } },
      });
      return apiOk({ tracked: true });
    }
    return apiError("INVALID_ACTION", "Unsupported showcase action.", 400);
  } catch {
    return apiError("INVALID_JSON", "Invalid JSON body.", 400);
  }
}
