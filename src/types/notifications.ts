export type NotificationKind =
  | "REQUEST_NEW"
  | "REQUEST_ASSIGNED"
  | "REQUEST_MOVED"
  | "REQUEST_COMMENT"
  | "CHANGE_WAITING"
  | "CHANGE_DECIDED"
  | "CHANGE_COMMENT";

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
  /** `on`: this person gets emails; `available`: the server can send them. */
  email: { on: boolean; available: boolean };
}
