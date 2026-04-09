import { GoogleGenerativeAI } from '@google/generative-ai';
import { UserProfile } from '@prisma/client';
import {
  MatchScore,
  ChatMessage,
  ListingGenerationInput,
  SafetyAnalysis,
} from '../types';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

// Retry helper with exponential backoff for 503/429 errors
async function withRetry<T>(fn: () => Promise<T>, retries = 3): Promise<T> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      const isRetryable = err?.status === 503 || err?.status === 429;
      if (isRetryable && attempt < retries) {
        const delay = attempt * 2000; // 2s, 4s
        console.warn(`Gemini ${err.status}, retrying in ${delay}ms (attempt ${attempt}/${retries})`);
        await new Promise((r) => setTimeout(r, delay));
      } else {
        throw err;
      }
    }
  }
  throw new Error('Max retries exceeded');
}

// Helper: model configured for JSON output
function getJsonModel(temperature = 0.3) {
  return genAI.getGenerativeModel({
    model: MODEL,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature,
    },
  });
}

// ─────────────────────────────────────────────────────────
// 1. AI COMPATIBILITY MATCHING
// ─────────────────────────────────────────────────────────

export async function calculateCompatibilityScore(
  user1Profile: UserProfile & { name?: string },
  user2Profile: UserProfile & { name?: string }
): Promise<MatchScore> {
  const prompt = `
You are a roommate compatibility expert. Analyze these two user profiles and return a detailed compatibility score.

**User 1 Profile:**
- Age: ${user1Profile.age || 'Not specified'}
- Gender: ${user1Profile.gender}
- Occupation: ${user1Profile.occupation || 'Not specified'}
- Budget: ₹${user1Profile.budgetMin || 0} - ₹${user1Profile.budgetMax || 0}/month
- Preferred City: ${user1Profile.preferredCity || 'Flexible'}
- Sleep Schedule: ${user1Profile.sleepSchedule || 'Not specified'}
- Cleanliness Level: ${user1Profile.cleanlinessLevel || 3}/5
- Noise Tolerance: ${user1Profile.noiseTolerance || 3}/5
- Smoking: ${user1Profile.smokingAllowed ? 'OK with smoking' : 'No smoking'}
- Pets: ${user1Profile.petsAllowed ? 'OK with pets' : 'No pets'}
- Guests: ${user1Profile.guestsAllowed ? 'OK with guests' : 'Limited guests'}
- Work from Home: ${user1Profile.workFromHome ? 'Yes' : 'No'}
- Interests: ${(user1Profile.interests || []).join(', ') || 'Not specified'}
- Languages: ${(user1Profile.languages || []).join(', ') || 'Not specified'}
- Stay Duration: ${user1Profile.stayDuration || 'Flexible'}
- Deal Breakers: ${(user1Profile.dealBreakers || []).join(', ') || 'None specified'}

**User 2 Profile:**
- Age: ${user2Profile.age || 'Not specified'}
- Gender: ${user2Profile.gender}
- Occupation: ${user2Profile.occupation || 'Not specified'}
- Budget: ₹${user2Profile.budgetMin || 0} - ₹${user2Profile.budgetMax || 0}/month
- Preferred City: ${user2Profile.preferredCity || 'Flexible'}
- Sleep Schedule: ${user2Profile.sleepSchedule || 'Not specified'}
- Cleanliness Level: ${user2Profile.cleanlinessLevel || 3}/5
- Noise Tolerance: ${user2Profile.noiseTolerance || 3}/5
- Smoking: ${user2Profile.smokingAllowed ? 'OK with smoking' : 'No smoking'}
- Pets: ${user2Profile.petsAllowed ? 'OK with pets' : 'No pets'}
- Guests: ${user2Profile.guestsAllowed ? 'OK with guests' : 'Limited guests'}
- Work from Home: ${user2Profile.workFromHome ? 'Yes' : 'No'}
- Interests: ${(user2Profile.interests || []).join(', ') || 'Not specified'}
- Languages: ${(user2Profile.languages || []).join(', ') || 'Not specified'}
- Stay Duration: ${user2Profile.stayDuration || 'Flexible'}
- Deal Breakers: ${(user2Profile.dealBreakers || []).join(', ') || 'None specified'}

Return a JSON object with exactly this structure:
{
  "overall": <number 0-100>,
  "budgetCompatibility": <number 0-100>,
  "lifestyleCompatibility": <number 0-100>,
  "scheduleCompatibility": <number 0-100>,
  "preferencesCompatibility": <number 0-100>,
  "locationCompatibility": <number 0-100>,
  "reasoning": "<2-3 sentence explanation of the overall compatibility>",
  "highlights": ["<positive compatibility point 1>", "<positive compatibility point 2>", "<positive compatibility point 3>"],
  "concerns": ["<potential issue 1>", "<potential issue 2>"]
}

Be realistic and nuanced. Consider deal breakers as major negative factors. Return ONLY valid JSON.
`;

  const model = getJsonModel(0.3);
  const result = await withRetry(() => model.generateContent(prompt));
  const json = JSON.parse(result.response.text());
  return json as MatchScore;
}

// ─────────────────────────────────────────────────────────
// 2. AI CHAT ASSISTANT
// ─────────────────────────────────────────────────────────

const CHAT_SYSTEM_PROMPT = `You are RoomieBot, a friendly and helpful AI assistant for RoomieAI — a platform to find roommates for PGs, flats, and co-living spaces in India.

Your role:
- Help users find suitable roommates and listings
- Answer questions about the platform features
- Give tips for successful roommate arrangements
- Provide advice on what to look for in a roommate
- Help users understand compatibility scores
- Answer general questions about renting, PGs, co-living in India

Important guidelines:
- Be conversational, warm, and helpful
- Keep responses concise (2-4 sentences usually)
- Use Indian context (₹ for currency, Indian cities, local customs)
- If asked about a specific listing or user data you don't have, acknowledge this limitation
- Encourage users to complete their profiles for better matches
- Never make up specific listing data
- If the user seems frustrated or has an issue, suggest contacting support

Platform features you know about:
- Browse listings for PG, Flat, and Co-living spaces
- AI compatibility matching (0-100 score)
- Smart listing description generator
- Safety analysis for listings and profiles
- In-app messaging between potential roommates
- Save listings for later
- Profile setup with lifestyle preferences`;

export async function chat(
  messages: ChatMessage[],
  userContext?: string
): Promise<string> {
  const systemInstruction = userContext
    ? `${CHAT_SYSTEM_PROMPT}\n\nUser Context: ${userContext}`
    : CHAT_SYSTEM_PROMPT;

  const model = genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction,
    generationConfig: { temperature: 0.7, maxOutputTokens: 500 },
  });

  // Convert to Gemini history format (all but last message)
  // Gemini requires history to start with 'user' and strictly alternate user/model
  const allButLast = messages.slice(0, -1).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  // Drop leading model messages so history always starts with user
  const firstUserIdx = allButLast.findIndex((m) => m.role === 'user');
  const history = firstUserIdx === -1 ? [] : allButLast.slice(firstUserIdx);

  const chatSession = model.startChat({ history });
  const lastMessage = messages[messages.length - 1];
  const result = await withRetry(() => chatSession.sendMessage(lastMessage?.content || ''));

  return result.response.text() || 'I apologize, I could not generate a response. Please try again.';
}

// ─────────────────────────────────────────────────────────
// 3. SMART LISTING DESCRIPTION GENERATOR
// ─────────────────────────────────────────────────────────

export async function generateListingDescription(
  input: ListingGenerationInput
): Promise<{ title: string; description: string }> {
  const amenitiesList = input.amenities.join(', ');
  const rulesList = input.rules.join(', ');

  const prompt = `
Generate a compelling and professional rental listing for a roommate finder platform in India.

Property Details:
- Type: ${input.propertyType}
- City: ${input.city}
- Area: ${input.area}
- Monthly Rent: ₹${input.rent}
${input.deposit ? `- Security Deposit: ₹${input.deposit}` : ''}
- Available Rooms: ${input.availableRooms}
- Furnished: ${input.furnished ? 'Yes' : 'No/Partially'}
- Amenities: ${amenitiesList || 'Basic amenities'}
- Preferred Gender: ${input.preferredGender}
${rulesList ? `- House Rules: ${rulesList}` : ''}
- Available From: ${input.moveInDate}

Create:
1. A catchy title (max 80 chars) that highlights the best features
2. A detailed description (150-250 words) that:
   - Opens with the most appealing aspects
   - Describes the space and atmosphere
   - Mentions connectivity/location benefits
   - Highlights key amenities
   - Sets expectations about house rules and preferred tenant
   - Ends with a welcoming call-to-action

Return JSON with this structure:
{
  "title": "<catchy title>",
  "description": "<detailed description>"
}

Make it sound authentic, warm, and professional. Use Indian context naturally. Return ONLY valid JSON.
`;

  const model = getJsonModel(0.7);
  const result = await withRetry(() => model.generateContent(prompt));
  const json = JSON.parse(result.response.text());
  return json as { title: string; description: string };
}

// ─────────────────────────────────────────────────────────
// 4. SAFETY & TRUST ANALYSIS
// ─────────────────────────────────────────────────────────

export async function analyzeSafety(data: {
  type: 'listing' | 'user_profile';
  content: Record<string, any>;
}): Promise<SafetyAnalysis> {
  const contentStr = JSON.stringify(data.content, null, 2);

  const prompt = `
You are a safety analyst for a roommate finder platform. Analyze this ${data.type} for safety concerns, red flags, and trustworthiness.

${data.type === 'listing' ? 'Listing Data:' : 'User Profile Data:'}
${contentStr}

Look for:
${data.type === 'listing' ? `
- Unrealistically low rent compared to the area/city
- Vague or missing location details
- Requests for advance payment without proper verification
- Stock/AI-generated photos (if mentioned)
- Inconsistencies in the listing
- Missing contact or verification info
- Too-good-to-be-true claims
- Suspicious amenity claims
` : `
- Very new account with unusual activity
- Incomplete or vague profile information
- Inconsistencies in stated preferences
- Unusual communication patterns (if provided)
- Suspicious phone number formats
`}

Return a JSON object with this structure:
{
  "safetyScore": <number 0-100, where 100 is completely safe>,
  "trustLevel": "<HIGH|MEDIUM|LOW|SUSPICIOUS>",
  "flags": ["<specific concern 1>", "<specific concern 2>"],
  "recommendations": ["<what user should verify 1>", "<safety tip 2>"],
  "reasoning": "<2-3 sentence overall safety assessment>"
}

Be conservative — if something seems off, flag it. Return ONLY valid JSON.
`;

  const model = getJsonModel(0.2);
  const result = await withRetry(() => model.generateContent(prompt));
  const json = JSON.parse(result.response.text());
  return json as SafetyAnalysis;
}

// ─────────────────────────────────────────────────────────
// 5. FIND COMPATIBLE USERS FOR A LISTING
// ─────────────────────────────────────────────────────────

export async function rankUsersForListing(
  listing: Record<string, any>,
  users: Array<UserProfile & { id: string; name: string }>
): Promise<Array<{ userId: string; score: number; reason: string }>> {
  if (users.length === 0) return [];

  const usersData = users.map((u) => ({
    id: u.id,
    name: u.name,
    budget: `₹${u.budgetMin}-₹${u.budgetMax}`,
    gender: u.gender,
    occupation: u.occupation,
    sleepSchedule: u.sleepSchedule,
    cleanlinessLevel: u.cleanlinessLevel,
    smokingAllowed: u.smokingAllowed,
    petsAllowed: u.petsAllowed,
    preferredCity: u.preferredCity,
  }));

  const prompt = `
You are a roommate matching system. Given a listing and a list of users looking for accommodation, rank each user's suitability for this listing.

Listing:
${JSON.stringify(listing, null, 2)}

Users:
${JSON.stringify(usersData, null, 2)}

For each user, provide:
1. A suitability score (0-100) for this listing
2. A brief reason (1 sentence)

Consider: budget match, gender preference, location preference, lifestyle compatibility with implied rules.

Return JSON:
{
  "rankings": [
    { "userId": "<id>", "score": <number>, "reason": "<brief reason>" }
  ]
}
Sort by score descending. Return ONLY valid JSON.
`;

  const model = getJsonModel(0.3);
  const result = await withRetry(() => model.generateContent(prompt));
  const json = JSON.parse(result.response.text() || '{ "rankings": [] }');
  return json.rankings || [];
}
