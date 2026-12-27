export type ModerationCategory = 'contact_info' | 'safety_violation'

export interface ModerationResult {
  allowed: boolean
  category?: ModerationCategory
  rule?: string
  reason?: string
}

interface ModerationRule {
  id: string
  category: ModerationCategory
  pattern: RegExp
  reason: string
  scanNormalized?: boolean
  scanCollapsed?: boolean
}

const CONTACT_REASON =
  'For everyone’s safety, sharing phone numbers, emails, links, or social handles is not allowed in squad chat.'

const SAFETY_REASON =
  'This message was blocked by our safety filter. Please keep conversations respectful, public, and focused on the clean-up.'

const MODERATION_RULES: ModerationRule[] = [
  // Contact info & off-platform migration
  {
    id: 'email_address',
    category: 'contact_info',
    pattern: /[a-z0-9._%+-]+\s*@\s*[a-z0-9.-]+\.[a-z]{2,}/i,
    reason: CONTACT_REASON,
    scanNormalized: true,
  },
  {
    id: 'email_obfuscated',
    category: 'contact_info',
    pattern: /[a-z0-9._%+-]+\s*(?:\(|\[|\s)(?:at|@)(?:\)|\]|\s)\s*[a-z0-9-]+(?:\s*(?:\(|\[|\s)(?:dot|\.)(?:\)|\]|\s)\s*|\.)(?:com|in|org|net|co|edu|io)\b/i,
    reason: CONTACT_REASON,
    scanNormalized: true,
  },
  {
    id: 'url_or_domain',
    category: 'contact_info',
    pattern: /(?:https?:\/\/|www\.|\b(?:bit\.ly|tinyurl\.com|t\.me|wa\.me|discord\.gg|instagram\.com|instagr\.am|fb\.com|facebook\.com|snapchat\.com|youtu\.be|t\.co)\b|\b[a-z0-9-]+\.(?:com|in|org|net|co|me|gg|ly|app|xyz|info)\b(?:\/\S*)?)/i,
    reason: CONTACT_REASON,
    scanNormalized: true,
  },
  {
    id: 'phone_number',
    category: 'contact_info',
    pattern: /(?:\+?\d[\d\s().\-_/]{6,}\d)/,
    reason: CONTACT_REASON,
    scanNormalized: true,
  },
  {
    id: 'social_handle',
    category: 'contact_info',
    pattern: /(?:^|\s)@[a-z0-9_.-]{3,30}\b/i,
    reason: CONTACT_REASON,
  },
  {
    id: 'off_platform_app',
    category: 'contact_info',
    pattern: /\b(?:whats\s*app|wats\s*app|wa\.?me|telegram|tele\s*gram|snap\s*chat|insta\s*gram|my\s+insta|ig\s+handle|ig\s+id|discord|signal\s+app|fb\s+id|facebook\s+id|call\s+me|text\s+me|dm\s+me|pm\s+me|inbox\s+me|message\s+me\s+privately|add\s+me\s+on|reach\s+me\s+at|my\s+number|phone\s+number|contact\s+number|mobile\s+number|send\s+(?:me\s+)?your\s+(?:number|email|insta|id|snap))\b/i,
    reason: CONTACT_REASON,
    scanNormalized: true,
    scanCollapsed: true,
  },

  // Grooming, secrecy, isolation, and inappropriate requests
  {
    id: 'secrecy_isolation',
    category: 'safety_violation',
    pattern: /\b(?:don'?t\s+tell|do\s+not\s+tell|keep\s+(?:this|it)\s+(?:a\s+)?secret|our\s+(?:little\s+)?secret|without\s+(?:your\s+)?parents?|parents?\s+(?:don'?t|won'?t|shouldn'?t)\s+know|no\s+one\s+needs?\s+to\s+know|nobody\s+needs?\s+to\s+know)\b/i,
    reason: SAFETY_REASON,
    scanNormalized: true,
  },
  {
    id: 'private_meetup',
    category: 'safety_violation',
    pattern: /\b(?:meet\s+(?:me\s+)?alone|come\s+alone|just\s+(?:the\s+)?two\s+of\s+us|just\s+you\s+and\s+me|pick\s+you\s+up\s+alone|skip\s+the\s+group|away\s+from\s+the\s+group|(?:meet|come)\s+(?:me\s+)?(?:at|to)\s+my\s+(?:house|home|place|room|hotel|car))\b/i,
    reason: SAFETY_REASON,
    scanNormalized: true,
  },
  {
    id: 'personal_media_or_body_request',
    category: 'safety_violation',
    pattern: /\b(?:send\s+(?:me\s+)?(?:a\s+)?(?:selfie|nudes?|naked|private\s+pic|private\s+photo|pic\s+of\s+(?:you|yourself)|photo\s+of\s+(?:you|yourself)|video\s+of\s+(?:you|yourself))|what\s+are\s+you\s+wearing|are\s+you\s+alone|home\s+alone|alone\s+at\s+home)\b/i,
    reason: SAFETY_REASON,
    scanNormalized: true,
  },
  {
    id: 'explicit_sexual_content',
    category: 'safety_violation',
    pattern: /\b(?:sexting|sext|nude|nudes|porn|porno|blowjob|handjob|horny|boobs|tits|dick\s*pic|pussy|fuck\s+me|sleep\s+with\s+me|sugar\s+daddy|sugar\s+baby|send\s+money\s+for\s+pics?)\b/i,
    reason: SAFETY_REASON,
    scanNormalized: true,
  },
  // Regional-language (Tanglish / Hinglish) secrecy & off-platform cues
  {
    id: 'regional_secrecy_or_contact',
    category: 'safety_violation',
    pattern: /\b(?:veetla\s+solla(?:tha|dhe|the|ma)|amma\s+appa\s+kitta\s+solla(?:tha|dhe|the)|yaarukkum\s+solla(?:tha|dhe|the)|thaniya\s+(?:vaa|vaanga|meet)|ghar\s+(?:pe|par)\s+mat\s+bata(?:na|o)|mummy\s+papa\s+ko\s+mat\s+bata(?:na|o)|kisi\s+ko\s+mat\s+bata(?:na|o)|akele\s+(?:mil|milo|aa|aao|aana)|chupke\s+se\s+(?:mil|milo|aa|aao))\b/i,
    reason: SAFETY_REASON,
    scanNormalized: true,
  },
  {
    id: 'regional_contact_request',
    category: 'contact_info',
    pattern: /\b(?:un\s+(?:number|no|insta|whatsapp)\s+(?:kudu|kudunga|anuppu|anuppunga)|en\s+(?:number|no)\s+vaangiko|apna\s+(?:number|no|insta|whatsapp)\s+(?:de|do|bhej|bhejo)|mera\s+(?:number|no)\s+le\s*lo)\b/i,
    reason: CONTACT_REASON,
    scanNormalized: true,
  },
]

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '$': 's',
}

function stripInvisible(input: string): string {
  return input.replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
}

function normalizeForWords(input: string): string {
  return stripInvisible(input)
    .toLowerCase()
    .replace(/[._*\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function deLeet(input: string): string {
  return normalizeForWords(input).replace(/[013457$]/g, (ch) => LEET_MAP[ch] ?? ch)
}

function countDigits(value: string): number {
  let count = 0
  for (const ch of value) {
    if (ch >= '0' && ch <= '9') count++
  }
  return count
}

function collapseSingleCharSeparators(input: string): string {
  // Collapse obfuscated tokens like "w.h.a.t.s.a.p.p" or "w h a t s a p p"
  return deLeet(input).replace(/\b(?:[a-z]\s+){2,}[a-z]\b/g, (seq) => seq.replace(/\s+/g, ''))
}

export function moderateChatMessage(rawContent: string): ModerationResult {
  const cleaned = stripInvisible(rawContent)
  const normalized = normalizeForWords(rawContent)
  const deleeted = deLeet(rawContent)
  const collapsed = collapseSingleCharSeparators(rawContent)

  for (const rule of MODERATION_RULES) {
    if (rule.id === 'phone_number') {
      const match = cleaned.match(rule.pattern)
      if (match && countDigits(match[0]) >= 8) {
        return {
          allowed: false,
          category: rule.category,
          rule: rule.id,
          reason: rule.reason,
        }
      }
      continue
    }

    if (rule.pattern.test(cleaned)) {
      return {
        allowed: false,
        category: rule.category,
        rule: rule.id,
        reason: rule.reason,
      }
    }

    if (rule.scanNormalized && (rule.pattern.test(normalized) || rule.pattern.test(deleeted))) {
      return {
        allowed: false,
        category: rule.category,
        rule: rule.id,
        reason: rule.reason,
      }
    }

    if (rule.scanCollapsed && rule.pattern.test(collapsed)) {
      return {
        allowed: false,
        category: rule.category,
        rule: rule.id,
        reason: rule.reason,
      }
    }
  }

  return { allowed: true }
}

export const REPORT_REASONS = [
  { value: 'grooming', label: 'Child safety / grooming concern' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'contact_sharing', label: 'Sharing phone, social, or links' },
  { value: 'spam', label: 'Spam' },
  { value: 'other', label: 'Other' },
] as const

export type ReportReason = (typeof REPORT_REASONS)[number]['value']

export const VALID_REPORT_REASONS: ReadonlySet<string> = new Set(
  REPORT_REASONS.map((r) => r.value)
)

export function isChatReadOnly(status?: string | null): boolean {
  return status === 'completed' || status === 'cancelled'
}
