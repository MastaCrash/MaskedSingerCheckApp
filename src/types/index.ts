import { Timestamp } from 'firebase/firestore';

export interface Participant {
    id: string;         // Auto-ID
    costumeName: string;
    celebrityName: string | null; // Null if mystery
    seasonId: string;   // e.g., "season_2024"
    isRevealed: boolean;
    imageUrl?: string;
    hints?: string[];
}

export interface Episode {
    date: string;       // ISO Date string
    label: string;      // "Aflevering 1", "Finale", etc.
    time?: string;      // "20:00"
}

export interface Season {
    id: string;         // "season_2024"
    label: string;      // "Seizoen 6 (2024)"
    order: number;      // For sorting
    isActive: boolean;  // Only one season should be active
    bannerUrl?: string; // Optional banner image for season page

    // Scheduling
    startDate?: string;
    frequency?: 'weekly' | 'daily';
    finaleDate?: string;
    episodes?: Episode[];

    // Content
    presenter?: string;
    jury?: string[];

    // About Section
    aboutTitle?: string;
    aboutDescription?: string;
    aboutImageUrl?: string;
}

export interface UserProfile {
    uid: string;
    email: string;
    displayName?: string;
    role: 'user' | 'admin';
    createdAt: Timestamp;

    // Extended Profile
    photoURL?: string;
    bio?: string;
    location?: string;
    birthDate?: string; // ISO Date
    socialMedia?: {
        twitter?: string;
        instagram?: string;
        facebook?: string;
    };

    // Fun Stuff
    favoriteCharacter?: string;
    myMask?: string;
}

export interface NoteEntry {
    id: string;
    episodeLabel: string; // "Afl 1"
    text: string;
    timestamp: number;
}

export interface Suspect {
    id: string;
    name: string;
    reasoning: string;
    addedAt: number;
    percentage?: number;
    isAiSuggested?: boolean;
    isExcluded?: boolean;
}

export interface Note {
    id: string;         // Matches participantId for easy lookup
    costumeName: string; // Cached for offline display
    updatedAt: string;  // ISO Date

    // Sub-structure stored as JSON objects in a map or array
    entries: NoteEntry[];

    suspects: Suspect[];

    aiInteractionCount: number;
    sharedWithGroupIds?: string[];
}

export interface Group {
    id: string;
    name: string;
    inviteCode: string;
    ownerId: string;
    memberIds: string[];
    createdAt: number;
}


