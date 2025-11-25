import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { Participant } from '../types';

export const useParticipants = (seasonId?: string) => {
    const [participants, setParticipants] = useState<Participant[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!db) {
            setLoading(false);
            return;
        }

        let q = query(collection(db, 'participants'));

        if (seasonId) {
            q = query(q, where('seasonId', '==', seasonId));
        }

        // Default sort could be added here, but client-side sorting might be flexible enough
        // q = query(q, orderBy('costumeName')); 

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const results: Participant[] = [];
            snapshot.forEach((doc) => {
                results.push({ id: doc.id, ...doc.data() } as Participant);
            });
            setParticipants(results);
            setLoading(false);
        }, (err) => {
            console.error("Error fetching participants:", err);
            setError(err.message);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [seasonId]);

    return { participants, loading, error };
};
