import { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc, updateDoc, arrayUnion, arrayRemove, collection } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import type { Note, NoteEntry, Suspect } from '../types';

export const useNote = (participantId: string) => {
    const { user } = useAuth();
    const [note, setNote] = useState<Note | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user || !db || !participantId) {
            setLoading(false);
            return;
        }

        const noteRef = doc(db, 'users', user.uid, 'notes', participantId);

        const unsubscribe = onSnapshot(noteRef, (docSnap) => {
            if (docSnap.exists()) {
                setNote({ id: docSnap.id, ...docSnap.data() } as Note);
            } else {
                setNote(null);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, participantId]);

    const addHint = async (text: string, episodeLabel: string, costumeName?: string) => {
        if (!user || !db) return;
        const noteRef = doc(db, 'users', user.uid, 'notes', participantId);

        const newEntry: NoteEntry = {
            id: crypto.randomUUID(),
            episodeLabel,
            text,
            timestamp: Date.now()
        };

        // Create document if it doesn't exist, otherwise update
        if (!note) {
            await setDoc(noteRef, {
                id: participantId,
                costumeName: costumeName || '',
                updatedAt: new Date().toISOString(),
                entries: [newEntry],
                suspects: [],
                aiInteractionCount: 0
            });
        } else {
            const updateData: any = {
                entries: arrayUnion(newEntry),
                updatedAt: new Date().toISOString()
            };
            if (costumeName) updateData.costumeName = costumeName;

            await updateDoc(noteRef, updateData);
        }
    };

    const addSuspect = async (name: string, reasoning: string, percentage?: number, isAiSuggested?: boolean, costumeName?: string) => {
        if (!user || !db) return;
        const noteRef = doc(db, 'users', user.uid, 'notes', participantId);

        const newSuspect: Suspect = {
            id: crypto.randomUUID(),
            name,
            reasoning,
            addedAt: Date.now(),
            percentage,
            isAiSuggested,
            isExcluded: false
        };

        // Optimistic update
        setNote(prev => {
            if (!prev) {
                return {
                    id: participantId,
                    costumeName: costumeName || '',
                    updatedAt: new Date().toISOString(),
                    entries: [],
                    suspects: [newSuspect],
                    aiInteractionCount: 0
                };
            }
            return {
                ...prev,
                suspects: [...prev.suspects, newSuspect],
                costumeName: costumeName || prev.costumeName
            };
        });

        if (!note) {
            await setDoc(noteRef, {
                id: participantId,
                costumeName: costumeName || '',
                updatedAt: new Date().toISOString(),
                entries: [],
                suspects: [newSuspect],
                aiInteractionCount: 0
            });
        } else {
            const updateData: any = {
                suspects: arrayUnion(newSuspect),
                updatedAt: new Date().toISOString()
            };
            if (costumeName) updateData.costumeName = costumeName;

            await updateDoc(noteRef, updateData);
        }
    };

    const removeSuspect = async (suspect: Suspect) => {
        if (!user || !db || !note) return;
        const noteRef = doc(db, 'users', user.uid, 'notes', participantId);

        // Optimistic update
        setNote(prev => prev ? {
            ...prev,
            suspects: prev.suspects.filter(s => s.id !== suspect.id)
        } : null);

        await updateDoc(noteRef, {
            suspects: arrayRemove(suspect),
            updatedAt: new Date().toISOString()
        });
    };

    const updateSuspectsOrder = async (newSuspects: Suspect[]) => {
        if (!user || !db || !note) return;
        const noteRef = doc(db, 'users', user.uid, 'notes', participantId);

        // Optimistic update
        setNote(prev => prev ? { ...prev, suspects: newSuspects } : null);

        await updateDoc(noteRef, {
            suspects: newSuspects,
            updatedAt: new Date().toISOString()
        });
    };

    const toggleSuspectExclusion = async (suspect: Suspect) => {
        if (!user || !db || !note) return;
        const noteRef = doc(db, 'users', user.uid, 'notes', participantId);

        const updatedSuspect = { ...suspect, isExcluded: !suspect.isExcluded };

        // Optimistic update
        const newSuspects = note.suspects.map(s => s.id === suspect.id ? updatedSuspect : s);
        setNote(prev => prev ? { ...prev, suspects: newSuspects } : null);

        // Firestore requires removing old object and adding new one for array updates if not using arrayUnion/Remove on exact objects
        // But since we are modifying a field, we should probably update the whole array or use a transaction. 
        // For simplicity and consistency with reorder, let's update the whole suspects array.
        await updateDoc(noteRef, {
            suspects: newSuspects,
            updatedAt: new Date().toISOString()
        });
    };

    const removeHint = async (entry: NoteEntry) => {
        if (!user || !db || !note) return;
        const noteRef = doc(db, 'users', user.uid, 'notes', participantId);

        // Optimistic update
        setNote(prev => prev ? {
            ...prev,
            entries: prev.entries.filter(e => e.id !== entry.id)
        } : null);

        await updateDoc(noteRef, {
            entries: arrayRemove(entry),
            updatedAt: new Date().toISOString()
        });
    };

    const shareNote = async (groupIds: string[]) => {
        if (!user || !db || !note) return;
        const noteRef = doc(db, 'users', user.uid, 'notes', participantId);

        // Optimistic update
        setNote(prev => prev ? { ...prev, sharedWithGroupIds: groupIds } : null);

        await updateDoc(noteRef, {
            sharedWithGroupIds: groupIds,
            updatedAt: new Date().toISOString()
        });
    };

    const updateHint = async (entry: NoteEntry, newText: string) => {
        if (!user || !db || !note) return;
        const noteRef = doc(db, 'users', user.uid, 'notes', participantId);

        const updatedEntry = { ...entry, text: newText };
        const newEntries = note.entries.map(e => e.id === entry.id ? updatedEntry : e);

        // Optimistic update
        setNote(prev => prev ? { ...prev, entries: newEntries } : null);

        await updateDoc(noteRef, {
            entries: newEntries,
            updatedAt: new Date().toISOString()
        });
    };

    return { note, loading, addHint, addSuspect, removeSuspect, updateSuspectsOrder, toggleSuspectExclusion, removeHint, updateHint, shareNote };
};

export const useAllNotes = () => {
    const { user } = useAuth();
    const [notes, setNotes] = useState<Note[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user || !db) {
            setLoading(false);
            return;
        }

        const notesCollection = collection(db, 'users', user.uid, 'notes');
        const unsubscribe = onSnapshot(notesCollection, (snapshot) => {
            const results: Note[] = [];
            snapshot.forEach((doc) => {
                results.push({ id: doc.id, ...doc.data() } as Note);
            });
            setNotes(results);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    return { notes, loading };
};
