import fetch from 'node-fetch';
import urlJoin from 'url-join';
import type { ServiceSchema } from 'moleculer';

const delay = (t: any) => new Promise(resolve => setTimeout(resolve, t));

const DatasetService = {
  name: 'triplestore.dataset' as const,
  settings: {
    url: null,
    user: null,
    password: null
  },
  started() {
    // Datasets known to exist. Every triplestore action checks that its dataset exists, so without this cache each
    // SPARQL query was preceded by an HTTP request to the triplestore. Only positive answers are cached, and a dataset
    // is removed from the cache when it is deleted through the delete action.
    this.existingDatasets = new Set();
    this.headers = {
      Authorization: `Basic ${Buffer.from(`${this.settings.user}:${this.settings.password}`).toString('base64')}`
    };
  },
  actions: {
    backup: {
      async handler(ctx) {
        const { dataset } = ctx.params;

        // Ask the triplestore to backup the given dataset
        const response = await fetch(urlJoin(this.settings.url, '$/backup', dataset), {
          method: 'POST',
          headers: this.headers
        });

        // Wait for backup to complete
        const { taskId } = await response.json();
        await this.actions.waitForTaskCompletion({ taskId }, { parentCtx: ctx });
      }
    },

    create: {
      async handler(ctx) {
        const { dataset } = ctx.params;
        if (!dataset) throw new Error('Unable to create dataset. The parameter dataset is missing');
        const exist = await this.actions.exist({ dataset }, { parentCtx: ctx });
        if (!exist) {
          this.logger.info(`Dataset ${dataset} doesn't exist. Creating it...`);
          const response = await fetch(urlJoin(this.settings.url, '$/datasets'), {
            method: 'POST',
            headers: this.headers,
            body: new URLSearchParams({ dbName: dataset, dbType: 'tdb2' })
          });

          if (response.ok) {
            this.existingDatasets.add(dataset);
            this.logger.info(`Created dataset ${dataset}`);
          } else {
            this.logger.info(await response.text());
            throw new Error(`Error when creating dataset ${dataset}`);
          }
        }
      }
    },

    exist: {
      async handler(ctx) {
        const { dataset } = ctx.params;
        if (this.existingDatasets.has(dataset)) return true;
        const response = await fetch(urlJoin(this.settings.url, '$/datasets/', dataset), {
          headers: this.headers
        });
        if (response.status === 200) {
          this.existingDatasets.add(dataset);
          return true;
        }
        return false;
      }
    },

    list: {
      async handler() {
        const response = await fetch(urlJoin(this.settings.url, '$/datasets'), {
          headers: this.headers
        });

        if (response.ok) {
          const json = await response.json();
          return json.datasets.map((dataset: any) => dataset['ds.name'].substring(1));
        }
        return [];
      }
    },

    waitForTaskCompletion: {
      async handler(ctx) {
        const { taskId } = ctx.params;
        let task;

        do {
          await delay(1000);

          const response = await fetch(urlJoin(this.settings.url, '$/tasks/', `${taskId}`), {
            method: 'GET',
            headers: this.headers
          });

          if (response.ok) {
            task = await response.json();
          }
        } while (!task || !task.finished);
      }
    },

    delete: {
      params: {
        dataset: { type: 'string' },
        iKnowWhatImDoing: { type: 'boolean' }
      },
      async handler(ctx) {
        const { dataset, iKnowWhatImDoing } = ctx.params;
        if (!iKnowWhatImDoing) {
          throw new Error('Please confirm that you know what you are doing by setting `iKnowWhatImDoing` to `true`.');
        }
        const response = await fetch(urlJoin(this.settings.url, '$/datasets', dataset), {
          method: 'DELETE',
          headers: this.headers
        });
        if (!response.ok) {
          throw new Error(`Failed to delete dataset ${dataset}: ${response.statusText}`);
        }

        this.existingDatasets.delete(dataset);
      }
    }
  }
} satisfies ServiceSchema;

export default DatasetService;

declare global {
  export namespace Moleculer {
    export interface AllServices {
      [DatasetService.name]: typeof DatasetService;
    }
  }
}
