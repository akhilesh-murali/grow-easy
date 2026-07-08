# Overview & Use Case

## What We're Building

An **AI-powered CSV Importer** that intelligently extracts CRM lead information from any valid CSV format regardless of column names, layout, or structure.

The system accepts CSVs from diverse sources — Facebook Lead Exports, Google Ads Exports, Real Estate CRM exports, sales reports, marketing agency CSVs, or manually created spreadsheets — and maps their columns to a standardized GrowEasy CRM format using AI.

## The Core Challenge

The challenge is **not parsing CSV files**. CSV parsing is a solved problem with well-established libraries like PapaParse.

The challenge is **semantic field mapping** — understanding that:

| Source Column | Actually Means |
|---|---|
| `Client Name` | `name` |
| `Contact` | `mobile_without_country_code` |
| `Remarks` | `crm_note` |
| `Lead Owner` | `lead_owner` |
| `Email Address` | `email` |
| `Company Name` | `company` |

Different sources use different naming conventions, abbreviations, languages, and layouts. A rule-based system would require maintaining thousands of mappings. AI solves this by understanding the *meaning* of each column header and cell value.

## Use Cases

1. **Marketing Agencies** — Import leads from multiple ad platforms (Facebook, Google, LinkedIn) into a single CRM
2. **Real Estate** — Import property inquiries from various listing sites and Excel exports
3. **Sales Teams** — Bulk import manually maintained spreadsheets from partners or events
4. **Data Migration** — Transition from legacy systems to GrowEasy CRM without manual data cleaning
5. **Agency Onboarding** — Quick onboarding of new clients with existing lead databases in various formats

## Why This Matters

- **Eliminates manual data entry** — hours saved per import
- **Reduces human error** — AI maps fields more consistently than manual copying
- **Handles edge cases** — multiple emails, malformed data, missing fields
- **Works with any source** — no need to standardize input formats
- **Provides transparency** — skipped records with reasons, full audit trail

## Key Differentiator

Most CSV importers require users to manually map columns (drag-and-drop field matching). Our solution eliminates this step entirely using AI, providing a "just upload and confirm" experience.
