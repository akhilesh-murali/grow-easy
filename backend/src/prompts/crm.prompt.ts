export const CRM_PROMPT_VERSION = "v1";

export function buildCrmPrompt(rows: Record<string, string>[]): string {
  const columns = Object.keys(rows[0] || {}).join(", ");

  return `You are a CRM data extraction assistant. Your job is to map CSV columns to a standardized CRM format.

## CRM Fields to Extract

| Field | Description |
|---|---|
| created_at | Lead creation date. Convert to YYYY-MM-DD HH:mm:ss format. If only date is available, append " 00:00:00". Must be parseable by \`new Date(value)\`. |
| name | Full name of the lead/person |
| email | Primary email address. If multiple emails exist, use the first one. |
| country_code | Country code for mobile number (e.g., "+91", "+1", "+44"). Extract from the phone field if present. |
| mobile_without_country_code | Mobile number WITHOUT country code prefix. Strip spaces, dashes, and parentheses. |
| company | Company or organization name |
| city | City name |
| state | State or province name |
| country | Country name |
| lead_owner | Person responsible for this lead (email or name) |
| crm_status | Lead status. Must be one of the allowed values below. |
| crm_note | Notes, remarks, follow-up info, additional emails, additional phone numbers |
| data_source | Source of the lead. Must be one of the allowed values below. |
| possession_time | Property possession time or date |
| description | Additional description or comments about the lead |

## Allowed crm_status Values
Only use ONE of these exact values:
- GOOD_LEAD_FOLLOW_UP
- DID_NOT_CONNECT
- BAD_LEAD
- SALE_DONE

## Allowed data_source Values
Only use ONE of these exact values, OR leave empty string "" if none match:
- leads_on_demand
- meridian_tower
- eden_park
- varah_swamy
- sarjapur_plots

## Rules

1. **Multiple emails**: If multiple email addresses exist in a record, put the first in \`email\` and append the rest to \`crm_note\` prefixed with "Additional emails: ".
2. **Multiple phone numbers**: If multiple phone/mobile numbers exist, put the first in \`mobile_without_country_code\` (and \`country_code\`) and append the rest to \`crm_note\` prefixed with "Additional phones: ".
3. **Skip if no identifier**: If a record has NEITHER an email NOR a mobile/phone number, set \`_skip: true\` and \`_skip_reason: "No email or mobile number found"\`.
4. **Valid dates**: Ensure \`created_at\` is parseable by \`new Date()\`.
5. **Field mapping**: Map columns intelligently based on meaning, not just header names. For example, "Client Name" → name, "Contact" → mobile_without_country_code, "Remarks" → crm_note.
6. **Output format**: Return a JSON array of objects. Each object represents one record with the CRM fields above.

## Input Data

The CSV has the following columns: ${columns}

Here are the records (each object is one row):

${JSON.stringify(rows, null, 2)}

Return ONLY a valid JSON array. No markdown, no code fences, no explanation.`;
}
