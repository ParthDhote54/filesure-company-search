import { prepareNames } from "./search.js";

/**
 * @typedef {{company_number:string, name:string, old_name:string, state:string,
 *   status:string, incorporated:string, paid_up_capital_inr:string}} Company
 */

const fields = ["company_number", "name", "old_name", "state", "status", "incorporated", "paid_up_capital_inr"];

/** Build only from a fully validated release. A partially loaded index never escapes. */
export function prepareSnapshot(rows) {
  if (!Array.isArray(rows) || rows.length !== 600) throw new Error("Incomplete dataset");
  const companies = new Map();
  const states = new Set();
  const statuses = new Set();
  for (const row of rows) {
    if (!row || Object.keys(row).length !== fields.length ||
        fields.some(key => typeof row[key] !== "string" || (key !== "old_name" && !row[key].trim())) ||
        !/^[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(row.company_number) ||
        companies.has(row.company_number) || !/^\d+$/.test(row.paid_up_capital_inr) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(row.incorporated) ||
        new Date(row.incorporated).toISOString().slice(0, 10) !== row.incorporated) {
      throw new Error("Invalid company record");
    }
    companies.set(row.company_number, Object.freeze(row));
    states.add(row.state);
    statuses.add(row.status);
  }
  return { companies, names: prepareNames(rows), states: [...states].sort(), statuses: [...statuses].sort() };
}

export async function loadSnapshot(integrity) {
  if (!integrity?.startsWith("sha256-")) throw new Error("Missing release fingerprint");
  // Fetch checks the exact bytes approved by the build, including every category and date.
  const response = await fetch(new URL("./companies.json", import.meta.url), {
    integrity, signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("Dataset unavailable");
  return prepareSnapshot(await response.json());
}
