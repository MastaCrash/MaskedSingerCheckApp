import React, { useState } from 'react';
import { useParticipants } from '../hooks/useParticipants';
import { Link } from 'react-router-dom';
import { Search as SearchIcon, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

const Search: React.FC = () => {
    const { participants, loading } = useParticipants();
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState<'all' | 'active' | 'revealed'>('all');
    const [selectedSeason, setSelectedSeason] = useState<string>('all');

    // Get unique seasons from participants
    const seasons = Array.from(new Set(participants.map(p => p.seasonId))).filter(Boolean).sort();

    const filteredParticipants = participants.filter((p) => {
        const matchesSearch = p.costumeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (p.celebrityName && p.celebrityName.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesSeason = selectedSeason === 'all' || p.seasonId === selectedSeason;

        if (!matchesSeason) return false;
        if (filter === 'active') return matchesSearch && !p.isRevealed;
        if (filter === 'revealed') return matchesSearch && p.isRevealed;
        return matchesSearch;
    });

    return (
        <div className="pb-24 space-y-6">
            <header className="mt-6 sticky top-0 z-20 bg-gray-900/90 backdrop-blur-md py-4 -mx-4 px-4 border-b border-white/5">
                <h1 className="text-2xl font-bold text-white mb-4">Zoek Database</h1>

                <div className="relative">
                    <SearchIcon className="absolute top-3 left-3 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-neon-purple focus:border-transparent"
                        placeholder="Zoek pak of BN'er..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="flex gap-2 mt-4 overflow-x-auto pb-2 no-scrollbar items-center">
                    {/* Status Filters */}
                    {['alles', 'actief', 'onthuld'].map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f === 'alles' ? 'all' : f === 'actief' ? 'active' : 'revealed')}
                            className={`px-4 py-1.5 rounded-full text-xs font-medium capitalize whitespace-nowrap transition-colors ${(filter === 'all' && f === 'alles') || (filter === 'active' && f === 'actief') || (filter === 'revealed' && f === 'onthuld')
                                ? 'bg-neon-purple text-white'
                                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                                }`}
                        >
                            {f}
                        </button>
                    ))}

                    <div className="w-px h-6 bg-gray-700 mx-2" />

                    {/* Season Filter */}
                    <select
                        value={selectedSeason}
                        onChange={(e) => setSelectedSeason(e.target.value)}
                        className="bg-gray-800 text-gray-400 text-xs font-medium px-4 py-1.5 rounded-full border-none focus:ring-0 focus:outline-none hover:bg-gray-700 transition-colors cursor-pointer appearance-none"
                    >
                        <option value="all">Alle Seizoenen</option>
                        {seasons.map(s => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </div>
            </header>

            <div className="space-y-2">
                {loading ? (
                    <div className="text-center py-10 text-gray-500">Laden...</div>
                ) : filteredParticipants.length === 0 ? (
                    <div className="text-center py-10">
                        <p className="text-gray-500">Geen resultaten gevonden.</p>
                    </div>
                ) : (
                    filteredParticipants.map((p) => (
                        <Link key={p.id} to={`/notes/${p.id}`}>
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-white/5 border border-white/5 rounded-lg p-4 flex items-center justify-between hover:bg-white/10 transition-colors"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-full bg-gray-700 overflow-hidden flex-shrink-0">
                                        {p.imageUrl ? (
                                            <img src={p.imageUrl} alt={p.costumeName} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">?</div>
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white">{p.costumeName}</h3>
                                        <div className="flex items-center gap-2 text-xs">
                                            {p.isRevealed ? (
                                                <span className="text-neon-cyan font-medium">{p.celebrityName}</span>
                                            ) : (
                                                <span className="text-gray-400">Mysterie</span>
                                            )}
                                            <span className="text-gray-600">•</span>
                                            <span className="text-neon-purple">{p.seasonId}</span>
                                        </div>
                                    </div>
                                </div>
                                <ChevronRight className="w-5 h-5 text-gray-500" />
                            </motion.div>
                        </Link>
                    ))
                )}
            </div>
        </div>
    );
};

export default Search;
