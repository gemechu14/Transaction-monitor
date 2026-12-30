import { API_ENVIRONMENTS, API_SECURITY_LABELS, API_SECURITY_STAGES, API_STAGES } from "@/config/api-stages";
import { WSO2_SOURCE_LABELS } from "@/config/wso2-sources";
import {
  API_COLUMNS,
  ENDPOINT_COLUMNS,
  EXAMPLE_NAME,
  type ApiColumn,
  type EndpointColumn,
  type ImportColumn,
} from "@/lib/api-import/columns";
import type { SheetRow, TextSheet } from "@/lib/api-import/read-file";
import { apiFormSchema, MIN_DESCRIPTION } from "@/lib/validation/api-catalog";
import { endpointSchema, HTTP_METHODS } from "@/lib/validation/api-docs";
import type { ApiCatalogResponse, ApiEndpoint, ApiImportPayload } from "@/types/integration";

const MAX_ENDPOINTS = 50;

/** One API in the file: ready to import when it has a payload. */
export interface ImportItem {
  name: string;
  where: string;
  endpointCount: number;
  /** Null while there are problems, or when it is already in the catalog. */
  payload: ApiImportPayload | null;
  exists: boolean;
  /** Stop this API from being imported. */
  problems: string[];
  /** Left out or changed on the way in. */
  notes: string[];
}

export interface ImportPreview {
  items: ImportItem[];
  /** Problems that belong to no API, e.g. an endpoint for an API that isn't in the file. */
  problems: string[];
}

type Row<C extends string> = Record<C, string> & { where: string };

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const commaList = (text: string) => [...new Set(text.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean))];

/** Finds the header row by its column names, in any order. Null when this isn't that sheet. */
function readTable<C extends string>(sheet: TextSheet, columns: Record<C, ImportColumn>, marker: C[]): { rows: Row<C>[]; missing: string[] } | null {
  const keys = Object.keys(columns) as C[];
  for (const [i, { cells }] of sheet.rows.entries()) {
    const found = cells.map(plain);
    const at = Object.fromEntries(keys.map((k) => [k, found.indexOf(plain(columns[k].header))])) as Record<C, number>;
    if (!marker.every((k) => at[k] >= 0)) continue;
    const read = ({ row, cells: values }: SheetRow) =>
      ({
        ...Object.fromEntries(keys.map((k) => [k, (values[at[k]] ?? "").replace(/\r\n?/g, "\n").trim()])),
        where: `${sheet.name}, row ${row}`,
      }) as Row<C>;
    // The help line under the headers is recognised by its path column, the examples by their name.
    const help = plain(columns[marker[1]].help);
    const rows = sheet.rows
      .slice(i + 1)
      .map(read)
      .filter((r) => keys.some((k) => r[k]) && plain(r[marker[1]]) !== help && !same(r[marker[0]], EXAMPLE_NAME));
    return { rows, missing: keys.filter((k) => columns[k].required && at[k] < 0).map((k) => columns[k].header) };
  }
  return null;
}

/** The list's own spelling of a choice, whatever its capitals; null when it isn't one. */
const choose = <T extends string>(value: string, choices: readonly T[], label: (c: T) => string = (c) => c) =>
  choices.find((c) => plain(label(c)) === plain(value)) ?? null;

/** "Name: value (optional)" on each line. "None" is no headers. */
export function parseHeaders(text: string): ApiEndpoint["headers"] {
  if (/^(none|n\/a|-)$/i.test(text.trim())) return [];
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const optional = /\(optional\)\s*$/i.test(line);
      const [name, ...value] = line.replace(/\s*\(optional\)\s*$/i, "").split(":");
      return { name: name.trim(), value: value.join(":").trim(), required: !optional, description: "" };
    });
}

function readEndpoint(row: Row<EndpointColumn>): { data?: ApiEndpoint; problems: string[] } {
  const problems: string[] = [];
  const say = (field: EndpointColumn, message: string) => problems.push(`${row.where}, ${ENDPOINT_COLUMNS[field].header}: ${message}`);
  for (const key of Object.keys(ENDPOINT_COLUMNS) as EndpointColumn[]) {
    const column: ImportColumn = ENDPOINT_COLUMNS[key];
    if (column.required && !row[key]) say(key, "This is empty.");
  }
  const method = choose(row.method, HTTP_METHODS);
  if (row.method && !method) say("method", `Use ${HTTP_METHODS.join(", ")}.`);
  if (method && ["POST", "PUT", "PATCH"].includes(method) && !row.requestBody) say("requestBody", `${method} needs a request example.`);
  const parsed = endpointSchema.safeParse({ ...row, method: method ?? "GET", headers: parseHeaders(row.headers) });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as EndpointColumn;
      // An empty cell is already reported.
      if (row[field]) say(field, issue.message);
    }
  }
  return parsed.success && !problems.length ? { data: parsed.data, problems } : { problems };
}

/** A year-month-day date; "" when empty, null when it isn't a real one. */
function readDate(text: string): string | null {
  if (!text) return "";
  const day = /^(\d{4}-\d{2}-\d{2})(?:$|T)/.exec(text)?.[1];
  const date = day ? new Date(`${day}T00:00:00Z`) : null;
  return day && date && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day) ? day : null;
}

/** The importer: a manager names each API's owner, a member owns everything they add. */
export interface Importer {
  isManager: boolean;
}

function readApi(row: Row<ApiColumn>, catalog: ApiCatalogResponse, { isManager }: Importer) {
  const problems: string[] = [];
  const notes: string[] = [];
  const say = (field: ApiColumn, message: string) => problems.push(`${row.where}, ${API_COLUMNS[field].header}: ${message}`);
  for (const key of Object.keys(API_COLUMNS) as ApiColumn[]) {
    const column: ImportColumn = API_COLUMNS[key];
    if (column.required && !row[key] && (key !== "owner" || isManager)) say(key, "This is empty.");
  }

  const pick = <T extends string>(field: ApiColumn, choices: readonly T[], label: (c: T) => string = (c) => c) => {
    const value = choose(row[field], choices, label);
    if (row[field] && !value) say(field, `"${row[field]}" isn't one of ${choices.map(label).join(", ")}.`);
    return value ?? choices[0];
  };
  const stage = pick("stage", API_STAGES);
  const environment = pick("environment", API_ENVIRONMENTS);
  const securityStage = pick("securityStage", API_SECURITY_STAGES, (s) => API_SECURITY_LABELS[s]);

  let ownerId: string | null = null;
  if (isManager && row.owner) {
    const people = catalog.members.filter((m) => same(m.name.replace(/\s+/g, " "), row.owner.replace(/\s+/g, " ")) || same(m.email, row.owner));
    if (people.length === 1) ownerId = people[0].id;
    else say("owner", people.length ? `Two members are called "${row.owner}". Use the email instead.` : `"${row.owner}" isn't an active member. Use the name on the Members page.`);
  }

  const sources = (Object.keys(WSO2_SOURCE_LABELS) as (keyof typeof WSO2_SOURCE_LABELS)[]).filter((id) => id !== "all");
  const consumers = commaList(row.consumers).flatMap((channel) => {
    const id = choose(channel, sources, (s) => WSO2_SOURCE_LABELS[s]) ?? choose(channel, sources);
    if (!id) notes.push(`Channel "${channel}" isn't in the app, so it is left out.`);
    return id ?? [];
  });

  const contractExpiry = readDate(row.contractExpiry);
  const nextReview = readDate(row.nextReview);
  if (contractExpiry === null) say("contractExpiry", "Write the date as 2027-06-30.");
  if (nextReview === null) say("nextReview", "Write the date as 2027-06-30.");

  // Excel turns "1" or "1.0" into a number, and people leave the v out.
  const version = /^\d+$/.test(row.version) ? `v${row.version}.0` : /^\d/.test(row.version) ? `v${row.version}` : row.version.toLowerCase();
  const parsed = apiFormSchema.safeParse({
    ...row,
    version,
    stage,
    environment,
    securityStage,
    ownerId,
    consumers,
    connectedSystems: commaList(row.connectedSystems),
    contractExpiry: contractExpiry ?? "",
    nextReview: nextReview ?? "",
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as ApiColumn;
      if (row[field]) say(field, issue.message);
    }
  }
  if (row.description && row.description.length < MIN_DESCRIPTION) say("description", `Write at least ${MIN_DESCRIPTION} characters.`);
  return { data: parsed.success && !problems.length ? parsed.data : null, version, problems, notes };
}

/**
 * Reads the filled-in template (one Excel file, or a CSV for each sheet) into APIs ready to
 * import, and says what is wrong with the rest, by sheet, row and column.
 */
export function parseImport(sheets: TextSheet[], catalog: ApiCatalogResponse, importer: Importer): ImportPreview {
  const problems: string[] = [];
  const apiRows: Row<ApiColumn>[] = [];
  const endpointRows: Row<EndpointColumn>[] = [];
  let foundApis = false;
  let foundEndpoints = false;
  for (const sheet of sheets) {
    const endpoints = readTable<EndpointColumn>(sheet, ENDPOINT_COLUMNS, ["api", "path"]);
    const apis = endpoints ? null : readTable<ApiColumn>(sheet, API_COLUMNS, ["name", "context"]);
    const table = endpoints ?? apis;
    if (table?.missing.length) problems.push(`${sheet.name} is missing these columns: ${table.missing.join(", ")}.`);
    if (endpoints) {
      foundEndpoints = true;
      endpointRows.push(...endpoints.rows);
    }
    if (apis) {
      foundApis = true;
      apiRows.push(...apis.rows);
    }
  }
  if (!foundApis) return { items: [], problems: ["This isn't the template: no sheet has the API name and Base path columns. Download the template and fill that in."] };
  if (!foundEndpoints) problems.push("There is no Endpoints sheet, so the APIs come in without endpoints. For CSV, choose both files together.");
  if (!apiRows.length) problems.push("The APIs sheet is empty. Fill it in under the grey example row.");

  const key = (context: string, version: string) => `${context.trim().toLowerCase().replace(/\/+$/, "")} ${version}`;
  const inCatalog = new Set(catalog.apis.map((a) => key(a.context, a.version)));
  const inFile = new Set<string>();

  const items = apiRows.map((row): ImportItem => {
    const api = readApi(row, catalog, importer);
    const found = [...api.problems];
    const twins = row.name ? apiRows.filter((r) => same(r.name, row.name)) : [];
    if (twins.length > 1 && twins[0] !== row) found.push(`${row.where}, API name: "${row.name}" is used twice. Give each one its own name, e.g. add the version.`);

    const id = key(row.context, api.version);
    const exists = !!row.context && inCatalog.has(id);
    if (row.context && inFile.has(id)) found.push(`${row.where}, Base path: another row has the same base path and version.`);
    inFile.add(id);

    const own = row.name && (twins.length < 2 || twins[0] === row) ? endpointRows.filter((e) => same(e.api, row.name)) : [];
    const endpoints: ApiEndpoint[] = [];
    const seen = new Set<string>();
    for (const endpointRow of own) {
      const endpoint = readEndpoint(endpointRow);
      found.push(...endpoint.problems);
      if (!endpoint.data) continue;
      const call = `${endpoint.data.method} ${endpoint.data.path}`;
      if (seen.has(call)) found.push(`${endpointRow.where}: ${call} is listed twice for this API.`);
      seen.add(call);
      endpoints.push(endpoint.data);
    }
    if (own.length > MAX_ENDPOINTS) found.push(`An API can have at most ${MAX_ENDPOINTS} endpoints; this one has ${own.length}.`);
    if (foundEndpoints && row.name && !own.length) api.notes.push("It has no endpoints yet.");

    return {
      name: row.name || "No name",
      where: row.where,
      endpointCount: own.length,
      payload: api.data && !found.length && !exists ? { ...api.data, endpoints } : null,
      exists,
      problems: exists ? [] : found,
      notes: api.notes,
    };
  });

  for (const row of endpointRows) {
    if (!row.api) problems.push(`${row.where}, API name: This is empty.`);
    else if (!apiRows.some((a) => same(a.name, row.api))) problems.push(`${row.where}: "${row.api}" isn't in the APIs sheet.`);
  }
  return { items, problems };
}
