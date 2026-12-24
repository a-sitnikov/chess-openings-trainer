import { createStore } from 'zustand/vanilla'

export interface AppUpdateState {
  needRefresh: boolean
  updateServiceWorker: () => Promise<void>
  setNeedRefresh: (needRefresh: boolean) => void
  setUpdateServiceWorker: (updateServiceWorker: () => Promise<void>) => void
}

export const appUpdateStore = createStore<AppUpdateState>((set) => ({
  needRefresh: false,
  updateServiceWorker: async () => {},
  setNeedRefresh: (needRefresh) => set({ needRefresh }),
  setUpdateServiceWorker: (updateServiceWorker) => set({ updateServiceWorker }),
}))

export function resetAppUpdateStore(): void {
  appUpdateStore.setState({
    needRefresh: false,
    updateServiceWorker: async () => {},
  })
}
