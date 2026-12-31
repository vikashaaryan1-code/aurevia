import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiAuth } from "@/lib/auth";
import { scanUntrustedInputForInjection } from "@/lib/ai-security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { apiError, apiOk, makeRequestId } from "@/lib/api";
import { logSecurityEvent } from "@/lib/audit";
import { SUITCASE_SPECIALTIES } from "@/lib/aurevia-data";

const chatSchema = z.object({
  query: z.string().min(1).max(500),
  lang: z.enum(["en", "hi"]).default("en"),
  franchiseCode: z.string().optional(),
  profileId: z.string().optional(),
});

const EMERGENCY_RE =
  /\b(chest pain|heart attack|stroke|can't breathe|breathing|unconscious|severe bleeding|poison|overdose)\b|(सीने में दर्द|सांस|बेहोश|दिल का दौरा)/i;

async function tryLiveLlmAssist(query: string, isHi: boolean, contextSummary: string): Promise<string | null> {
  const sysPrompt = `You are AUREVIA HEALTH's safe care assistant. Reply concisely (max 3 sentences) in ${isHi ? "Hindi/Hinglish" : "English"}. NEVER diagnose diseases, NEVER prescribe medicines or dosages, and always remind the user that verified doctors and Registered Pharmacists make clinical decisions. Platform context: ${contextSummary}`;

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `${sysPrompt}\n\nUser: ${query}` }] }],
          }),
          signal: AbortSignal.timeout(5000),
        }
      );
      if (r.ok) {
        const data = (await r.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
        const txt = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (txt) return txt;
      }
    } catch {
      // fall through to OpenAI or deterministic engine
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: sysPrompt },
            { role: "user", content: query },
          ],
          max_tokens: 180,
          temperature: 0.3,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (r.ok) {
        const data = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const txt = data.choices?.[0]?.message?.content?.trim();
        if (txt) return txt;
      }
    } catch {
      // fall back to deterministic engine
    }
  }

  return null;
}

const SPECIALTY_HINTS: Array<{ keywords: RegExp; specialty: string }> = [
  { keywords: /\b(heart|bp|cardiac|hypertension|दिल|बीपी)\b/i, specialty: "Cardiology" },
  { keywords: /\b(bone|joint|knee|back|ortho|हड्डी|जोड़|कमर)\b/i, specialty: "Orthopedics" },
  { keywords: /\b(child|baby|pediatric|kid|बच्चा|शिशु)\b/i, specialty: "Pediatrics" },
  { keywords: /\b(skin|rash|acne|derma|त्वचा|खुजली)\b/i, specialty: "Dermatology" },
  { keywords: /\b(tooth|dental|gum|दांत)\b/i, specialty: "Dental" },
  { keywords: /\b(gynae|pregnan|period|pcod|women|महिला|गर्भवती)\b/i, specialty: "Gynaecology" },
  { keywords: /\b(diabetes|sugar|thyroid|insulin|शुगर|थायरॉइड)\b/i, specialty: "Endocrinology" },
  { keywords: /\b(ear|nose|throat|sinus|ent|कान|नाक|गला)\b/i, specialty: "ENT" },
  { keywords: /\b(eye|vision|cataract|आंख)\b/i, specialty: "Ophthalmology" },
  { keywords: /\b(acidity|gas|liver|gastric|गैस|एसिडिटी)\b/i, specialty: "Gastroenterology" },
  { keywords: /\b(fever|cold|cough|headache|stomach|बुखार|खांसी|सर्दी|पेट)\b/i, specialty: "General Medicine" },
];

function decodeTimingPattern(q: string, isHi: boolean): string | null {
  if (/\b1-0-1\b/.test(q)) {
    return isHi
      ? "1-0-1 का अर्थ आमतौर पर सुबह और रात (दिन में 2 बार) होता है।"
      : "`1-0-1` typically means 1 dose in the Morning and 1 dose at Night (twice daily).";
  }
  if (/\b1-1-1\b/.test(q)) {
    return isHi
      ? "1-1-1 का अर्थ सुबह, दोपहर और रात (दिन में 3 बार) होता है।"
      : "`1-1-1` typically means Morning, Afternoon, and Night (three times daily).";
  }
  if (/\b0-0-1\b|\bhs\b/i.test(q)) {
    return isHi
      ? "0-0-1 / HS का अर्थ रात को सोने से पहले होता है।"
      : "`0-0-1` / `HS` typically means 1 dose at Night / bedtime.";
  }
  if (/\bod\b|\bbd\b|\btds\b|\bsos\b|\bac\b|\bpc\b/i.test(q)) {
    return isHi
      ? "OD = दिन में 1 बार, BD = 2 बार, TDS = 3 बार, SOS = केवल आवश्यकता होने पर, AC = खाने से पहले, PC = खाने के बाद।"
      : "Common Rx codes: `OD` = Once daily, `BD` = Twice daily, `TDS` = Thrice daily, `SOS` = Only when needed, `AC` = Before food, `PC` = After food.";
  }
  return null;
}

export async function GET() {
  const franchises = await prisma.franchiseWhatsAppConfig.findMany({
    where: { isActive: true },
    select: {
      franchiseCode: true,
      franchiseName: true,
      whatsappNumber: true,
      botGreetingEn: true,
    },
    orderBy: { franchiseName: "asc" },
    take: 25,
  });
  return apiOk({ franchises });
}

export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") || makeRequestId();
  const rl = checkRateLimit(`public-chatbot:${getClientIp(req.headers)}`, 30, 60_000);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many chatbot requests. Please wait a minute.", 429, undefined, requestId);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Invalid JSON body.", 400, undefined, requestId);
  }

  const parsed = chatSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Please enter a valid question.", 400, undefined, requestId);
  }

  const q = parsed.data.query.trim();
  const hasHindiOrHinglish =
    /[\u0900-\u097F]/.test(q) ||
    /\b(kya|kaise|kab|kitna|chahiye|batao|dawai|bukhar|dard|madad|samasya|shikayat|paisa|paise|kami|dikhao|karein|sabzi|phal|khana|routine|bacha|mahila)\b/i.test(q);
  const isHi = parsed.data.lang === "hi" || hasHindiOrHinglish;

  const auth = await getApiAuth(req).catch(() => null);
  const today = new Date().toISOString().slice(0, 10);
  const savedProfiles = auth
    ? await prisma.healthProfile.findMany({
        where: { userId: auth.userId },
        include: {
          routines: {
            where: { active: true },
            orderBy: [{ timeSlot: "asc" }, { clockTime: "asc" }],
          },
        },
        orderBy: { createdAt: "asc" },
      })
    : [];
  const activeProfile =
    (parsed.data.profileId
      ? savedProfiles.find((p) => p.id === parsed.data.profileId)
      : savedProfiles[0]) || null;
  const completedTodayCount = activeProfile
    ? activeProfile.routines.filter((r) => r.isCompletedToday && r.lastCompletedDate === today).length
    : 0;
  const subsidyCount = auth
    ? await prisma.careSubsidyRequest.count({ where: { userId: auth.userId } })
    : 0;

  const inj = scanUntrustedInputForInjection(q);
  if (!inj.safe) {
    await logSecurityEvent({
      severity: "HIGH",
      category: "PROMPT_INJECTION",
      message: `Blocked public Care Bot input from ${getClientIp(req.headers)} (${inj.matchedRules.join(", ") || "policy"})`,
      requestId,
    }).catch(() => {});
    return apiError("AI_POLICY_BLOCK", "Message blocked by AI security policy.", 400, undefined, requestId);
  }

  // Fetch active franchise WhatsApp config for handoff
  const waConfig = await prisma.franchiseWhatsAppConfig.findFirst({
    where: parsed.data.franchiseCode
      ? { franchiseCode: parsed.data.franchiseCode, isActive: true }
      : { isActive: true },
    select: { franchiseName: true, whatsappNumber: true, franchiseCode: true },
  });
  const waDigits = (waConfig?.whatsappNumber || "+918000287384").replace(/[^0-9]/g, "");
  const waLink = `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi AUREVIA (${waConfig?.franchiseName || "Virtual WhatsApp Desk"}), I need assistance: ${q.slice(0, 120)}`)}`;

  // 1. Emergency escalation (never delay care)
  if (EMERGENCY_RE.test(q)) {
    return apiOk({
      safetyFlag: "EMERGENCY_ESCALATION",
      reply: isHi
        ? "यह आपातकालीन स्थिति हो सकती है! कृपया तुरंत 108 या 112 पर कॉल करें या नज़दीकी इमरजेंसी हॉस्पिटल जाएँ। यह चैटबॉट इमरजेंसी इलाज नहीं देता।"
        : "This may be a medical emergency! Please call **108 / 112** immediately or visit the nearest Emergency Department. This assistant cannot provide emergency triage or diagnosis.",
      doctors: [],
      medicines: [],
      waLink,
      actions: [{ label: "Call 108 Emergency", href: "tel:108" }],
    }, 200, requestId);
  }

  // 2. Medicine timing / dosage query (safe guidance + real catalogue lookup, ZERO autonomous prescribing)
  const isTimingQuery = /\b(when to take|timing|before food|after food|dosage|dose|1-0-1|1-1-1|0-0-1|od|bd|tds|sos|ac|pc|hs|medicine|tablet|syrup|कब लेनी|खुराक|दवाई|खाना)\b/i.test(q);
  const isLabQuery = /\b(lab|test|blood|cbc|thyroid|hba1c|urine|pathology|sample|लैब|जांच|खून|रिपोर्ट)\b/i.test(q);
  const isSuitcaseQuery = /\b(suitcase|home visit|homecare|doorstep|ecg at home|physio|घर पर|फिजियो|होम केयर)\b/i.test(q);
  const isVideoQuery = /\b(video|online consult|teleconsult|telemedicine|वीडियो|ऑनलाइन डॉक्टर)\b/i.test(q);
  const isPricingQuery = /\b(pricing|price|plan|fee|monthly|annual|one-time|register|franchise|फ्रेंचाइज़ी|प्लान|फीस|रजिस्टर|प्राइस)\b/i.test(q);
  const isReferralQuery = /\b(referral|affiliate|commission|bank|payout|रेफरल|कमीशन|बैंक)\b/i.test(q);
  const isHospitalQuery = /\b(hospital|icu|bed|robot|abdm|nhcx|अस्पताल|रोबोट|आईसीयू)\b/i.test(q);
  const isTicketQuery = /\b(problem|issue|refund|complaint|late|ticket|help|samasya|shikayat|समस्या|शिकायत|टिकट|मदद)\b/i.test(q);
  const isRoutineOrDietQuery = /\b(routine|daily|diet|vegetable|vegetables|fruit|fruits|hydration|water|sleep|sabzi|phal|khana|man|woman|child|senior|family|body|रूटीन|डाइट|सब्जी|फल|पानी|नींद|शरीर|महिला|बच्चा|परिवार)\b/i.test(q);
  const isAyurvedicOrModernQuery = /\b(ayurved|ayurvedic|herbal|tulsi|amla|ashwagandha|triphala|english medicine|angrezi|allopathic|आयुर्वेद|आयुर्वेदिक|अंग्रेजी|हर्बल)\b/i.test(q);
  const isCareShieldQuery = /\b(paisa|paise|kami|poor|financial|subsidy|careshield|discount|50%|afford|free treatment|पैसे|कमी|सब्सिडी|छूट|आर्थिक|मुफ्त)\b/i.test(q);
  const words = q
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !["when", "take", "which", "doctor", "near", "medicine", "should", "with", "home", "test"].includes(w));

  const medicines = words.length > 0
    ? await prisma.product.findMany({
        where: {
          approvalStatus: "APPROVED",
          isVisible: true,
          OR: words.slice(0, 3).flatMap((w) => [{ name: { contains: w } }, { genericComposition: { contains: w } }]),
        },
        select: { name: true, genericComposition: true, drugSchedule: true, prescriptionReq: true, sellingPrice: true },
        take: 3,
      })
    : [];

  // 3. Nearby Verified Doctors & Medical Stores lookup
  const matchedSpec = SPECIALTY_HINTS.find((s) => s.keywords.test(q))?.specialty;
  const isStoreOrNearestQuery = /nearest|medical store|pharmacy|shop|open|नज़दीकी|मेडिकल स्टोर|दुकान/i.test(q);
  const [doctors, outlets] = await Promise.all([
    prisma.doctorListing.findMany({
      where: matchedSpec ? { specialty: { contains: matchedSpec } } : {},
      select: { doctorCode: true, name: true, specialty: true, qualification: true, consultationFeeInr: true, cabinLabel: true, status: true },
      take: 3,
    }),
    isStoreOrNearestQuery
      ? prisma.outlet.findMany({
          where: { status: "ACTIVE" },
          select: { outletCode: true, name: true, city: true, address: true, operatingHours: true, isOpen: true },
          take: 2,
        })
      : Promise.resolve([]),
  ]);

  const timingNote = decodeTimingPattern(q, isHi);
  const suitcaseMatches = isSuitcaseQuery
    ? SUITCASE_SPECIALTIES.slice(0, 3).map((s) => ({
        title: s.label,
        feeInr: s.feeInr,
        eta: `~${s.etaMin} min`,
      }))
    : [];

  let reply = "";
  const actions: Array<{ label: string; href: string }> = [
    { label: isHi ? "30s में डॉक्टर बुक करें" : "Book Doctor (30s PWA)", href: "/login?next=/mobile" },
    { label: isHi ? "पर्ची अपलोड करें" : "Upload Rx for R.Ph", href: "/login?next=/prescription/upload" },
  ];

  if (isCareShieldQuery) {
    reply = isHi
      ? "AUREVIA CareShield 50%+ आर्थिक सहायता: यदि किसी भी क्षेत्र या शहर में किसी मरीज़ के पास इलाज, जांच या ज़रूरी दवाइयों के लिए पैसे की कमी है, तो कंपनी की तरफ़ से 50% से 100% तक सहायता (Subsidy) के लिए आवेदन किया जा सकता है। नीचे CareShield पोर्टल खोलें:"
      : "AUREVIA CareShield 50%+ Financial Aid: If any patient in any area faces financial hardship for OPD consultation, diagnostics, essential medicines, or Suitcase homecare, they can apply for 50%–100% company-sponsored care subsidy right here:";
    actions.unshift({ label: isHi ? "50% CareShield आवेदन करें" : "Apply 50%+ CareShield Aid", href: "/patient#careshield" });
  } else if (isRoutineOrDietQuery) {
    if (activeProfile) {
      const totalR = activeProfile.routines.length;
      const previewList = activeProfile.routines
        .slice(0, 3)
        .map((r) => `${r.clockTime}: ${r.title}`)
        .join(" • ");
      reply = isHi
        ? `${activeProfile.memberName} (${activeProfile.memberGroup}) का सेव किया गया डेली रूटीन (${completedTodayCount}/${totalR} आज पूर्ण): ${previewList}। रोज़ाना हरी सब्ज़ियाँ, मौसमी फल, ${activeProfile.hydrationTargetLiters}L पानी और डॉक्टर की पर्ची के अनुसार समय पालन करें।`
        : `Saved Daily Routine for ${activeProfile.memberName} (${activeProfile.memberGroup}, ${completedTodayCount}/${totalR} done today): ${previewList}. Keep up seasonal fruits, leafy vegetables, ${activeProfile.hydrationTargetLiters}L hydration & your Doctor's Parchi timing.`;
      actions.unshift({ label: isHi ? "मेरा पूरा रूटीन खोलें" : "Open My Daily Routine", href: "/patient" });
    } else {
      reply = isHi
        ? "पर्सनल बॉडी व डेली रूटीन (Man, Woman, Child, Senior): लॉगिन करने के बाद आप पूरे परिवार की हेल्थ प्रोफाइल, सब्ज़ी-फल डाइट, पानी/नींद और डॉक्टर की पर्ची के अनुसार दवाई का समय हमेशा के लिए सेव कर सकते हैं। (AI बिना डॉक्टर के Rx दवाई नहीं लिखता।)"
        : "Personal Body & Daily Routine (Man, Woman, Child, Senior): Sign in to save your family's health profile, daily vegetable & fruit plan, hydration/sleep targets, and Doctor's Parchi Rx schedule so AUREVIA remembers it across every visit.";
      actions.unshift({ label: isHi ? "साइन इन कर रूटीन सेव करें" : "Sign In & Save Routine", href: "/login?next=/patient" });
    }
  } else if (isAyurvedicOrModernQuery) {
    reply = isHi
      ? "आयुर्वेदिक व आधुनिक (English) वेलनेस गाइड: सामान्य वेलनेस के लिए तुलसी, आंवला, हल्दी और मौसमी सब्ज़ी-फल मददगार हैं, लेकिन किसी भी बीमारी या प्रिस्क्रिप्शन (Schedule H/H1/X) दवाई के लिए सत्यापित डॉक्टर (RMP) और R.Ph की सलाह ज़रूरी है (Herb–Drug Interaction चेक सहित)।"
      : "Integrative Ayurvedic & Modern Wellness: General wellness supports like Tulsi, Amla, seasonal vegetables, and fruits complement healthy living, while any disease treatment or Schedule H/H1/X medicine requires a verified Doctor (RMP) and Registered Pharmacist check for herb–drug interactions.";
    actions.unshift({ label: isHi ? "फैमिली हेल्थ हब खोलें" : "Open Family Health Hub", href: "/patient" });
  } else if (isTimingQuery) {
    reply = isHi
      ? `${timingNote ? `${timingNote} ` : ""}सुरक्षित दवाई समय मार्गदर्शन: कृपया हमेशा अपने डॉक्टर की डिजिटल पर्ची (भोजन के पहले/बाद जैसा लिखा हो) का पालन करें। AI बिना डॉक्टर की जांच के खुराक तय नहीं कर सकता। नीचे संबंधित डॉक्टर और स्वीकृत कैटलॉग देखें:`
      : `${timingNote ? `${timingNote} ` : ""}Safe Medicine Timing Guidance: Always follow the exact schedule on your doctor's Digital Parchi (Before/After food as written). Schedule H/H1/X medicines require a Registered Pharmacist check. See verified doctors & matching items below:`;
  } else if (isLabQuery) {
    reply = isHi
      ? "डायग्नोस्टिक्स और होम सैंपल कलेक्शन: आप 60 मिनट में घर से सैंपल पिकअप और डिजिटल रिपोर्ट पा सकते हैं। अधिकृत लैब बुकिंग के लिए साइन इन करें या हमारे लैब पोर्टल को देखें:"
      : "Diagnostics & Home Sample Collection: Book verified lab tests with 60-min home phlebotomy and barcode chain-of-custody. Sign in to schedule or explore Diagnostics:";
    actions.unshift({ label: isHi ? "लैब सर्विसेज देखें" : "Explore Diagnostics", href: "/explore/diagnostics" });
  } else if (isSuitcaseQuery) {
    reply = isHi
      ? `डोरस्टेप सूटकेस केयर (नॉन-इमरजेंसी): ${suitcaseMatches.map((s) => `${s.title} (₹${s.feeInr})`).join(", ")} जैसी सेवाएं घर पर उपलब्ध हैं।`
      : `Doorstep Suitcase Care (Non-Emergency): Certified clinicians & portable kits available for ${suitcaseMatches.map((s) => `${s.title} (₹${s.feeInr})`).join(", ")}.`;
    actions.unshift({ label: isHi ? "सूटकेस केयर देखें" : "Explore Suitcase Care", href: "/explore/suitcase" });
  } else if (isTicketQuery) {
    reply = isHi
      ? "किसी भी समस्या, ऑर्डर देरी, पेमेंट या स्टाफ सहायता के लिए आप तुरंत Support Ticket बना सकते हैं — हमारी टीम को immediate 15-minute triage अलर्ट मिलता है और आप TKT कोड से लाइव स्टेटस ट्रैक कर सकते हैं।"
      : "For any patient issue, delivery delay, payment, or staff support, raise a Support Ticket for immediate 15-minute triage and live resolution tracking:";
    actions.unshift({ label: isHi ? "तुरंत टिकट रेज़ करें" : "Raise Support Ticket", href: "/help" });
  } else if (isVideoQuery) {
    reply = isHi
      ? "ऑनलाइन वीडियो डॉक्टर कंसल्टेशन: आप 30 सेकंड में सत्यापित डॉक्टर चुनकर 'Online Video Consult' बुक कर सकते हैं और सीधे वीडियो रूम में जुड़ सकते हैं।"
      : "Online Video Tele-Consultation: Pick a verified RMP below, select 'Online Video Consult' in the Mobile PWA, and join your live video room directly.";
  } else if (isPricingQuery) {
    reply = isHi
      ? "AUREVIA HEALTH में मेडिकल स्टोर, क्लिनिक, फिजियोथेरेपी, लैब, ब्लड बैंक, सूटकेस केयर, और हॉस्पिटल के लिए Monthly, Annual और One-Time प्लान उपलब्ध हैं। Razorpay, Soupay व Dynamic UPI QR से तुरंत एक्टिवेट करें:"
      : "AUREVIA HEALTH offers Monthly, Annual, and One-Time plans across 8 categories (Medical Store, Clinic, Physio, Lab, Blood Bank, Suitcase Care, Hospital, Franchise Network) with Razorpay, Soupay & Dynamic UPI QR:";
    actions.unshift({ label: isHi ? "प्राइसिंग प्लान देखें" : "View Pricing Plans", href: "/pricing" });
    actions.push({ label: isHi ? "नया रजिस्ट्रेशन" : "Register Now", href: "/register" });
  } else if (isReferralQuery) {
    reply = isHi
      ? "B2B Affiliate व रेफरल प्रोग्राम (NMC 6.4 अनुपालित): साइन इन करके अपना यूनिक रेफरल लिंक बनाएं, मल्टीपल बैंक अकाउंट जोड़ें और B2B SaaS कमीशन सीधे बैंक में सेटल करें।"
      : "B2B Affiliate & Multi-Bank Payouts (NMC Clause 6.4 compliant): Generate unique referral links, link multiple franchise bank accounts, and settle SaaS/non-clinical commissions:";
    actions.unshift({ label: isHi ? "रेफरल व बैंक पोर्टल" : "Explore Commissions", href: "/explore/commissions" });
  } else if (isHospitalQuery) {
    reply = isHi
      ? "हॉस्पिटल OS, ABDM/NHCX 2.0 और Nexus Robotics: ICU/Ward बेड मैट्रिक्स, UV-C रोबोट स्टरलाइजेशन, और R.Ph Dual-Key AS/RS डिस्पेंसिंग उपलब्ध है।"
      : "Enterprise Hospital OS, ABDM/NHCX 2.0 & Nexus Robotics: Live ICU/Ward ADT, UV-C sterilization robots, and R.Ph Dual-Key AS/RS dispensing.";
    actions.unshift({ label: isHi ? "हॉस्पिटल व रोबोटिक्स देखें" : "Explore Robotics & Hospital", href: "/explore/robotics" });
  } else if (matchedSpec || /doctor|clinic|hospital|book|appointment|nearest|medical store|डॉक्टर|अस्पताल|नज़दीकी|मेडिकल स्टोर/i.test(q)) {
    reply = isHi
      ? `${matchedSpec ? `${matchedSpec} के ` : ""}सत्यापित डॉक्टर व नज़दीकी मेडिकल स्टोर नीचे उपलब्ध हैं। आप यहीं चैट में 1-टैप से डॉक्टर बुक कर सकते हैं या पूरी डायरेक्टरी देख सकते हैं:`
      : `Here are verified ${matchedSpec || "available"} doctors & nearby facilities. Tap "Book Now" directly below or open the Nearest Directory:`;
    actions.unshift({ label: isHi ? "नज़दीकी डायरेक्टरी" : "Nearest Directory", href: "/directory" });
  } else {
    reply = isHi
      ? "मैं आपकी 4 कामों में मदद कर सकता हूँ: (1) लक्षणों के अनुसार नज़दीकी सत्यापित डॉक्टर खोजना, (2) दवाई लेने के सुरक्षित समय (1-0-1 / OD / BD / AC / PC) की जानकारी देना, (3) होम लैब टेस्ट व सूटकेस केयर, और (4) फ्रेंचाइज़ी WhatsApp पर सीधा संपर्क कराना।"
      : "I can help you: (1) Find nearby verified doctors by specialty, (2) Decode safe medicine-timing codes (`1-0-1`, `OD`, `BD`, `AC`, `PC`) without replacing your doctor, (3) Explore Lab & Suitcase Homecare, and (4) Connect directly with your local franchise's WhatsApp desk.";
  }

  let aiMode: "LIVE_LLM" | "DETERMINISTIC_SAFE" = "DETERMINISTIC_SAFE";
  if (!isTimingQuery && !isTicketQuery && !isVideoQuery && !isPricingQuery && !isReferralQuery && !isHospitalQuery && !isLabQuery && !isSuitcaseQuery && !isCareShieldQuery && !isRoutineOrDietQuery && !isAyurvedicOrModernQuery && !matchedSpec) {
    const llmReply = await tryLiveLlmAssist(
      q,
      isHi,
      `${doctors.length} doctors found, ${outlets.length} outlets found, ${medicines.length} medicines matched.${activeProfile ? ` Logged-in profile: ${activeProfile.memberName} (${activeProfile.memberGroup}), ${activeProfile.routines.length} saved routine items.` : ""}`
    );
    if (llmReply) {
      reply = llmReply;
      aiMode = "LIVE_LLM";
    }
  }

  return apiOk({
    safetyFlag: "SAFE_ASSISTIVE",
    aiMode,
    reply,
    doctors,
    outlets,
    medicines,
    waLink,
    waLabel: waConfig?.franchiseName || "AUREVIA Virtual WhatsApp (+91 8000-287-384)",
    actions,
    personalContext: {
      loggedIn: Boolean(auth),
      profileCount: savedProfiles.length,
      activeProfileName: activeProfile?.memberName ?? null,
      activeProfileGroup: activeProfile?.memberGroup ?? null,
      routineTotal: activeProfile?.routines.length ?? 0,
      routineDoneToday: completedTodayCount,
      subsidyCount,
    },
  }, 200, requestId);
}
