import React, { useState, useEffect } from 'react';
import { useParticipants } from '../hooks/useParticipants';
import { useAllNotes } from '../hooks/useNotes';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HelpCircle, LayoutGrid, List as ListIcon, ArrowUpDown, Lightbulb, User } from 'lucide-react';
import clsx from 'clsx';

import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { Season } from '../types';

type SortKey = 'costumeName' | 'celebrityName' | 'hints' | 'suspects';
type SortDirection = 'asc' | 'desc';

const Notes: React.FC = () => {
    const { participants, loading: participantsLoading } = useParticipants();
    const { notes, loading: notesLoading } = useAllNotes();
    const [activeSeasonLabel, setActiveSeasonLabel] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
    const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({
        key: 'costumeName',
        direction: 'asc'
    });

    useEffect(() => {
        const fetchActiveSeason = async () => {
            try {
                const q = query(collection(db, 'seasons'), where('isActive', '==', true));
                const snapshot = await getDocs(q);
                if (!snapshot.empty) {
                    const season = snapshot.docs[0].data() as Season;
                    setActiveSeasonLabel(season.label);
                }
            } catch (error) {
                console.error("Error fetching active season:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchActiveSeason();
    }, []);

    const handleSort = (key: SortKey) => {
        setSortConfig(current => ({
            key,
            direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    if (participantsLoading || loading || notesLoading) return <div className="p-4 text-center text-neon-cyan animate-pulse">Bord laden...</div>;

    const filteredParticipants = activeSeasonLabel
        ? participants.filter(p => p.seasonId === activeSeasonLabel)
        : participants;

    // Merge participants with note counts
    const participantsWithCounts = filteredParticipants.map(p => {
        const note = notes.find(n => n.id === p.id);
        return {
            ...p,
            hintCount: note?.entries?.length || 0,
            suspectCount: note?.suspects?.length || 0
        };
    });

    // Sort
    const sortedParticipants = [...participantsWithCounts].sort((a, b) => {
        const direction = sortConfig.direction === 'asc' ? 1 : -1;

        switch (sortConfig.key) {
            case 'costumeName':
                return a.costumeName.localeCompare(b.costumeName) * direction;
            case 'celebrityName':
                return ((a.celebrityName || '').localeCompare(b.celebrityName || '')) * direction;
            case 'hints':
                return (a.hintCount - b.hintCount) * direction;
            case 'suspects':
                return (a.suspectCount - b.suspectCount) * direction;
            default:
                return 0;
        }
    });

    return (
        <div className="pb-24">
            <header className="mt-6 mb-6 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-white">Onderzoeksbord</h1>
                    <p className="text-gray-400 text-sm">
                        {activeSeasonLabel ? `Seizoen: ${activeSeasonLabel}` : 'Selecteer een verdachte om notities te zien.'}
                    </p>
                </div>
                <div className="flex bg-gray-800 rounded-lg p-1 border border-white/10">
                    <button
                        onClick={() => setViewMode('grid')}
                        className={`p-2 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                    >
                        <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setViewMode('list')}
                        className={`p-2 rounded-md transition-colors ${viewMode === 'list' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                    >
                        <ListIcon className="w-4 h-4" />
                    </button>
                </div>
            </header>

            {sortedParticipants.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                    Geen deelnemers gevonden voor het actieve seizoen.
                </div>
            ) : (
                <>
                    {viewMode === 'grid' ? (
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                            {sortedParticipants.map((p) => (
                                <Link key={p.id} to={`/notes/${p.id}`}>
                                    <motion.div
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        className="flex flex-col items-center"
                                    >
                                        <div className={clsx(
                                            "relative w-full aspect-square rounded-full overflow-hidden border-4 shadow-xl group transition-all duration-300",
                                            p.isRevealed
                                                ? "border-neon-cyan shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                                                : "border-white/20 hover:border-neon-purple/50"
                                        )}>
                                            {/* Image */}
                                            {p.imageUrl ? (
                                                <img
                                                    src={p.imageUrl}
                                                    alt={p.costumeName}
                                                    className={clsx(
                                                        "w-full h-full object-cover transition-all duration-500",
                                                        p.isRevealed ? "scale-110 brightness-75 grayscale-[0.3]" : "group-hover:scale-110"
                                                    )}
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
                                                    <HelpCircle className="w-12 h-12 text-gray-600" />
                                                </div>
                                            )}

                                            {/* Counts Overlay (Top Left) */}
                                            <div className="absolute top-3 left-3 flex flex-col gap-1 z-20">
                                                {p.hintCount > 0 && (
                                                    <div className="bg-black/80 backdrop-blur-md rounded-full px-2 py-1 flex items-center gap-1 border border-white/10 shadow-lg">
                                                        <Lightbulb className="w-3 h-3 text-yellow-400" />
                                                        <span className="text-[10px] font-bold text-white">{p.hintCount}</span>
                                                    </div>
                                                )}
                                                {p.suspectCount > 0 && (
                                                    <div className="bg-black/80 backdrop-blur-md rounded-full px-2 py-1 flex items-center gap-1 border border-white/10 shadow-lg">
                                                        <User className="w-3 h-3 text-neon-pink" />
                                                        <span className="text-[10px] font-bold text-white">{p.suspectCount}</span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Gradient Overlay & Text */}
                                            <div className="absolute bottom-0 inset-x-0 h-2/3 bg-gradient-to-t from-black via-black/60 to-transparent flex flex-col justify-end items-center pb-6 px-2 z-10">
                                                {p.isRevealed && (
                                                    <span className="text-neon-cyan text-[10px] font-bold uppercase tracking-wider mb-1 animate-pulse drop-shadow-md">
                                                        {p.celebrityName}
                                                    </span>
                                                )}
                                                <div className="bg-black text-white px-3 py-1 font-mono text-xs sm:text-sm font-bold uppercase tracking-widest -rotate-2 shadow-lg border border-white/20 transform hover:scale-105 transition-transform duration-200">
                                                    {p.costumeName}
                                                </div>
                                            </div>

                                            {/* "Onthuld" Stamp Overlay */}
                                            {p.isRevealed && (
                                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                                                    <div className="border-2 border-neon-cyan text-neon-cyan px-2 py-1 font-black text-xs sm:text-sm uppercase tracking-[0.2em] -rotate-12 shadow-[0_0_15px_rgba(6,182,212,0.5)] bg-black/30 backdrop-blur-[1px]">
                                                        Onthuld
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-gray-800/50 rounded-xl border border-white/10 overflow-hidden">
                            <table className="w-full text-left text-sm text-gray-400">
                                <thead className="bg-gray-900/50 text-xs uppercase font-medium text-gray-500">
                                    <tr>
                                        <th
                                            className="px-4 py-3 cursor-pointer hover:text-white transition-colors"
                                            onClick={() => handleSort('costumeName')}
                                        >
                                            <div className="flex items-center gap-1">
                                                Pak <ArrowUpDown className="w-3 h-3" />
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-3 cursor-pointer hover:text-white transition-colors"
                                            onClick={() => handleSort('celebrityName')}
                                        >
                                            <div className="flex items-center gap-1">
                                                BN'er <ArrowUpDown className="w-3 h-3" />
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-3 cursor-pointer hover:text-white transition-colors text-center"
                                            onClick={() => handleSort('hints')}
                                        >
                                            <div className="flex items-center justify-center gap-1">
                                                <Lightbulb className="w-3 h-3" /> <ArrowUpDown className="w-3 h-3" />
                                            </div>
                                        </th>
                                        <th
                                            className="px-4 py-3 cursor-pointer hover:text-white transition-colors text-center"
                                            onClick={() => handleSort('suspects')}
                                        >
                                            <div className="flex items-center justify-center gap-1">
                                                <User className="w-3 h-3" /> <ArrowUpDown className="w-3 h-3" />
                                            </div>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {sortedParticipants.map((p) => (
                                        <tr key={p.id} className="hover:bg-white/5 transition-colors group relative">
                                            <td className="px-4 py-3">
                                                <Link to={`/notes/${p.id}`} className="absolute inset-0 z-10" />
                                                <div className="flex items-center gap-3 relative z-0">
                                                    {p.imageUrl ? (
                                                        <img src={p.imageUrl} alt={p.costumeName} className="w-8 h-8 rounded-full object-cover border border-white/10" />
                                                    ) : (
                                                        <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-xs">?</div>
                                                    )}
                                                    <span className="font-medium text-white group-hover:text-neon-purple transition-colors">{p.costumeName}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                {p.isRevealed ? (
                                                    <span className="text-neon-cyan">{p.celebrityName}</span>
                                                ) : (
                                                    <span className="text-gray-600 italic">-</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                {p.hintCount > 0 ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                                                        {p.hintCount}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-600">-</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                {p.suspectCount > 0 ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-neon-pink/10 text-neon-pink border border-neon-pink/20">
                                                        {p.suspectCount}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-600">-</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default Notes;
