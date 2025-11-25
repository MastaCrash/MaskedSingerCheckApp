import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGroupMemberNotes } from '../hooks/useGroups';
import { useParticipants } from '../hooks/useParticipants';
import { ArrowLeft, Lock, CheckCircle2, User } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useState, useEffect } from 'react';

const GroupMemberDetail: React.FC = () => {
    const { groupId, memberId } = useParams<{ groupId: string; memberId: string }>();
    const navigate = useNavigate();
    const { notes, loading: notesLoading } = useGroupMemberNotes(groupId || '', memberId || '');
    const { participants } = useParticipants();
    const [memberName, setMemberName] = useState('');

    useEffect(() => {
        const fetchMemberName = async () => {
            if (memberId) {
                const userDoc = await getDoc(doc(db, 'users', memberId));
                if (userDoc.exists()) {
                    setMemberName(userDoc.data().displayName || 'Onbekend');
                }
            }
        };
        fetchMemberName();
    }, [memberId]);

    // Filter participants for active season (assuming all fetched are active for now or filter logic exists)
    // For now, show all participants
    const sortedParticipants = [...participants].sort((a, b) => a.costumeName.localeCompare(b.costumeName));

    if (notesLoading) return <div className="p-8 text-center text-gray-500">Laden...</div>;

    return (
        <div className="pb-24 min-h-screen bg-gray-900 p-4 space-y-6">
            <header className="flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2 bg-gray-800 rounded-full text-white hover:bg-gray-700">
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                    <h1 className="text-xl font-bold text-white flex items-center gap-2">
                        <User className="w-5 h-5 text-neon-purple" />
                        {memberName}
                    </h1>
                    <p className="text-xs text-gray-400">Publiek Dossier</p>
                </div>
            </header>

            <div className="grid gap-4">
                {sortedParticipants.map(participant => {
                    const note = notes.find((n: any) => n.id === participant.id);
                    const topSuspect = note?.suspects?.filter((s: any) => !s.isExcluded)[0];
                    const isShared = !!note;

                    return (
                        <div key={participant.id} className="bg-gray-800 rounded-xl border border-white/10 overflow-hidden flex items-center p-3 gap-4">
                            {/* Avatar */}
                            <div className="w-12 h-12 rounded-full bg-gray-700 overflow-hidden flex-shrink-0 border-2 border-white/10">
                                {participant.imageUrl ? (
                                    <img src={participant.imageUrl} alt={participant.costumeName} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">?</div>
                                )}
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                                <h3 className="font-bold text-white text-sm">{participant.costumeName}</h3>

                                {participant.isRevealed ? (
                                    <div className="flex items-center gap-1 text-neon-cyan text-xs font-bold mt-0.5">
                                        <CheckCircle2 className="w-3 h-3" />
                                        {participant.celebrityName}
                                    </div>
                                ) : isShared && topSuspect ? (
                                    <div className="text-neon-purple text-sm font-medium mt-0.5">
                                        Verdenkt: <span className="font-bold">{topSuspect.name}</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-1 text-gray-500 text-xs mt-0.5 italic">
                                        <Lock className="w-3 h-3" />
                                        Geheim
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default GroupMemberDetail;
