import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useParticipants } from '../hooks/useParticipants';
import { useNote } from '../hooks/useNotes';
import { useDetective } from '../hooks/useDetective';
import { useGroups } from '../hooks/useGroups';
import { ArrowLeft, Trash2, Sparkles, PlusCircle, GripVertical, Bot, Wand2, Ban, Undo, FileText, Search, CheckCircle2, Share2, ChevronRight, Edit, Save, X } from 'lucide-react';
import { motion, Reorder, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';

const NoteDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { participants } = useParticipants();
    const { note, addHint, addSuspect, removeSuspect, updateSuspectsOrder, toggleSuspectExclusion, removeHint, updateHint, shareNote } = useNote(id || '');
    const { askDetective, loading: aiLoading, results: aiResults } = useDetective();
    const { groups } = useGroups(); // Fetch user's groups

    const [newHint, setNewHint] = useState('');
    const [suspectName, setSuspectName] = useState('');
    const [suspectReason, setSuspectReason] = useState('');
    const [activeSection, setActiveSection] = useState<'hints' | 'suspects'>('hints');
    const [showShareModal, setShowShareModal] = useState(false);
    const [showAddHintModal, setShowAddHintModal] = useState(false);
    const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
    const [selectedEpisode, setSelectedEpisode] = useState('Aflevering 1');

    // Hint Editing State
    const [editingHintId, setEditingHintId] = useState<string | null>(null);
    const [editHintText, setEditHintText] = useState('');

    // Sync selected groups when note loads
    useEffect(() => {
        if (note?.sharedWithGroupIds) {
            setSelectedGroups(note.sharedWithGroupIds);
        }
    }, [note?.sharedWithGroupIds]);

    const handleShare = async () => {
        await shareNote(selectedGroups);
        setShowShareModal(false);
    };

    const toggleGroupSelection = (groupId: string) => {
        setSelectedGroups(prev =>
            prev.includes(groupId)
                ? prev.filter(id => id !== groupId)
                : [...prev, groupId]
        );
    };

    // Smart Hint Extraction State
    const [showSmartInput, setShowSmartInput] = useState(false);
    const [smartText, setSmartText] = useState('');
    const [isExtracting, setIsExtracting] = useState(false);

    const participant = participants.find(p => p.id === id);

    if (!id || !participant) return <div className="p-4 text-center text-gray-500">Dossier niet gevonden.</div>;

    const topSuspect = note?.suspects?.filter(s => !s.isExcluded)[0];

    const handleAddHint = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newHint.trim()) return;

        // Split by newlines to allow adding multiple hints at once
        const hints = newHint.split('\n').filter(h => h.trim());
        for (const hint of hints) {
            await addHint(hint.trim(), selectedEpisode, participant?.costumeName);
        }

        setNewHint('');
        setShowAddHintModal(false);
    };

    const handleSmartExtract = async () => {
        if (!smartText.trim()) return;
        setIsExtracting(true);
        try {
            const { extractHintsFromText } = await import('../services/openai');
            const hints = await extractHintsFromText(smartText);
            for (const hint of hints) {
                await addHint(hint, 'AI Extractie', participant?.costumeName);
            }
            setSmartText('');
            setShowSmartInput(false);
        } catch (error) {
            console.error("Failed to extract hints", error);
        } finally {
            setIsExtracting(false);
        }
    };

    const handleAddSuspect = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!suspectName.trim()) return;
        await addSuspect(suspectName, suspectReason, undefined, undefined, participant?.costumeName);
        setSuspectName('');
        setSuspectReason('');
    };

    return (
        <div className="min-h-screen bg-gray-900 pb-24 font-sans">
            {/* Top Navigation */}
            <div className="sticky top-0 z-30 bg-gray-900/80 backdrop-blur-md border-b border-white/5 px-4 py-3 flex items-center justify-between">
                <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-gray-400 hover:text-white transition-colors">
                    <ArrowLeft className="w-6 h-6" />
                </button>
                <span className="text-xs font-mono text-gray-500 uppercase tracking-widest">Dossier #{id.slice(0, 6)}</span>
                <button onClick={() => setShowShareModal(true)} className="p-2 -mr-2 text-neon-purple hover:text-white transition-colors">
                    <Share2 className="w-6 h-6" />
                </button>
            </div>

            {/* Dossier Header */}
            <div className="relative px-4 pt-6 pb-8 flex flex-col items-center">
                <div className="relative w-32 h-32 mb-4">
                    <div className={clsx(
                        "absolute inset-0 rounded-full border-4 overflow-hidden shadow-2xl",
                        participant.isRevealed ? "border-neon-cyan shadow-neon-cyan/20" : "border-neon-purple shadow-neon-purple/20"
                    )}>
                        {participant.imageUrl ? (
                            <img src={participant.imageUrl} alt={participant.costumeName} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                                <FileText className="w-12 h-12 text-gray-600" />
                            </div>
                        )}
                    </div>
                    {participant.isRevealed && (
                        <motion.div
                            initial={{ scale: 0, rotate: -20 }}
                            animate={{ scale: 1, rotate: -12 }}
                            className="absolute -bottom-2 -right-2 bg-neon-cyan text-black font-black text-xs px-3 py-1 uppercase tracking-widest border-2 border-white shadow-lg transform"
                        >
                            Onthuld
                        </motion.div>
                    )}
                </div>

                <h1 className="text-3xl font-extrabold text-white mb-1 text-center">{participant.costumeName}</h1>

                {participant.isRevealed ? (
                    <div className="flex items-center gap-2 text-neon-cyan font-bold text-lg mt-2 bg-neon-cyan/10 px-4 py-2 rounded-full border border-neon-cyan/20">
                        <CheckCircle2 className="w-5 h-5" />
                        {participant.celebrityName}
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-2 mt-2">
                        <span className="text-gray-400 text-sm uppercase tracking-wider">Hoofdverdachte</span>
                        {topSuspect ? (
                            <div className="flex items-center gap-2 bg-white/5 px-4 py-2 rounded-full border border-white/10">
                                <span className="text-white font-bold">{topSuspect.name}</span>
                                {topSuspect.percentage && (
                                    <span className="text-neon-purple text-xs font-mono font-bold">{topSuspect.percentage}%</span>
                                )}
                            </div>
                        ) : (
                            <span className="text-gray-600 italic text-sm">Nog geen verdachten</span>
                        )}
                    </div>
                )}
            </div>

            {/* Content Tabs */}
            <div className="px-4 mb-6">
                <div className="bg-gray-800/50 p-1 rounded-xl flex">
                    <button
                        onClick={() => setActiveSection('hints')}
                        className={clsx(
                            "flex-1 py-2.5 text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2",
                            activeSection === 'hints' ? "bg-gray-700 text-white shadow-lg" : "text-gray-400 hover:text-gray-200"
                        )}
                    >
                        <Search className="w-4 h-4" />
                        Hints <span className="bg-black/20 px-1.5 py-0.5 rounded text-xs">{note?.entries?.length || 0}</span>
                    </button>
                    <button
                        onClick={() => setActiveSection('suspects')}
                        className={clsx(
                            "flex-1 py-2.5 text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2",
                            activeSection === 'suspects' ? "bg-gray-700 text-white shadow-lg" : "text-gray-400 hover:text-gray-200"
                        )}
                    >
                        <FileText className="w-4 h-4" />
                        Verdachten <span className="bg-black/20 px-1.5 py-0.5 rounded text-xs">{note?.suspects?.length || 0}</span>
                    </button>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="px-4 space-y-6">
                <AnimatePresence mode="wait">
                    {activeSection === 'hints' ? (
                        <motion.div
                            key="hints"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="space-y-4"
                        >
                            {/* Hint List */}
                            <div className="space-y-6">
                                {Array.from(new Set(note?.entries?.map(e => e.episodeLabel) || [])).sort().map(episode => (
                                    <div key={episode} className="space-y-2">
                                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">{episode}</h3>
                                        <div className="space-y-2">
                                            {note?.entries?.filter(e => e.episodeLabel === episode).map((entry) => (
                                                <div key={entry.id} className="bg-white/5 p-3 rounded-lg border border-white/5 relative group overflow-hidden hover:bg-white/10 transition-colors">
                                                    <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-neon-purple opacity-50" />

                                                    {editingHintId === entry.id ? (
                                                        <div className="flex gap-2 w-full">
                                                            <textarea
                                                                className="flex-1 bg-gray-900 border border-gray-700 rounded p-2 text-white text-sm focus:border-neon-purple outline-none resize-none"
                                                                value={editHintText}
                                                                onChange={(e) => setEditHintText(e.target.value)}
                                                                rows={2}
                                                                autoFocus
                                                            />
                                                            <div className="flex flex-col gap-1">
                                                                <button
                                                                    onClick={() => {
                                                                        if (editHintText.trim()) {
                                                                            updateHint(entry, editHintText);
                                                                            setEditingHintId(null);
                                                                        }
                                                                    }}
                                                                    className="p-1 bg-green-500/20 text-green-400 rounded hover:bg-green-500/30"
                                                                >
                                                                    <Save className="w-4 h-4" />
                                                                </button>
                                                                <button
                                                                    onClick={() => setEditingHintId(null)}
                                                                    className="p-1 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30"
                                                                >
                                                                    <X className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="flex justify-between items-start gap-3 pl-2">
                                                            <div className="flex-1">
                                                                <p className="text-gray-200 text-sm leading-snug">{entry.text}</p>
                                                            </div>
                                                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <button
                                                                    onClick={() => {
                                                                        setEditingHintId(entry.id);
                                                                        setEditHintText(entry.text);
                                                                    }}
                                                                    className="text-gray-500 hover:text-white p-1"
                                                                >
                                                                    <Edit className="w-4 h-4" />
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        if (window.confirm('Weet je zeker dat je deze hint wilt verwijderen?')) removeHint(entry);
                                                                    }}
                                                                    className="text-gray-500 hover:text-red-400 p-1"
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                                {(!note?.entries || note.entries.length === 0) && (
                                    <div className="text-center py-12 border-2 border-dashed border-white/5 rounded-xl">
                                        <Search className="w-8 h-8 text-gray-700 mx-auto mb-2" />
                                        <p className="text-gray-500 text-sm">Nog geen bewijsmateriaal verzameld.</p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="suspects"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="space-y-6"
                        >
                            {/* Active Suspects */}
                            <Reorder.Group axis="y" values={note?.suspects?.filter(s => !s.isExcluded) || []} onReorder={(newOrder) => {
                                const excluded = note?.suspects?.filter(s => s.isExcluded) || [];
                                updateSuspectsOrder([...newOrder, ...excluded]);
                            }} className="space-y-3">
                                {note?.suspects?.filter(s => !s.isExcluded).map((suspect, index) => (
                                    <Reorder.Item key={suspect.id} value={suspect} className="bg-white/5 rounded-xl border border-white/5 overflow-hidden relative group">
                                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-gray-700" />
                                        {index === 0 && <div className="absolute left-0 top-0 bottom-0 w-1 bg-neon-cyan shadow-[0_0_10px_rgba(6,182,212,0.5)]" />}

                                        <div className="p-4 flex gap-3">
                                            <div className="mt-1 text-gray-600 cursor-grab active:cursor-grabbing">
                                                <GripVertical className="w-5 h-5" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between mb-1">
                                                    <h3 className="font-bold text-white text-lg truncate">{suspect.name}</h3>
                                                    {suspect.isAiSuggested && (
                                                        <div className="flex items-center gap-1 bg-neon-purple/10 border border-neon-purple/30 rounded px-2 py-0.5">
                                                            <Bot className="w-3 h-3 text-neon-purple" />
                                                            <span className="text-xs font-mono text-neon-purple font-bold">{suspect.percentage}%</span>
                                                        </div>
                                                    )}
                                                </div>
                                                <p className="text-sm text-gray-400 leading-snug">{suspect.reasoning}</p>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex border-t border-white/5 divide-x divide-white/5">
                                            <button
                                                onClick={() => toggleSuspectExclusion(suspect)}
                                                className="flex-1 py-2 flex items-center justify-center gap-2 text-xs font-medium text-gray-500 hover:text-orange-400 hover:bg-white/5 transition-colors"
                                            >
                                                <Ban className="w-3 h-3" /> Uitsluiten
                                            </button>
                                            <button
                                                onClick={() => removeSuspect(suspect)}
                                                className="flex-1 py-2 flex items-center justify-center gap-2 text-xs font-medium text-gray-500 hover:text-red-400 hover:bg-white/5 transition-colors"
                                            >
                                                <Trash2 className="w-3 h-3" /> Verwijderen
                                            </button>
                                        </div>
                                    </Reorder.Item>
                                ))}
                            </Reorder.Group>

                            {/* Excluded Suspects */}
                            {note?.suspects?.some(s => s.isExcluded) && (
                                <div className="pt-6 border-t border-white/10">
                                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                                        <Ban className="w-4 h-4" />
                                        Uitgesloten
                                    </h3>
                                    <div className="space-y-2">
                                        {note.suspects.filter(s => s.isExcluded).map((suspect) => (
                                            <div key={suspect.id} className="bg-black/20 p-3 rounded-lg border border-white/5 flex justify-between items-center opacity-50 hover:opacity-100 transition-opacity">
                                                <span className="font-medium text-gray-400 line-through decoration-red-500/50">{suspect.name}</span>
                                                <div className="flex gap-2">
                                                    <button onClick={() => toggleSuspectExclusion(suspect)} className="p-1 text-gray-500 hover:text-green-400"><Undo className="w-4 h-4" /></button>
                                                    <button onClick={() => removeSuspect(suspect)} className="p-1 text-gray-500 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Add Suspect Form */}
                            <div className="bg-gray-800/50 p-4 rounded-2xl border border-white/5 space-y-3">
                                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                    <PlusCircle className="w-4 h-4 text-neon-cyan" />
                                    Nieuwe Verdachte
                                </h3>
                                <input
                                    type="text"
                                    value={suspectName}
                                    onChange={(e) => setSuspectName(e.target.value)}
                                    placeholder="Naam BN'er"
                                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan outline-none transition-all"
                                />
                                <textarea
                                    value={suspectReason}
                                    onChange={(e) => setSuspectReason(e.target.value)}
                                    placeholder="Waarom denk je dat hij/zij het is?"
                                    rows={2}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan outline-none resize-none transition-all"
                                />
                                <button
                                    onClick={handleAddSuspect}
                                    disabled={!suspectName.trim()}
                                    className="w-full py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-bold transition-colors disabled:opacity-50"
                                >
                                    Toevoegen aan Dossier
                                </button>
                            </div>

                            {/* AI Detective Button */}
                            <button
                                onClick={() => {
                                    const exclusions = [
                                        ...participants.filter(p => p.isRevealed && p.celebrityName).map(p => p.celebrityName!),
                                        ...(note?.suspects?.filter(s => s.isExcluded).map(s => s.name) || [])
                                    ];
                                    askDetective(participant.costumeName, note?.entries?.map(e => e.text) || [], exclusions);
                                }}
                                disabled={aiLoading}
                                className="w-full py-4 bg-gradient-to-r from-neon-purple to-neon-pink rounded-2xl text-white font-bold flex items-center justify-center gap-3 shadow-lg shadow-neon-purple/20 hover:shadow-neon-purple/40 transition-all disabled:opacity-50"
                            >
                                {aiLoading ? (
                                    <span className="animate-pulse">Dossier Analyseren...</span>
                                ) : (
                                    <>
                                        <Sparkles className="w-5 h-5" />
                                        Vraag AI Rechercheur
                                    </>
                                )}
                            </button>

                            {/* AI Results */}
                            {aiResults && (
                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-gray-800 border border-neon-purple/30 rounded-2xl p-5 space-y-4 shadow-2xl">
                                    <h3 className="text-neon-purple font-bold flex items-center gap-2">
                                        <Bot className="w-5 h-5" />
                                        Analyse Resultaten
                                    </h3>
                                    <div className="space-y-3">
                                        {aiResults.map((result, idx) => (
                                            <div key={idx} className="bg-gray-900/80 p-4 rounded-xl border border-white/5">
                                                <div className="flex justify-between items-center mb-2">
                                                    <span className="font-bold text-white text-lg">{result.name}</span>
                                                    <span className="text-xs font-mono text-neon-cyan bg-neon-cyan/10 px-2 py-1 rounded border border-neon-cyan/20">{result.percentage}%</span>
                                                </div>
                                                <p className="text-sm text-gray-400 mb-3">{result.reason}</p>
                                                <button
                                                    onClick={() => addSuspect(result.name, `AI Suggestie: ${result.reason}`, result.percentage, true, participant?.costumeName)}
                                                    className="w-full py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-medium text-neon-purple transition-colors flex items-center justify-center gap-2"
                                                >
                                                    <PlusCircle className="w-3 h-3" /> Toevoegen aan verdachten
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Add Hint FAB - Outside of AnimatePresence to avoid transform issues */}
            {activeSection === 'hints' && (
                <div className="fixed bottom-24 right-6 z-[100]">
                    <button
                        onClick={() => setShowAddHintModal(true)}
                        className="w-14 h-14 bg-neon-purple rounded-full flex items-center justify-center text-white shadow-lg shadow-neon-purple/40 hover:scale-105 transition-transform"
                    >
                        <PlusCircle className="w-8 h-8" />
                    </button>
                </div>
            )}

            {/* Share Modal */}
            {showShareModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
                    <div className="bg-gray-900 border border-neon-purple rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
                        <h3 className="text-white font-bold flex items-center gap-2 text-lg">
                            <Share2 className="w-6 h-6 text-neon-purple" />
                            Deel Dossier
                        </h3>
                        <p className="text-sm text-gray-400">Kies met welke poules je jouw theorieën over <strong>{participant.costumeName}</strong> wilt delen.</p>

                        <div className="space-y-2 max-h-60 overflow-y-auto">
                            {groups.length === 0 ? (
                                <p className="text-gray-500 text-sm italic">Je zit nog niet in een poule.</p>
                            ) : (
                                groups.map(group => (
                                    <button
                                        key={group.id}
                                        onClick={() => toggleGroupSelection(group.id)}
                                        className={clsx(
                                            "w-full p-3 rounded-xl border flex items-center justify-between transition-all",
                                            selectedGroups.includes(group.id)
                                                ? "bg-neon-purple/20 border-neon-purple text-white"
                                                : "bg-gray-800 border-white/5 text-gray-400 hover:bg-gray-700"
                                        )}
                                    >
                                        <span className="font-medium">{group.name}</span>
                                        {selectedGroups.includes(group.id) && <CheckCircle2 className="w-5 h-5 text-neon-purple" />}
                                    </button>
                                ))
                            )}
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setShowShareModal(false)} className="flex-1 py-3 bg-gray-800 text-gray-300 rounded-xl font-medium hover:bg-gray-700">Annuleren</button>
                            <button onClick={handleShare} className="flex-1 py-3 bg-neon-purple text-white rounded-xl font-bold hover:bg-neon-purple/80 shadow-lg shadow-neon-purple/20">
                                Opslaan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Hint Modal */}
            {showAddHintModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
                    <div className="bg-gray-900 border border-neon-purple rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
                        <h3 className="text-white font-bold flex items-center gap-2 text-lg">
                            <PlusCircle className="w-6 h-6 text-neon-purple" />
                            Hint(s) Toevoegen
                        </h3>
                        <p className="text-sm text-gray-400">
                            Voeg één of meerdere hints toe. Gebruik een nieuwe regel voor elke hint.
                        </p>

                        {/* Episode Selector */}
                        <div className="relative group">
                            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar pr-8">
                                {['Aflevering 1', 'Aflevering 2', 'Aflevering 3', 'Aflevering 4', 'Aflevering 5', 'Aflevering 6', 'Aflevering 7', 'Aflevering 8'].map((ep) => (
                                    <button
                                        key={ep}
                                        onClick={() => setSelectedEpisode(ep)}
                                        className={clsx(
                                            "px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors border flex-shrink-0",
                                            selectedEpisode === ep
                                                ? "bg-neon-purple text-white border-neon-purple"
                                                : "bg-gray-800 text-gray-400 border-gray-700 hover:border-gray-500"
                                        )}
                                    >
                                        {ep}
                                    </button>
                                ))}
                            </div>
                            <div className="absolute right-0 top-0 bottom-2 w-12 bg-gradient-to-l from-gray-900 to-transparent pointer-events-none flex items-center justify-end pr-1">
                                <ChevronRight className="w-4 h-4 text-gray-400 animate-pulse" />
                            </div>
                        </div>

                        <div className="relative">
                            <textarea
                                value={newHint}
                                onChange={(e) => setNewHint(e.target.value)}
                                className="w-full h-32 bg-black/50 border border-gray-700 rounded-xl p-4 text-white text-sm focus:border-neon-purple outline-none resize-none"
                                placeholder="Typ hier je hint(s)..."
                                autoFocus
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    setShowAddHintModal(false);
                                    setShowSmartInput(true);
                                }}
                                className="absolute bottom-3 right-3 p-2 bg-gray-800 rounded-lg text-neon-purple hover:bg-neon-purple/20 transition-colors text-xs flex items-center gap-1"
                            >
                                <Wand2 className="w-3 h-3" /> AI
                            </button>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowAddHintModal(false)}
                                className="flex-1 py-3 bg-gray-800 text-gray-300 rounded-xl font-medium hover:bg-gray-700"
                            >
                                Annuleren
                            </button>
                            <button
                                onClick={handleAddHint}
                                disabled={!newHint.trim()}
                                className="flex-1 py-3 bg-neon-purple text-white rounded-xl font-bold hover:bg-neon-purple/80 disabled:opacity-50 shadow-lg shadow-neon-purple/20"
                            >
                                Toevoegen
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Smart Hint Modal */}
            {showSmartInput && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
                    <div className="bg-gray-900 border border-neon-purple rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
                        <h3 className="text-white font-bold flex items-center gap-2 text-lg">
                            <Wand2 className="w-6 h-6 text-neon-purple" />
                            Slimme Hint Extractie
                        </h3>
                        <p className="text-sm text-gray-400">Plak hier een tekst of verhaal. De AI haalt de hints er voor je uit!</p>
                        <textarea
                            value={smartText}
                            onChange={(e) => setSmartText(e.target.value)}
                            className="w-full h-48 bg-black/50 border border-gray-700 rounded-xl p-4 text-white text-sm focus:border-neon-purple outline-none resize-none"
                            placeholder="Plak tekst hier..."
                        />
                        <div className="flex gap-3">
                            <button onClick={() => setShowSmartInput(false)} className="flex-1 py-3 bg-gray-800 text-gray-300 rounded-xl font-medium hover:bg-gray-700">Annuleren</button>
                            <button onClick={handleSmartExtract} disabled={!smartText.trim() || isExtracting} className="flex-1 py-3 bg-neon-purple text-white rounded-xl font-bold hover:bg-neon-purple/80 disabled:opacity-50 flex items-center justify-center gap-2">
                                {isExtracting ? <span className="animate-pulse">Analyseren...</span> : <><Sparkles className="w-4 h-4" /> Extraheer Hints</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NoteDetail;
