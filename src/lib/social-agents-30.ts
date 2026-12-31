export interface SocialAgentDef {
  id: string;
  num: number;
  squad: "RESEARCH" | "CONTENT_SEO" | "CREATIVE_VIDEO" | "DISTRIBUTION" | "ANALYTICS_COMPLIANCE";
  name: string;
  role: string;
  workflowStep: string;
  platform: string;
}

export const SOCIAL_MEDIA_32_AGENTS: SocialAgentDef[] = [
  // Squad 1: Research & Trend Intelligence (1-6)
  { id: "sm-01", num: 1, squad: "RESEARCH", name: "Healthcare Trend Scout", role: "Identifies seasonal health & wellness search spikes across Indian cities.", workflowStep: "1. Discover", platform: "Google Trends / Search" },
  { id: "sm-02", num: 2, squad: "RESEARCH", name: "Competitor Content Auditor", role: "Benchmarks top hospital, clinic & pharmacy social campaigns.", workflowStep: "1. Discover", platform: "Instagram / LinkedIn" },
  { id: "sm-03", num: 3, squad: "RESEARCH", name: "AEO / GEO Question Miner", role: "Extracts patient FAQs for ChatGPT Search & Perplexity answer-first posts.", workflowStep: "1. Discover", platform: "AI Search" },
  { id: "sm-04", num: 4, squad: "RESEARCH", name: "Local Pincode Demand Analyst", role: "Maps neighborhood demand for Home Lab, Suitcase Care & 10-min delivery.", workflowStep: "1. Discover", platform: "Hyperlocal Geo" },
  { id: "sm-05", num: 5, squad: "RESEARCH", name: "Seasonal Illness Forecaster", role: "Prepares monsoon, winter & heatwave preventive awareness calendars.", workflowStep: "1. Discover", platform: "Calendar" },
  { id: "sm-06", num: 6, squad: "RESEARCH", name: "Hashtag & Keyword Strategist", role: "Curates verified EN/HI healthcare & B2B franchise keyword clusters.", workflowStep: "1. Discover", platform: "Multi-Channel" },

  // Squad 2: Content & 700-Article SEO/AEO Engine (7-13)
  { id: "sm-07", num: 7, squad: "CONTENT_SEO", name: "700-Article Editorial Planner", role: "Manages 10-pillar × 70-topic editorial calendar for patient education.", workflowStep: "2. Draft", platform: "Knowledge Hub" },
  { id: "sm-08", num: 8, squad: "CONTENT_SEO", name: "Bilingual EN/HI Copywriter", role: "Drafts clear, empathetic English & Hindi social captions with T&C.", workflowStep: "2. Draft", platform: "WhatsApp / IG" },
  { id: "sm-09", num: 9, squad: "CONTENT_SEO", name: "LinkedIn B2B Thought Leader", role: "Writes hospital HMS, ABDM, NHCX & franchise partnership posts.", workflowStep: "2. Draft", platform: "LinkedIn" },
  { id: "sm-10", num: 10, squad: "CONTENT_SEO", name: "Salt & Generic Educator", role: "Explains active-ingredient transparency without autonomous prescribing.", workflowStep: "2. Draft", platform: "Blog / Carousel" },
  { id: "sm-11", num: 11, squad: "CONTENT_SEO", name: "Nutrition & Ayurveda Writer", role: "Creates seasonal vegetable, fruit & integrative wellness guides.", workflowStep: "2. Draft", platform: "Community" },
  { id: "sm-12", num: 12, squad: "CONTENT_SEO", name: "CareShield 50%+ Storyteller", role: "Highlights company-sponsored 50%+ CareShield financial aid awareness.", workflowStep: "2. Draft", platform: "All Channels" },
  { id: "sm-13", num: 13, squad: "CONTENT_SEO", name: "Hook & Headline Optimizer", role: "A/B tests answer-first hooks for higher patient trust & CTR.", workflowStep: "2. Draft", platform: "Social / Web" },

  // Squad 3: Visual, Reels & Dual-Logo Creative Studio (14-19)
  { id: "sm-14", num: 14, squad: "CREATIVE_VIDEO", name: "Dual-Logo Watermark Producer", role: "Stamps AUREVIA HEALTH + Partner logo onto every banner & flyer.", workflowStep: "3. Produce", platform: "Marketing Hub" },
  { id: "sm-15", num: 15, squad: "CREATIVE_VIDEO", name: "Reels & Shorts Scriptwriter", role: "Generates 30-sec doctor & suitcase homecare video scripts.", workflowStep: "3. Produce", platform: "Reels / Shorts" },
  { id: "sm-16", num: 16, squad: "CREATIVE_VIDEO", name: "Carousel Slide Architect", role: "Structures 5-slide educational carousels (Symptoms → Care → SOS).", workflowStep: "3. Produce", platform: "Instagram / LI" },
  { id: "sm-17", num: 17, squad: "CREATIVE_VIDEO", name: "Shopfront & Standee Designer", role: "Prepares print-ready 10×3 fascia, 3×6 standee & uniform mockups.", workflowStep: "3. Produce", platform: "Brand Studio" },
  { id: "sm-18", num: 18, squad: "CREATIVE_VIDEO", name: "Subtitle & Voiceover Adapter", role: "Adds Devanagari Hindi & English captions for accessible reels.", workflowStep: "3. Produce", platform: "Video" },
  { id: "sm-19", num: 19, squad: "CREATIVE_VIDEO", name: "QR & Deep-Link Generator", role: "Embeds /verify-batch & /patient booking QR codes into creatives.", workflowStep: "3. Produce", platform: "Print / Digital" },

  // Squad 4: Omnichannel Distribution & Scheduler (20-25)
  { id: "sm-20", num: 20, squad: "DISTRIBUTION", name: "Instagram & Reels Scheduler", role: "Queues approved posts & stories at peak local engagement windows.", workflowStep: "4. Publish", platform: "Instagram" },
  { id: "sm-21", num: 21, squad: "DISTRIBUTION", name: "LinkedIn Franchise Publisher", role: "Distributes B2B clinic, pharmacy & hospital case studies.", workflowStep: "4. Publish", platform: "LinkedIn" },
  { id: "sm-22", num: 22, squad: "DISTRIBUTION", name: "WhatsApp Broadcast Dispatcher", role: "Sends DPDP-consented wellness & refill reminders via Franchise API.", workflowStep: "4. Publish", platform: "WhatsApp API" },
  { id: "sm-23", num: 23, squad: "DISTRIBUTION", name: "YouTube Shorts & Explainer Agent", role: "Publishes hospital robotics & lab collection walkthroughs.", workflowStep: "4. Publish", platform: "YouTube" },
  { id: "sm-24", num: 24, squad: "DISTRIBUTION", name: "Google Business Profile Updater", role: "Syncs outlet timings, verified licences & local clinic offers.", workflowStep: "4. Publish", platform: "Google Maps" },
  { id: "sm-25", num: 25, squad: "DISTRIBUTION", name: "X / Threads Health Digest Bot", role: "Shares concise daily preventive-health & ABDM updates.", workflowStep: "4. Publish", platform: "X / Threads" },

  // Squad 5: Analytics, Engagement & Compliance Guard (26-32)
  { id: "sm-26", num: 26, squad: "ANALYTICS_COMPLIANCE", name: "NMC Clause 6.4 Policy Guard", role: "Blocks doctor referral kickbacks, miracle cures & Schedule H/H1/X ads.", workflowStep: "5. Verify", platform: "Compliance" },
  { id: "sm-27", num: 27, squad: "ANALYTICS_COMPLIANCE", name: "DPDP Consent Verifier", role: "Ensures zero unsolicited messaging and instant STOP opt-out.", workflowStep: "5. Verify", platform: "DPDP Vault" },
  { id: "sm-28", num: 28, squad: "ANALYTICS_COMPLIANCE", name: "Clinician Sign-Off Router", role: "Routes medical posts to RMP/R.Ph approval queue before publishing.", workflowStep: "5. Verify", platform: "Human Gate" },
  { id: "sm-29", num: 29, squad: "ANALYTICS_COMPLIANCE", name: "Comment & DM Triage Agent", role: "Routes patient queries to Care Bot & emergencies to 108/112.", workflowStep: "5. Verify", platform: "Care Bot" },
  { id: "sm-30", num: 30, squad: "ANALYTICS_COMPLIANCE", name: "UTM & Booking Attribution Tracker", role: "Measures 30-sec doctor bookings & lab pickups per campaign.", workflowStep: "5. Verify", platform: "Analytics" },
  { id: "sm-31", num: 31, squad: "ANALYTICS_COMPLIANCE", name: "Review & Sentiment Recovery", role: "Flags negative feedback to /app/reviews for 15-min SLA resolution.", workflowStep: "5. Verify", platform: "Reviews" },
  { id: "sm-32", num: 32, squad: "ANALYTICS_COMPLIANCE", name: "Weekly Executive ROI Reporter", role: "Summarizes reach, leads, bookings & compliance pass-rate for HQ.", workflowStep: "5. Verify", platform: "HQ Tower" },
];
