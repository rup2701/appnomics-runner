import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

/**
 * What the app remembers while it is open. Saved nowhere: the first version has no account or backend. Saving on
 * the phone, accounts and sync are epics, each its own step with its own card.
 */
type State = {
  name: string;
  reminder: boolean;
  favorites: string[];
};

type Store = State & {
  set: (patch: Partial<State>) => void;
  toggleFavorite: (id: string) => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>({ name: "", reminder: true, favorites: [] });
  const value = useMemo<Store>(
    () => ({
      ...s,
      set: (patch) => setS((p) => ({ ...p, ...patch })),
      toggleFavorite: (id) => setS((p) => ({ ...p, favorites: p.favorites.includes(id) ? p.favorites.filter((f) => f !== id) : [...p.favorites, id] })),
    }),
    [s],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside StoreProvider");
  return v;
}
