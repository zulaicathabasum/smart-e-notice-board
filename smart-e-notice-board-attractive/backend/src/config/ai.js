const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI = null;
let model = null;

// Initialize Google Gemini AI if API key is provided
function initAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== 'YOUR_GEMINI_API_KEY') {
    try {
      genAI = new GoogleGenerativeAI(apiKey);
      // Using gemini-2.5-flash as the fast, efficient standard model
      model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
      console.log('Gemini AI service initialized successfully!');
    } catch (err) {
      console.error('Failed to initialize Gemini AI:', err.message);
      genAI = null;
      model = null;
    }
  } else {
    console.log('No GEMINI_API_KEY found or it is default. Using Mock AI Service.');
  }
}

// Check if real AI is active
const isAIActive = () => genAI !== null && model !== null;

// Call Gemini API helper
async function callGemini(prompt, systemInstruction = '') {
  if (!isAIActive()) {
    throw new Error('AI Service not initialized');
  }

  try {
    const fullPrompt = systemInstruction 
      ? `${systemInstruction}\n\nUser Input: ${prompt}`
      : prompt;
      
    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    return response.text();
  } catch (err) {
    console.error('Error calling Gemini API:', err.message);
    throw err;
  }
}

// 1. AI Notice Generator
async function generateNotice(prompt) {
  if (isAIActive()) {
    const systemInstruction = `You are an expert college Notice Board writer. 
    Generate a college notice based on the user's short description.
    Return ONLY a JSON object with the following fields (no markdown formatting, no backticks, just raw JSON):
    {
      "title": "A professional and catchy title",
      "content": "A detailed notice body with all relevant dates, eligibility, and instructions",
      "summary": "A 1-2 sentence summary of the notice",
      "category": "One of: Academics, Placement, Events, Circulars, Exams, Scholarships",
      "priority": "One of: Low, Medium, High",
      "tags": ["tag1", "tag2", "tag3"]
    }`;
    try {
      const responseText = await callGemini(prompt, systemInstruction);
      // Clean JSON if model output contains markdown wrappers
      const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleaned);
    } catch (err) {
      console.log('Gemini Notice Generation failed, falling back to mock...');
    }
  }

  // Mock Fallback notice generation
  return getMockNotice(prompt);
}

// 2. AI Notice Title & Summary & Tags & Category & Priority
async function analyzeDraftNotice(title, content) {
  if (isAIActive()) {
    const systemInstruction = `Analyze the notice draft below.
    Generate/Recommend:
    1. An improved Title.
    2. A 1-2 sentence summary.
    3. Suggested Category (Academics, Placement, Events, Circulars, Exams, Scholarships).
    4. Suggested Priority (Low, Medium, High).
    5. A list of 3-5 tags.
    Return ONLY a JSON object (no backticks or wrappers):
    {
      "improvedTitle": "...",
      "summary": "...",
      "category": "...",
      "priority": "...",
      "tags": ["...", "..."]
    }`;
    try {
      const responseText = await callGemini(`Title: ${title}\nContent: ${content}`, systemInstruction);
      const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleaned);
    } catch (err) {
      console.log('Gemini Analysis failed, falling back to mock...');
    }
  }

  // Mock Fallback
  return mockAnalyzeNotice(title, content);
}

// 3. AI Grammar and Professional Writing Enhancer
async function enhanceNotice(content, mode = 'professional') {
  if (isAIActive()) {
    const systemInstruction = mode === 'grammar' 
      ? "You are a professional editor. Correct any grammar, spelling, and punctuation errors in the text. Keep the notice structure. Return only the corrected text."
      : "You are an academic writer. Rewrite the text to make it sound highly professional, polite, formal, and clear. Maintain the original core details. Return only the enhanced text.";
    try {
      const enhancedText = await callGemini(content, systemInstruction);
      return enhancedText.trim();
    } catch (err) {
      console.log('Gemini Enhancer failed, using mock...');
    }
  }

  // Mock Enhance Fallback
  return mockEnhanceNotice(content, mode);
}

// 4. AI Translation
async function translateNotice(content, language) {
  if (isAIActive()) {
    const systemInstruction = `Translate the following college notice content into ${language}. Preserve the structure and formatting. Return ONLY the translated text. Do not add comments.`;
    try {
      const translated = await callGemini(content, systemInstruction);
      return translated.trim();
    } catch (err) {
      console.log('Gemini Translation failed, using mock...');
    }
  }

  return mockTranslate(content, language);
}

// --- Mock Engines ---

function getMockNotice(prompt) {
  const p = prompt.toLowerCase();
  let category = 'Circulars';
  let priority = 'Medium';
  let title = 'Important College Notification';
  let tags = ['notice', 'college', 'announcement'];
  let content = '';

  if (p.includes('placement') || p.includes('job') || p.includes('tcs') || p.includes('google') || p.includes('wipro') || p.includes('recruitment')) {
    category = 'Placement';
    priority = 'High';
    const company = p.includes('google') ? 'Google' : p.includes('tcs') ? 'TCS' : p.includes('wipro') ? 'Wipro' : 'a leading MNC';
    title = `${company} Off-Campus Placement Drive for Final Year Students`;
    tags = ['placement', company.toLowerCase(), 'jobs', 'careers', 'final-year'];
    content = `This is to inform all final year B.Tech, MCA, and M.Tech students that ${company} is organizing an off-campus recruitment drive. 
Eligibility: CGPA 7.5 & above, no standing backlogs.
Position: Associate Software Engineer.
Salary Package: 6.5 LPA - 12 LPA (based on performance).
Important Dates:
- Last Date to Register: 15th July 2026
- Online Assessment: 20th July 2026
Interested candidates must update their resumes on the college placement portal and click "Apply" under the ${company} job listing. Late submissions will not be entertained. For queries, contact the placement cell.`;
  } else if (p.includes('exam') || p.includes('timetable') || p.includes('hall ticket') || p.includes('results')) {
    category = 'Exams';
    priority = 'High';
    title = 'End-Semester Examination Time Table & Hall Ticket Notice';
    tags = ['exams', 'timetable', 'hall-tickets', 'results'];
    content = `The Office of the Controller of Examinations announces that the End-Semester Theory Examinations (May-June session) are scheduled to commence on 25th November 2026.
Important Guidelines:
1. Complete Examination Time Tables have been published on the student portal.
2. Hall tickets will be issued at the respective department offices from 18th November 2026, upon clearance of all outstanding tuition fees.
3. Students must report to the exam hall at least 30 minutes before the scheduled time with their valid college ID and Hall Ticket.
No student will be allowed to write the exam without these documents. Practical exams will be held by individual departments starting 10th November.`;
  } else if (p.includes('fest') || p.includes('symposium') || p.includes('workshop') || p.includes('hackathon') || p.includes('event')) {
    category = 'Events';
    priority = 'Medium';
    title = 'National Technical Fest "AURA 2026" - Call for Registrations';
    tags = ['events', 'fest', 'hackathon', 'aura2026', 'workshops'];
    content = `We are excited to announce the annual National Level Technical Fest "AURA 2026", organized by the Student Activity Council, scheduled for October 12th & 13th, 2026.
The fest will feature:
- Smart India Hackathon (College Level)
- Robo-Wars and Project Expo
- Coding & Web Design Challenges
- Paper Presentations on AI & ML
Cash prizes worth ₹1,50,000 are up for grabs!
Last date to register is 5th October 2026. Scan the QR codes on college posters or visit aura2026.college.edu to register. All departments are requested to nominate coordinators.`;
  } else if (p.includes('scholarship') || p.includes('fee concession') || p.includes('national scholarship')) {
    category = 'Scholarships';
    priority = 'Medium';
    title = 'National Scholarship Portal (NSP) 2026 - Applications Open';
    tags = ['scholarships', 'nsp', 'financial-aid', 'circular'];
    content = `Applications are invited for various Central and State Government Scholarships on the National Scholarship Portal (NSP) for the academic year 2026-27.
Eligible Categories:
- Post-Matric Scholarships for SC/ST/OBC students
- Merit-cum-Means Scholarships for Minority communities
- Central Sector Scheme for college and university students
Students are requested to register on the NSP website (scholarships.gov.in) and submit printed copies of their application form along with income certificate, community certificate, bank passbook, and previous year mark sheets to the college administration office (Counter 3) on or before September 30th, 2026.`;
  } else if (p.includes('holiday') || p.includes('circular') || p.includes('maintenance') || p.includes('fee payment')) {
    category = 'Circulars';
    priority = 'Medium';
    title = 'Notification Regarding Fee Payment and Semester Reopening';
    tags = ['circular', 'holiday', 'fees', 'reopening'];
    content = `This is an official administrative circular to inform all students regarding the upcoming schedules:
1. Payment of tuition and hostel fees for the upcoming Odd Semester must be completed on or before July 20th, 2026, without fine.
2. College will remain closed on July 15th on account of the local festival.
3. Classes for the Odd Semester will officially commence on July 22nd, 2026. Attendance on the reopening day is mandatory.
Please check the college website for the official fee structure and bank transfer account details.`;
  } else {
    // General Notice fallback
    title = `Urgent Update: Administrative Announcement`;
    content = `This notice has been created in response to: "${prompt}".
Please be informed that the college administration is coordinating activities for the upcoming sessions. All students and staff members are requested to keep checking their official portals for updates.
Please reach out to the respective department heads for specific clarifications or administrative inquiries. Make sure to adhere to all deadlines.`;
  }

  const summary = `Announcement regarding ${title.toLowerCase()} scheduled for the coming weeks. Action may be required.`;

  return { title, content, summary, category, priority, tags };
}

function mockAnalyzeNotice(title, content) {
  const text = (title + ' ' + content).toLowerCase();
  let category = 'Circulars';
  let priority = 'Medium';
  let tags = ['college', 'update'];

  if (text.includes('exam') || text.includes('result') || text.includes('timetable')) {
    category = 'Exams';
    priority = 'High';
    tags = ['exams', 'academics', 'controller'];
  } else if (text.includes('placement') || text.includes('drive') || text.includes('recruit') || text.includes('interview')) {
    category = 'Placement';
    priority = 'High';
    tags = ['placement', 'career', 'jobs'];
  } else if (text.includes('fest') || text.includes('symposium') || text.includes('workshop') || text.includes('club')) {
    category = 'Events';
    priority = 'Medium';
    tags = ['events', 'fest', 'workshop'];
  } else if (text.includes('scholarship') || text.includes('nsp') || text.includes('concession')) {
    category = 'Scholarships';
    priority = 'Medium';
    tags = ['scholarships', 'funding', 'students'];
  } else if (text.includes('class') || text.includes('syllabus') || text.includes('academic')) {
    category = 'Academics';
    priority = 'Low';
    tags = ['academics', 'classes', 'syllabus'];
  }

  if (text.includes('urgent') || text.includes('warning') || text.includes('mandatory') || text.includes('immediate')) {
    priority = 'High';
  }

  const improvedTitle = title.length > 5 
    ? `OFFICIAL: ${title.replace(/official/i, '').trim()}`
    : 'Notice Board official update';
  const summary = content.length > 100 
    ? content.substring(0, 100).trim() + '...' 
    : content;

  return {
    improvedTitle,
    summary: `Important details regarding ${summary}`,
    category,
    priority,
    tags
  };
}

function mockEnhanceNotice(content, mode) {
  if (mode === 'grammar') {
    return content
      .replace(/\bi is\b/gi, 'I am')
      .replace(/\bda\b/gi, 'the')
      .replace(/\bu\b/gi, 'you')
      .replace(/\burgnt\b/gi, 'urgent')
      .trim() + ' (Grammar checked and spelling corrected.)';
  }
  // Professional tone enhancer
  return `Dear Students/Staff,\n\nWe would like to formally bring to your attention the following notification:\n\n${content}\n\nPlease ensure you take note of these details and take the necessary actions promptly. Should you have any questions or require further assistance, do not hesitate to contact the administration.\n\nWarm regards,\nCollege Administration.`;
}

function mockTranslate(content, language) {
  const lang = language.toLowerCase();
  
  if (lang.includes('tamil')) {
    return `[தமிழ் மொழிபெயர்ப்பு / Tamil Translation]\n\nஅறிவிப்பு: \n${content}\n\nமேலும் விவரங்களுக்கு கல்லூரி அலுவலகத்தை தொடர்பு கொள்ளவும்.`;
  }
  
  return content;
}

module.exports = {
  initAI,
  isAIActive,
  generateNotice,
  analyzeDraftNotice,
  enhanceNotice,
  translateNotice
};
