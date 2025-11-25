import React, { useState, useEffect } from 'react';
import { useParticipants } from '../hooks/useParticipants';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, CheckCircle, LayoutGrid, List as ListIcon, ArrowUpDown, Users, Eye, EyeOff, Trophy, Clock, Vote, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { Season } from '../types';

type SortKey = 'costumeName' | 'celebrityName' | 'status';
type SortDirection = 'asc' | 'desc';

const Home: React.FC = () => {
    const { participants, loading: participantsLoading } = useParticipants();
    const [activeSeason, setActiveSeason] = useState<Season | null>(null);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [showSpoilers, setShowSpoilers] = useState(false);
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
                    const seasonData = snapshot.docs[0].data() as Season;
                    setActiveSeason(seasonData);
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

    const nextEpisode = activeSeason?.episodes?.find(e => new Date(e.date) > new Date());
    const nextEpisodeDate = nextEpisode?.date;
    const nextEpisodeTime = nextEpisode?.time || '20:00';

    if (participantsLoading || loading) {
        return <div className="flex justify-center items-center h-64 text-neon-cyan animate-pulse">Onderzoeksdata laden...</div>;
    }

    // Filter by active season
    const seasonParticipants = activeSeason
        ? participants.filter(p => p.seasonId === activeSeason.id || p.seasonId === activeSeason.label)
        : participants;

    const activeMysteries = seasonParticipants.filter(p => !p.isRevealed);
    const revealed = seasonParticipants.filter(p => p.isRevealed);

    // Sort participants
    const sortedParticipants = [...seasonParticipants].sort((a, b) => {
        const direction = sortConfig.direction === 'asc' ? 1 : -1;

        switch (sortConfig.key) {
            case 'costumeName':
                return a.costumeName.localeCompare(b.costumeName) * direction;
            case 'celebrityName':
                return ((a.celebrityName || '').localeCompare(b.celebrityName || '')) * direction;
            case 'status':
                return (Number(a.isRevealed) - Number(b.isRevealed)) * direction;
            default:
                return 0;
        }
    });

    return (
        <div className="pb-24 space-y-12">
            {/* Hero Section */}
            <section className="relative -mx-4 px-4 pt-8 pb-12 bg-gray-900 overflow-hidden min-h-[300px] flex flex-col justify-center">
                {activeSeason?.bannerUrl ? (
                    <>
                        <div
                            className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
                            style={{ backgroundImage: `url(${activeSeason.bannerUrl})` }}
                        />
                        <div className="absolute inset-0 z-0 bg-gradient-to-b from-gray-900/80 via-gray-900/60 to-gray-900" />
                    </>
                ) : (
                    <div className="absolute inset-0 z-0 bg-gradient-to-br from-purple-900/50 via-gray-900 to-gray-900" />
                )}

                <div className="relative z-10 text-center space-y-4 max-w-2xl mx-auto">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-sm font-medium text-neon-cyan shadow-[0_0_15px_rgba(6,182,212,0.3)]">
                        <Sparkles className="w-4 h-4" />
                        <span>{activeSeason?.label || 'Seizoen 2024'}</span>
                    </div>

                    <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight drop-shadow-2xl">
                        MASKED SINGER
                        <span className="block text-transparent bg-clip-text bg-gradient-to-r from-neon-pink to-neon-cyan text-5xl md:text-7xl mt-2">
                            DETECTIVE
                        </span>
                    </h1>

                    {activeSeason?.startDate && activeSeason?.finaleDate && (
                        <p className="text-gray-400 font-medium text-lg">
                            {new Date(activeSeason.startDate).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })} - {new Date(activeSeason.finaleDate).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}
                        </p>
                    )}

                    {/* Compact Next Episode */}
                    {nextEpisodeDate && (
                        <div className="inline-flex items-center gap-3 px-4 py-2 bg-gray-800/80 backdrop-blur-sm rounded-full border border-white/10 text-sm text-gray-300 mt-4">
                            <Clock className="w-4 h-4 text-neon-pink" />
                            <span>Volgende aflevering:</span>
                            <span className="text-white font-bold">
                                {new Date(nextEpisodeDate).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}
                            </span>
                            <span className="text-neon-cyan font-mono">
                                {nextEpisodeTime} uur
                            </span>
                        </div>
                    )}
                </div>
            </section>

            {/* Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-800/50 p-4 rounded-xl border border-white/5 flex items-center gap-4">
                    <div className="p-3 bg-neon-pink/10 rounded-lg text-neon-pink">
                        <Vote className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="font-bold text-white">Raad Mee</h3>
                        <p className="text-sm text-gray-400">Voorspel wie er achter de maskers zit</p>
                    </div>
                </div>
                <div className="bg-gray-800/50 p-4 rounded-xl border border-white/5 flex items-center gap-4">
                    <div className="p-3 bg-neon-cyan/10 rounded-lg text-neon-cyan">
                        <Users className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="font-bold text-white">Speel Samen</h3>
                        <p className="text-sm text-gray-400">Nodig vrienden uit en vergelijk scores</p>
                    </div>
                </div>
                <div className="bg-gray-800/50 p-4 rounded-xl border border-white/5 flex items-center gap-4">
                    <div className="p-3 bg-purple-500/10 rounded-lg text-purple-400">
                        <Trophy className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="font-bold text-white">Statistieken</h3>
                        <p className="text-sm text-gray-400">Bekijk wie de meeste stemmen heeft</p>
                    </div>
                </div>
            </div>

            {/* Stats & Participants Header */}
            <section className="space-y-6">
                <div className="flex flex-col md:flex-row justify-between items-end gap-4 border-b border-white/10 pb-4">
                    <div>
                        <h2 className="text-2xl font-bold text-white mb-2">Deelnemers</h2>
                        <div className="flex gap-4 text-sm">
                            <div className="flex items-center gap-2 text-gray-400">
                                <span className="w-2 h-2 rounded-full bg-gray-500" />
                                <span>{activeMysteries.length} Mysterieuze</span>
                            </div>
                            <div className="flex items-center gap-2 text-neon-cyan">
                                <span className="w-2 h-2 rounded-full bg-neon-cyan" />
                                <span>{revealed.length} Onthuld</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setShowSpoilers(!showSpoilers)}
                            className={clsx(
                                "flex items-center gap-2 px-4 py-2 rounded-lg border transition-all text-sm font-medium",
                                showSpoilers
                                    ? "bg-neon-cyan/10 border-neon-cyan text-neon-cyan"
                                    : "bg-gray-800 border-white/10 text-gray-400 hover:text-white"
                            )}
                        >
                            {showSpoilers ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                            {showSpoilers ? 'Verberg Onthullingen' : 'Toon Onthullingen'}
                        </button>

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
                    </div>
                </div>

                {seasonParticipants.length === 0 ? (
                    <div className="text-center py-12 bg-white/5 rounded-xl border border-white/5 border-dashed">
                        <p className="text-gray-500">Nog geen deelnemers bekend voor dit seizoen.</p>
                    </div>
                ) : (
                    <>
                        {viewMode === 'grid' ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-8 row-gap-12">
                                <AnimatePresence>
                                    {sortedParticipants.map((p) => (
                                        <Link key={p.id} to={`/notes/${p.id}`}>
                                            <motion.div
                                                layout
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                whileHover={{ y: -5 }}
                                                className="flex flex-col items-center group relative pt-8"
                                            >
                                                <div className={clsx(
                                                    "relative w-40 h-40 md:w-48 md:h-48 rounded-full overflow-hidden border-4 transition-all duration-300 shadow-2xl",
                                                    p.isRevealed && showSpoilers
                                                        ? "border-neon-pink shadow-[0_0_30px_rgba(236,72,153,0.4)]"
                                                        : "border-gray-700 group-hover:border-neon-cyan"
                                                )}>
                                                    {p.imageUrl ? (
                                                        <img
                                                            src={p.imageUrl}
                                                            alt={p.costumeName}
                                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center bg-gray-800">
                                                            <HelpCircle className="w-16 h-16 text-gray-700" />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Labels Container - Positioned to overlap bottom of image */}
                                                <div className="absolute -bottom-4 flex flex-col items-center gap-1 z-20 w-full pointer-events-none">
                                                    {/* Revealed Identity Tag - Only when spoilers are ON */}
                                                    {p.isRevealed && showSpoilers && (
                                                        <span className="px-4 py-1 bg-neon-pink text-white text-sm font-black uppercase tracking-widest transform rotate-2 shadow-lg border-2 border-white/20">
                                                            {p.celebrityName}
                                                        </span>
                                                    )}

                                                    {/* Costume Name Label - Label Gun Style */}
                                                    <span className="px-6 py-2 bg-gray-900 text-white text-lg font-black uppercase tracking-widest transform -rotate-2 shadow-xl border-2 border-white/10 group-hover:bg-neon-cyan group-hover:text-black group-hover:border-neon-cyan transition-colors">
                                                        {p.costumeName}
                                                    </span>
                                                </div>
                                            </motion.div>
                                        </Link>
                                    ))}
                                </AnimatePresence>
                            </div>
                        ) : (
                            <div className="bg-gray-800/50 rounded-xl border border-white/10 overflow-hidden">
                                <table className="w-full text-left text-sm text-gray-400">
                                    <thead className="bg-gray-900/50 text-xs uppercase font-medium text-gray-500">
                                        <tr>
                                            <th className="px-4 py-3 cursor-pointer hover:text-white" onClick={() => handleSort('costumeName')}>
                                                <div className="flex items-center gap-1">Pak <ArrowUpDown className="w-3 h-3" /></div>
                                            </th>
                                            <th className="px-4 py-3 cursor-pointer hover:text-white" onClick={() => handleSort('celebrityName')}>
                                                <div className="flex items-center gap-1">BN'er <ArrowUpDown className="w-3 h-3" /></div>
                                            </th>
                                            <th className="px-4 py-3 text-right cursor-pointer hover:text-white" onClick={() => handleSort('status')}>
                                                <div className="flex items-center justify-end gap-1">Status <ArrowUpDown className="w-3 h-3" /></div>
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {sortedParticipants.map((p) => (
                                            <tr key={p.id} className="hover:bg-white/5 transition-colors">
                                                <td className="px-4 py-3 font-medium text-white">
                                                    <Link to={`/notes/${p.id}`} className="flex items-center gap-3 hover:text-neon-purple transition-colors">
                                                        {p.imageUrl ? (
                                                            <img src={p.imageUrl} className="w-8 h-8 rounded-full object-cover" alt="" />
                                                        ) : (
                                                            <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-xs">?</div>
                                                        )}
                                                        {p.costumeName}
                                                    </Link>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {p.isRevealed ? (
                                                        showSpoilers ? (
                                                            <span className="text-neon-cyan font-medium">{p.celebrityName}</span>
                                                        ) : (
                                                            <span className="text-gray-600 italic select-none cursor-help" title="Klik op 'Toon Onthullingen' om te zien">
                                                                Verborgen
                                                            </span>
                                                        )
                                                    ) : (
                                                        <span className="text-gray-700">-</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    {p.isRevealed ? (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20">
                                                            <CheckCircle className="w-3 h-3" /> Onthuld
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-gray-700 text-gray-400 border border-white/5">
                                                            <HelpCircle className="w-3 h-3" /> Mysterie
                                                        </span>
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
            </section>

            {/* Season Info Section */}
            <section className="mt-48 mb-32">
                <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Image */}
                        <div className="relative h-64 md:h-auto">
                            <img
                                src={activeSeason?.aboutImageUrl || '/MaskedSingerJury-2025.jpeg'}
                                alt="The Masked Singer Jury"
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-gray-900/60 md:to-gray-900/80" />
                        </div>

                        {/* Content */}
                        <div className="p-8 md:p-12 flex flex-col justify-center">
                            <h2 className="text-3xl md:text-4xl font-black text-white mb-6 leading-tight">
                                {activeSeason?.aboutTitle || 'Over The Masked Singer'}
                            </h2>
                            <p className="text-gray-300 text-lg leading-relaxed whitespace-pre-line">
                                {activeSeason?.aboutDescription || 'In het gemaskerde tv-bal The Masked Singer gaan Gerard Joling, Monica Geuze, Buddy Vedder en Carlo Boszhard onder leiding van presentator Ruben Nicolai de strijd aan om erachter te komen welke BN\'ers in de pakken zitten.\n\nWil je niets missen rondom The Masked Singer 2025? Houd deze overzichtspagina in de gaten voor het laatste nieuws, verdenkingen, speculaties, onthullingen én meer! The Masked Singer is elke vrijdag om 20.00 uur te zien op RTL 4.'}
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;
