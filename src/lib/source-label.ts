import { WSO2_SOURCE_LABELS, type Wso2Source } from "@/config/wso2-sources";

/** A WSO2 source id as people know it ("coopapp" → "CoopApp"); unknown ids as they are. */
export function sourceLabel(source: string): string {
  return WSO2_SOURCE_LABELS[source as Wso2Source] ?? source;
}
