import type { ApiEndpoint, CatalogApi } from "@/types/integration";

/**
 * A Postman collection (v2.1) for one catalog API, so whoever needs the API gets
 * every endpoint with its headers and examples instead of asking the team again.
 * `{{baseUrl}}` is the gateway address, set once in Postman.
 */

const SCHEMA = "https://schema.getpostman.com/json/collection/v2.1.0/collection.json";

/** "/balance/{accountNumber}" becomes ["balance", ":accountNumber"], Postman's path variable form. */
function pathParts(api: CatalogApi, endpoint: ApiEndpoint): string[] {
  return [...api.context.split("/"), api.version, ...endpoint.path.split("/")]
    .filter(Boolean)
    .map((part) => part.replace(/^\{(.+)\}$/, ":$1"));
}

const looksLikeJson = (text: string) => /^\s*[[{]/.test(text);

function requestOf(api: CatalogApi, endpoint: ApiEndpoint) {
  const path = pathParts(api, endpoint);
  const variables = path.filter((p) => p.startsWith(":")).map((p) => ({ key: p.slice(1), value: "" }));
  const headers = endpoint.headers.map((h) => ({
    key: h.name,
    value: h.value,
    description: [h.required ? "Required." : "Optional.", h.description].filter(Boolean).join(" "),
  }));
  if (endpoint.requestBody && !endpoint.headers.some((h) => h.name.toLowerCase() === "content-type")) {
    headers.push({ key: "Content-Type", value: looksLikeJson(endpoint.requestBody) ? "application/json" : "text/plain", description: "" });
  }
  return {
    method: endpoint.method,
    header: headers,
    url: {
      raw: `{{baseUrl}}/${path.join("/")}`,
      host: ["{{baseUrl}}"],
      path,
      ...(variables.length ? { variable: variables } : {}),
    },
    ...(endpoint.requestBody
      ? {
          body: {
            mode: "raw",
            raw: endpoint.requestBody,
            options: { raw: { language: looksLikeJson(endpoint.requestBody) ? "json" : "text" } },
          },
        }
      : {}),
    description: endpoint.summary,
  };
}

export function postmanCollection(api: CatalogApi) {
  return {
    info: {
      name: `${api.name} ${api.version}`,
      description: [api.description, api.owner ? `Owner: ${api.owner.name} (${api.owner.email})` : ""].filter(Boolean).join("\n\n"),
      schema: SCHEMA,
    },
    item: api.endpoints.map((endpoint) => {
      const request = requestOf(api, endpoint);
      return {
        name: `${endpoint.method} ${endpoint.path} - ${endpoint.summary}`,
        request,
        response: endpoint.responseBody
          ? [
              {
                name: "Example",
                originalRequest: request,
                code: endpoint.responseStatus,
                header: [{ key: "Content-Type", value: looksLikeJson(endpoint.responseBody) ? "application/json" : "text/plain" }],
                _postman_previewlanguage: looksLikeJson(endpoint.responseBody) ? "json" : "text",
                body: endpoint.responseBody,
              },
            ]
          : [],
      };
    }),
    variable: [{ key: "baseUrl", value: "", description: "The API gateway address, e.g. https://gateway.example" }],
  };
}

/** "salary-advance-v1.0.postman_collection.json" */
export const postmanFileName = (api: CatalogApi) =>
  `${`${api.name}-${api.version}`.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-|-$/g, "")}.postman_collection.json`;

/** Downloads the collection as a file. */
export function downloadPostman(api: CatalogApi) {
  const blob = new Blob([JSON.stringify(postmanCollection(api), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = postmanFileName(api);
  a.click();
  URL.revokeObjectURL(url);
}
