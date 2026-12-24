export type NotificationKind =
  | "REQUEST_NEW"
  | "REQUEST_ASSIGNED"
  | "REQUEST_MOVED"
  | "REQUEST_COMMENT"
  | "CHANGE_WAITING"
  | "CHANGE_DECIDED"
  | "CHANGE_COMMENT"
  /** An API's contract ends, or its yearly review is due. */
  | "API_DUE";

export interface HubNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** Where it opens in the hub, e.g. "/requests?open=REQ-253". */
  link: string;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsResponse {
  items: HubNotification[];
  unread: number;
}
