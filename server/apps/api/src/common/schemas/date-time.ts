import { z } from 'zod';

/** A date as it goes on the wire: ISO 8601 in UTC (`Date.prototype.toJSON`). */
export const dateTimeSchema = z.iso.datetime();
