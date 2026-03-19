export type UserRole = 'CONSUMER' | 'RETAILER' | 'ADMIN'
export type ApplianceCategory = 'REFRIGERATOR' | 'WASHING_MACHINE' | 'AIR_CONDITIONER' | 'MICROWAVE' | 'TELEVISION' | 'DISHWASHER' | 'OTHER'
export type IotPlatform = 'TUYA' | 'SAMSUNG_SMARTTHINGS' | 'LG_THINQ' | 'BOSCH_HOME_CONNECT'
export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
export type BillSource = 'MANUAL_SCAN' | 'GMAIL_IMPORT'
export type ReminderType = 'SERVICE_DUE' | 'WARRANTY_EXPIRY' | 'WARRANTY_EXPIRED' | 'IOT_FAULT_DETECTED'

export interface Profile {
  id: string
  email: string
  name: string
  phone?: string
  pincode: string
  address?: string
  role: UserRole
  created_at: string
}

export interface Appliance {
  id: string
  user_id: string
  name: string
  brand: string
  model: string
  category: ApplianceCategory
  serial_number?: string
  purchase_date: string
  warranty_expiry_date: string
  warranty_years: number
  last_service_date?: string
  service_interval_months: number
  pincode: string
  bill_image_url?: string
  ocr_data?: Record<string, unknown>
  iot_connected: boolean
  iot_device_id?: string
  iot_platform?: IotPlatform
  health_score: number
  created_at: string
}

export interface Bill {
  id: string
  appliance_id: string
  user_id: string
  image_url: string
  raw_ocr_text?: string
  extracted_data: Record<string, unknown>
  confidence: number
  source: BillSource
  created_at: string
}

export interface ServiceCentre {
  id: string
  name: string
  brand?: string
  brands: string[]
  address: string
  pincode: string
  city: string
  latitude: number
  longitude: number
  phone: string
  email?: string
  rating: number
  review_count: number
  is_authorized: boolean
  is_active: boolean
  retailer_id?: string
  created_at: string
}

export interface ServiceCentreWithDistance extends ServiceCentre {
  distanceKm: number
}

export interface Appointment {
  id: string
  user_id: string
  appliance_id: string
  service_centre_id: string
  scheduled_at: string
  slot_time: string
  status: AppointmentStatus
  notes?: string
  created_at: string
}

export interface IotReading {
  id: string
  appliance_id: string
  user_id: string
  timestamp: string
  temperature?: number
  vibration?: number
  power_draw?: number
  rpm?: number
  error_codes: string[]
  raw_payload?: Record<string, unknown>
  health_score: number
  risk_score: number
}

export interface Reminder {
  id: string
  appliance_id: string
  user_id: string
  type: ReminderType
  scheduled_at: string
  sent: boolean
  channel: string
  created_at: string
}

export interface RetailerCustomer {
  id: string
  retailer_id: string
  customer_name: string
  phone: string
  pincode: string
  appliance_name: string
  appliance_model: string
  brand: string
  purchase_date: string
  warranty_expiry: string
  warranty_status: string
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  title: string
  body: string
  type: string
  read: boolean
  created_at: string
}

export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> }
      appliances: { Row: Appliance; Insert: Partial<Appliance>; Update: Partial<Appliance> }
      bills: { Row: Bill; Insert: Partial<Bill>; Update: Partial<Bill> }
      service_centres: { Row: ServiceCentre; Insert: Partial<ServiceCentre>; Update: Partial<ServiceCentre> }
      appointments: { Row: Appointment; Insert: Partial<Appointment>; Update: Partial<Appointment> }
      iot_readings: { Row: IotReading; Insert: Partial<IotReading>; Update: Partial<IotReading> }
      reminders: { Row: Reminder; Insert: Partial<Reminder>; Update: Partial<Reminder> }
      retailer_customers: { Row: RetailerCustomer; Insert: Partial<RetailerCustomer>; Update: Partial<RetailerCustomer> }
      notifications: { Row: Notification; Insert: Partial<Notification>; Update: Partial<Notification> }
    }
  }
}
