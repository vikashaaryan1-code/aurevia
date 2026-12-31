import type { MetadataRoute } from "next";

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://aureviahealth.demo").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  const publicPaths = [
    "/",
    "/explore/",
    "/pricing",
    "/register",
    "/subscribe",
    "/compliance-public",
    "/verify-batch",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
    "/llms.txt",
  ];

  const privatePaths = [
    "/api/",
    "/app/",
    "/platform/",
    "/compliance",
    "/audit",
    "/dms",
    "/orders/",
    "/prescription/",
    "/account",
    "/rider",
    "/mobile",
    "/robotics",
    "/clinic",
    "/hospital",
    "/pharmacy-pro",
    "/darkstore",
    "/hms-suite",
  ];

  return {
    rules: [
      { userAgent: "*", allow: publicPaths, disallow: privatePaths },
      { userAgent: "OAI-SearchBot", allow: publicPaths, disallow: privatePaths },
      { userAgent: "PerplexityBot", allow: publicPaths, disallow: privatePaths },
      { userAgent: "GPTBot", allow: ["/", "/explore/", "/pricing", "/about", "/compliance-public", "/llms.txt"], disallow: privatePaths },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
