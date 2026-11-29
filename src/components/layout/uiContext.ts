import { createContext, useContext } from 'react';

export interface UIControls {
  openSearch: () => void;
  openPrefs: () => void;
  openShortcuts: () => void;
  toggleSidebar: () => void;
}

export const UIContext = createContext<UIControls>({
  openSearch: () => {},
  openPrefs: () => {},
  openShortcuts: () => {},
  toggleSidebar: () => {},
});

export const useUI = () => useContext(UIContext);
