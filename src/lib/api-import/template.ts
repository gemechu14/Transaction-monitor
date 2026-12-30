import type { DataValidation, Workbook } from "exceljs";

import type { RegistryChoices } from "@/config/api-registry";
import { API_ENVIRONMENTS, API_SECURITY_LABELS, API_SECURITY_STAGES, API_STAGES } from "@/config/api-stages";
import { WSO2_SOURCE_LABELS } from "@/config/wso2-sources";
import { API_COLUMNS, API_EXAMPLE, ENDPOINT_COLUMNS, ENDPOINT_EXAMPLES, type ImportColumn, type ListName } from "@/lib/api-import/columns";
import { HTTP_METHODS } from "@/lib/validation/api-docs";
import type { ApiCatalogResponse } from "@/types/integration";

/** Rows ready to fill in, with their dropdowns and checks. */
const LAST_ROW = 500;
/** Title, note, headers, help; the examples start here. */
const HEADER_ROW = 3;
const FIRST_EXAMPLE = 5;

const NAVY = "FF1F3A5F";
const MUTED = "FF5B6478";
const LINE = { style: "thin" as const, color: { argb: "FFD0D5DB" } };
const BORDER = { top: LINE, left: LINE, bottom: LINE, right: LINE };
const fill = (argb: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb } });
const font = (more = {}) => ({ name: "Arial", size: 10, ...more });

const START_DOMAINS = ["Accounts", "Bill payments", "Lending", "Merchants", "Payments", "Remittance", "Wallets"];
const sorted = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

/** Every dropdown's choices: the team, the catalog and Settings as they are now. */
function lists(catalog: ApiCatalogResponse, registry: RegistryChoices): Record<ListName, readonly (string | number)[]> {
  return {
    version: ["v1.0", "v1.1", "v2.0", "v3.0"],
    domain: sorted([...START_DOMAINS, ...catalog.apis.map((a) => a.domain)]),
    company: sorted(catalog.apis.flatMap((a) => a.company ?? [])),
    owner: sorted(catalog.members.map((m) => m.name)),
    stage: API_STAGES,
    environment: API_ENVIRONMENTS,
    securityStage: API_SECURITY_STAGES.map((s) => API_SECURITY_LABELS[s]),
    businessOwner: registry.businessOwners,
    accessClassification: registry.accessClassifications,
    dataClassification: registry.dataClassifications,
    channels: sorted(Object.entries(WSO2_SOURCE_LABELS).flatMap(([id, label]) => (id === "all" ? [] : label))),
    systems: registry.connectedSystems,
    hosting: registry.hostingEnvironments,
    operationalStatus: registry.operationalStatuses,
    method: HTTP_METHODS,
    responseStatus: [200, 201, 202, 204],
  };
}

function addSheet(
  workbook: Workbook,
  sheet: { name: string; note: string; columns: ImportColumn[]; examples: string[][]; heights: number[] },
  listRange: (name: ListName) => string | null,
  nameList?: string,
) {
  const ws = workbook.addWorksheet(sheet.name, {
    views: [{ state: "frozen", xSplit: 1, ySplit: FIRST_EXAMPLE - 1, showGridLines: false }],
  });
  const first = FIRST_EXAMPLE + sheet.examples.length;
  const lastColumn = ws.getColumn(sheet.columns.length).letter;
  ws.getCell("A1").value = sheet.name;
  ws.getCell("A1").font = font({ size: 15, bold: true, color: { argb: NAVY } });
  ws.getCell("A2").value = sheet.note;
  ws.getCell("A2").font = font({ color: { argb: MUTED } });
  ws.getRow(1).height = 24;
  ws.getRow(HEADER_ROW).height = 32;
  ws.getRow(HEADER_ROW + 1).height = 54;
  sheet.heights.forEach((height, i) => (ws.getRow(FIRST_EXAMPLE + i).height = height));

  sheet.columns.forEach((column, i) => {
    const col = ws.getColumn(i + 1);
    const { letter } = col;
    col.width = column.width;
    const range = column.list ? listRange(column.list) : i === 0 && nameList ? nameList : null;

    const head = ws.getCell(HEADER_ROW, i + 1);
    head.value = column.header + (column.required ? " *" : "");
    head.font = font({ bold: true, color: { argb: "FFFFFFFF" } });
    head.fill = fill(NAVY);
    head.alignment = { vertical: "middle", wrapText: true };
    head.border = BORDER;
    const help = ws.getCell(HEADER_ROW + 1, i + 1);
    help.value = (range ? "▼ " : "") + column.help;
    help.font = font({ size: 9, color: { argb: MUTED } });
    help.alignment = { vertical: "top", wrapText: true };
    help.border = BORDER;
    sheet.examples.forEach((example, r) => {
      const cell = ws.getCell(FIRST_EXAMPLE + r, i + 1);
      cell.value = example[i] || null;
      cell.font = font({ italic: true, color: { argb: MUTED } });
      cell.fill = fill("FFF1F3F5");
      cell.border = BORDER;
      cell.alignment = { vertical: "top", wrapText: true };
    });

    let validation: DataValidation | null = null;
    if (range) {
      validation = {
        type: "list",
        allowBlank: true,
        formulae: [range],
        showErrorMessage: !column.open,
        errorTitle: column.header,
        error: nameList && i === 0 ? "Add this API in the APIs sheet first, then choose it here." : "Choose one from the list.",
      };
    } else if (column.path) {
      const cell = `${letter}${first}`;
      validation = {
        type: "custom",
        allowBlank: true,
        formulae: [`AND(LEFT(${cell},1)="/",ISERROR(FIND(" ",${cell})),ISERROR(FIND(",",${cell})))`],
        showErrorMessage: true,
        errorTitle: column.header,
        error: "Enter one path that starts with / and has no spaces or commas.",
      };
    }
    for (let r = first; r <= LAST_ROW; r++) {
      const cell = ws.getCell(r, i + 1);
      cell.font = font();
      cell.border = BORDER;
      cell.alignment = { vertical: "top", horizontal: "left", wrapText: true };
      if (column.date) cell.numFmt = "yyyy-mm-dd";
    }
    if (validation) {
      // Once for the whole range: set per cell, exceljs splits the range and the path rule checks the wrong rows.
      // It works on every worksheet but is missing from exceljs's types.
      const { dataValidations } = ws as unknown as { dataValidations: { add: (range: string, rule: DataValidation) => void } };
      dataValidations.add(`${letter}${first}:${letter}${LAST_ROW}`, validation);
    }
    if (column.required || column.requiredWithBody) {
      // Orange while the row is started and this cell is still empty.
      const missing = `COUNTA($A${first}:$${lastColumn}${first})>0,LEN(TRIM(${letter}${first}))=0`;
      const sendsBody = column.requiredWithBody ? `,OR($B${first}="POST",$B${first}="PUT",$B${first}="PATCH")` : "";
      ws.addConditionalFormatting({
        ref: `${letter}${first}:${letter}${LAST_ROW}`,
        rules: [
          {
            type: "expression",
            priority: i + 1,
            formulae: [`AND(${missing}${sendsBody})`],
            style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFCE4C8" } } },
          },
        ],
      });
    }
  });
  return first;
}

/** The Excel template: an APIs sheet and an Endpoints sheet, with examples and dropdowns. */
export async function buildTemplate(catalog: ApiCatalogResponse, registry: RegistryChoices) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const choices = lists(catalog, registry);
  const names = Object.keys(choices) as ListName[];
  // Added last so the APIs sheet opens first, but named here because the dropdowns point to it.
  const range = (name: ListName) => {
    const letter = String.fromCharCode(65 + names.indexOf(name));
    return choices[name].length ? `Lists!$${letter}$2:$${letter}$${choices[name].length + 1}` : null;
  };

  const apiColumns = Object.values(API_COLUMNS) as ImportColumn[];
  const firstApi = addSheet(
    workbook,
    {
      name: "APIs",
      note: "One row per integration. Start under the grey example. * = required. ▼ = has a dropdown: click the cell to see the arrow.",
      columns: apiColumns,
      examples: [Object.values(API_EXAMPLE)],
      heights: [56],
    },
    range,
  );
  addSheet(
    workbook,
    {
      name: "Endpoints",
      note: "One row per endpoint. Start under the grey examples. * = required. ▼ = dropdown. No real tokens, passwords or customer data.",
      columns: Object.values(ENDPOINT_COLUMNS) as ImportColumn[],
      examples: ENDPOINT_EXAMPLES.map((e) => Object.values(e)),
      heights: [86, 60],
    },
    range,
    `APIs!$A$${firstApi}:$A$${LAST_ROW}`,
  );
  const ws = workbook.addWorksheet("Lists", { state: "hidden" });
  names.forEach((name, i) => [name, ...choices[name]].forEach((value, r) => (ws.getCell(r + 1, i + 1).value = value)));
  return workbook.xlsx.writeBuffer();
}

export async function downloadTemplate(catalog: ApiCatalogResponse, registry: RegistryChoices) {
  const blob = new Blob([await buildTemplate(catalog, registry)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "API_Import_Template.xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
