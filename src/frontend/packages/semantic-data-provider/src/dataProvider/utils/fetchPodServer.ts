import urlJoin from 'url-join';
import { DataServerConfig, FetchJsonFn } from '../types';
import fetchDataRegistryContainers from './fetchDataRegistryContainers';
import fetchTypeIndexContainers from './fetchTypeIndexContainers';
import mergeContainers from './mergeContainers';

export const getPodBaseUrl = (webId: string, agent: any): string => agent['pim:storage'] || urlJoin(webId, 'data');

/**
 * Return the configuration of the data server of another pod than the user's one (group...), with the containers
 * that can be read in its data registry and type indexes.
 * Its SPARQL endpoint is reserved to its owner, so its containers are fetched instead.
 */
const fetchPodServer = async (webId: string, httpClient: FetchJsonFn): Promise<DataServerConfig> => {
  const { json: agent } = await httpClient(webId);
  const server: DataServerConfig = { baseUrl: getPodBaseUrl(webId, agent), onDemand: true, containers: [] };

  try {
    const containers = await fetchDataRegistryContainers(webId, httpClient);
    server.containers = containers.map(({ uri, ...container }) => ({
      ...container,
      path: uri!.replace(server.baseUrl, '')
    }));
  } catch (e) {
    console.warn(`Unable to read the data registry of ${webId}`, e);
  }

  server.containers = mergeContainers(
    server.containers,
    await fetchTypeIndexContainers(agent, server.baseUrl, httpClient)
  );

  return server;
};

export default fetchPodServer;
