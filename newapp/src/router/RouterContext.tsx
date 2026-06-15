import { createContext, useContext } from 'react';

export interface RouterContextType {
  path: string;
  navigate: (to: string) => void;
}

export const RouterContext = createContext<RouterContextType | undefined>(undefined);

export function useNavigation() {
  const context = useContext(RouterContext);
  if (!context) {
    throw new Error('useNavigation must be used within a Router');
  }
  return context;
}
