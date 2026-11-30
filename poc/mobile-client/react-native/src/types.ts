export type ActionStatus = 'running' | 'stopped';

export type Action = {
  id: string;
  name: string;
  description: string;
  service: string;
  status: ActionStatus;
};
