import React, { useState, useEffect } from 'react';
import { doc, updateDoc, collection, addDoc, getDocs, query, where, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../services/firebase';
import type { Season, Participant, Episode } from '../../types';
import { Save, ArrowLeft, Upload, Plus, Trash2, Image as ImageIcon, List, Edit, X } from 'lucide-react';
import { useStorage } from '../../hooks/useStorage';

interface AdminSeasonDetailProps {
    season: Season;
    onBack: () => void;
    onUpdate: () => void;
}

const AdminSeasonDetail: React.FC<AdminSeasonDetailProps> = ({ season, onBack, onUpdate }) => {
    const [form, setForm] = useState<Season>(season);
    const [participants, setParticipants] = useState<Participant[]>([]);
    const [loadingParticipants, setLoadingParticipants] = useState(false);

    // Participant Form States
    const [newParticipantName, setNewParticipantName] = useState('');
    const [newParticipantImage, setNewParticipantImage] = useState('');
    const [bulkParticipantsInput, setBulkParticipantsInput] = useState('');
    const [showBulkAdd, setShowBulkAdd] = useState(false);
    const [editingParticipantId, setEditingParticipantId] = useState<string | null>(null);
    const [participantEditForm, setParticipantEditForm] = useState<Partial<Participant>>({});

    const { uploadImage } = useStorage();
    const [uploadingFor, setUploadingFor] = useState<string | null>(null);

    useEffect(() => {
        fetchParticipants();
    }, [season.id]);

    const fetchParticipants = async () => {
        setLoadingParticipants(true);
        try {
            // We filter by seasonId matching the season label (legacy) or ID
            // Ideally we should migrate to IDs, but for now let's check both or just label as per existing code
            // The existing code used season.label as seasonId for participants
            const q = query(collection(db, 'participants'), where('seasonId', '==', season.label));
            const snapshot = await getDocs(q);
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Participant));
            data.sort((a, b) => a.costumeName.localeCompare(b.costumeName));
            setParticipants(data);
        } catch (error) {
            console.error("Error fetching participants:", error);
        } finally {
            setLoadingParticipants(false);
        }
    };

    const handleSaveSeason = async () => {
        try {
            const docRef = doc(db, 'seasons', season.id);
            await updateDoc(docRef, form as any);
            alert('Seizoen opgeslagen!');
            onUpdate();
        } catch (error) {
            console.error("Error updating season:", error);
            alert("Fout bij opslaan");
        }
    };

    const generateEpisodes = () => {
        if (!form.startDate || !form.finaleDate) return;

        const start = new Date(form.startDate);
        const end = new Date(form.finaleDate);
        const episodes: Episode[] = [];
        let current = new Date(start);
        let count = 1;

        while (current <= end) {
            const isFinale = current.getTime() === end.getTime();
            episodes.push({
                date: current.toISOString().split('T')[0],
                label: isFinale ? 'Finale' : `Aflevering ${count}`,
                time: '20:00'
            });

            if (form.frequency === 'daily') {
                current.setDate(current.getDate() + 1);
            } else {
                current.setDate(current.getDate() + 7);
            }
            count++;
        }

        // Ensure finale is included
        const lastEpisode = episodes[episodes.length - 1];
        if (lastEpisode && lastEpisode.date !== form.finaleDate) {
            episodes.push({
                date: form.finaleDate,
                label: 'Finale',
                time: '20:00'
            });
        }

        setForm(prev => ({ ...prev, episodes }));
    };

    const handleAddParticipant = async () => {
        if (!newParticipantName.trim()) return;
        try {
            await addDoc(collection(db, 'participants'), {
                costumeName: newParticipantName,
                celebrityName: null,
                seasonId: season.label, // Linking by label as per existing convention
                isRevealed: false,
                imageUrl: newParticipantImage || 'https://ui-avatars.com/api/?name=Mask&background=random&color=fff&size=200'
            });
            setNewParticipantName('');
            setNewParticipantImage('');
            fetchParticipants();
        } catch (error) {
            console.error("Error adding participant:", error);
        }
    };

    const handleBulkAddParticipants = async () => {
        if (!bulkParticipantsInput.trim()) return;
        const names = bulkParticipantsInput.split('\n').map(n => n.trim()).filter(n => n);
        if (names.length === 0) return;

        if (!window.confirm(`Je staat op het punt ${names.length} deelnemers toe te voegen. Doorgaan?`)) return;

        try {
            const batch = writeBatch(db);
            names.forEach(name => {
                const docRef = doc(collection(db, 'participants'));
                batch.set(docRef, {
                    costumeName: name,
                    celebrityName: null,
                    seasonId: season.label,
                    isRevealed: false,
                    imageUrl: 'https://ui-avatars.com/api/?name=Mask&background=random&color=fff&size=200'
                });
            });
            await batch.commit();
            setBulkParticipantsInput('');
            setShowBulkAdd(false);
            fetchParticipants();
        } catch (error) {
            console.error("Error bulk adding:", error);
        }
    };

    const handleParticipantFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, participantId: string | 'new') => {
        if (!e.target.files || e.target.files.length === 0) return;
        const file = e.target.files[0];
        setUploadingFor(participantId);

        try {
            const path = `participants/${Date.now()}_${file.name}`;
            const url = await uploadImage(file, path);

            if (participantId === 'new') {
                setNewParticipantImage(url);
            } else {
                // Update existing
                const docRef = doc(db, 'participants', participantId);
                await updateDoc(docRef, { imageUrl: url });
                fetchParticipants();
            }
        } catch (error) {
            console.error("Upload failed:", error);
        } finally {
            setUploadingFor(null);
        }
    };

    const handleSaveParticipant = async (id: string) => {
        try {
            const docRef = doc(db, 'participants', id);
            await updateDoc(docRef, participantEditForm);
            setEditingParticipantId(null);
            setParticipantEditForm({});
            fetchParticipants();
        } catch (error) {
            console.error("Error updating participant:", error);
        }
    };

    const handleDeleteParticipant = async (id: string) => {
        if (!window.confirm("Zeker weten?")) return;
        try {
            await deleteDoc(doc(db, 'participants', id));
            fetchParticipants();
        } catch (error) {
            console.error("Error deleting:", error);
        }
    };

    return (
        <div className="space-y-8 pb-24">
            {/* Header */}
            <div className="flex items-center justify-between">
                <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                    <ArrowLeft className="w-5 h-5" />
                    Terug naar overzicht
                </button>
                <h1 className="text-3xl font-bold text-white">{season.label}</h1>
                <button onClick={handleSaveSeason} className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-bold transition-colors">
                    <Save className="w-5 h-5" />
                    Opslaan
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column: Settings */}
                <div className="space-y-8">
                    {/* General Settings */}
                    <section className="bg-gray-800/50 p-6 rounded-xl border border-white/10 space-y-4">
                        <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">Algemene Instellingen</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Startdatum</label>
                                <input
                                    type="date"
                                    className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-white"
                                    value={form.startDate || ''}
                                    onChange={e => setForm(prev => ({ ...prev, startDate: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Finale Datum</label>
                                <input
                                    type="date"
                                    className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-white"
                                    value={form.finaleDate || ''}
                                    onChange={e => setForm(prev => ({ ...prev, finaleDate: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Frequentie</label>
                                <select
                                    className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-white"
                                    value={form.frequency || 'weekly'}
                                    onChange={e => setForm(prev => ({ ...prev, frequency: e.target.value as any }))}
                                >
                                    <option value="weekly">Wekelijks</option>
                                    <option value="daily">Dagelijks</option>
                                </select>
                            </div>
                            <div className="flex items-end">
                                <button onClick={generateEpisodes} className="bg-neon-cyan text-black px-4 py-2 rounded font-bold text-sm w-full">
                                    Genereer Afleveringen
                                </button>
                            </div>
                        </div>

                        {/* Episodes List */}
                        {form.episodes && form.episodes.length > 0 && (
                            <div className="space-y-2 mt-4">
                                <h4 className="text-xs font-bold text-gray-500 uppercase">Afleveringen</h4>
                                {form.episodes.map((ep, idx) => (
                                    <div key={idx} className="flex gap-2">
                                        <input
                                            type="date"
                                            className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-white text-sm"
                                            value={ep.date}
                                            onChange={e => {
                                                const newEpisodes = [...(form.episodes || [])];
                                                newEpisodes[idx].date = e.target.value;
                                                setForm(prev => ({ ...prev, episodes: newEpisodes }));
                                            }}
                                        />
                                        <input
                                            className="flex-1 bg-gray-900 border border-gray-700 rounded px-2 py-1 text-white text-sm"
                                            value={ep.label}
                                            onChange={e => {
                                                const newEpisodes = [...(form.episodes || [])];
                                                newEpisodes[idx].label = e.target.value;
                                                setForm(prev => ({ ...prev, episodes: newEpisodes }));
                                            }}
                                        />
                                        <input
                                            type="time"
                                            className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-white text-sm w-24"
                                            value={ep.time || '20:00'}
                                            onChange={e => {
                                                const newEpisodes = [...(form.episodes || [])];
                                                newEpisodes[idx].time = e.target.value;
                                                setForm(prev => ({ ...prev, episodes: newEpisodes }));
                                            }}
                                        />
                                        <button
                                            onClick={() => {
                                                const newEpisodes = form.episodes?.filter((_, i) => i !== idx);
                                                setForm(prev => ({ ...prev, episodes: newEpisodes }));
                                            }}
                                            className="text-red-400 hover:text-red-300"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                                <button
                                    onClick={() => setForm(prev => ({
                                        ...prev,
                                        episodes: [...(prev.episodes || []), { date: new Date().toISOString().split('T')[0], label: 'Nieuwe Aflevering', time: '20:00' }]
                                    }))}
                                    className="text-xs text-neon-cyan hover:underline flex items-center gap-1"
                                >
                                    <Plus className="w-3 h-3" /> Aflevering toevoegen
                                </button>
                            </div>
                        )}
                    </section>

                    {/* Homepage Info */}
                    <section className="bg-gray-800/50 p-6 rounded-xl border border-white/10 space-y-4">
                        <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">Homepage Info Sectie</h2>
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Titel</label>
                            <input
                                type="text"
                                className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-white"
                                value={form.aboutTitle || ''}
                                onChange={e => setForm(prev => ({ ...prev, aboutTitle: e.target.value }))}
                                placeholder="Over The Masked Singer"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Beschrijving</label>
                            <textarea
                                className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-white h-32 resize-none"
                                value={form.aboutDescription || ''}
                                onChange={e => setForm(prev => ({ ...prev, aboutDescription: e.target.value }))}
                                placeholder="Beschrijving van het programma..."
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Jury Foto</label>
                            <div className="flex items-center gap-4">
                                {form.aboutImageUrl && (
                                    <img
                                        src={form.aboutImageUrl}
                                        alt="Jury"
                                        className="w-32 h-20 object-cover rounded border border-white/10"
                                    />
                                )}
                                <label className="cursor-pointer px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded border border-gray-600 text-sm text-white flex items-center gap-2 transition-colors">
                                    <Upload className="w-4 h-4" />
                                    {uploadingFor === 'aboutImage' ? 'Uploaden...' : 'Upload Foto'}
                                    <input
                                        type="file"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={async (e) => {
                                            if (!e.target.files || e.target.files.length === 0) return;
                                            const file = e.target.files[0];
                                            setUploadingFor('aboutImage');
                                            try {
                                                const path = `seasons/${season.id}/about_${Date.now()}_${file.name}`;
                                                const url = await uploadImage(file, path);
                                                setForm(prev => ({ ...prev, aboutImageUrl: url }));
                                            } catch (error) {
                                                console.error("Upload failed:", error);
                                            } finally {
                                                setUploadingFor(null);
                                            }
                                        }}
                                    />
                                </label>
                            </div>
                        </div>
                    </section>

                    {/* Presenter & Jury */}
                    <section className="bg-gray-800/50 p-6 rounded-xl border border-white/10 space-y-4">
                        <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">Presentatie & Jury</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Presentator</label>
                                <input
                                    className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-white"
                                    value={form.presenter || ''}
                                    onChange={e => setForm(prev => ({ ...prev, presenter: e.target.value }))}
                                    placeholder="Naam presentator"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">Jury (komma gescheiden)</label>
                                <input
                                    className="w-full bg-gray-900 border border-gray-700 rounded px-3 py-2 text-white"
                                    value={form.jury?.join(', ') || ''}
                                    onChange={e => setForm(prev => ({ ...prev, jury: e.target.value.split(',').map(s => s.trim()) }))}
                                    placeholder="Jurylid 1, Jurylid 2..."
                                />
                            </div>
                        </div>
                    </section>
                </div>

                {/* Right Column: Contestants */}
                <div className="space-y-8">
                    <section className="bg-gray-800/50 p-6 rounded-xl border border-white/10 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/10 pb-2">
                            <h2 className="text-xl font-bold text-white">Deelnemers</h2>
                            <button
                                onClick={() => setShowBulkAdd(!showBulkAdd)}
                                className="text-xs text-neon-cyan hover:underline flex items-center gap-1"
                            >
                                <List className="w-3 h-3" />
                                {showBulkAdd ? 'Annuleer Bulk' : 'Bulk Toevoegen'}
                            </button>
                        </div>

                        {/* Add New Participant */}
                        {!showBulkAdd && (
                            <div className="bg-gray-900/50 p-4 rounded-lg border border-white/5 space-y-3">
                                <h3 className="text-sm font-bold text-gray-400">Nieuwe Deelnemer</h3>
                                <div className="flex gap-2">
                                    <input
                                        className="flex-1 bg-gray-900 border border-gray-700 rounded px-3 py-2 text-white text-sm"
                                        placeholder="Naam van het pak"
                                        value={newParticipantName}
                                        onChange={e => setNewParticipantName(e.target.value)}
                                    />
                                    <div className="flex gap-2">
                                        <label className="cursor-pointer bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded flex items-center justify-center">
                                            <ImageIcon className="w-4 h-4" />
                                            <input
                                                type="file"
                                                className="hidden"
                                                accept="image/*"
                                                onChange={(e) => handleParticipantFileUpload(e, 'new')}
                                            />
                                        </label>
                                        <button
                                            onClick={handleAddParticipant}
                                            className="bg-neon-purple hover:bg-purple-700 text-white px-4 py-2 rounded text-sm font-bold"
                                        >
                                            Toevoegen
                                        </button>
                                    </div>
                                </div>
                                {newParticipantImage && (
                                    <div className="text-xs text-green-400 flex items-center gap-1">
                                        <ImageIcon className="w-3 h-3" /> Afbeelding geselecteerd
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Bulk Add */}
                        {showBulkAdd && (
                            <div className="bg-gray-900/50 p-4 rounded-lg border border-white/5 space-y-3">
                                <h3 className="text-sm font-bold text-gray-400">Bulk Toevoegen</h3>
                                <p className="text-xs text-gray-500">Plak hieronder de namen van de deelnemers, één per regel:</p>
                                <textarea
                                    className="w-full bg-gray-900 border border-gray-700 rounded p-3 text-white text-sm h-32 focus:outline-none focus:border-neon-cyan"
                                    placeholder="De Robot&#10;De Leeuw&#10;De Eenhoorn"
                                    value={bulkParticipantsInput}
                                    onChange={e => setBulkParticipantsInput(e.target.value)}
                                />
                                <button
                                    onClick={handleBulkAddParticipants}
                                    className="w-full bg-neon-cyan text-black px-4 py-2 rounded font-bold text-sm"
                                >
                                    Toevoegen
                                </button>
                            </div>
                        )}

                        {/* Participants List */}
                        <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2">
                            {loadingParticipants ? (
                                <div className="text-center text-gray-500 py-4">Laden...</div>
                            ) : participants.length === 0 ? (
                                <div className="text-center text-gray-500 py-4">Nog geen deelnemers toegevoegd.</div>
                            ) : (
                                participants.map(p => (
                                    <div key={p.id} className="bg-gray-900/50 p-3 rounded-lg border border-white/5 flex items-center gap-3 group hover:border-white/20 transition-colors">
                                        {editingParticipantId === p.id ? (
                                            <div className="flex-1 flex gap-2 items-center">
                                                <div className="flex-1 space-y-2">
                                                    <input
                                                        className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-white text-xs"
                                                        value={participantEditForm.costumeName || ''}
                                                        onChange={e => setParticipantEditForm(prev => ({ ...prev, costumeName: e.target.value }))}
                                                        placeholder="Pak"
                                                    />
                                                    <input
                                                        className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-white text-xs"
                                                        value={participantEditForm.celebrityName || ''}
                                                        onChange={e => setParticipantEditForm(prev => ({ ...prev, celebrityName: e.target.value }))}
                                                        placeholder="BN'er (optioneel)"
                                                    />
                                                    <textarea
                                                        className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-white text-xs min-h-[60px]"
                                                        value={participantEditForm.hints?.join('\n') || ''}
                                                        onChange={e => setParticipantEditForm(prev => ({
                                                            ...prev,
                                                            hints: e.target.value.split('\n').filter(line => line.trim() !== '')
                                                        }))}
                                                        placeholder="Hints (één per regel)"
                                                    />
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <button onClick={() => handleSaveParticipant(p.id)} className="text-green-400 hover:text-green-300 p-1"><Save className="w-4 h-4" /></button>
                                                    <button onClick={() => setEditingParticipantId(null)} className="text-red-400 hover:text-red-300 p-1"><X className="w-4 h-4" /></button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <img
                                                    src={p.imageUrl}
                                                    alt={p.costumeName}
                                                    className="w-10 h-10 rounded-full object-cover border border-white/10"
                                                />
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-bold text-white truncate">{p.costumeName}</div>
                                                    <div className="text-xs text-gray-400 truncate">{p.celebrityName || 'Nog niet onthuld'}</div>
                                                </div>
                                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => {
                                                            setEditingParticipantId(p.id);
                                                            setParticipantEditForm(p);
                                                        }}
                                                        className="text-gray-400 hover:text-white p-1"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteParticipant(p.id)}
                                                        className="text-gray-400 hover:text-red-400 p-1"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default AdminSeasonDetail;
