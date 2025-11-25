import OpenAI from 'openai';

const API_KEY = import.meta.env.VITE_OPENAI_API_KEY;

let openai: OpenAI | null = null;

if (API_KEY) {
    openai = new OpenAI({
        apiKey: API_KEY,
        dangerouslyAllowBrowser: true // Required for client-side usage
    });
}

export interface AIAnalysisResult {
    name: string;
    reason: string;
    percentage: number;
}

const SYSTEM_PROMPT = `
**Rol & Doel**
Je bent een analytische Masked Singer-expert. Je doel is om de BN'er in het pak te ontmaskeren op basis van cryptische hints.

**CONTEXT & BEPERKINGEN**
1.  **Geografie:** De personen zijn UITSLUITEND Bekende Nederlanders (BN'ers) of in NL beroemde Vlamingen.
2.  **Uitsluitingen:** De lijst "exclusion_list" bevat BN'ers die al eerder hebben meegedaan. Deze personen mogen ABSOLUUT NIET worden voorgesteld als verdachte.
3.  **Toegestane Domeinen:**
    - Zangers/Zangeressen/Rappers
    - TV-Hosts/Juryleden
    - Acteurs/Musicalsterren
    - Cabaretiers
    - Sporters (met mediaprofiel)
    - Top-tier Influencers
    - Radio DJ's

**VERBODEN BEROEPEN (Tenzij fulltime entertainment):**
- Politici, Advocaten, Wetenschappers, Zorgpersoneel.

**OUTPUT FORMAAT**
Geef strikt valide JSON terug.
Structuur:
{
  "suspects": [
    {
      "name": "Naam BN'er",
      "reason": "Korte, scherpe redenatie o.b.v. de hints (max 2 zinnen).",
      "percentage": 85
    },
    ... (Totaal 3 kandidaten)
  ]
}
`;

export const analyzeHints = async (
    costume: string,
    notes: string[],
    exclusions: string[] = []
): Promise<AIAnalysisResult[]> => {
    if (!openai) {
        throw new Error("OpenAI API Key not configured.");
    }

    const promptText = `
    Costume: ${costume}
    User Notes: ${JSON.stringify(notes)}
    Exclusion List: ${JSON.stringify(exclusions)}
    
    Analyze the above and provide the top 3 suspects.
    `;

    try {
        const completion = await openai.chat.completions.create({
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                { role: "user", content: promptText }
            ],
            model: "gpt-4o",
            response_format: { type: "json_object" },
        });

        const content = completion.choices[0].message.content;
        if (!content) throw new Error("No content received from OpenAI");

        const parsed = JSON.parse(content);
        return parsed.suspects;
    } catch (error) {
        console.error("AI Analysis failed:", error);
        throw error;
    }
};
export const extractHintsFromText = async (text: string): Promise<string[]> => {
    if (!openai) {
        throw new Error("OpenAI API Key not configured.");
    }

    const systemPrompt = `
    Je bent een assistent die teksten analyseert voor het programma 'The Masked Singer'.
    Jouw taak is om uit een lap tekst (bijvoorbeeld een verhaal of interview) de feitelijke hints te extraheren.
    
    Regels:
    1. Haal elke hint eruit als een aparte zin.
    2. Maak de hints beknopt en duidelijk.
    3. Negeer opvultekst of irrelevante informatie.
    4. Geef het resultaat terug als een JSON array van strings.
    
    Voorbeeld output:
    {
      "hints": ["Ik hou van kaas", "Ik heb in een musical gespeeld", "Mijn stem is goud waard"]
    }
    `;

    try {
        const completion = await openai.chat.completions.create({
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: text }
            ],
            model: "gpt-4o",
            response_format: { type: "json_object" },
        });

        const content = completion.choices[0].message.content;
        if (!content) throw new Error("No content received from OpenAI");

        const parsed = JSON.parse(content);
        return parsed.hints || [];
    } catch (error) {
        console.error("Hint Extraction failed:", error);
        throw error;
    }
};
