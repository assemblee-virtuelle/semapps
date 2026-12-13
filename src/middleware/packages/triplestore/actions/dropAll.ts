import urlJoin from 'url-join';
import type { ActionSchema } from 'moleculer';

const Schema = {
  visibility: 'public',
  params: {
    dataset: {
      type: 'string',
      optional: true
    }
  },
  async handler(ctx) {
    const dataset = ctx.params.dataset || ctx.meta.dataset || this.settings.mainDataset;

    if (!(await ctx.call('triplestore.dataset.exist', { dataset })))
      throw new Error(`The dataset ${dataset} doesn't exist`);

    return await this.fetch(urlJoin(this.settings.url, dataset, 'update'), {
      body: 'update=CLEAR+ALL',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
  }
} satisfies ActionSchema;

export default Schema;
