# AUREVIA HEALTH v7.0 — One-Click Windows Setup, Verify & Launch Script
# Usage: Right-click -> Run with PowerShell, or run: .\scripts\launch-aurevia-v7.ps1

$ErrorActionPreference = "Stop"

function Invoke-Step {
    param(
        [string]$Label,
        [scriptblock]$Command
    )
    Write-Host $Label -ForegroundColor Yellow
    & $Command
    if ($LASTEXITCODE -ne 0) {
        Write-Host "FAILED ($Label) with exit code $LASTEXITCODE" -ForegroundColor Red
        exit $LASTEXITCODE
    }
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  AUREVIA HEALTH v7.0 - AI + Robotics Super-Platform" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Auto-sync newly generated luxury banners into public\images\
$artDirs = @(
    "C:\Users\pc\.gemini\antigravity\brain\2ab5dbf1-ea96-4c01-afdb-696a419d8b4b",
    "C:\Users\pc\.gemini\antigravity\brain\ad388135-1a1d-4b73-bc62-52f202753789"
)
$imgDest = "public\images"
New-Item -ItemType Directory -Force -Path $imgDest | Out-Null
$bannerMap = @{
    "hero_aurevia_robotics_*.jpg"                  = "hero-aurevia-robotics.jpg"
    "hero_doctor_patient_care_*.jpg"               = "hero-doctor-patient-care.jpg"
    "banner_smart_clinic_*.jpg"                    = "banner-smart-clinic.jpg"
    "banner_hospital_amr_*.jpg"                    = "banner-hospital-amr.jpg"
    "banner_franchise_cobrand_*.jpg"               = "banner-franchise-cobrand.jpg"
    "luxury_ayurvedic_clinic_banner_*.jpg"         = "banner-ayush-wellness.jpg"
    "luxury_indian_hospital_ai_command_center_*.jpg" = "banner-abdm-ai-hms.jpg"
    "banner_diagnostics_lab_care_*.jpg"            = "banner-diagnostics-lab-care.jpg"
    "banner_mobile_pwa_patient_*.jpg"              = "banner-mobile-pwa-patient.jpg"
    "banner_cinematic_marketing_*.jpg"             = "banner-cinematic-marketing.jpg"
    "doctor_suitcase_care_*.jpg"                   = "doctor-suitcase-care.jpg"
    "doctor_patient_home_visit_*.jpg"              = "doctor-patient-home-visit.jpg"
    "hospital_flagship_exterior_*.jpg"             = "hospital-flagship-exterior.jpg"
}
foreach ($artDir in $artDirs) {
    if (Test-Path $artDir) {
        foreach ($pattern in $bannerMap.Keys) {
            $match = Get-ChildItem -Path $artDir -Filter $pattern -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
            if ($match) {
                Copy-Item -Path $match.FullName -Destination (Join-Path $imgDest $bannerMap[$pattern]) -Force
                Write-Host "Synced banner: $($bannerMap[$pattern])" -ForegroundColor Green
            }
        }
        $officialLogos = @(
            (Join-Path $artDir ".user_uploaded\media_1798178942735_71de798d.png"),
            (Join-Path $artDir ".user_uploaded\media_1798251518575_0688c87a.png"),
            (Join-Path $artDir ".user_uploaded\media_1798286672079_c1b4c26c.png")
        )
        foreach ($logoPath in $officialLogos) {
            if (Test-Path $logoPath) {
                Copy-Item -Path $logoPath -Destination (Join-Path $imgDest "aurevia-logo.png") -Force
                Write-Host "Synced official logo: aurevia-logo.png" -ForegroundColor Green
            }
        }
        $founderPortraits = @(
            (Join-Path $artDir ".user_uploaded\media_1798716924791_f8e0c2ef.jpg"),
            (Join-Path $artDir ".user_uploaded\media_1798721258368_d942ca5b.jpg")
        )
        foreach ($fp in $founderPortraits) {
            if (Test-Path $fp) {
                Copy-Item -Path $fp -Destination (Join-Path $imgDest "founder-vikash-kumar.jpg") -Force
                Write-Host "Synced founder portrait: founder-vikash-kumar.jpg" -ForegroundColor Green
            }
        }
    }
}

if (-not (Test-Path ".env")) {
    if (Test-Path ".env.example") {
        Write-Host "[1/8] Creating .env from .env.example with random SESSION_SECRET..." -ForegroundColor Yellow
        $secret = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
        (Get-Content ".env.example") -replace 'SESSION_SECRET=".*"', "SESSION_SECRET=`"$secret`"" | Set-Content ".env"
    }
} else {
    Write-Host "[1/8] .env file found." -ForegroundColor Green
}

Invoke-Step "[2/8] Generating Prisma client & pushing schema..." { npx prisma generate; if ($LASTEXITCODE -eq 0) { npm run db:push } }
Invoke-Step "[3/8] Seeding core pilot database (idempotent)..." { npm run db:seed }
Invoke-Step "[4/8] Seeding A-Z Indian medicine master catalogue..." { npm run db:seed:az }
Invoke-Step "[5/8] Seeding AUREVIA v7.0 Robotics, Clinic, Hospital, Lab & Suitcase..." { npm run db:seed:aurevia }
Invoke-Step "[6/8] Running TypeScript strict check..." { npm run typecheck }
Invoke-Step "[7/8] Running Vitest automated test suite..." { npm test }
Invoke-Step "[8/8] Building production Next.js bundle..." { npm run build }

Write-Host ""
Write-Host "ALL CHECKS PASSED! Starting AUREVIA HEALTH v7.0..." -ForegroundColor Green
Write-Host "Open: http://localhost:3000/robotics" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/hms-suite" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/marketing-hub" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/pricing" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/renewals" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/documents-studio" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/commissions" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/clinic" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/hospital" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/pharmacy-pro" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/darkstore" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/suitcase" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/franchise-plans" -ForegroundColor Cyan
Write-Host "      http://localhost:3000/compliance-public" -ForegroundColor Cyan
Write-Host "Demo password: Demo@12345 (R.Ph: pharmacist@makkah.demo | Admin MFA: 123456)" -ForegroundColor Yellow
npm run start
