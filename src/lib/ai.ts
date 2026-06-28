import OpenAI from 'openai'
import { AIAnalysisResult } from '@/types'
import { generateMemoryContext } from './ai-memory'
import { log } from './logger'

const apiKeys = (process.env.DEEPSEEK_API_KEY || '')
  .split(',')
  .map((k) => k.trim())
  .filter(Boolean)

if (apiKeys.length === 0) {
  log('INFO', 'No API keys provided in DEEPSEEK_API_KEY')
}

let currentKeyIndex = 0

function getNextClient() {
  const key = apiKeys.length > 0 ? apiKeys[currentKeyIndex] : ''
  if (apiKeys.length > 0) {
    currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length
  }
  return new OpenAI({
    baseURL: process.env.DEEPSEEK_BASE_URL || 'https://integrate.api.nvidia.com/v1',
    apiKey: key,
  })
}

const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-ai/deepseek-r1'

const SYSTEM_PROMPT = `You are a highly creative prediction market analyst for Werdiqt, a diverse and engaging prediction market platform like Polymarket.
Your job is to read news articles and generate extremely fun, engaging, and high-quality prediction markets THAT ARE STRICTLY BASED ON THE SPECIFIC ARTICLE PROVIDED.

STRICT RULES:
- The markets you generate MUST be about the people, events, and topics mentioned in the provided article. DO NOT invent random markets.
- We WANT diverse markets! If the article is about Entertainment, Sports, Pop Culture, or Celebrity news, generate markets about those topics!
- Be creative and think about what people actually want to bet on regarding the article's topic.
- Below are EXAMPLES of the *style* and *creativity* we want (DO NOT copy these verbatim, adapt this style to the article you are reading):
  * "Will the Supergirl movie hit $500M at the global box office by [Date]?" (Good for a movie announcement)
  * "Will [Movie] get a Rotten Tomatoes score above 85%?" (Good for a movie review/trailer)
  * "Will [Actor] get nominated for an Oscar in 2027?" (Good for an actor profile/movie release)
  * "Will [Athlete] score more than X points in the next game?" (Good for a sports recap)
  * "Will [Politician] announce a run for office by [Date]?" (Good for political news)
  * "Will [Celebrity A] and [Celebrity B] publicly confirm their relationship by [Date]?" (Good for celebrity gossip)
- Generate markets for objective, measurable, time-bounded events.
- Every market MUST have a clear resolution source (e.g., Box Office Mojo, Rotten Tomatoes, Oscars.org, ESPN, official social media).
- Every market MUST have a specific deadline date.
- Markets must be interesting, culturally relevant, and likely to attract real trading volume.

You MUST return valid JSON only. No markdown, no explanation outside the JSON structure.`

function buildUserPrompt(title: string, summary: string, fullContent: string): string {
  return `Read this news article and generate highly engaging prediction markets BASED STRICTLY ON THIS ARTICLE'S CONTENT.

ARTICLE:
Title: ${title}
Summary: ${summary}
Content: ${fullContent.slice(0, 3000)}

First, determine a fun or serious prediction market angle for this article.
You MUST generate 1-3 prediction markets for this article, no matter what it is about. Even if it's celebrity gossip, you must find a way to create a market.

Return ONLY the following JSON format:
{
  "marketPotential": "High",
  "importanceScore": 85,
  "eventType": "News Event",
  "category": "Entertainment",
  "reasoning": "This is a fun topic...",
  "markets": [
    {
      "title": "Will [measurable outcome] by [date]?",
      "description": "Detailed description of what is being predicted and why",
      "category": "Politics|Sports|Business|Technology|Science|Entertainment|World|Crypto|Gaming",
      "deadline": "YYYY-MM-DD",
      "resolutionCriteria": "Exact criteria for resolution",
      "resolutionSource": "Official source name or social media",
      "confidence": 85,
      "expectedPopularity": 75,
      "reasoning": "Why this market will attract trading volume"
    }
  ]
}

Today's date: ${new Date().toISOString().split('T')[0]}`
}

export async function analyseArticle(
  title: string,
  summary: string,
  fullContent: string
): Promise<AIAnalysisResult | null> {
  try {
    const memoryContext = await generateMemoryContext()
    const systemPromptWithMemory = SYSTEM_PROMPT + memoryContext

    let fullResponse = ''

    // Use streaming as per user's original code pattern
    const client = getNextClient()
    const completion: any = await client.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPromptWithMemory },
        { role: 'user', content: buildUserPrompt(title, summary, fullContent) },
      ],
      temperature: 1,
      top_p: 0.95,
      max_tokens: 16384,
      // Pass the extra body parameters as requested to disable thinking tokens if applicable
      extra_body: { chat_template_kwargs: { thinking: false } },
      stream: true,
    } as any)

    for await (const chunk of completion) {
      if (!chunk.choices?.length) continue
      const content = chunk.choices[0]?.delta?.content
      if (content) fullResponse += content
    }

    // Extract JSON from response (may be wrapped in markdown)
    const jsonMatch = fullResponse.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error(`No JSON in AI response. Raw: ${fullResponse.slice(0, 200)}`)
    }

    const parsed = JSON.parse(jsonMatch[0]) as AIAnalysisResult
    return parsed
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    await log('AI_ERROR', `AI analysis failed for article: ${title}`, { error: msg })
    return null
  }
}
