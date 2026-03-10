import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface RequestPayload {
  fileUrl: string;
  resumeId: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );

    if (authError || !user) {
      throw new Error("Unauthorized");
    }

    const { fileUrl, resumeId }: RequestPayload = await req.json();

    const response = await fetch(fileUrl);
    if (!response.ok) {
      throw new Error("Failed to fetch PDF file");
    }

    const pdfBuffer = await response.arrayBuffer();
    const pdfText = await extractTextFromPDF(pdfBuffer);

    const analysisResult = analyzeResume(pdfText);

    const { error: updateError } = await supabase
      .from("resumes")
      .update({
        extracted_text: pdfText,
        ats_score: analysisResult.atsScore,
        matched_keywords: analysisResult.matchedKeywords,
        missing_keywords: analysisResult.missingKeywords,
        analyzed_at: new Date().toISOString(),
      })
      .eq("id", resumeId)
      .eq("user_id", user.id);

    if (updateError) {
      throw new Error("Failed to update resume");
    }

    return new Response(
      JSON.stringify({
        success: true,
        extractedText: pdfText.substring(0, 500),
        atsScore: analysisResult.atsScore,
        matchedKeywords: analysisResult.matchedKeywords,
        missingKeywords: analysisResult.missingKeywords,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});

async function extractTextFromPDF(buffer: ArrayBuffer): Promise<string> {
  const uint8Array = new Uint8Array(buffer);
  const decoder = new TextDecoder("utf-8");
  let text = decoder.decode(uint8Array);

  text = text.replace(/[^\x20-\x7E\n]/g, " ");

  const streamRegex = /stream[\r\n]+(.*?)[\r\n]+endstream/gs;
  let extractedText = "";
  let match;

  while ((match = streamRegex.exec(text)) !== null) {
    extractedText += match[1] + " ";
  }

  extractedText = extractedText
    .replace(/\s+/g, " ")
    .replace(/[^\w\s@.,;:()\-]/g, "")
    .trim();

  if (extractedText.length < 50) {
    const allText = text.replace(/[^\x20-\x7E\n]/g, " ").replace(/\s+/g, " ");
    extractedText = allText.substring(0, 5000);
  }

  return extractedText || "Unable to extract readable text from PDF";
}

function analyzeResume(text: string): {
  atsScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
} {
  const commonKeywords = [
    "Python",
    "JavaScript",
    "React",
    "Node.js",
    "TypeScript",
    "SQL",
    "AWS",
    "Docker",
    "Kubernetes",
    "Git",
    "Java",
    "C++",
    "Machine Learning",
    "API",
    "REST",
    "GraphQL",
    "MongoDB",
    "PostgreSQL",
    "Agile",
    "Scrum",
    "CI/CD",
    "Azure",
    "GCP",
    "Leadership",
    "Team Management",
    "Project Management",
  ];

  const textLower = text.toLowerCase();
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const keyword of commonKeywords) {
    if (textLower.includes(keyword.toLowerCase())) {
      matchedKeywords.push(keyword);
    } else {
      missingKeywords.push(keyword);
    }
  }

  let atsScore = 50;

  atsScore += Math.min(matchedKeywords.length * 2, 30);

  if (textLower.includes("experience") || textLower.includes("work history")) {
    atsScore += 5;
  }
  if (textLower.includes("education") || textLower.includes("degree")) {
    atsScore += 5;
  }
  if (textLower.includes("skills") || textLower.includes("technical skills")) {
    atsScore += 5;
  }
  if (text.includes("@") && textLower.includes("email")) {
    atsScore += 5;
  }

  atsScore = Math.min(atsScore, 100);

  return {
    atsScore,
    matchedKeywords: matchedKeywords.slice(0, 10),
    missingKeywords: missingKeywords.slice(0, 10),
  };
}
