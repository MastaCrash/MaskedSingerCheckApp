import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { Season } from '../types';
import AdminSeasonList from '../components/admin/AdminSeasonList';
import AdminSeasonDetail from '../components/admin/AdminSeasonDetail';
import AdminUserList from '../components/admin/AdminUserList';

type AdminView = 'seasons-list' | 'season-detail' | 'users';

const Admin: React.FC = () => {
    const [view, setView] = useState<AdminView>('seasons-list');
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [selectedSeason, setSelectedSeason] = useState<Season | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSeasons();
    }, []);

    const fetchSeasons = async () => {
        setLoading(true);
        try {
            const querySnapshot = await getDocs(collection(db, 'seasons'));
            const data = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Season));
            data.sort((a, b) => b.order - a.order);
            setSeasons(data);
        } catch (error) {
            console.error("Error fetching seasons:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSelectSeason = (season: Season) => {
        setSelectedSeason(season);
        setView('season-detail');
    };

    const handleBackToSeasons = () => {
        setSelectedSeason(null);
        setView('seasons-list');
        fetchSeasons(); // Refresh data
    };

    if (loading) return <div className="p-8 text-center text-white">Laden...</div>;

    return (
        <div className="pb-24 p-4 max-w-7xl mx-auto">
            <header className="mb-8 flex justify-between items-center">
                <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
                <div className="flex gap-2">
                    <button
                        onClick={() => setView('seasons-list')}
                        className={`px-4 py-2 rounded-lg transition-colors ${view === 'seasons-list' || view === 'season-detail' ? 'bg-neon-purple text-white' : 'bg-gray-800 text-gray-400'}`}
                    >
                        Seizoenen
                    </button>
                    <button
                        onClick={() => setView('users')}
                        className={`px-4 py-2 rounded-lg transition-colors ${view === 'users' ? 'bg-neon-purple text-white' : 'bg-gray-800 text-gray-400'}`}
                    >
                        Gebruikers
                    </button>
                </div>
            </header>

            {view === 'seasons-list' && (
                <AdminSeasonList
                    seasons={seasons}
                    onRefresh={fetchSeasons}
                    onSelectSeason={handleSelectSeason}
                />
            )}

            {view === 'season-detail' && selectedSeason && (
                <AdminSeasonDetail
                    season={selectedSeason}
                    onBack={handleBackToSeasons}
                    onUpdate={fetchSeasons}
                />
            )}

            {view === 'users' && (
                <AdminUserList />
            )}
        </div>
    );
};

export default Admin;
