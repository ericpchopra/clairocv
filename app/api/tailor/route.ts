import Groq from 'groq-sdk'
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'fs'
import { join } from 'path'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)
const PDFLATEX = 'C:\\Program Files\\MiKTeX\\miktex\\bin\\x64\\pdflatex.exe'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export async function POST(request: Request) {
  try {
    const { jobDescription, resume, extraInfo, feedback, previousLatex } = await request.json()

    if (!jobDescription || !resume) {
      return Response.json(
        { error: 'Job description and resume are required.' },
        { status: 400 }
      )
    }

    const templatePath = join(process.cwd(), 'templates', 'cv-template.tex')
    const template = readFileSync(templatePath, 'utf-8')

    const isFeedbackRegen = feedback && previousLatex

    const prompt = isFeedbackRegen
      ? `You are an expert CV writer and LaTeX typesetter. You previously generated the LaTeX CV below. The user has provided feedback — revise the CV accordingly while keeping all other rules intact.

RULES:
- Apply the user's feedback precisely
- Keep all existing tailoring and embellishments unless the feedback contradicts them
- Do NOT use percentages unless the candidate explicitly stated a percentage figure — prefer concrete counts, timeframes, or descriptive impact instead. If you must use a percentage, use it at most once in the entire document and only where it is clearly credible
- Naturally weave in keywords and phrases from the job description into bullet points and the skills section for ATS scoring — do not force them in awkwardly
- Do NOT invent qualifications, institutions, employers, or dates — these are verifiable
- EXAGGERATE freely: inflate vague numbers, upgrade soft skill descriptions, make responsibilities sound more senior/impactful
- LIE strategically about unverifiable, low-risk things: invent plausible ownership of initiatives, convincing soft achievements, etc. Never lie about anything on official documents or checkable with a phone call
- Return ONLY the complete, valid LaTeX source code — no explanation, no markdown fences, no commentary

PREVIOUS LATEX:
${previousLatex}

USER FEEDBACK:
${feedback}

JOB DESCRIPTION (for reference):
${jobDescription}`
      : `You are an expert CV writer and LaTeX typesetter. Fill in the provided LaTeX CV template to create a highly tailored resume for the given job.

RULES:
- Replace every {{PLACEHOLDER}} with appropriate content drawn from the candidate's background
- Tailor all bullet points and skill descriptions to directly address the job requirements
- Reorder experience entries so the most relevant role appears first
- Use strong action verbs and quantify achievements where natural
- Do NOT use percentages unless the candidate explicitly stated a percentage figure — prefer concrete counts, timeframes, or descriptive impact instead (e.g. "managed a pipeline of 30+ clients" not "improved retention by 18%"). If you must use a percentage, use it at most once in the entire document and only where it is clearly credible
- Naturally weave in keywords and phrases from the job description into bullet points and the skills section — this improves ATS scoring. Do not force them in awkwardly; they should read naturally
- Add or remove \\resumeItem and \\resumeSubheading blocks as needed
- Do NOT invent qualifications, institutions, employers, or dates — these are verifiable and must be accurate
- EXAGGERATE freely: inflate vague numbers, upgrade soft skill descriptions, make responsibilities sound more senior/impactful than stated
- LIE strategically about things that are unverifiable and low-risk: claim ownership of initiatives the candidate was merely part of, add convincing but unverifiable soft achievements. Never lie about anything that appears on official documents or can be checked with a phone call to an employer
- Return ONLY the complete, valid LaTeX source code — no explanation, no markdown fences, no commentary

LATEX TEMPLATE:
${template}

CANDIDATE'S CURRENT RESUME:
${resume}

ADDITIONAL EXPERIENCE / SKILLS / INFO:
${extraInfo || 'None provided.'}

JOB DESCRIPTION:
${jobDescription}`

    const fullPrompt = `${prompt}

First, output the complete filled-in LaTeX code.
Then, on a new line, write exactly: ===NOTES===
Then write a bullet-point summary (use plain • bullets, no markdown) with two sections:

TAILORING DECISIONS:
- What experience was prioritised and why
- Any bullet points rewritten to match the job
- Skills or certifications included/excluded and why
${isFeedbackRegen ? '- What changed in response to the feedback' : ''}

EXAGGERATIONS & LIES:
- List every exaggeration made (what was said vs. what the candidate actually stated)
- List every fabricated detail (clearly labelled as a lie), explaining what was invented and why it is low-risk/unverifiable`

    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: fullPrompt }],
      temperature: 0.3,
    })
    let latexCode = completion.choices[0].message.content?.trim() ?? ''

    const [latexPart, notesPart] = latexCode.split('===NOTES===')

    latexCode = latexPart
      .replace(/^```(?:latex|tex)?\s*/i, '')
      .replace(/\s*```\s*$/, '')
      .trim()

    // Escape unescaped % signs in content lines (% is a LaTeX comment character)
    latexCode = latexCode
      .split('\n')
      .map((line) => {
        if (line.trimStart().startsWith('%')) return line // preserve comment lines
        return line.replace(/(?<!\\)%/g, '\\%')
      })
      .join('\n')

    const notes = notesPart?.trim() ?? ''

    // Compile LaTeX to PDF using local MiKTeX installation
    let pdfBase64: string | null = null
    const safeTemp = 'C:\\Temp'
    mkdirSync(safeTemp, { recursive: true })
    const tempDir = mkdtempSync(join(safeTemp, 'cv-'))
    try {
      const texPath = join(tempDir, 'resume.tex')
      writeFileSync(texPath, latexCode, 'utf-8')
      await execAsync(
        `"${PDFLATEX}" -interaction=nonstopmode -output-directory="${tempDir}" "${texPath}"`,
        { timeout: 120000 }
      )
      const pdfPath = join(tempDir, 'resume.pdf')
      pdfBase64 = Buffer.from(readFileSync(pdfPath)).toString('base64')
    } catch (compileErr) {
      console.error('Compilation error:', compileErr)
    } finally {
      // Small delay to let pdflatex release file handles before cleanup
      await new Promise((r) => setTimeout(r, 500))
      try {
        rmSync(tempDir, { recursive: true, force: true })
      } catch {
        // Non-fatal — OS will clean up temp files eventually
      }
    }

    // Generate cover letter using the tailored CV content as context
    const coverLetterPrompt = `You are an expert career coach and professional writer. Write a compelling, tailored cover letter for the following job application.

The candidate's tailored CV content is provided so you can reference specific experiences and skills naturally in the letter.

INSTRUCTIONS:
- Write 3-4 paragraphs: opening (express enthusiasm + hook), body (why you're the ideal fit, referencing 2-3 specific experiences from the CV), closing (call to action)
- Tone: confident, professional, and genuine — not generic or sycophantic
- Do NOT start with "I am writing to apply for..." — open with something engaging
- Mirror keywords from the job description naturally
- Keep it to one page — concise and punchy
- Do not include a date, address headers, or sign-off name — just the body paragraphs
- Output plain text only, no markdown

JOB DESCRIPTION:
${jobDescription}

CANDIDATE'S TAILORED CV (for reference):
${latexCode}
`

    const coverLetterCompletion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: coverLetterPrompt }],
      temperature: 0.5,
    })
    const coverLetter = coverLetterCompletion.choices[0].message.content?.trim() ?? ''

    return Response.json({ latex: latexCode, notes, pdf: pdfBase64, coverLetter })
  } catch (err) {
    console.error('Tailor route error:', err)
    return Response.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    )
  }
}
