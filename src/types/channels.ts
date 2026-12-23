import type { AppKind } from "@/config/app-kinds";

/** Admin-edited details for one channel, from the TM backend's `/api/channels`. */
export interface ChannelInfo {
  /** The channel's source id, e.g. "ips". */
  source: string;
  description: string | null;
  /** In display order; [] when none. */
  owners: ChannelOwner[];
  /** When customers pay; missing or null means "normal" (real-time, no regular peak). */
  channelType?: ChannelType | null;
  /** Months 1–12 a seasonal channel is active in; only used when `channelType` is "seasonal". */
  activeMonths?: number[] | null;
  /** Whether the consumer app behind the channel is internal or external; null when not set. */
  appKind?: AppKind | null;
  /** The business unit or person who owns the consumer app, e.g. "Digital Channels". */
  businessOwner?: string | null;
  updatedAt: string;
  /** Email of the admin who last saved it. */
  updatedBy: string | null;
}

/** Fields an admin can change; `null` or "" clears one, a missing field is left as is. */
export interface UpdateChannelInfoPayload {
  description?: string | null;
  /** Replaces the whole list, in display order; [] clears it. Rows with neither field are dropped. */
  owners?: ChannelOwner[];
  channelType?: ChannelType | null;
  activeMonths?: number[] | null;
  appKind?: AppKind | null;
  businessOwner?: string | null;
}

/**
 * The channel's payment pattern. Every channel reports in real time; this says when customers pay:
 * any time ("normal"), settled in a nightly batch, peaking monthly (e.g. utility bills) or yearly, or only in some months (seasonal, e.g. Hajj).
 */
export type ChannelType =
  "normal" | "nightly" | "monthly" | "yearly" | "seasonal";

/** One owner of a channel; the backend requires a name or an email. */
export interface ChannelOwner {
  name: string | null;
  email: string | null;
}
