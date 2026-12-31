import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiAuth } from "@/lib/auth";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

const upsertProfileSchema = z.object({
  kind: z.literal("UPSERT_PROFILE"),
  id: z.string().optional(),
  memberName: z.string().min(2).max(80),
  memberGroup: z.enum(["MAN", "WOMAN", "CHILD", "SENIOR"]).default("MAN"),
  ageYears: z.coerce.number().int().min(0).max(120).default(30),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).default("MALE"),
  bloodGroup: z.string().max(10).optional().nullable(),
  heightCm: z.coerce.number().min(30).max(250).optional().nullable(),
  weightKg: z.coerce.number().min(2).max(300).optional().nullable(),
  conditions: z.array(z.string().max(80)).max(20).default([]),
  allergies: z.array(z.string().max(80)).max(20).default([]),
  currentRx: z.array(z.string().max(120)).max(20).default([]),
  dietPreference: z.enum(["VEGETARIAN", "EGGETARIAN", "NON_VEG", "AYURVEDIC_SATTVIC"]).default("VEGETARIAN"),
  wellnessMode: z.enum(["INTEGRATIVE", "ALLOPATHIC_GUIDED", "AYURVEDIC_GUIDED"]).default("INTEGRATIVE"),
  hydrationTargetLiters: z.coerce.number().min(0.5).max(8).default(3.0),
  sleepTargetHours: z.coerce.number().min(4).max(14).default(7.5),
  notes: z.string().max(500).optional().nullable(),
});

const addRoutineSchema = z.object({
  kind: z.literal("ADD_ROUTINE_ITEM"),
  profileId: z.string().min(1),
  timeSlot: z.enum(["MORNING", "AFTERNOON", "EVENING", "NIGHT"]).default("MORNING"),
  clockTime: z.string().min(3).max(20).default("08:00 AM"),
  category: z.enum(["HYDRATION", "VEGETABLE_FRUIT", "AYURVEDIC_WELLNESS", "RX_TIMING", "MOVEMENT", "SLEEP"]).default("VEGETABLE_FRUIT"),
  title: z.string().min(2).max(120),
  instructions: z.string().min(2).max(300),
  foodTiming: z.enum(["EMPTY_STOMACH", "BEFORE_FOOD", "AFTER_FOOD", "BEDTIME"]).default("AFTER_FOOD"),
});

const toggleRoutineSchema = z.object({
  kind: z.literal("TOGGLE_ROUTINE"),
  id: z.string().min(1),
  completed: z.boolean(),
});

const deleteRoutineSchema = z.object({
  kind: z.literal("DELETE_ROUTINE"),
  id: z.string().min(1),
});

const postSchema = z.discriminatedUnion("kind", [
  upsertProfileSchema,
  addRoutineSchema,
  toggleRoutineSchema,
  deleteRoutineSchema,
]);

function buildDefaultRoutinesForGroup(memberGroup: string, wellnessMode: string) {
  const isChild = memberGroup === "CHILD";
  const isWoman = memberGroup === "WOMAN";
  const isSenior = memberGroup === "SENIOR";

  const base = [
    {
      timeSlot: "MORNING",
      clockTime: "07:00 AM",
      category: "HYDRATION",
      title: isChild ? "Warm Water + Soaked Almonds (2–4)" : "Warm Water Hydration (250–300 ml)",
      instructions: isSenior
        ? "Gentle hydration on waking to support digestion & circulation."
        : "Start the day hydrated before tea/coffee; pair with 4–5 soaked almonds.",
      foodTiming: "EMPTY_STOMACH",
    },
    {
      timeSlot: "MORNING",
      clockTime: "08:30 AM",
      category: "VEGETABLE_FRUIT",
      title: isWoman
        ? "Iron & Folate Plate (Spinach/Pomegranate/Citrus)"
        : isChild
        ? "Fresh Seasonal Fruit Bowl (Apple/Banana/Papaya)"
        : "Seasonal Fruit & Fibre Breakfast (Guava/Papaya/Oats)",
      instructions: "Whole seasonal fruits + green leafy vegetables for natural micronutrients & gut health.",
      foodTiming: "AFTER_FOOD",
    },
    {
      timeSlot: "AFTERNOON",
      clockTime: "01:30 PM",
      category: "VEGETABLE_FRUIT",
      title: "Balanced Rainbow Lunch (2 Cups Veg + Dal/Protein)",
      instructions: "Include steamed/lightly cooked seasonal vegetables (lauki, palak, broccoli, carrot) & salad.",
      foodTiming: "AFTER_FOOD",
    },
    {
      timeSlot: "EVENING",
      clockTime: "05:30 PM",
      category: "MOVEMENT",
      title: isChild ? "45 Min Outdoor Play / Active Movement" : isSenior ? "20 Min Gentle Walk & Breathing" : "30 Min Brisk Walk / Yoga",
      instructions: "Daily movement supports metabolic, heart & joint wellness.",
      foodTiming: "BEFORE_FOOD",
    },
    {
      timeSlot: "NIGHT",
      clockTime: "10:00 PM",
      category: "SLEEP",
      title: isChild ? "Screen-Free Bedtime (9–10 hrs Sleep)" : "Digital Sunset & Restful Sleep Routine",
      instructions: "Light early dinner; keep 2 hours gap before sleep.",
      foodTiming: "BEDTIME",
    },
  ];

  if (wellnessMode !== "ALLOPATHIC_GUIDED") {
    base.splice(3, 0, {
      timeSlot: "EVENING",
      clockTime: "06:30 PM",
      category: "AYURVEDIC_WELLNESS",
      title: isChild
        ? "Tulsi-Ginger Warm Herbal Infusion (Mild)"
        : "Ayurvedic Wellness: Tulsi / Amla / Triphala (General Wellness)",
      instructions: "General wellness support only. Check with your Doctor/R.Ph for herb–drug interactions if taking Rx medicines.",
      foodTiming: "AFTER_FOOD",
    });
  }

  return base;
}

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const auth = await getApiAuth(req);
  if (!auth) {
    return apiError("UNAUTHORIZED", "Please sign in to access your saved Health Companion & Daily Routine.", 401, undefined, requestId);
  }

  const today = new Date().toISOString().slice(0, 10);
  const profiles = await prisma.healthProfile.findMany({
    where: { userId: auth.userId },
    include: {
      routines: {
        where: { active: true },
        orderBy: [{ timeSlot: "asc" }, { clockTime: "asc" }],
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const normalized = profiles.map((p) => {
    const bmi =
      p.heightCm && p.weightKg && p.heightCm > 0
        ? Number((p.weightKg / Math.pow(p.heightCm / 100, 2)).toFixed(1))
        : null;
    return {
      ...p,
      bmi,
      conditions: safeJsonArray(p.conditionsJson),
      allergies: safeJsonArray(p.allergiesJson),
      currentRx: safeJsonArray(p.currentRxJson),
      routines: p.routines.map((r) => ({
        ...r,
        doneToday: r.isCompletedToday && r.lastCompletedDate === today,
      })),
    };
  });

  return apiOk(
    {
      user: { userId: auth.userId, name: auth.name, email: auth.email },
      today,
      profiles: normalized,
      safetyBoundary:
        "Personalized daily wellness, nutrition (vegetables/fruits), and doctor-prescribed timing tracker. AI never diagnoses diseases or prescribes Schedule H/H1/X medicines.",
    },
    200,
    requestId
  );
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const auth = await getApiAuth(req);
  if (!auth) {
    return apiError("UNAUTHORIZED", "Sign in required to save Health Companion data.", 401, undefined, requestId);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Invalid JSON body.", 400, undefined, requestId);
  }

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid input.", 400, undefined, requestId);
  }

  const data = parsed.data;
  const ip = getClientIp(req.headers);

  if (data.kind === "UPSERT_PROFILE") {
    let profile;
    if (data.id) {
      const existing = await prisma.healthProfile.findFirst({ where: { id: data.id, userId: auth.userId } });
      if (!existing) return apiError("NOT_FOUND", "Profile not found.", 404, undefined, requestId);
      profile = await prisma.healthProfile.update({
        where: { id: existing.id },
        data: {
          memberName: data.memberName,
          memberGroup: data.memberGroup,
          ageYears: data.ageYears,
          gender: data.gender,
          bloodGroup: data.bloodGroup ?? null,
          heightCm: data.heightCm ?? null,
          weightKg: data.weightKg ?? null,
          conditionsJson: JSON.stringify(data.conditions),
          allergiesJson: JSON.stringify(data.allergies),
          currentRxJson: JSON.stringify(data.currentRx),
          dietPreference: data.dietPreference,
          wellnessMode: data.wellnessMode,
          hydrationTargetLiters: data.hydrationTargetLiters,
          sleepTargetHours: data.sleepTargetHours,
          notes: data.notes ?? null,
        },
      });
    } else {
      profile = await prisma.healthProfile.create({
        data: {
          tenantId: auth.tenantId,
          userId: auth.userId,
          memberName: data.memberName,
          memberGroup: data.memberGroup,
          ageYears: data.ageYears,
          gender: data.gender,
          bloodGroup: data.bloodGroup ?? null,
          heightCm: data.heightCm ?? null,
          weightKg: data.weightKg ?? null,
          conditionsJson: JSON.stringify(data.conditions),
          allergiesJson: JSON.stringify(data.allergies),
          currentRxJson: JSON.stringify(data.currentRx),
          dietPreference: data.dietPreference,
          wellnessMode: data.wellnessMode,
          hydrationTargetLiters: data.hydrationTargetLiters,
          sleepTargetHours: data.sleepTargetHours,
          notes: data.notes ?? null,
        },
      });

      // Seed personalized daily routine items
      const defaults = buildDefaultRoutinesForGroup(data.memberGroup, data.wellnessMode);
      for (const item of defaults) {
        await prisma.dailyHealthRoutine.create({
          data: {
            profileId: profile.id,
            tenantId: auth.tenantId,
            userId: auth.userId,
            ...item,
          },
        });
      }
    }

    await logAudit({
      requestId,
      tenantId: auth.tenantId,
      actorId: auth.userId,
      actorRole: auth.role,
      action: "HEALTH_PROFILE_SAVED",
      entityType: "HealthProfile",
      entityId: profile.id,
      ipAddress: ip,
    });

    return apiOk({ profile }, 200, requestId);
  }

  if (data.kind === "ADD_ROUTINE_ITEM") {
    const profile = await prisma.healthProfile.findFirst({ where: { id: data.profileId, userId: auth.userId } });
    if (!profile) return apiError("NOT_FOUND", "Family health profile not found.", 404, undefined, requestId);

    const item = await prisma.dailyHealthRoutine.create({
      data: {
        profileId: profile.id,
        tenantId: auth.tenantId,
        userId: auth.userId,
        timeSlot: data.timeSlot,
        clockTime: data.clockTime,
        category: data.category,
        title: data.title,
        instructions: data.instructions,
        foodTiming: data.foodTiming,
      },
    });
    return apiOk({ item }, 201, requestId);
  }

  if (data.kind === "TOGGLE_ROUTINE") {
    const existing = await prisma.dailyHealthRoutine.findFirst({ where: { id: data.id, userId: auth.userId } });
    if (!existing) return apiError("NOT_FOUND", "Routine item not found.", 404, undefined, requestId);

    const today = new Date().toISOString().slice(0, 10);
    const updated = await prisma.dailyHealthRoutine.update({
      where: { id: existing.id },
      data: {
        isCompletedToday: data.completed,
        lastCompletedDate: data.completed ? today : existing.lastCompletedDate,
      },
    });
    return apiOk({ item: updated }, 200, requestId);
  }

  if (data.kind === "DELETE_ROUTINE") {
    const existing = await prisma.dailyHealthRoutine.findFirst({ where: { id: data.id, userId: auth.userId } });
    if (!existing) return apiError("NOT_FOUND", "Routine item not found.", 404, undefined, requestId);

    await prisma.dailyHealthRoutine.update({
      where: { id: existing.id },
      data: { active: false },
    });
    return apiOk({ deleted: true }, 200, requestId);
  }

  return apiError("UNSUPPORTED", "Unsupported action.", 400, undefined, requestId);
}

function safeJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}
