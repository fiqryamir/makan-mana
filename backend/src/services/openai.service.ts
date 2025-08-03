import { OpenAI } from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const generateSummaryFromReviews = async (reviews: any[]) => {
  if (!reviews || reviews.length === 0) {
    // Return a default summary object instead of just a string
    return { vibe: "No reviews available to summarize.", pros: [], cons: [], must_try: [] };
  }

  const reviewTexts = reviews.map(r => r.text).join('\n---\n');

  console.log("Sending reviews to OpenAI for summarization...");
  const completion: any = await openai.chat.completions.create({
    model: "gpt-4.1-nano-2025-04-14", // Updated model name
    messages: [
      {
        role: "system",
        content: "You are a helpful food critic for an app called 'Makan Mana?'. Your job is to summarize restaurant reviews. Be concise. Respond with a JSON object with the following keys: 'vibe' (a short sentence under 20 words), 'pros' (a maximum of 3 bullet points), 'cons' (a maximum of 3 bullet points), and 'must_try' (a maximum of 3 dishes)."
      },
      {
        role: "user",
        content: `Here are the reviews for a restaurant:\n\n${reviewTexts}`
      }
    ],
    response_format: { type: "json_object" },
    max_tokens: 400
  });

  return JSON.parse(completion.choices[0].message.content || '{}');
};