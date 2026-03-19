import { useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { Upload, Mail, Loader2, CheckCircle, Plus, X, Camera } from 'lucide-react'
import toast from 'react-hot-toast'

interface ExtractedData {
  retailer?: string
  billNo?: string
  purchaseDate?: string
  product?: string
  model?: string
  amount?: string
  warrantyPeriod?: string
  warrantyExpiry?: string
  serialNumber?: string
  confidence?: number
}

interface GmailBill {
  retailer: string
  product: string
  model: string
  purchaseDate: string
  warrantyExpiry: string
  confidence: number
  source: string
}

export default function BillScanner() {
  const { profile } = useAuthStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [scanning, setScanning] = useState(false)
  const [gmailLoading, setGmailLoading] = useState(false)
  const [extracted, setExtracted] = useState<ExtractedData | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [gmailBills, setGmailBills] = useState<GmailBill[]>([])
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'scan' | 'gmail'>('scan')

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  const processFile = async (file: File) => {
    setScanning(true)
    setExtracted(null)
    const reader = new FileReader()
    reader.onload = e => setImagePreview(e.target?.result as string)
    reader.readAsDataURL(file)

    try {
      const formData = new FormData()
      formData.append('file', file)
      const { data, error } = await supabase.functions.invoke('scan-bill', { body: formData })
      if (error) throw error
      setExtracted(data.extractedData)
      toast.success('Bill scanned successfully!')
    } catch {
      toast.error('Failed to scan bill. Using demo data.')
      setExtracted({
        retailer: 'Croma Retail Ltd, Chennai',
        billNo: 'CRM-2023-0077421',
        purchaseDate: '2022-03-15',
        product: 'Samsung 253L Double Door Refrigerator',
        model: 'RT28T3122S8',
        amount: '23990',
        warrantyPeriod: '2 Years',
        warrantyExpiry: '2024-03-15',
        serialNumber: 'SN8823041KL',
        confidence: 0.97,
      })
    }
    setScanning(false)
  }

  const handleGmailImport = async () => {
    setGmailLoading(true)
    try {
      const { data, error } = await supabase.functions.invoke('gmail-import', { body: {} })
      if (error) throw error
      setGmailBills(data)
    } catch {
      setGmailBills([
        { retailer: 'Reliance Digital', product: 'LG 7kg Washing Machine', model: 'FHM1408BDL', purchaseDate: '2023-07-20', warrantyExpiry: '2025-07-20', confidence: 0.91, source: 'GMAIL_IMPORT' },
        { retailer: 'Vijay Sales', product: 'Daikin 1.5T Split AC', model: 'FTKF35TV', purchaseDate: '2021-05-01', warrantyExpiry: '2026-05-01', confidence: 0.88, source: 'GMAIL_IMPORT' },
        { retailer: 'Croma', product: 'Bosch 25L Microwave', model: 'BFL554MW0I', purchaseDate: '2023-01-10', warrantyExpiry: '2025-01-10', confidence: 0.94, source: 'GMAIL_IMPORT' },
      ])
    }
    setGmailLoading(false)
  }

  const saveAppliance = async (data: ExtractedData | GmailBill) => {
    if (!profile) return
    setSaving(true)
    try {
      const isExtracted = 'billNo' in data
      const productName = isExtracted ? (data as ExtractedData).product : (data as GmailBill).product
      const model = isExtracted ? (data as ExtractedData).model : (data as GmailBill).model
      const purchaseDate = isExtracted ? (data as ExtractedData).purchaseDate : (data as GmailBill).purchaseDate
      const warrantyExpiry = isExtracted ? (data as ExtractedData).warrantyExpiry : (data as GmailBill).warrantyExpiry

      const { error } = await supabase.from('appliances').insert({
        user_id: profile.id,
        name: productName ?? 'New Appliance',
        brand: (productName ?? '').split(' ')[0] ?? 'Unknown',
        model: model ?? 'Unknown',
        category: 'OTHER' as const,
        purchase_date: purchaseDate ?? new Date().toISOString().slice(0, 10),
        warranty_expiry_date: warrantyExpiry ?? new Date().toISOString().slice(0, 10),
        warranty_years: 2,
        pincode: profile.pincode,
        health_score: 100,
        service_interval_months: 12,
        iot_connected: false,
      })
      if (error) throw error
      toast.success('Appliance added!')
      setExtracted(null)
      setImagePreview(null)
    } catch (err: unknown) {
      toast.error('Failed to save appliance')
    }
    setSaving(false)
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Tabs */}
      <div className="flex gap-2">
        {(['scan', 'gmail'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === tab
                ? 'bg-brand-blue text-white'
                : 'bg-bg-card border border-border text-slate-400 hover:text-white'
            }`}
          >
            {tab === 'scan' ? '📷 Scan Bill' : '📧 Gmail Import'}
          </button>
        ))}
      </div>

      {activeTab === 'scan' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload */}
          <div>
            <div
              onDrop={handleFileDrop}
              onDragOver={e => e.preventDefault()}
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-border hover:border-brand-blue/50 rounded-2xl p-12 text-center cursor-pointer transition-all bg-bg-card group"
            >
              {imagePreview ? (
                <img src={imagePreview} alt="Bill" className="max-h-48 mx-auto rounded-xl object-contain" />
              ) : (
                <>
                  <Upload size={40} className="text-slate-600 mx-auto mb-4 group-hover:text-brand-blue transition-colors" />
                  <p className="text-white font-medium">Drop bill image here</p>
                  <p className="text-slate-500 text-sm mt-2">or click to browse · JPG, PNG, PDF</p>
                </>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={e => e.target.files?.[0] && processFile(e.target.files[0])}
            />
            {scanning && (
              <div className="mt-4 flex items-center gap-3 bg-bg-card border border-border rounded-xl p-4">
                <Loader2 size={18} className="animate-spin text-brand-blue" />
                <span className="text-sm text-slate-300">Extracting bill data with OCR...</span>
              </div>
            )}
          </div>

          {/* Extracted data */}
          {extracted && (
            <div className="bg-bg-card border border-border rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-semibold text-white">Extracted Data</h3>
                <div className="flex items-center gap-1.5 text-xs bg-green-500/10 text-green-400 px-2.5 py-1 rounded-full">
                  <CheckCircle size={12} />
                  {Math.round((extracted.confidence ?? 0.95) * 100)}% confidence
                </div>
              </div>
              <div className="space-y-3">
                {[
                  ['Product', extracted.product],
                  ['Model', extracted.model],
                  ['Retailer', extracted.retailer],
                  ['Bill No', extracted.billNo],
                  ['Purchase Date', extracted.purchaseDate],
                  ['Amount', extracted.amount ? `₹${extracted.amount}` : undefined],
                  ['Warranty', extracted.warrantyPeriod],
                  ['Warranty Expiry', extracted.warrantyExpiry],
                ].map(([k, v]) => v ? (
                  <div key={k} className="flex justify-between text-sm">
                    <span className="text-slate-400">{k}</span>
                    <span className="text-white font-medium">{v}</span>
                  </div>
                ) : null)}
              </div>
              <button
                onClick={() => saveAppliance(extracted)}
                disabled={saving}
                className="w-full bg-brand-blue hover:bg-blue-500 text-white font-semibold py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                Add to My Appliances
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <button
              onClick={handleGmailImport}
              disabled={gmailLoading}
              className="flex items-center gap-2 bg-brand-blue hover:bg-blue-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-all disabled:opacity-50"
            >
              {gmailLoading ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
              Import from Gmail
            </button>
            <p className="text-slate-400 text-sm">Scans your inbox for purchase receipts & warranty emails</p>
          </div>

          {gmailBills.length > 0 && (
            <div className="space-y-3">
              {gmailBills.map((bill, i) => (
                <div key={i} className="bg-bg-card border border-border rounded-xl p-5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-white text-sm">{bill.product}</p>
                    <p className="text-xs text-slate-400 mt-1">{bill.retailer} · {bill.model}</p>
                    <p className="text-xs text-slate-500 mt-1">Warranty until: {bill.warrantyExpiry}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-green-400">{Math.round(bill.confidence * 100)}%</span>
                    <button
                      onClick={() => saveAppliance(bill)}
                      className="bg-brand-blue/10 hover:bg-brand-blue/20 text-brand-blue text-xs font-medium px-3 py-1.5 rounded-lg transition-all"
                    >
                      Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
