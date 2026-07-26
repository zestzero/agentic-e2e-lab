import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type PropsWithChildren
} from 'react';

interface RouterValue {
  path: string;
  navigate: (to: string) => void;
}

const RouterContext = createContext<RouterValue | null>(null);

export function normalizePathname(pathname: string) {
  if (pathname === '/') {
    return pathname;
  }

  return pathname.replace(/\/+$/, '') || '/';
}

export function RouterProvider({ children }: PropsWithChildren) {
  const [path, setPath] = useState(() => normalizePathname(window.location.pathname));

  useEffect(() => {
    const normalizedPath = normalizePathname(window.location.pathname);

    if (normalizedPath !== window.location.pathname) {
      window.history.replaceState(null, '', `${normalizedPath}${window.location.search}${window.location.hash}`);
    }

    const handlePopState = () => {
      setPath(normalizePathname(window.location.pathname));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const value = useMemo<RouterValue>(
    () => ({
      path,
      navigate(to: string) {
        const destination = new URL(to, window.location.href);

        if (destination.origin !== window.location.origin) {
          window.location.assign(destination.href);
          return;
        }

        const destinationPath = normalizePathname(destination.pathname);
        const nextUrl = `${destinationPath}${destination.search}${destination.hash}`;
        window.history.pushState(null, '', nextUrl);
        setPath(destinationPath);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }),
    [path]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

function useRouter() {
  const router = useContext(RouterContext);

  if (!router) {
    throw new Error('Tempo routing components must be rendered inside RouterProvider.');
  }

  return router;
}

export function useCurrentPath() {
  return useRouter().path;
}

interface AppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
}

export function AppLink({ children, onClick, target, to, ...props }: AppLinkProps) {
  const { navigate } = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (target && target !== '_self')
    ) {
      return;
    }

    const destination = new URL(to, window.location.href);
    if (destination.origin !== window.location.origin) {
      return;
    }

    event.preventDefault();
    navigate(destination.href);
  }

  return (
    <a {...props} href={to} onClick={handleClick} target={target}>
      {children}
    </a>
  );
}
