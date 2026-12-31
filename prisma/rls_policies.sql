-- Akul Dravin Pharmacy AI OS — PostgreSQL Row-Level Security (RLS) Deployment Script
-- Apply in production PostgreSQL AFTER migrating prisma/schema.prisma (provider = "postgresql").
-- Application sets `SET LOCAL app.current_tenant_id = '<tenant_uuid>';` inside every transaction.

DO $$
DECLARE
  tbl text;
  tenant_tables text[] := ARRAY[
    'Outlet', 'Membership', 'Product', 'Supplier', 'StockBatch', 'StockLedger',
    'PurchaseOrder', 'StockTransfer', 'Customer', 'ConsentRecord', 'Order',
    'Prescription', 'PosSale', 'Lead', 'Review', 'SupportTicket',
    'FranchiseAgreement', 'FinancialLedger', 'RoyaltyLedger', 'BrandAsset',
    'Employee', 'AttendanceEvent', 'LeaveRequest', 'WorkTask', 'Rider',
    'DeliveryJob', 'Campaign', 'AiJob', 'ApprovalRequest', 'AutomationRule',
    'OutletLicence', 'ProfessionalCredential', 'GeneratedDocument', 'AuditEvent',
    'SecurityEvent',
    -- v7.0 AUREVIA Robotics, Clinic, Hospital, Lab, Suitcase, Wholesale & Franchise models
    'RobotUnit', 'RobotMission', 'DoctorListing', 'ClinicAppointment',
    'HospitalWardBed', 'LabOrder', 'SuitcaseVisit', 'ChronicRefill',
    'KhataEntry', 'ExpenseEntry', 'ColdChainLog', 'BatchRecallNotice',
    'ChamberListing', 'FranchiseLeadApp', 'CallLog', 'AffiliatePartner', 'PartnerBankAccount', 'SupplierVendor', 'MerchandiseOrder'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON %I USING ("tenantId" = current_setting(''app.current_tenant_id'', true) OR current_setting(''app.is_platform_admin'', true) = ''true'');',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Protect append-only ledgers from UPDATE/DELETE at DB role level
CREATE OR REPLACE RULE prevent_stock_ledger_update AS ON UPDATE TO "StockLedger" DO INSTEAD NOTHING;
CREATE OR REPLACE RULE prevent_stock_ledger_delete AS ON DELETE TO "StockLedger" DO INSTEAD NOTHING;
CREATE OR REPLACE RULE prevent_financial_ledger_update AS ON UPDATE TO "FinancialLedger" DO INSTEAD NOTHING;
CREATE OR REPLACE RULE prevent_financial_ledger_delete AS ON DELETE TO "FinancialLedger" DO INSTEAD NOTHING;
CREATE OR REPLACE RULE prevent_audit_event_update AS ON UPDATE TO "AuditEvent" DO INSTEAD NOTHING;
CREATE OR REPLACE RULE prevent_audit_event_delete AS ON DELETE TO "AuditEvent" DO INSTEAD NOTHING;
CREATE OR REPLACE RULE prevent_royalty_ledger_delete AS ON DELETE TO "RoyaltyLedger" DO INSTEAD NOTHING;

-- Payment Gateways & Transactions (v7.1)
ALTER TABLE "PaymentGatewayConfig" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_payment_gateway ON "PaymentGatewayConfig"
  USING ("tenantId" IS NULL OR "tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "PaymentTransaction" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_payment_tx ON "PaymentTransaction"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

-- Centralized Document Vault & Onboarding Invites (v7.2)
ALTER TABLE "DocumentRecord" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_document_record ON "DocumentRecord"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "OnboardingInvite" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_onboarding_invite ON "OnboardingInvite"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "SponsoredPlacement" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_sponsored_placement ON "SponsoredPlacement"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "FranchiseWhatsAppConfig" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_franchise_whatsapp ON "FranchiseWhatsAppConfig"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "HealthProfile" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_health_profile ON "HealthProfile"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "DailyHealthRoutine" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_daily_routine ON "DailyHealthRoutine"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "CareSubsidyRequest" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_care_subsidy ON "CareSubsidyRequest"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "CallLog" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_call_log ON "CallLog"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "AffiliatePartner" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_affiliate_partner ON "AffiliatePartner"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "PartnerBankAccount" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_partner_bank ON "PartnerBankAccount"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "SupplierVendor" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_supplier_vendor ON "SupplierVendor"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');

ALTER TABLE "MerchandiseOrder" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_merchandise_order ON "MerchandiseOrder"
  USING ("tenantId" = current_setting('app.current_tenant_id', true) OR current_setting('app.is_platform_admin', true) = 'true');
