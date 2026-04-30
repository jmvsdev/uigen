/**
 * Lead Classification Engine
 *
 * Scoring rules:
 *  - Each SurveyField has a `leadWeight` (0-20 points max per field).
 *  - Fields may also define `leadRules`: a JSON map of { answerValue: multiplier }
 *    which scales the field's base weight by the given multiplier.
 *  - Total score = sum of (weight × multiplier) for every answered field.
 *  - Tier thresholds (configurable via LEAD_THRESHOLDS env or defaults):
 *      high   ≥ 70
 *      medium ≥ 40
 *      low    <  40
 *
 * Default built-in rules applied when `leadRules` is absent on a field:
 *  - Boolean-like text answers: "si"|"yes"|"true"|"1"  → full weight
 *                               "no"|"false"|"0"       → 0
 *  - Numeric answers: scaled proportionally (value / 100 × weight, capped at weight)
 *  - Everything else: weight × 0.5 (partial credit for any answer)
 */

export interface FieldScore {
  fieldId: string
  label: string
  value: string
  weight: number
  multiplier: number
  points: number
}

export interface ClassificationResult {
  score: number
  tier: "high" | "medium" | "low"
  breakdown: FieldScore[]
}

const HIGH_THRESHOLD = Number(process.env.LEAD_HIGH_THRESHOLD ?? 70)
const MED_THRESHOLD = Number(process.env.LEAD_MED_THRESHOLD ?? 40)

function resolveTier(score: number): "high" | "medium" | "low" {
  if (score >= HIGH_THRESHOLD) return "high"
  if (score >= MED_THRESHOLD) return "medium"
  return "low"
}

function defaultMultiplier(value: string): number {
  const v = value.trim().toLowerCase()
  if (["si", "sí", "yes", "true", "1"].includes(v)) return 1
  if (["no", "false", "0"].includes(v)) return 0
  // Numeric check
  const num = Number(v)
  if (!isNaN(num)) return Math.min(num / 100, 1)
  return 0.5
}

export interface AnswerInput {
  fieldId: string
  label: string
  value: string
  leadWeight: number
  leadRules?: string | null
}

export function classifyLead(answers: AnswerInput[]): ClassificationResult {
  const breakdown: FieldScore[] = []
  let total = 0

  for (const answer of answers) {
    if (answer.leadWeight === 0) continue

    let rules: Record<string, number> | null = null
    if (answer.leadRules) {
      try {
        rules = JSON.parse(answer.leadRules)
      } catch {
        rules = null
      }
    }

    let multiplier: number
    const valKey = answer.value.trim().toLowerCase()
    if (rules && Object.prototype.hasOwnProperty.call(rules, valKey)) {
      multiplier = rules[valKey]
    } else {
      multiplier = defaultMultiplier(answer.value)
    }

    const points = Math.round(answer.leadWeight * multiplier)
    total += points

    breakdown.push({
      fieldId: answer.fieldId,
      label: answer.label,
      value: answer.value,
      weight: answer.leadWeight,
      multiplier,
      points,
    })
  }

  return { score: total, tier: resolveTier(total), breakdown }
}
