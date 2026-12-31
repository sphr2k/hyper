export const NOTIFICATION_DISMISS = 'NOTIFICATION_DISMISS';

export interface NotificationDismissAction {
  type: typeof NOTIFICATION_DISMISS;
  id: string;
}

export type NotificationActions = NotificationDismissAction;
