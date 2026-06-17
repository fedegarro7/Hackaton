import { createContext, useContext, useState, useCallback } from 'react';

interface DemoContextValue {
  demoActive: boolean;
  startDemo: () => void;
  stopDemo: () => void;
}

const DemoContext = createContext<DemoContextValue>({
  demoActive: false,
  startDemo: () => {},
  stopDemo: () => {},
});

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [demoActive, setDemoActive] = useState(false);
  const startDemo = useCallback(() => setDemoActive(true), []);
  const stopDemo = useCallback(() => setDemoActive(false), []);

  return (
    <DemoContext.Provider value={{ demoActive, startDemo, stopDemo }}>
      {children}
    </DemoContext.Provider>
  );
}

export const useDemo = () => useContext(DemoContext);
