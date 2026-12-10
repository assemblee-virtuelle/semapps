import { useState, useEffect } from 'react';
import { useDataProvider } from 'react-admin';
import { Configuration, SemanticDataProvider } from '../dataProvider/types';

const useDataProviderConfig = (): Configuration | undefined => {
  const dataProvider = useDataProvider<SemanticDataProvider>();
  const [config, setConfig] = useState<Configuration>();

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let unmounted = false;

    dataProvider.getConfig().then(c => {
      if (!unmounted) setConfig(c);
    });
    // Updated when pods are added or when the user logs in or out
    dataProvider.onConfigChange(setConfig).then(u => {
      if (unmounted) u();
      else unsubscribe = u;
    });

    return () => {
      unmounted = true;
      unsubscribe?.();
    };
  }, [dataProvider, setConfig]);

  return config;
};

export default useDataProviderConfig;
