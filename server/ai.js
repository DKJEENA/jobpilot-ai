import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI = null;
let model = null;

export function initAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your-gemini-api-key') {
    console.warn('⚠️  GEMINI_API_KEY not set. AI features will be disabled.');
    return false;
  }
  genAI = new GoogleGenerativeAI(apiKey);
  model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  console.log('✅ Gemini AI initialized');
  return true;
}

export async function tailorResume(resumeData, jobDescription) {
  if (!model) {
    throw new Error('AI not initialized. Set GEMINI_API_KEY in .env');
  }

  const prompt = `You are an expert resume writer. Given the following resume data and job description, modify the resume bullet points and summary to better match the job requirements. Keep the same structure but improve the content to be more relevant.

IMPORTANT RULES:
- Keep all dates, company names, school names, and titles EXACTLY the same
- Only modify descriptions, bullet points, and the summary/objective
- Make bullet points more quantitative and impactful
- Use action verbs that align with the job description
- Keep it concise and professional
- Return the modified resume data as a valid JSON object with the EXACT same structure as the input

RESUME DATA:
${JSON.stringify(resumeData, null, 2)}

JOB DESCRIPTION:
${jobDescription}

Return ONLY a valid JSON object (no markdown, no code blocks, no explanation). The JSON must have the exact same structure as the input resume data.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  
  // Clean up potential markdown code blocks
  let jsonStr = text;
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }
  
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error('AI response parse error:', e.message);
    console.error('Raw response:', text.substring(0, 500));
    throw new Error('Failed to parse AI response. Please try again.');
  }
}

export async function generateColdEmail(context) {
  if (!model) {
    throw new Error('AI not initialized. Set GEMINI_API_KEY in .env');
  }

  const prompt = `You are an expert at writing cold emails for job seekers. Write a personalized cold email based on the following context.

CONTEXT:
- Sender Name: ${context.senderName}
- Recipient Name: ${context.recipientName || 'Hiring Manager'}
- Recipient Company: ${context.company || 'the company'}
- Position of Interest: ${context.position || 'open positions'}
- Key Skills: ${context.skills || 'various technical skills'}
- Custom Notes: ${context.notes || 'None'}
- Tone: ${context.tone || 'professional but friendly'}

RULES:
- Keep it under 150 words
- Be genuine and not salesy
- Include a clear call to action
- Make it personal and specific
- Don't use generic fluff

Return a JSON object with these exact fields:
{
  "subject": "email subject line",
  "body": "email body in HTML format with <p> tags"
}

Return ONLY valid JSON, no markdown.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  
  let jsonStr = text;
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }
  
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    throw new Error('Failed to parse AI email response. Please try again.');
  }
}

export async function analyzeJobPosting(jobText) {
  if (!model) {
    throw new Error('AI not initialized. Set GEMINI_API_KEY in .env');
  }

  const prompt = `Analyze this job posting and extract key information. Return a JSON object with:
{
  "title": "job title",
  "company": "company name",
  "location": "location",
  "type": "full-time/part-time/contract",
  "salary": "salary if mentioned",
  "requirements": ["list of key requirements"],
  "skills": ["list of required skills"],
  "summary": "brief 2-sentence summary of the role",
  "applicationUrl": "direct application URL if found"
}

JOB POSTING:
${jobText}

Return ONLY valid JSON, no markdown.`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  
  let jsonStr = text;
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }
  
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    throw new Error('Failed to parse job analysis. Please try again.');
  }
}
