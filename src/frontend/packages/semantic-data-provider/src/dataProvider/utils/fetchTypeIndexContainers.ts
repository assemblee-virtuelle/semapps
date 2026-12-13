import { capitalCase } from 'change-case';
import { Container, FetchJsonFn, TypeRegistration } from '../types';
import arrayOf from './arrayOf';
import expandTypes from './expandTypes';

/**
 * Return the containers registered in the type indexes of an agent (user, group...)
 * An index which cannot be read (such as the private index of someone else) is ignored
 */
const fetchTypeIndexContainers = async (agent: any, baseUrl: string, httpClient: FetchJsonFn) => {
  const typeRegistrations: { public: TypeRegistration[]; private: TypeRegistration[] } = {
    public: [],
    private: []
  };

  try {
    if (agent['solid:publicTypeIndex']) {
      const { json: publicTypeIndex } = await httpClient(agent['solid:publicTypeIndex']);
      typeRegistrations.public = arrayOf(publicTypeIndex?.['solid:hasTypeRegistration']);
    }
  } catch (e) {
    console.warn(`Unable to read the public type index of ${agent.id}`, e);
  }

  try {
    if (agent['pim:preferencesFile']) {
      const { json: preferencesFile } = await httpClient(agent['pim:preferencesFile']);
      if (preferencesFile?.['solid:privateTypeIndex']) {
        const { json: privateTypeIndex } = await httpClient(preferencesFile['solid:privateTypeIndex']);
        typeRegistrations.private = arrayOf(privateTypeIndex?.['solid:hasTypeRegistration']);
      }
    }
  } catch (e) {
    console.warn(`Unable to read the private type index of ${agent.id}`, e);
  }

  const containers: Container[] = [];
  for (const mode of Object.keys(typeRegistrations) as (keyof typeof typeRegistrations)[]) {
    for (const typeRegistration of typeRegistrations[mode]) {
      const types = arrayOf(typeRegistration['solid:forClass']);
      containers.push({
        label: { en: capitalCase(types[0].split(':')[1], { separateNumbers: true }) },
        path: typeRegistration['solid:instanceContainer'].replace(baseUrl, ''),
        types: await expandTypes(types, agent['@context']),
        private: mode === 'private'
      });
    }
  }

  return containers;
};

export default fetchTypeIndexContainers;
