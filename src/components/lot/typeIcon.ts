import { Briefcase, Building, Building2, House, LandPlot, MapPin, Trees, Warehouse, type LucideIcon } from 'lucide-react'
import type { PropertyType } from '@/data/types'

export const typeIcon: Record<PropertyType, LucideIcon> = {
  apartamento: Building2,
  casa: House,
  sobrado: Building,
  terreno: LandPlot,
  'sala-comercial': Briefcase,
  galpao: Warehouse,
  'area-rural': Trees,
  outro: MapPin,
}
