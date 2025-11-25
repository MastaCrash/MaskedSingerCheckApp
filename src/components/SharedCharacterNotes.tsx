import React, { useState } from 'react';
import { ChevronDown, ChevronUp, PlusCircle, CheckCircle2, Search } from 'lucide-react';
import { useNote } from '../hooks/useNotes';
import { useAuth } from '../contexts/AuthContext';
import clsx from 'clsx';

interface SharedCharacterNotesProps {
    characterId: string;
    costumeName: string;
    imageUrl?: string;
    notes: any[];
}

export const SharedCharacterNotes: React.FC<SharedCharacterNotesProps> = ({ characterId, costumeName, imageUrl, notes }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const { user } = useAuth();
    const { addHint, note: myNote } = useNote(characterId);
    const [addedHints, setAddedHints] = useState<Set<string>>(new Set());

    const handleAddHint = async (hintText: string, authorName: string) => {
        if (addedHints.has(hintText)) return;

        await addHint(hintText, `Gedeeld door ${authorName}`, costumeName);
        setAddedHints(prev => new Set(prev).add(hintText));
    };

    // Check if hint exists in my personal notes
    const isHintInMyNotes = (text: string) => {
        if (addedHints.has(text)) return true;
        return myNote?.entries?.some(entry => entry.text === text) || false;
    };

    // Flatten all entries from all notes
    const allHints = notes.flatMap(note =>
        (note.entries || []).map((entry: any) => ({
            ...entry,
            authorName: note.authorName,
            authorId: note.authorId
        }))
    );

    if (allHints.length === 0) return null;

    return (
        <div className="bg-gray-800 rounded-xl border border-white/10 overflow-hidden">
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full border-2 border-neon-purple overflow-hidden bg-gray-900">
                        {imageUrl ? (
                            <img src={imageUrl} alt={costumeName} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">?</div>
                        )}
                    </div>
                    <div className="text-left">
                        <h3 className="text-lg font-bold text-white">{costumeName}</h3>
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                            <Search className="w-3 h-3" /> {allHints.length} gedeelde hints
                        </span>
                    </div>
                </div>
                {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
            </button>

            {isExpanded && (
                <div className="border-t border-white/5 bg-black/20">
                    <div className="divide-y divide-white/5">
                        {allHints.map((hint, idx) => {
                            const isOwnHint = hint.authorId === user?.uid;
                            const isAdded = isHintInMyNotes(hint.text);

                            return (
                                <div key={`${hint.id}-${idx}`} className="p-4 flex items-start justify-between gap-4 hover:bg-white/5 transition-colors">
                                    <div className="flex-1">
                                        <p className="text-gray-300 text-sm leading-relaxed">"{hint.text}"</p>
                                        <div className="flex items-center gap-2 mt-2">
                                            <span className="text-[10px] font-bold text-neon-purple bg-neon-purple/10 px-2 py-0.5 rounded border border-neon-purple/20">
                                                {hint.authorName}
                                            </span>
                                            <span className="text-[10px] text-gray-500">
                                                {new Date(hint.timestamp).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>

                                    {!isOwnHint && (
                                        <button
                                            onClick={() => handleAddHint(hint.text, hint.authorName)}
                                            disabled={isAdded}
                                            className={clsx(
                                                "p-2 rounded-lg transition-all",
                                                isAdded
                                                    ? "text-green-400 bg-green-400/10 cursor-default"
                                                    : "text-gray-400 hover:text-white hover:bg-white/10"
                                            )}
                                            title={isAdded ? "Toegevoegd aan jouw dossier" : "Toevoegen aan mijn dossier"}
                                        >
                                            {isAdded ? <CheckCircle2 className="w-5 h-5" /> : <PlusCircle className="w-5 h-5" />}
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};
