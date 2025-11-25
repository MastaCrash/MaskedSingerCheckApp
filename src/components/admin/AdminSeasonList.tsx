import React, { useState } from 'react';
import { doc, updateDoc, addDoc, collection, writeBatch, getDocs } from 'firebase/firestore';
import { db } from '../../services/firebase';
import type { Season, Participant } from '../../types';
import { Edit, Upload, Plus, Check, RefreshCw } from 'lucide-react';
import { useStorage } from '../../hooks/useStorage';

interface AdminSeasonListProps {
    seasons: Season[];
    onRefresh: () => void;
    onSelectSeason: (season: Season) => void;
}

const AdminSeasonList: React.FC<AdminSeasonListProps> = ({ seasons, onRefresh, onSelectSeason }) => {
    const [newSeasonLabel, setNewSeasonLabel] = useState('');
    const { uploadImage } = useStorage();
    const [uploadingFor, setUploadingFor] = useState<string | null>(null);
    const [syncing, setSyncing] = useState(false);
    const [showPreviousSeasons, setShowPreviousSeasons] = useState(false);

    const activeSeasons = seasons.filter(s => s.isActive);
    const inactiveSeasons = seasons.filter(s => !s.isActive);

    const handleSyncSeasons = async () => {
        if (!window.confirm("Dit zal alle deelnemers scannen en ontbrekende seizoenen aanmaken op basis van hun 'seasonId' (bijv. 'Seizoen 1'). Doorgaan?")) return;

        setSyncing(true);
        try {
            // 1. Fetch all participants
            const pSnapshot = await getDocs(collection(db, 'participants'));
            const participants = pSnapshot.docs.map(d => d.data() as Participant);

            // 2. Get unique season labels
            const uniqueLabels = Array.from(new Set(participants.map(p => p.seasonId))).filter(Boolean);

            // 3. Check existing seasons
            const existingLabels = new Set(seasons.map(s => s.label));

            // 4. Create missing seasons
            const missingLabels = uniqueLabels.filter(l => !existingLabels.has(l));

            if (missingLabels.length === 0) {
                alert("Alle seizoenen bestaan al!");
                return;
            }

            const batch = writeBatch(db);
            let orderCounter = seasons.length > 0 ? Math.max(...seasons.map(s => s.order)) + 1 : 1;

            missingLabels.forEach(label => {
                const newRef = doc(collection(db, 'seasons'));
                // Try to extract a number from the label for better ordering, e.g. "Seizoen 1" -> 1
                const match = label.match(/\d+/);
                const order = match ? parseInt(match[0]) : orderCounter++;

                batch.set(newRef, {
                    label: label,
                    order: order,
                    isActive: false,
                    startDate: null,
                    finaleDate: null
                });
            });

            await batch.commit();
            alert(`${missingLabels.length} nieuwe seizoenen aangemaakt: ${missingLabels.join(', ')}`);
            onRefresh();

        } catch (error) {
            console.error("Error syncing seasons:", error);
            alert("Fout bij synchroniseren");
        } finally {
            setSyncing(false);
        }
    };

    const handleAddSeason = async () => {
        if (!newSeasonLabel.trim()) return;
        try {
            const newOrder = seasons.length > 0 ? seasons[0].order + 1 : 1;
            const newSeason: Omit<Season, 'id'> = {
                label: newSeasonLabel,
                order: newOrder,
                isActive: false
            };
            await addDoc(collection(db, 'seasons'), newSeason);
            setNewSeasonLabel('');
            onRefresh();
        } catch (error) {
            console.error("Error adding season:", error);
        }
    };

    const handleToggleActiveSeason = async (seasonId: string) => {
        try {
            const batch = writeBatch(db);
            seasons.forEach(s => {
                const ref = doc(db, 'seasons', s.id);
                batch.update(ref, { isActive: s.id === seasonId });
            });
            await batch.commit();
            onRefresh();
        } catch (error) {
            console.error("Error updating active season:", error);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, seasonId: string) => {
        if (!e.target.files || e.target.files.length === 0) return;
        const file = e.target.files[0];
        setUploadingFor(seasonId);

        try {
            const path = `seasons/${seasonId}/banner_${Date.now()}_${file.name}`;
            const url = await uploadImage(file, path);

            const docRef = doc(db, 'seasons', seasonId);
            await updateDoc(docRef, { bannerUrl: url });
            onRefresh();
        } catch (error) {
            console.error("Upload failed:", error);
            alert("Upload mislukt");
        } finally {
            setUploadingFor(null);
        }
    };

    return (
        <div className="space-y-6">
            {/* Add New Season */}
            <div className="bg-gray-800/50 p-6 rounded-xl border border-white/10">
                <h2 className="text-lg font-bold text-white mb-4">Nieuw Seizoen Toevoegen</h2>
                <div className="flex gap-2">
                    <input
                        className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-neon-purple"
                        placeholder="Bijv. Seizoen 7 (2025)"
                        value={newSeasonLabel}
                        onChange={e => setNewSeasonLabel(e.target.value)}
                    />
                    <button
                        onClick={handleAddSeason}
                        className="bg-neon-purple hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        Toevoegen
                    </button>
                    <button
                        onClick={handleSyncSeasons}
                        disabled={syncing}
                        className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
                        title="Scan deelnemers en maak ontbrekende seizoenen aan"
                    >
                        <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                        Sync
                    </button>
                </div>
            </div>

            {/* Seasons List */}
            <div className="bg-gray-800/50 rounded-xl border border-white/10 overflow-hidden">
                <table className="w-full text-left text-sm text-gray-400">
                    <thead className="bg-gray-900/50 text-xs uppercase font-medium text-gray-500">
                        <tr>
                            <th className="px-4 py-3">Seizoen</th>
                            <th className="px-4 py-3">Banner</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Acties</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {/* Active Seasons */}
                        {activeSeasons.map((s) => (
                            <tr key={s.id} className="hover:bg-white/5 transition-colors group bg-neon-purple/5">
                                <td className="px-4 py-3 font-medium text-white text-lg">
                                    {s.label}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        {s.bannerUrl ? (
                                            <img src={s.bannerUrl} alt="Banner" className="w-16 h-8 object-cover rounded border border-white/10" />
                                        ) : (
                                            <div className="w-16 h-8 bg-gray-700 rounded flex items-center justify-center text-xs">Geen</div>
                                        )}
                                        <label className="cursor-pointer text-gray-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Upload className="w-4 h-4" />
                                            <input
                                                type="file"
                                                className="hidden"
                                                accept="image/*"
                                                onChange={(e) => handleFileUpload(e, s.id)}
                                            />
                                        </label>
                                        {uploadingFor === s.id && <span className="text-xs text-neon-cyan">...</span>}
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-500/20 text-green-400 border border-green-500/30 flex items-center gap-1 w-fit">
                                        <Check className="w-3 h-3" /> Actief
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <button
                                        onClick={() => onSelectSeason(s)}
                                        className="bg-neon-cyan text-black px-4 py-2 rounded-lg font-bold text-sm hover:bg-cyan-400 transition-colors flex items-center gap-2 ml-auto"
                                    >
                                        <Edit className="w-4 h-4" />
                                        Beheren
                                    </button>
                                </td>
                            </tr>
                        ))}

                        {/* Toggle Previous Seasons */}
                        {inactiveSeasons.length > 0 && (
                            <tr>
                                <td colSpan={4} className="px-4 py-3 text-center">
                                    <button
                                        onClick={() => setShowPreviousSeasons(!showPreviousSeasons)}
                                        className="text-gray-400 hover:text-white text-sm font-medium flex items-center justify-center gap-2 w-full py-2"
                                    >
                                        {showPreviousSeasons ? 'Verberg vorige seizoenen' : `Toon ${inactiveSeasons.length} vorige seizoenen`}
                                    </button>
                                </td>
                            </tr>
                        )}

                        {/* Inactive Seasons */}
                        {showPreviousSeasons && inactiveSeasons.map((s) => (
                            <tr key={s.id} className="hover:bg-white/5 transition-colors group">
                                <td className="px-4 py-3 font-medium text-gray-300">
                                    {s.label}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        {s.bannerUrl ? (
                                            <img src={s.bannerUrl} alt="Banner" className="w-16 h-8 object-cover rounded border border-white/10 opacity-50" />
                                        ) : (
                                            <div className="w-16 h-8 bg-gray-700 rounded flex items-center justify-center text-xs opacity-50">Geen</div>
                                        )}
                                        <label className="cursor-pointer text-gray-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Upload className="w-4 h-4" />
                                            <input
                                                type="file"
                                                className="hidden"
                                                accept="image/*"
                                                onChange={(e) => handleFileUpload(e, s.id)}
                                            />
                                        </label>
                                        {uploadingFor === s.id && <span className="text-xs text-neon-cyan">...</span>}
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <button
                                        onClick={() => handleToggleActiveSeason(s.id)}
                                        className="px-3 py-1 rounded-full text-xs font-medium bg-gray-700 text-gray-400 hover:bg-neon-cyan/20 hover:text-neon-cyan transition-colors"
                                    >
                                        Maak Actief
                                    </button>
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <button
                                        onClick={() => onSelectSeason(s)}
                                        className="text-gray-400 hover:text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors flex items-center gap-2 ml-auto"
                                    >
                                        <Edit className="w-4 h-4" />
                                        Beheren
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AdminSeasonList;
