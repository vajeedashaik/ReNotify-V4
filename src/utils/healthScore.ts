export function getHealthColor(score: number): string {
  if (score >= 75) return '#22c55e'
  if (score >= 50) return '#f59e0b'
  return '#ef4444'
}

export function getHealthLabel(score: number): string {
  if (score >= 75) return 'Good'
  if (score >= 50) return 'Fair'
  return 'Poor'
}

export function getRiskLabel(score: number): string {
  if (score <= 30) return 'Low Risk'
  if (score <= 60) return 'Medium Risk'
  return 'High Risk'
}

export function getRiskColor(score: number): string {
  if (score <= 30) return '#22c55e'
  if (score <= 60) return '#f59e0b'
  return '#ef4444'
}

export function calculateInsurancePremium(category: string, riskScore: number): number {
  const basePremiums: Record<string, number> = {
    REFRIGERATOR: 800,
    WASHING_MACHINE: 600,
    AIR_CONDITIONER: 1200,
    MICROWAVE: 500,
    TELEVISION: 700,
    DISHWASHER: 650,
    OTHER: 500,
  }
  const base = basePremiums[category] ?? 500
  const premium = base * (1 + riskScore / 100)
  return Math.round(premium / 10) * 10
}
