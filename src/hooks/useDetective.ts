import { useState } from 'react';
import { analyzeHints } from '../services/openai';
import type { AIAnalysisResult } from '../services/openai';

export const useDetective = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<AIAnalysisResult[] | null>(null);

    const askDetective = async (
        costume: string,
        notes: string[],
        exclusions: string[] = []
    ) => {
        setLoading(true);
        setError(null);
        setResults(null);

        try {
            // Simple rate limiting check could go here
            const analysis = await analyzeHints(costume, notes, exclusions);
            setResults(analysis);
        } catch (err: any) {
            setError(err.message || "De AI Rechercheur is even de weg kwijt.");
        } finally {
            setLoading(false);
        }
    };

    return { askDetective, loading, error, results };
};
