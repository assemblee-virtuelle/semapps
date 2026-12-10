import { createConnectedLdoDataset } from '@ldo/connected';
import { solidConnectedPlugin } from '@ldo/connected-solid';
import createMethod from './methods/create';
import deleteMethod from './methods/delete';
import deleteManyMethod from './methods/deleteMany';
import getDataServersMethod from './methods/getDataServers';
import getDataModelsMethod from './methods/getDataModels';
import getListMethod from './methods/getList';
import getManyMethod from './methods/getMany';
import getManyReferenceMethod from './methods/getManyReference';
import getOneMethod from './methods/getOne';
import patchMethod from './methods/patch';
import updateMethod from './methods/update';
import { createHttpClient, createAuthFetch } from './fetchUtil';
import { uploadFile } from './utils/handleFiles';
import normalizeConfig from './utils/normalizeConfig';
import fetchPodServer from './utils/fetchPodServer';
import expandTypes from './utils/expandTypes';
import getOntologiesFromContext from './utils/getOntologiesFromContext';
import { Configuration, RuntimeConfiguration, SemanticDataProvider } from './types';

const dataProvider = (originalConfig: Configuration): SemanticDataProvider => {
  // Keep in memory for refresh
  let config: RuntimeConfiguration;
  const configListeners = new Set<(c: RuntimeConfiguration) => void>();
  const pendingPodServers: Record<string, Promise<RuntimeConfiguration>> = {};

  const setConfig = (newConfig: RuntimeConfiguration) => {
    config = newConfig;
    configListeners.forEach(listener => listener(config));
  };

  // Other pods than the user's one (e.g. groups), added when they are needed
  const addPodServer = async (webId: string) => {
    const server = await fetchPodServer(webId, config.httpClient);
    const dataServers = { ...config.dataServers, [webId]: server };
    const authFetch = createAuthFetch(dataServers);
    config.dataset.setContext('solid', { fetch: authFetch });
    setConfig(await normalizeConfig({ ...config, dataServers, httpClient: createHttpClient(dataServers), authFetch }));
    return config;
  };

  const prepareConfig = async () => {
    const fetchJson = createHttpClient(originalConfig.dataServers);
    const authFetchFn = createAuthFetch(originalConfig.dataServers);

    const dataset = createConnectedLdoDataset([solidConnectedPlugin]);
    dataset.setContext('solid', { fetch: authFetchFn });

    config = {
      ...originalConfig,
      httpClient: fetchJson,
      authFetch: authFetchFn,
      dataset
    };

    config.dataServers ??= {};

    // Load plugins.
    for (const plugin of config.plugins) {
      if (plugin.transformConfig) {
        try {
          config = await plugin.transformConfig(config);
        } catch (error) {
          console.error('Error setting up data provider plugin', plugin.name, error);
        }
      }
    }

    // Configure httpClient & authFetch again with possibly updated data servers
    config.httpClient = createHttpClient(config.dataServers);
    config.authFetch = createAuthFetch(config.dataServers);
    dataset.setContext('solid', { fetch: config.authFetch });

    // Create the LDO dataset with the solidConnectedPlugin. It will be used to manage the RDF data.
    config.dataset = dataset;

    // Useful for debugging: Attach httpClient & authFetch to global document.
    // @ts-expect-error TS(2339)
    document.httpClient = config.httpClient;
    // @ts-expect-error TS(2339)
    document.authFetch = authFetchFn;

    if (!config.ontologies && config.jsonContext) {
      config.ontologies = await getOntologiesFromContext(config.jsonContext);
    } else if (!config.jsonContext && config.ontologies) {
      config.jsonContext = config.ontologies;
    } else if (!config.jsonContext && !config.ontologies) {
      throw new Error(`Either the JSON context or the ontologies must be set`);
    }

    if (!config.returnFailedResources) config.returnFailedResources = false;

    config = await normalizeConfig(config);

    console.debug('Config after plugins', config);
    setConfig(config);
  };

  // Immediately call the preload plugins
  const prepareConfigPromise = prepareConfig();

  const waitForPrepareConfig =
    <T extends (...args: any[]) => any>(method: (c: RuntimeConfiguration) => T) =>
    async (...args: Parameters<T>): Promise<Awaited<ReturnType<T>>> => {
      await prepareConfigPromise; // Return immediately if plugins have already been loaded
      return method(config)(...args);
    };

  return {
    getList: waitForPrepareConfig(getListMethod),
    getMany: waitForPrepareConfig(getManyMethod),
    getManyReference: waitForPrepareConfig(getManyReferenceMethod),
    getOne: waitForPrepareConfig(getOneMethod),
    create: waitForPrepareConfig(createMethod),
    update: waitForPrepareConfig(updateMethod),
    updateMany: () => {
      throw new Error('updateMany is not implemented yet');
    },
    delete: waitForPrepareConfig(deleteMethod),
    deleteMany: waitForPrepareConfig(deleteManyMethod),
    // Custom methods
    patch: waitForPrepareConfig(patchMethod),
    getDataModels: waitForPrepareConfig(getDataModelsMethod),
    getDataServers: waitForPrepareConfig(getDataServersMethod),
    getLocalDataServers: getDataServersMethod(originalConfig),
    fetch: waitForPrepareConfig(c => createHttpClient(c.dataServers)),
    authFetch: waitForPrepareConfig(c => createAuthFetch(c.dataServers)),
    getDataset: waitForPrepareConfig(c => () => c.dataset),
    uploadFile: waitForPrepareConfig(c => (rawFile: any) => uploadFile(rawFile, c)),
    expandTypes: waitForPrepareConfig(c => (types: any) => expandTypes(types, c.jsonContext)),
    getConfig: waitForPrepareConfig(c => () => c),
    refreshConfig: async () => {
      await prepareConfig();
      return config;
    },
    addPodServer: async (webId: string) => {
      await prepareConfigPromise;
      if (config.dataServers[webId]) return config;
      pendingPodServers[webId] ??= addPodServer(webId).finally(() => delete pendingPodServers[webId]);
      return pendingPodServers[webId];
    },
    // Async because react-admin's useDataProvider expects a promise from every method
    onConfigChange: async (listener: (c: RuntimeConfiguration) => void) => {
      configListeners.add(listener);
      return () => {
        configListeners.delete(listener);
      };
    }
  };
};

export default dataProvider;
