import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';
import urlJoin from 'url-join';
// @ts-expect-error TS(7016): Could not find a declaration file for module 'stri... Remove this comment to see the full error message
import format from 'string-template';
import type { ServiceSchema } from 'moleculer';
import { fileURLToPath } from 'url';
import datasetTemplate from '../templates/dataset.ttl.ts';
import secureDatasetTemplate from '../templates/secure-dataset.ttl.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const delay = (t: any) => new Promise(resolve => setTimeout(resolve, t));

const DatasetService = {
  name: 'triplestore.dataset' as const,
  settings: {
    url: null,
    user: null,
    password: null,
    fusekiBase: null,
    type: 'fuseki'
  },
  started() {
    // Datasets known to exist. Every triplestore action checks that its dataset exists, so without this cache each
    // SPARQL query was preceded by an HTTP request to Fuseki. Only positive answers are cached, and a dataset is
    // removed from the cache when it is deleted through the delete action.
    this.existingDatasets = new Set();
    this.headers = {
      Authorization: `Basic ${Buffer.from(`${this.settings.user}:${this.settings.password}`).toString('base64')}`
    };
  },
  actions: {
    backup: {
      async handler(ctx) {
        const { dataset } = ctx.params;

        // Ask Fuseki to backup the given dataset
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
        const { dataset, secure } = ctx.params;
        if (!dataset) throw new Error('Unable to create dataset. The parameter dataset is missing');
        const exist = await this.actions.exist({ dataset }, { parentCtx: ctx });
        if (!exist) {
          this.logger.info(`Dataset ${dataset} doesn't exist. Creating it...`);
          let response;

          if (this.settings.type === 'oxigraph') {
            // Permissions are only checked by the middleware, so there is no secure dataset
            response = await fetch(urlJoin(this.settings.url, '$/datasets'), {
              method: 'POST',
              headers: this.headers,
              body: new URLSearchParams({ dbName: dataset })
            });

            if (response.ok) {
              this.existingDatasets.add(dataset);
              this.logger.info(`Created dataset ${dataset}`);
            } else {
              this.logger.info(await response.text());
              throw new Error(`Error when creating dataset ${dataset}`);
            }
            return;
          }

          if (dataset.endsWith('Acl') || dataset.endsWith('Mirror'))
            throw new Error(`Error when creating dataset ${dataset}. Its name cannot end with Acl or Mirror`);

          const template = secure ? secureDatasetTemplate : datasetTemplate;

          const assembler = format(template, { dataset: dataset });
          response = await fetch(urlJoin(this.settings.url, '$/datasets'), {
            method: 'POST',
            headers: { ...this.headers, 'Content-Type': 'text/turtle' },
            body: assembler
          });

          if (response.status === 200) {
            await this.actions.waitForCreation({ dataset }, { parentCtx: ctx });
            this.logger.info(`Created ${secure ? 'secure' : 'unsecure'} dataset ${dataset}`);
          } else {
            this.logger.info(await response.text());
            throw new Error(`Error when creating ${secure ? 'secure' : 'unsecure'} dataset ${dataset}`);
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

    isSecure: {
      async handler(ctx) {
        const { dataset } = ctx.params;
        if (this.settings.type === 'oxigraph') return false;
        // Check if http://semapps.org/webacl graph exists
        return await ctx.call('triplestore.query', {
          query: `ASK WHERE { GRAPH <http://semapps.org/webacl> { ?s ?p ?o } }`,
          dataset
        });
      }
    },

    waitForCreation: {
      async handler(ctx) {
        const { dataset } = ctx.params;
        let datasetExist;
        do {
          await delay(1000);
          datasetExist = await this.actions.exist({ dataset }, { parentCtx: ctx });
        } while (!datasetExist);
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
        const isSecure = await this.actions.isSecure({ dataset });

        if (isSecure && !this.settings.fusekiBase)
          throw new Error(
            'Please provide the fusekiBase dir setting to the triplestore service, to delete a secure dataset.'
          );

        const response = await fetch(urlJoin(this.settings.url, '$/datasets', dataset), {
          method: 'DELETE',
          headers: this.headers
        });
        if (!response.ok) {
          throw new Error(`Failed to delete dataset ${dataset}: ${response.statusText}`);
        }

        this.existingDatasets.delete(dataset);

        // If this is a secure dataset, we need to delete stuff manually.
        if (isSecure) {
          const dbDir = path.join(this.settings.fusekiBase, 'databases', dataset);
          const dbAclDir = path.join(this.settings.fusekiBase, 'databases', `${dataset}Acl`);
          const dbMirrorDir = path.join(this.settings.fusekiBase, 'databases', `${dataset}Mirror`);
          const confFile = path.join(this.settings.fusekiBase, 'configuration', `${dataset}.ttl`);

          // Delete all, if present.
          await Promise.all([
            fs.promises.rm(dbDir, { recursive: true, force: true }),
            fs.promises.rm(dbAclDir, { recursive: true, force: true }),
            fs.promises.rm(dbMirrorDir, { recursive: true, force: true }),
            fs.promises.rm(confFile, { force: true })
          ]);
        }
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
