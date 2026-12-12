# Logo ERP integration preparation

Status: preparation only. No Logo credentials, endpoint, connection or write operation has been implemented.

## Decisions to confirm with the ERP implementation partner
- Product and version, supported integration SDK/API, license scope and test tenant.
- Company, fiscal period, warehouse, currency, tax, exchange rate, unit and decimal rules. Confirm order document types, numbering, discounts, freight and partial fulfillment.
- Stable customer and material identifiers, official unit conversion factors, approved master data ownership.
- Secure network route, service account with minimum permissions, secret storage, token lifecycle, support owner, rate limits and availability.
- A separate test environment and agreed acceptance criteria.

## Preparation implemented
`logo-prep.js` stores non-secret technical configuration and verified mapping records under the existing admin-writable settings record. Mappings are isolated by seller profile. Existing customer/product IDs are used; names are not matched automatically. Mappings can be exported as CSV. Only active saved confirmed orders are eligible for local preflight.

The export is a neutral JSON review format, NOT a Logo API payload. It preserves source order and line IDs, company and period codes, customer and material codes, currency, kg quantities, unit conversion factors, target quantities and prices, and line totals. It blocks missing approvals, wrong company/period, duplicate mappings or references, non-reconciling conversion and unsupported manual/freight totals. It does not authorize sending or create a record in Logo.

## Future integration contract (not implemented)
Use a trusted server-side adapter in the company-approved environment. Do not put ERP credentials in client code or settings records. Do not write directly into ERP SQL tables. Validate users and permissions at the service boundary. Use a least-privilege service identity and a private network route if required.

Define canonical immutable internal order identity and unique external link identity including ERP tenant/company/period, record type and external reference. Use durable transaction/outbox records for confirmed-order events; create or reconcile the external order idempotently, including when a timeout occurs after a successful remote commit. Store source revision, payload hash, remote IDs and status. Do not blindly retry ambiguous writes; query/reconcile first. Design explicit approval, cancellation/amendment, partial shipment and invoice relationships. Production and accounting master records are read from ERP according to agreed ownership, and operational fields remain in the panel.

## Rollout gates
1. Agree field-level data ownership and source-of-truth rules. Receive sanitized master-data exports and approved test API access.
2. Map and verify accounts/materials, company/period, units, tax/currency, and order rules.
3. Test read-only connectivity; compare known sample records.
4. Create one sandbox order through the supported ERP interface; compare quantities, line totals, taxes, currency and returned IDs.
5. Test repeated requests, timeout after commit, cancellation, role restrictions, partial delivery, period change, unavailable service and mapping changes.
6. Validate backups, monitoring, audit trail, access review and rollback/reconciliation; obtain written acceptance before enabling production writes.

No production connector should be enabled until the pilot gates pass.
