import React, { useState, useEffect } from 'react';
import { RouterContext, useNavigation } from './RouterContext';

export function Router({ children }: { children: React.ReactNode }) {
  // Extract path starting from hash. If no hash, default to '/'
  const [path, setPath] = useState(() => {
    const hash = window.location.hash;
    return hash ? hash.substring(1) : '/';
  });

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      setPath(hash ? hash.substring(1) : '/');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = (to: string) => {
    window.location.hash = to;
  };

  return (
    <RouterContext.Provider value={{ path, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}


interface RouteProps {
  path: string;
  element: React.ReactElement;
}

export function Route({ path: routePath, element }: RouteProps) {
  const { path } = useNavigation();
  return path === routePath ? element : null;
}

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
  children: React.ReactNode;
}

export function Link({ to, children, ...props }: LinkProps) {
  const { navigate } = useNavigation();
  
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate(to);
  };

  return (
    <a href={`#${to}`} onClick={handleClick} {...props}>
      {children}
    </a>
  );
}
