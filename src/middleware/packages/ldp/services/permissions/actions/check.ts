import type { ActionSchema } from 'moleculer';

import moleculer from 'moleculer';
const { Errors } = moleculer;

const { MoleculerError } = Errors;

/**
 * Calls "has" action and throws error if no authorization was granted
 */
const Schema = {
  visibility: 'public',
  params: {
    uri: { type: 'string' },
    type: { type: 'enum', values: ['resource', 'container', 'custom'], default: 'resource' },
    mode: {
      type: 'enum',
      values: ['acl:Read', 'acl:Write', 'acl:Append', 'acl:Control', 'acl:Create', 'acl:Update', 'acl:Delete'],
      default: 'acl:Read'
    },
    webId: { type: 'string', optional: true }
  },
  async handler(ctx) {
    if (!(await this.actions.has(ctx.params, { parentCtx: ctx }))) {
      throw new MoleculerError('Forbidden', 403, 'ACCESS_DENIED', { status: 'Forbidden' });
    }
  }
} satisfies ActionSchema;

export default Schema;
