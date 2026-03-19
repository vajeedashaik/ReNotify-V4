import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const FIRST_NAMES = ['Priya','Arjun','Meena','Karthik','Divya','Ravi','Anita','Suresh','Lakshmi','Vijay','Deepa','Raj','Uma','Sanjay','Kavitha','Murugan','Sunita','Prakash','Geetha','Arun','Bhavani','Ramesh','Nithya','Senthil','Suganya','Bala','Revathi','Dinesh','Malathi','Ganesh']
const LAST_NAMES = ['Kumar','Rajan','Iyer','Krishnan','Murugan','Subramanian','Pillai','Narayanan','Shanmugam','Venkatesh','Patel','Reddy','Nair','Menon','Sharma']
const BRANDS = ['Samsung','LG','Daikin','Bosch','Whirlpool','Voltas','IFB','Haier','Sony','Panasonic']
const MODELS = ['RT28T','FHM1408','FTKF35','BFL554','WM605','IW601','HAR18','QLED55','VT32']
const PINCODES = ['600001','600004','600006','600014','600017','600020','600028','600029','600032','600040','600042','600044']
const APPLIANCE_NAMES = ['Refrigerator','Washing Machine','Split AC','Microwave','Television','Dishwasher']

function randItem<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)] }
function randDate(yearsBack: number): string {
  const d = new Date(Date.now() - Math.random() * yearsBack * 365 * 24 * 60 * 60 * 1000)
  return d.toISOString().slice(0, 10)
}

async function seed() {
  console.log('Creating users...')
  const { data: consumer } = await supabase.auth.admin.createUser({
    email: 'priya@renotify.in', password: 'password123',
    user_metadata: { name: 'Priya Kumar', pincode: '600020', role: 'CONSUMER' },
    email_confirm: true,
  })
  const { data: retailer } = await supabase.auth.admin.createUser({
    email: 'croma@renotify.in', password: 'password123',
    user_metadata: { name: 'Croma Store', pincode: '600040', role: 'RETAILER' },
    email_confirm: true,
  })
  await supabase.from('profiles').update({ role: 'RETAILER' }).eq('id', retailer?.user?.id ?? '')

  console.log('Creating appliances...')
  const userId = consumer?.user?.id
  if (userId) {
    await supabase.from('appliances').insert([
      { user_id: userId, name: 'Samsung Refrigerator', brand: 'Samsung', model: 'RT28T3122S8', category: 'REFRIGERATOR', purchase_date: '2022-03-15', warranty_expiry_date: '2024-03-15', warranty_years: 2, last_service_date: '2023-03-10', service_interval_months: 12, pincode: '600020', iot_connected: true, iot_platform: 'SAMSUNG_SMARTTHINGS', health_score: 62 },
      { user_id: userId, name: 'LG Washing Machine', brand: 'LG', model: 'FHM1408BDL', category: 'WASHING_MACHINE', purchase_date: '2023-07-20', warranty_expiry_date: '2025-07-20', warranty_years: 2, last_service_date: '2024-01-15', service_interval_months: 6, pincode: '600020', iot_connected: true, iot_platform: 'LG_THINQ', health_score: 88 },
      { user_id: userId, name: 'Daikin Split AC', brand: 'Daikin', model: 'FTKF35TV', category: 'AIR_CONDITIONER', purchase_date: '2021-05-01', warranty_expiry_date: '2026-05-01', warranty_years: 5, last_service_date: '2024-12-01', service_interval_months: 6, pincode: '600020', iot_connected: false, health_score: 45 },
      { user_id: userId, name: 'Bosch Microwave', brand: 'Bosch', model: 'BFL554MW0I', category: 'MICROWAVE', purchase_date: '2023-01-10', warranty_expiry_date: '2025-01-10', warranty_years: 2, last_service_date: '2023-07-10', service_interval_months: 12, pincode: '600020', iot_connected: true, iot_platform: 'BOSCH_HOME_CONNECT', health_score: 91 },
    ])
  }

  console.log('Generating 40k retailer customers...')
  const retailerId = retailer?.user?.id
  if (retailerId) {
    const BATCH = 500
    const TOTAL = 40000
    for (let i = 0; i < TOTAL; i += BATCH) {
      const batch = Array.from({ length: Math.min(BATCH, TOTAL - i) }, () => {
        const purchaseDate = randDate(5)
        const warrantyYears = Math.floor(Math.random() * 3) + 1
        const warrantyExpiry = new Date(new Date(purchaseDate).getTime() + warrantyYears * 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
        const daysLeft = (new Date(warrantyExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        const warranty_status = daysLeft > 30 ? 'ACTIVE' : daysLeft > 0 ? 'EXPIRING_SOON' : 'EXPIRED'
        return {
          retailer_id: retailerId,
          customer_name: `${randItem(FIRST_NAMES)} ${randItem(LAST_NAMES)}`,
          phone: `9${Array.from({length: 9}, () => Math.floor(Math.random()*10)).join('')}`,
          pincode: randItem(PINCODES),
          appliance_name: randItem(APPLIANCE_NAMES),
          appliance_model: randItem(MODELS),
          brand: randItem(BRANDS),
          purchase_date: purchaseDate,
          warranty_expiry: warrantyExpiry,
          warranty_status,
        }
      })
      await supabase.from('retailer_customers').insert(batch)
      console.log(`Inserted ${i + batch.length} / ${TOTAL}`)
    }
  }
  console.log('Seed complete!')
}

seed().catch(console.error)
