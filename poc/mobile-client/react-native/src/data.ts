import { Action } from './types';

// Fake actions until the app is connected to the backend.
export const FAKE_ACTIONS: Action[] = [
  {
    id: '1',
    name: 'New email → Discord message',
    description: 'Post a Discord message when a new email arrives in Gmail.',
    service: 'Gmail',
    status: 'running',
  },
  {
    id: '2',
    name: 'GitHub push → Slack alert',
    description: 'Notify the team channel on every push to main.',
    service: 'GitHub',
    status: 'stopped',
  },
  {
    id: '3',
    name: 'Every morning → Weather report',
    description: 'Send the weather forecast at 8:00 every day.',
    service: 'Timer',
    status: 'stopped',
  },
];
