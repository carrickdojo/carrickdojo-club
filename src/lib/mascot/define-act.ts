// Every act file starts with `export default defineAct({ ... })`. It does nothing at run time: it
// only lets the editor check the act and suggest the right settings as you type.
import type { Act } from '#lib/mascot/types.ts';

export const defineAct = (act: Act): Act => act;
