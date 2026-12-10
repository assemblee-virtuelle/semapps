import { Container } from '../types';

// The information of the existing containers prevails on the new ones with the same path
const mergeContainers = (containers: Container[], newContainers: Container[]) => {
  const merged = [...containers];
  for (const container of newContainers) {
    const index = merged.findIndex(c => c.path === container.path);
    if (index !== -1) {
      merged[index] = { ...container, ...merged[index] };
    } else {
      merged.push(container);
    }
  }
  return merged;
};

export default mergeContainers;
