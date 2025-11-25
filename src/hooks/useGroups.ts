import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, doc, updateDoc, arrayUnion, getDoc, collectionGroup } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import type { Group } from '../types';

export const useGroups = () => {
    const { user } = useAuth();
    const [groups, setGroups] = useState<Group[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            setGroups([]);
            setLoading(false);
            return;
        }

        const fetchGroups = async () => {
            try {
                const q = query(collection(db, 'groups'), where('memberIds', 'array-contains', user.uid));
                const snapshot = await getDocs(q);
                const fetchedGroups = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Group));
                setGroups(fetchedGroups);
            } catch (error) {
                console.error("Error fetching groups:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchGroups();
    }, [user]);

    const createGroup = async (name: string) => {
        if (!user) return;
        const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        const newGroup: Omit<Group, 'id'> = {
            name,
            inviteCode,
            ownerId: user.uid,
            memberIds: [user.uid],
            createdAt: Date.now()
        };
        const docRef = await addDoc(collection(db, 'groups'), newGroup);
        setGroups(prev => [...prev, { id: docRef.id, ...newGroup }]);
        return docRef.id;
    };

    const joinGroup = async (inviteCode: string) => {
        if (!user) return;
        const q = query(collection(db, 'groups'), where('inviteCode', '==', inviteCode));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            throw new Error("Ongeldige uitnodigingscode");
        }

        const groupDoc = snapshot.docs[0];
        const groupData = groupDoc.data() as Group;

        if (groupData.memberIds.includes(user.uid)) {
            throw new Error("Je bent al lid van deze groep");
        }

        await updateDoc(doc(db, 'groups', groupDoc.id), {
            memberIds: arrayUnion(user.uid)
        });

        setGroups(prev => [...prev, { ...groupData, id: groupDoc.id, memberIds: [...groupData.memberIds, user.uid] }]);
        return groupDoc.id;
    };

    return { groups, loading, createGroup, joinGroup };
};

export const useGroupDetails = (groupId: string) => {
    const [group, setGroup] = useState<Group | null>(null);
    const [members, setMembers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchGroupDetails = async () => {
            if (!groupId) return;
            try {
                const groupDoc = await getDoc(doc(db, 'groups', groupId));
                if (groupDoc.exists()) {
                    const groupData = { id: groupDoc.id, ...groupDoc.data() } as Group;
                    setGroup(groupData);

                    // Fetch Member Details
                    if (groupData.memberIds && groupData.memberIds.length > 0) {
                        const membersData = [];
                        for (const memberId of groupData.memberIds) {
                            const userDoc = await getDoc(doc(db, 'users', memberId));
                            if (userDoc.exists()) {
                                membersData.push({ id: memberId, ...userDoc.data() });
                            } else {
                                membersData.push({ id: memberId, displayName: 'Onbekend' });
                            }
                        }
                        setMembers(membersData);
                    }
                }
            } catch (error) {
                console.error("Error fetching group details:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchGroupDetails();
    }, [groupId]);

    return { group, members, loading };
};

export const useGroupMemberNotes = (groupId: string, memberId: string) => {
    const [notes, setNotes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchNotes = async () => {
            if (!groupId || !memberId) return;
            try {
                const notesCollection = collection(db, 'users', memberId, 'notes');
                const snapshot = await getDocs(notesCollection);
                const fetchedNotes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));

                // Filter for notes shared with this group
                const sharedNotes = fetchedNotes.filter(note =>
                    note.sharedWithGroupIds && note.sharedWithGroupIds.includes(groupId)
                );

                setNotes(sharedNotes);
            } catch (error) {
                console.error("Error fetching member notes:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchNotes();
    }, [groupId, memberId]);

    return { notes, loading };
};

export const useGroupSharedNotes = (groupId: string) => {
    const [notes, setNotes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchSharedNotes = async () => {
            if (!groupId) return;
            try {
                // Query all 'notes' collections across the database where sharedWithGroupIds contains groupId
                const q = query(
                    collectionGroup(db, 'notes'),
                    where('sharedWithGroupIds', 'array-contains', groupId)
                    // Note: orderBy might require a composite index if combined with array-contains
                    // For now, we'll sort client-side if needed or add index later
                );

                const snapshot = await getDocs(q);
                const fetchedNotes = await Promise.all(snapshot.docs.map(async (noteDoc) => {
                    const noteData = noteDoc.data();
                    // The parent of a note in {users}/{userId}/notes/{noteId} is the user
                    const userRef = noteDoc.ref.parent.parent;
                    let userData = { displayName: 'Onbekend' };

                    if (userRef) {
                        const userSnap = await getDoc(userRef);
                        if (userSnap.exists()) {
                            userData = userSnap.data() as any;
                        }
                    }

                    return {
                        id: noteDoc.id,
                        ...noteData,
                        authorName: userData.displayName,
                        authorId: userRef?.id
                    };
                }));

                setNotes(fetchedNotes);
            } catch (err: any) {
                console.error("Error fetching shared notes:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchSharedNotes();
    }, [groupId]);

    return { notes, loading };
};
