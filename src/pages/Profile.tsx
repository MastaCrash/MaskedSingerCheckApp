import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useParams } from 'react-router-dom';
import { Shield, Camera, Edit2, Save, X, MapPin, Calendar, User, Instagram, Facebook, Twitter, LogOut } from 'lucide-react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { UserProfile } from '../types';
import { useStorage } from '../hooks/useStorage';

const Profile: React.FC = () => {
    const { user, isAdmin, logout } = useAuth();
    const { userId } = useParams<{ userId: string }>();
    const { uploadImage, uploading } = useStorage();

    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState<Partial<UserProfile>>({});

    const targetUserId = userId || user?.uid;
    const isOwnProfile = user?.uid === targetUserId;

    useEffect(() => {
        const fetchProfile = async () => {
            if (!targetUserId) return;
            try {
                const docRef = doc(db, 'users', targetUserId);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    setProfile(docSnap.data() as UserProfile);
                    setEditForm(docSnap.data() as UserProfile);
                }
            } catch (error) {
                console.error("Error fetching profile:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [targetUserId]);

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || !e.target.files[0] || !user) return;
        const file = e.target.files[0];
        try {
            const url = await uploadImage(file, `profiles/${user.uid}`);
            setEditForm(prev => ({ ...prev, photoURL: url }));
        } catch (error) {
            console.error("Error uploading image:", error);
            alert("Fout bij uploaden afbeelding");
        }
    };

    const handleSave = async () => {
        if (!user || !profile) return;
        try {
            const docRef = doc(db, 'users', user.uid);
            await updateDoc(docRef, editForm);
            setProfile(editForm as UserProfile);
            setIsEditing(false);
        } catch (error) {
            console.error("Error updating profile:", error);
            alert("Fout bij opslaan profiel");
        }
    };

    if (loading) return <div className="p-8 text-center text-white">Laden...</div>;

    return (
        <div className="pb-24 p-4 space-y-6">
            <header className="mt-6 flex justify-between items-center">
                <h1 className="text-2xl font-bold text-white">{isOwnProfile ? 'Mijn Profiel' : 'Profiel'}</h1>
                {isOwnProfile && !isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="p-2 bg-gray-800 text-neon-purple rounded-lg hover:bg-gray-700 transition-colors"
                    >
                        <Edit2 className="w-5 h-5" />
                    </button>
                )}
            </header>

            {/* Profile Card */}
            <div className="bg-gray-800/50 rounded-2xl border border-white/10 overflow-hidden relative">
                <div className="h-32 bg-gradient-to-r from-neon-purple/20 to-neon-blue/20"></div>
                <div className="px-6 pb-6">
                    <div className="relative -mt-16 mb-4 flex justify-between items-end">
                        <div className="relative">
                            <div className="w-32 h-32 rounded-full border-4 border-gray-900 bg-gray-800 overflow-hidden flex items-center justify-center">
                                {isEditing ? (
                                    editForm.photoURL ? (
                                        <img src={editForm.photoURL} alt="Profile" className="w-full h-full object-cover" />
                                    ) : (
                                        <User className="w-12 h-12 text-gray-600" />
                                    )
                                ) : (
                                    profile?.photoURL ? (
                                        <img src={profile.photoURL} alt="Profile" className="w-full h-full object-cover" />
                                    ) : (
                                        <User className="w-12 h-12 text-gray-600" />
                                    )
                                )}
                            </div>
                            {isOwnProfile && isEditing && (
                                <label className="absolute bottom-0 right-0 p-2 bg-neon-purple rounded-full cursor-pointer hover:bg-purple-600 transition-colors shadow-lg">
                                    <Camera className="w-4 h-4 text-white" />
                                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
                                </label>
                            )}
                        </div>
                    </div>

                    {isEditing ? (
                        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <label className="text-xs text-gray-400 uppercase mb-1 block">Naam</label>
                                    <input
                                        type="text"
                                        value={editForm.displayName || ''}
                                        onChange={e => setEditForm({ ...editForm, displayName: e.target.value })}
                                        className="w-full bg-gray-900/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neon-purple outline-none"
                                        placeholder="Jouw naam"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-gray-400 uppercase mb-1 block">Bio</label>
                                    <textarea
                                        value={editForm.bio || ''}
                                        onChange={e => setEditForm({ ...editForm, bio: e.target.value })}
                                        className="w-full bg-gray-900/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neon-purple outline-none resize-none h-24"
                                        placeholder="Vertel iets over jezelf..."
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-xs text-gray-400 uppercase mb-1 block">Woonplaats</label>
                                        <input
                                            type="text"
                                            value={editForm.location || ''}
                                            onChange={e => setEditForm({ ...editForm, location: e.target.value })}
                                            className="w-full bg-gray-900/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neon-purple outline-none"
                                            placeholder="Stad/Dorp"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs text-gray-400 uppercase mb-1 block">Geboortedatum</label>
                                        <input
                                            type="date"
                                            value={editForm.birthDate || ''}
                                            onChange={e => setEditForm({ ...editForm, birthDate: e.target.value })}
                                            className="w-full bg-gray-900/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neon-purple outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="border-t border-white/10 pt-4 mt-2">
                                    <h3 className="text-sm font-bold text-white mb-3">Masked Singer Fun</h3>
                                    <div className="grid grid-cols-1 gap-4">
                                        <div>
                                            <label className="text-xs text-gray-400 uppercase mb-1 block">Favoriete Karakter</label>
                                            <input
                                                type="text"
                                                value={editForm.favoriteCharacter || ''}
                                                onChange={e => setEditForm({ ...editForm, favoriteCharacter: e.target.value })}
                                                className="w-full bg-gray-900/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neon-purple outline-none"
                                                placeholder="Bijv. De Robot"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs text-gray-400 uppercase mb-1 block">Als ik meedoe ben ik...</label>
                                            <input
                                                type="text"
                                                value={editForm.myMask || ''}
                                                onChange={e => setEditForm({ ...editForm, myMask: e.target.value })}
                                                className="w-full bg-gray-900/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neon-purple outline-none"
                                                placeholder="Bijv. De Tovernaar"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="border-t border-white/10 pt-4 mt-2">
                                    <h3 className="text-sm font-bold text-white mb-3">Social Media</h3>
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-3">
                                            <Instagram className="w-5 h-5 text-pink-500" />
                                            <input
                                                type="text"
                                                value={editForm.socialMedia?.instagram || ''}
                                                onChange={e => setEditForm({
                                                    ...editForm,
                                                    socialMedia: { ...editForm.socialMedia, instagram: e.target.value }
                                                })}
                                                className="flex-1 bg-gray-900/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neon-purple outline-none text-sm"
                                                placeholder="Instagram gebruikersnaam"
                                            />
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Twitter className="w-5 h-5 text-blue-400" />
                                            <input
                                                type="text"
                                                value={editForm.socialMedia?.twitter || ''}
                                                onChange={e => setEditForm({
                                                    ...editForm,
                                                    socialMedia: { ...editForm.socialMedia, twitter: e.target.value }
                                                })}
                                                className="flex-1 bg-gray-900/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neon-purple outline-none text-sm"
                                                placeholder="Twitter gebruikersnaam"
                                            />
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Facebook className="w-5 h-5 text-blue-600" />
                                            <input
                                                type="text"
                                                value={editForm.socialMedia?.facebook || ''}
                                                onChange={e => setEditForm({
                                                    ...editForm,
                                                    socialMedia: { ...editForm.socialMedia, facebook: e.target.value }
                                                })}
                                                className="flex-1 bg-gray-900/50 border border-white/10 rounded-lg px-4 py-2 text-white focus:border-neon-purple outline-none text-sm"
                                                placeholder="Facebook profiel URL"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button
                                    onClick={() => {
                                        setIsEditing(false);
                                        setEditForm(profile || {});
                                    }}
                                    className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
                                >
                                    <X className="w-4 h-4" /> Annuleren
                                </button>
                                <button
                                    onClick={handleSave}
                                    className="flex-1 py-3 bg-neon-purple hover:bg-purple-600 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
                                >
                                    <Save className="w-4 h-4" /> Opslaan
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div>
                                <h2 className="text-2xl font-bold text-white">{profile?.displayName || 'Naamloos'}</h2>
                                <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-400">
                                    {profile?.location && (
                                        <div className="flex items-center gap-1">
                                            <MapPin className="w-4 h-4 text-neon-blue" />
                                            {profile.location}
                                        </div>
                                    )}
                                    {profile?.birthDate && (
                                        <div className="flex items-center gap-1">
                                            <Calendar className="w-4 h-4 text-neon-pink" />
                                            {new Date(profile.birthDate).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {profile?.bio && (
                                <p className="text-gray-300 leading-relaxed">{profile.bio}</p>
                            )}

                            {(profile?.favoriteCharacter || profile?.myMask) && (
                                <div className="grid grid-cols-2 gap-4">
                                    {profile.favoriteCharacter && (
                                        <div className="bg-gray-900/50 p-4 rounded-xl border border-white/5">
                                            <div className="text-xs text-gray-500 uppercase mb-1">Favoriet</div>
                                            <div className="text-neon-purple font-bold">{profile.favoriteCharacter}</div>
                                        </div>
                                    )}
                                    {profile.myMask && (
                                        <div className="bg-gray-900/50 p-4 rounded-xl border border-white/5">
                                            <div className="text-xs text-gray-500 uppercase mb-1">Mijn Masker</div>
                                            <div className="text-neon-blue font-bold">{profile.myMask}</div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {profile?.socialMedia && Object.values(profile.socialMedia).some(v => v) && (
                                <div className="flex gap-4 pt-2">
                                    {profile.socialMedia.instagram && (
                                        <a href={`https://instagram.com/${profile.socialMedia.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer" className="p-3 bg-gray-900/50 rounded-lg text-pink-500 hover:bg-pink-500/10 transition-colors border border-white/5">
                                            <Instagram className="w-5 h-5" />
                                        </a>
                                    )}
                                    {profile.socialMedia.twitter && (
                                        <a href={`https://twitter.com/${profile.socialMedia.twitter.replace('@', '')}`} target="_blank" rel="noopener noreferrer" className="p-3 bg-gray-900/50 rounded-lg text-blue-400 hover:bg-blue-400/10 transition-colors border border-white/5">
                                            <Twitter className="w-5 h-5" />
                                        </a>
                                    )}
                                    {profile.socialMedia.facebook && (
                                        <a href={profile.socialMedia.facebook} target="_blank" rel="noopener noreferrer" className="p-3 bg-gray-900/50 rounded-lg text-blue-600 hover:bg-blue-600/10 transition-colors border border-white/5">
                                            <Facebook className="w-5 h-5" />
                                        </a>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Account Actions - Only show for own profile */}
            {isOwnProfile && (
                <div className="space-y-3 pt-4">
                    {isAdmin && (
                        <Link
                            to="/admin"
                            className="flex items-center justify-between p-4 bg-gray-800/50 hover:bg-gray-800 border border-white/10 rounded-xl group transition-colors"
                        >
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-neon-purple/20 rounded-lg text-neon-purple group-hover:bg-neon-purple group-hover:text-white transition-colors">
                                    <Shield className="w-5 h-5" />
                                </div>
                                <span className="font-medium text-white">Admin Dashboard</span>
                            </div>
                        </Link>
                    )}

                    <button
                        onClick={logout}
                        className="w-full flex items-center justify-between p-4 bg-red-500/5 hover:bg-red-500/10 border border-red-500/20 rounded-xl group transition-colors text-red-400"
                    >
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-red-500/10 rounded-lg group-hover:bg-red-500 group-hover:text-white transition-colors">
                                <LogOut className="w-5 h-5" />
                            </div>
                            <span className="font-medium">Uitloggen</span>
                        </div>
                    </button>
                </div>
            )}

            <div className="text-center text-xs text-gray-600 pt-8">
                Masked Singer Checker v1.0
            </div>
        </div>
    );
};

export default Profile;
