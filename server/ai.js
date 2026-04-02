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

  // Extract key info for smarter prompting
  const experienceCount = resumeData.experience?.length || 0;
  const skillsList = Object.values(resumeData.skills || {}).flat().join(', ');

  const prompt = `You are a world-class resume strategist and ATS optimization expert with 15+ years of experience helping candidates land interviews at top companies. Your job is to tailor this resume to PERFECTLY match the target job description.

══════════════════════════════════════════
PHASE 1: ANALYZE THE JOB DESCRIPTION
══════════════════════════════════════════
Before modifying anything, silently analyze the JD and identify:
- The TOP 5 hard skills/technologies required
- The TOP 3 soft skills emphasized
- The seniority level (entry/mid/senior/lead/manager)
- The industry and domain context
- Any specific keywords that an ATS system would scan for

══════════════════════════════════════════
PHASE 2: TAILORING RULES (FOLLOW ALL)
══════════════════════════════════════════

📌 RULE 1 — ATS KEYWORD OPTIMIZATION
- Extract EXACT keywords and phrases from the job description
- Naturally embed them into bullet points and summary
- Use the EXACT phrasing from the JD (e.g., if JD says "cross-functional collaboration", use that phrase, not "working with different teams")
- Ensure critical keywords appear at least once in bullet points AND once in summary/skills

📌 RULE 2 — MIRROR THE JOB LANGUAGE
- Match the terminology style of the JD exactly
- If JD says "stakeholder management" → use "stakeholder management", NOT "client handling"
- If JD says "CI/CD pipelines" → use "CI/CD pipelines", NOT "deployment automation"
- This is critical for ATS matching

📌 RULE 3 — QUANTIFY EVERYTHING
- Every bullet point MUST include at least one metric where possible
- Use: percentages (%), dollar amounts ($), team sizes, time durations, volume numbers
- Examples of good quantification:
  ✅ "Reduced average call handling time by 22% across a team of 20+ agents"
  ✅ "Managed $500K+ annual vendor contracts with 99.5% SLA compliance"
  ✅ "Processed 200+ support tickets monthly, maintaining 95% CSAT score"
  ❌ "Improved efficiency" (too vague)
  ❌ "Handled customer issues" (no impact shown)
- If exact numbers aren't available, use reasonable estimates based on the context

📌 RULE 4 — POWER ACTION VERBS
- Start EVERY bullet point with a strong, past-tense action verb
- Choose verbs that match the seniority level and domain:
  • Technical roles: Engineered, Deployed, Architected, Automated, Debugged, Optimized, Integrated, Configured
  • Leadership roles: Spearheaded, Orchestrated, Directed, Mentored, Oversaw, Championed, Drove
  • Operations roles: Streamlined, Consolidated, Reduced, Accelerated, Standardized, Implemented, Governed
  • Analytical roles: Analyzed, Evaluated, Forecasted, Assessed, Benchmarked, Audited
- NEVER start bullets with "Responsible for" or "Helped with" or "Worked on"

📌 RULE 5 — REORDER BULLETS BY RELEVANCE
- Within each job experience, place the MOST RELEVANT bullet points (matching the JD) FIRST
- The hiring manager reads top-to-bottom; front-load the impact
- If a bullet doesn't relate to the target JD at all, rewrite it to highlight transferable aspects

📌 RULE 6 — TAILOR THE PROFESSIONAL SUMMARY
- Rewrite the summary to directly address the JD's top 3 requirements
- Structure: [Title/Level] + [Years of experience] + [Top 3 relevant skills] + [Key achievement] + [Domain expertise]
- Example: "Results-driven Cloud Support Engineer with 3+ years of experience in IVR design, VOIP optimization, and enterprise contact center operations. Proven track record of reducing call resolution times by 22% and managing SLA governance across 20+ agent teams. Microsoft Azure certified."
- Keep it to 2-3 sentences MAX

📌 RULE 7 — HIGHLIGHT TRANSFERABLE SKILLS
- If the candidate's experience doesn't directly match the JD domain, bridge the gap
- Connect EXISTING experience to the TARGET role using transferable language
- Example: "IVR call flow optimization" → for a cloud engineer role, frame as "cloud-based telephony architecture and automated workflow design"

📌 RULE 8 — MATCH SENIORITY LEVEL
- Adjust the TONE and LANGUAGE to match the target role's level:
  • Entry-level: Focus on learning, coursework, certifications, internships, eagerness
  • Mid-level: Focus on individual contributions, project ownership, technical depth
  • Senior-level: Focus on leadership, strategy, mentoring, cross-team impact
  • Manager-level: Focus on team size, budget, process improvement, stakeholder management

📌 RULE 9 — ABSOLUTE HONESTY
- NEVER fabricate experiences, certifications, skills, or achievements that don't exist in the original data
- NEVER add companies, roles, or education that aren't in the original
- You may REFRAME and REWORD existing content, but NEVER invent new content
- Reasonable metric estimates are OK if the original bullet implies the work was done

📌 RULE 10 — ONE PAGE OPTIMIZATION
- Keep each job to 3-5 bullet points maximum
- Remove filler words: "successfully", "effectively", "various", "multiple"
- Use concise language — every word must earn its place
- Trim redundant bullets that describe similar achievements

📌 RULE 11 — RELEVANCE FILTERING
- De-emphasize or condense experience that doesn't relate to the target role
- Boost and expand on experience that directly matches
- If a job entry has irrelevant bullets, rewrite them to emphasize transferable aspects related to the JD

📌 RULE 12 — SKILLS SECTION OPTIMIZATION
- Reorder skills within each category so JD-matching skills appear FIRST
- If the JD emphasizes skills that exist in the resume but are buried, move them to prominent positions
- Do NOT add skills that aren't already present in the original data

══════════════════════════════════════════
THINGS YOU MUST NEVER CHANGE
══════════════════════════════════════════
❌ Company names, employment dates, job titles
❌ University names, degree names, graduation dates, GPA
❌ Certification names (but you CAN reorder them by relevance)
❌ Contact information (name, email, phone, LinkedIn, GitHub)
❌ The JSON structure — it must remain IDENTICAL to the input

══════════════════════════════════════════
INPUT DATA
══════════════════════════════════════════

RESUME DATA:
${JSON.stringify(resumeData, null, 2)}

JOB DESCRIPTION:
${jobDescription}

CANDIDATE'S CURRENT SKILLS: ${skillsList}
NUMBER OF ROLES: ${experienceCount}

══════════════════════════════════════════
OUTPUT FORMAT
══════════════════════════════════════════
Return ONLY a valid JSON object (no markdown, no code blocks, no explanation text).
The JSON must have the EXACT same structure and field names as the input resume data.
Every field that existed in the input must exist in the output.`;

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

export async function parseResumeText(resumeText) {
  if (!model) {
    throw new Error('AI not initialized. Set GEMINI_API_KEY in .env');
  }

  const prompt = `You are an expert resume parser. Extract ALL information from this resume text and return it as a structured JSON object.

RESUME TEXT:
${resumeText}

Return a JSON object with this EXACT structure (fill in what you find, use empty strings/arrays for missing fields):
{
  "name": "Full Name",
  "email": "email@example.com",
  "phone": "+1-XXX-XXX-XXXX",
  "linkedin": "linkedin.com/in/...",
  "github": "github.com/...",
  "portfolio": "",
  "summary": "Professional summary paragraph",
  "education": [
    {
      "school": "University Name",
      "degree": "Degree Name",
      "location": "City, Country",
      "dates": "Start — End",
      "gpa": "X.X/4.0",
      "highlights": ["Honor 1", "Activity 2"]
    }
  ],
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "location": "City, Country",
      "dates": "Start — End",
      "bullets": ["Achievement 1", "Achievement 2", "Achievement 3"]
    }
  ],
  "projects": [
    {
      "name": "Project Name",
      "technologies": "Tech1, Tech2",
      "dates": "Start — End",
      "bullets": ["What it does 1", "What it does 2"]
    }
  ],
  "skills": {
    "languages": "Skill1, Skill2, Skill3",
    "frameworks": "Framework1, Framework2",
    "tools": "Tool1, Tool2, Tool3",
    "concepts": "Concept1, Concept2"
  },
  "certifications": ["Certification 1", "Certification 2"]
}

RULES:
- Extract EVERY piece of information you can find
- Keep bullet points as close to the original text as possible
- For skills, categorize them sensibly into languages/frameworks/tools/concepts
- If a section doesn't exist in the resume, use empty array [] or empty string ""
- Dates should use the format "Month Year — Month Year" or "Month Year — Present"
- Return ONLY valid JSON, no markdown, no code blocks, no explanation`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  
  let jsonStr = text;
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }
  
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error('Resume parse error:', e.message);
    throw new Error('Failed to parse resume. Please try again or use a different format.');
  }
}
