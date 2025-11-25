import { collection, getDocs, query, where, writeBatch, doc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { parseHistoricalData } from './historicalData';

export const seedParticipants = async (): Promise<number> => {
    if (!db) return 0;

    try {
        // Check if data already exists to prevent duplicates
        // We'll check for a specific known entry from the historical data
        const checkQ = query(collection(db, 'participants'), where('seasonId', '==', 'SEIZOEN 6 (2024/2025)'));
        const snapshot = await getDocs(checkQ);

        if (!snapshot.empty) {
            console.log('Data already seeded');
            return 0;
        }

        const batch = writeBatch(db);

        // Add historical data
        const historicalParticipants = parseHistoricalData();
        if (historicalParticipants.length === 0) {
            console.error("No historical data found to seed");
            return 0;
        }

        historicalParticipants.forEach((p: any) => {
            const docRef = doc(collection(db, 'participants'));
            batch.set(docRef, p);
        });

        await batch.commit();
        console.log(`Seeded ${historicalParticipants.length} participants successfully`);
        return historicalParticipants.length;
    } catch (error) {
        console.error('Error seeding data:', error);
        throw error;
    }
};
