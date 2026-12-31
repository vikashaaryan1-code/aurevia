import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";

export async function GET(req: NextRequest) {
  const data = req.nextUrl.searchParams.get("data") || "https://akuldravin.demo";
  const svg = await QRCode.toString(data, {
    type: "svg",
    margin: 1,
    color: { dark: "#071A24", light: "#FFFFFF" },
    width: 180,
  });
  return new NextResponse(svg, {
    status: 200,
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600" },
  });
}
