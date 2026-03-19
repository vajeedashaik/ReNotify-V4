import { create } from 'zustand'
import type { Appliance } from '../types/database.types'

interface ApplianceStore {
  appliances: Appliance[]
  selectedAppliance: Appliance | null
  setAppliances: (appliances: Appliance[]) => void
  setSelectedAppliance: (appliance: Appliance | null) => void
  addAppliance: (appliance: Appliance) => void
  updateAppliance: (id: string, updates: Partial<Appliance>) => void
}

export const useApplianceStore = create<ApplianceStore>((set) => ({
  appliances: [],
  selectedAppliance: null,
  setAppliances: (appliances) => set({ appliances }),
  setSelectedAppliance: (appliance) => set({ selectedAppliance: appliance }),
  addAppliance: (appliance) => set((state) => ({ appliances: [appliance, ...state.appliances] })),
  updateAppliance: (id, updates) => set((state) => ({
    appliances: state.appliances.map(a => a.id === id ? { ...a, ...updates } : a)
  })),
}))
