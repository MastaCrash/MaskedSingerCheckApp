import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGroupDetails, useGroupSharedNotes } from '../hooks/useGroups';
import { useParticipants } from '../hooks/useParticipants';
import { SharedCharacterNotes } from '../components/SharedCharacterNotes';
import { ArrowLeft, Copy, Check, Trophy, User } from 'lucide-react';


const GroupDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { group, members, loading } = useGroupDetails(id || '');
    const { notes: sharedNotes, loading: sharedNotesLoading } = useGroupSharedNotes(id || '');
    const { participants } = useParticipants();
    const [copied, setCopied] = useState(false);
    const [activeTab, setActiveTab] = useState<'active' | 'revealed'>('active');

    const handleCopyCode = () => {
        if (group?.inviteCode) {
            navigator.clipboard.writeText(group.inviteCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    if (loading) return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">Laden...</div>;
    if (!group) return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">Groep niet gevonden</div>;

    // Filter shared notes based on active tab
    const filteredSharedNotes = sharedNotes.filter(note => {
        const participant = participants.find(p => p.id === note.id);
        if (!participant) return activeTab === 'active'; // Default to active if unknown
        return activeTab === 'active' ? !participant.isRevealed : participant.isRevealed;
    });

    const uniqueCharacterIds = Array.from(new Set(filteredSharedNotes.map(n => n.id)));

    return (
        <div className="min-h-screen bg-gray-900 pb-24 font-sans">
            {/* Header */}
            <div className="sticky top-0 z-30 bg-gray-900/80 backdrop-blur-md border-b border-white/5 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-gray-400 hover:text-white transition-colors">
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <span className="text-lg font-bold text-white">{group.name}</span>
                </div>

                {/* Invite Code - Compact */}
                <button
                    onClick={handleCopyCode}
                    className="flex items-center gap-2 bg-gray-800/50 hover:bg-gray-800 px-3 py-1.5 rounded-full border border-white/10 transition-all active:scale-95"
                >
                    <span className="text-xs text-gray-400 uppercase tracking-wider">Code:</span>
                    <span className="text-neon-cyan font-mono font-bold tracking-widest text-sm">{group.inviteCode}</span>
                    {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
                </button>
            </div>

            <div className="p-4 space-y-6">
                {/* Members Section */}
                <div>
                    <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                        <User className="w-5 h-5 text-neon-purple" />
                        Leden
                    </h2>
                    <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                        {members.map((member) => (
                            <button
                                key={member.id}
                                onClick={() => navigate(`/profile/${member.id}`)}
                                className="bg-gray-800/50 hover:bg-gray-800 border border-white/5 hover:border-neon-purple/50 rounded-xl p-3 flex flex-col items-center gap-2 transition-all group"
                            >
                                <div className="w-12 h-12 rounded-full bg-gray-700 overflow-hidden border-2 border-transparent group-hover:border-neon-purple transition-colors">
                                    {member.photoURL ? (
                                        <img src={member.photoURL} alt={member.displayName} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-gray-500">
                                            <User className="w-6 h-6" />
                                        </div>
                                    )}
                                </div>
                                <span className="text-sm font-medium text-gray-300 group-hover:text-white truncate w-full text-center">
                                    {member.displayName || 'Naamloos'}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Leaderboard */}
                <div>
                    <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-yellow-500" />
                        Stand
                    </h2>
                    <div className="bg-gray-800 rounded-xl border border-white/10 overflow-hidden">
                        {members.map((member, index) => (
                            <div key={member.id} className="p-4 flex items-center justify-between border-b border-white/5 last:border-0">
                                <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm
                                        ${index === 0 ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30' :
                                            index === 1 ? 'bg-gray-400/20 text-gray-400 border border-gray-400/30' :
                                                index === 2 ? 'bg-orange-700/20 text-orange-700 border border-orange-700/30' :
                                                    'bg-gray-800 text-gray-500 border border-white/5'
                                        }`}
                                    >
                                        {index + 1}
                                    </div>
                                    <div>
                                        <span className="text-white font-bold block">{member.displayName}</span>
                                        <span className="text-xs text-gray-500">{member.points} punten</span>
                                    </div>
                                </div>
                                {index === 0 && <Trophy className="w-5 h-5 text-yellow-500 opacity-50" />}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Shared Notes Feed */}
                <div>
                    <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                        <User className="w-5 h-5 text-neon-cyan" />
                        Recente Theorieën
                    </h2>

                    {/* Tabs */}
                    <div className="flex p-1 bg-gray-800 rounded-xl mb-4">
                        <button
                            onClick={() => setActiveTab('active')}
                            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === 'active'
                                ? 'bg-gray-700 text-white shadow-lg'
                                : 'text-gray-400 hover:text-gray-200'
                                }`}
                        >
                            Actief
                        </button>
                        <button
                            onClick={() => setActiveTab('revealed')}
                            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === 'revealed'
                                ? 'bg-gray-700 text-white shadow-lg'
                                : 'text-gray-400 hover:text-gray-200'
                                }`}
                        >
                            Onthuld
                        </button>
                    </div>

                    {sharedNotesLoading ? (
                        <div className="text-center py-8 text-gray-500 animate-pulse">Theorieën laden...</div>
                    ) : uniqueCharacterIds.length === 0 ? (
                        <div className="text-center py-8 bg-white/5 rounded-xl border border-white/5 border-dashed">
                            <p className="text-gray-500 text-sm">
                                {activeTab === 'active'
                                    ? 'Geen theorieën over actieve karakters.'
                                    : 'Geen theorieën over onthulde karakters.'}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Group notes by character ID (which is the note ID) */}
                            {uniqueCharacterIds.map(characterId => {
                                const characterNotes = filteredSharedNotes.filter(n => n.id === characterId);
                                const participant = participants.find(p => p.id === characterId);
                                const costumeName = participant?.costumeName || characterNotes[0].costumeName || 'Onbekend';

                                return (
                                    <SharedCharacterNotes
                                        key={characterId}
                                        characterId={characterId}
                                        costumeName={costumeName}
                                        imageUrl={participant?.imageUrl}
                                        notes={characterNotes}
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default GroupDetail;
