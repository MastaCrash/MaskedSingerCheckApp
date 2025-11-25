import React, { useState } from 'react';
import { useGroups } from '../hooks/useGroups';
import { Link } from 'react-router-dom';
import { Users, Plus, LogIn, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const Groups: React.FC = () => {
    const { groups, loading, createGroup, joinGroup } = useGroups();
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [newGroupName, setNewGroupName] = useState('');
    const [inviteCodeInput, setInviteCodeInput] = useState('');
    const [error, setError] = useState('');

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newGroupName.trim()) return;
        try {
            await createGroup(newGroupName);
            setShowCreateModal(false);
            setNewGroupName('');
        } catch (err) {
            setError('Kon groep niet aanmaken.');
        }
    };

    const handleJoin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inviteCodeInput.trim()) return;
        try {
            await joinGroup(inviteCodeInput.toUpperCase());
            setShowJoinModal(false);
            setInviteCodeInput('');
            setError('');
        } catch (err: any) {
            setError(err.message || 'Kon niet lid worden van groep.');
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Laden...</div>;

    return (
        <div className="pb-24 min-h-screen bg-gray-900 p-4 space-y-6">
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white">Mijn Poules</h1>
                    <p className="text-gray-400 text-sm">Speel mee met vrienden</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowJoinModal(true)}
                        className="p-2 bg-gray-800 rounded-lg border border-white/10 text-neon-cyan hover:bg-gray-700 transition-colors"
                        title="Deelnemen aan poule"
                    >
                        <LogIn className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="p-2 bg-neon-purple rounded-lg text-white shadow-lg shadow-neon-purple/20 hover:bg-neon-purple/80 transition-colors"
                        title="Nieuwe poule maken"
                    >
                        <Plus className="w-5 h-5" />
                    </button>
                </div>
            </header>

            {/* Groups List */}
            <div className="space-y-4">
                <h2 className="text-white font-bold flex items-center gap-2">
                    <Users className="w-5 h-5 text-neon-pink" />
                    Jouw Groepen
                </h2>

                {groups.length === 0 ? (
                    <div className="text-center py-12 bg-white/5 rounded-xl border border-white/5 border-dashed">
                        <p className="text-gray-500">Je zit nog niet in een poule.</p>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {groups.map(group => (
                            <Link key={group.id} to={`/groups/${group.id}`}>
                                <motion.div
                                    whileHover={{ scale: 1.02 }}
                                    className="bg-gray-800 p-4 rounded-xl border border-white/10 flex justify-between items-center group"
                                >
                                    <div>
                                        <h3 className="font-bold text-white text-lg">{group.name}</h3>
                                        <p className="text-xs text-gray-500">{group.memberIds.length} leden</p>
                                    </div>
                                    <ArrowRight className="w-5 h-5 text-gray-600 group-hover:text-neon-cyan transition-colors" />
                                </motion.div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>

            {/* Create Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-gray-900 border border-white/10 rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
                        <h3 className="text-white font-bold text-lg">Nieuwe Poule Maken</h3>
                        <input
                            type="text"
                            value={newGroupName}
                            onChange={(e) => setNewGroupName(e.target.value)}
                            placeholder="Naam van de groep"
                            className="w-full bg-black/50 border border-gray-700 rounded-xl p-3 text-white focus:border-neon-purple outline-none"
                            autoFocus
                        />
                        <div className="flex gap-3">
                            <button onClick={() => setShowCreateModal(false)} className="flex-1 py-3 bg-gray-800 text-gray-300 rounded-xl font-medium">Annuleren</button>
                            <button onClick={handleCreate} disabled={!newGroupName.trim()} className="flex-1 py-3 bg-neon-purple text-white rounded-xl font-bold">Aanmaken</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Join Modal */}
            {showJoinModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-gray-900 border border-white/10 rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
                        <h3 className="text-white font-bold text-lg">Deelnemen aan Poule</h3>
                        <p className="text-sm text-gray-400">Voer de 6-letterige code in die je hebt gekregen.</p>
                        <input
                            type="text"
                            value={inviteCodeInput}
                            onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                            placeholder="CODE"
                            maxLength={6}
                            className="w-full bg-black/50 border border-gray-700 rounded-xl p-3 text-white text-center font-mono text-2xl tracking-widest focus:border-neon-cyan outline-none uppercase"
                            autoFocus
                        />
                        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                        <div className="flex gap-3">
                            <button onClick={() => { setShowJoinModal(false); setError(''); }} className="flex-1 py-3 bg-gray-800 text-gray-300 rounded-xl font-medium">Annuleren</button>
                            <button onClick={handleJoin} disabled={inviteCodeInput.length < 6} className="flex-1 py-3 bg-neon-cyan text-black rounded-xl font-bold">Deelnemen</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Groups;
