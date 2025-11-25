import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import type { UserProfile } from '../../types';

const AdminUserList: React.FC = () => {
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const querySnapshot = await getDocs(collection(db, 'users'));
            const data = querySnapshot.docs.map(doc => ({
                uid: doc.id,
                ...doc.data()
            } as UserProfile));
            setUsers(data);
        } catch (error) {
            console.error("Error fetching users:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleRoleChange = async (userId: string, newRole: 'user' | 'admin') => {
        try {
            await updateDoc(doc(db, 'users', userId), { role: newRole });
            setUsers(prev => prev.map(u => u.uid === userId ? { ...u, role: newRole } : u));
        } catch (error) {
            console.error("Error updating role:", error);
            alert("Kon rol niet wijzigen");
        }
    };

    if (loading) return <div className="text-center text-gray-500 py-8">Laden...</div>;

    return (
        <div className="bg-gray-800/50 rounded-xl border border-white/10 overflow-hidden">
            <table className="w-full text-left text-sm text-gray-400">
                <thead className="bg-gray-900/50 text-xs uppercase font-medium text-gray-500">
                    <tr>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Naam</th>
                        <th className="px-4 py-3">Rol</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                    {users.map((u) => (
                        <tr key={u.uid} className="hover:bg-white/5 transition-colors">
                            <td className="px-4 py-3 text-white">{u.email}</td>
                            <td className="px-4 py-3">{u.displayName || '-'}</td>
                            <td className="px-4 py-3">
                                <select
                                    className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-white text-xs"
                                    value={u.role}
                                    onChange={(e) => handleRoleChange(u.uid, e.target.value as 'user' | 'admin')}
                                >
                                    <option value="user">User</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default AdminUserList;
