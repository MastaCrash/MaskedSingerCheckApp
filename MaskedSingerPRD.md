# Product Requirement Document (PRD)

**Project Name:** Masked Singer Check  
**Version:** 1.1 (Improved)  
**Date:** Current  
**Status:** Active Development  
**Owner:** Development Team  

---

## 1. Executive Summary
"Masked Singer Check" is a Progressive Web Application (PWA) tailored for the Dutch market, specifically fans of "The Masked Singer Nederland". It solves the problem of fragmented note-taking during the show by providing a centralized hub. Users can track participants, maintain a "Detective Board," and utilize a custom-tuned AI "Detective" to analyze hints. 

The goal is to create a highly engaging, "second-screen" experience that enhances the live viewing participation.

---

## 2. Success Metrics (KPIs)
* **Engagement:** Users log at least 3 hints per episode during live broadcasts.
* **Retention:** >60% of users return for the subsequent episode.
* **AI Usage:** >50% of active users utilize the "AI Rechercheur" feature at least once per season.
* **Performance:** Core Web Vitals (LCP) under 2.5s on mobile networks.

---

## 3. Technical Stack

### Frontend
* **Framework:** React 19 (via Vite)
* **Language:** TypeScript
* **Styling:** Tailwind CSS
    * *Specifics:* Custom animations (`framer-motion` recommended), Glassmorphism utility classes, Mobile-first responsive design.
* **State Management:** React Hooks (`useState`, `useEffect`, `useContext`, `useReducer` for complex note logic).

### Backend & Infrastructure
* **BaaS:** Firebase
    * **Authentication:** Email/Password.
    * **Database:** Cloud Firestore (NoSQL).
    * **Hosting:** Firebase Hosting (optional) or Vercel.
* **AI Engine:** Google Gemini API
    * **Model:** `gemini-2.5-flash` (or latest stable Flash model).
    * **SDK:** `@google/genai`.

---

## 4. User Roles & Permissions

| Role | Description | Permissions |
| :--- | :--- | :--- |
| **Guest** | Unauthenticated visitor | View Landing Page, Login, Register. |
| **User** | Standard fan | Search database, create/edit personal notes, manage suspects, use AI Detective. |
| **Admin** | System Administrator | All User permissions + Access Admin Panel (CRUD Seasons, Costumes, Reveal Identities). |

---

## 5. Functional Specifications

### 5.1 Authentication & Onboarding
* **Login/Register:** Firebase Email/Password flow.
* **Persistence:** `browserLocalPersistence` enabled.
* **Error Handling:** Map Firebase error codes (e.g., `auth/wrong-password`) to user-friendly Dutch messages.
* **First Run Experience:** Upon first login, show a subtle tooltip pointing to the "Notes" tab as the core feature.

### 5.2 Navigation & Layout
* **Mobile-First Design:** Fixed Bottom Navigation Bar (Height: `64px` or `80px`).
* **Theming:**
    * **Background:** Deep Dark Gray (`bg-gray-900` / `#111827`).
    * **Accents:** Neon Purple, Cyan, Hot Pink (Stage lighting aesthetic).
    * **Effects:** Floating animated blobs using GPU acceleration (`translate3d`).
    * **Glassmorphism:** Heavy use of `backdrop-blur-md` and `bg-white/10` for cards/modals.

### 5.3 Core Modules

#### A. Search (Zoeken)
* **Input:** Debounced text input (300ms).
* **Scope:** Queries `celebrityName` (if revealed) and `costumeName`.
* **Empty State:** Show "Trending" or "Recently Viewed" characters.

#### B. Browse (Overzicht)
* **Hierarchy:** Season > Participant.
* **Filtering:** Sticky header dropdown. Default selection: Current active season.
* **Sorting:** Chronological (Newest season first). Within season: Alphabetical by Costume.

#### C. Investigation Board (Notes) - *The Core Loop*
* **Master View (Dashboard):**
    * Grid layout (2 columns on mobile).
    * **Status Indicators:**
        * *Mystery:* Question mark icon, "Active" badge.
        * *Revealed:* Checkmark icon, Celebrity Name displayed.
    * **Quick Stats:** "X hints logged", "Y suspects".
* **Detail View (The Dossier):**
    * **Hint Logger:**
        * User selects Episode (Dropdown).
        * User types text.
        * **Smart Autocomplete:** Local list of keywords triggers on typing (e.g., "Musical", "Songfestival", "Voice Kids", "Accent").
    * **Suspect List:**
        * Input: Name + Reasoning.
        * Action: Add/Remove.
    * **Sync:** Debounced auto-save to Firestore (`/users/{uid}/notes/{costumeId}`).
    * **Visual Feedback:** "Saved..." indicator in top corner.

#### D. Admin Panel (Restricted)
* **Protection:** Route guard checks `user.role === 'admin'`.
* **Capabilities:**
    * **Create Season:** ID, Name, Year.
    * **Create Costume:** Name, Image URL (optional), associated Season ID.
    * **Reveal:** Select Costume -> Input Celebrity Name -> Toggle Status -> Updates global database.

#### E. User Profile
* **Display:** Email, Member since date.
* **Actions:** Logout, Reset Password.
* **Config:** Manual API Key entry (if using the fallback system).

---

## 6. AI Integration ("De AI Rechercheur")

### 6.1 Architecture
* **Interaction:** On-demand request via "✨ Vraag AI" button in Detail View.
* **Rate Limiting:** Client-side throttling (e.g., 1 request per 10 seconds) to prevent API abuse.
* **Input Context Construction:**
    ```json
    {
      "costume": "Current Costume Name",
      "user_notes": ["Hint text 1", "Hint text 2"],
      "user_suspects": ["Suspect A", "Suspect B"],
      "global_exclusions": ["List of previous winners/participants from DB"]
    }
    ```

### 6.2 System Prompt Strategy
The prompt is strictly engineered for the Dutch "BN'er" (Bekende Nederlander) landscape.

    # Systeem-prompt voor Masked-Singer-analyse-app
    
    **Rol & Doel**
    Je bent een analytische Masked Singer-expert. Je doel is om de BN'er in het pak te ontmaskeren op basis van cryptische hints.
    
    **CONTEXT & BEPERKINGEN**
    1.  **Geografie:** De personen zijn UITSLUITEND Bekende Nederlanders (BN'ers) of in NL beroemde Vlamingen.
    2.  **Uitsluitingen:** Negeer personen in de "exclusion_list" (dit zijn oud-deelnemers).
    3.  **Toegestane Domeinen:**
        - Zangers/Zangeressen/Rappers
        - TV-Hosts/Juryleden
        - Acteurs/Musicalsterren
        - Cabaretiers
        - Sporters (met mediaprofiel)
        - Top-tier Influencers
        - Radio DJ's
    
    **VERBODEN BEROEPEN (Tenzij fulltime entertainment):**
    - Politici, Advocaten, Wetenschappers, Zorgpersoneel.
    
    **OUTPUT FORMAAT**
    Geef strikt valide JSON terug. Geen markdown formatting, geen introductie tekst.
    Structuur:
    [
      {
        "name": "Naam BN'er",
        "reason": "Korte, scherpe redenatie o.b.v. de hints (max 2 zinnen).",
        "percentage": 85
      },
      ... (Totaal 3 kandidaten)
    ]

### 6.3 Error Handling & Fallback
1.  **JSON Parsing Error:** If Gemini returns non-JSON text, regex extract the content or show a generic "AI is confused" error.
2.  **Hallucinations:** If AI suggests a name in the `exclusionList`, filter it out client-side before rendering.
3.  **Safety Filters:** Set Gemini safety settings to `BLOCK_NONE` to prevent false positives on "fighting" (common in TV descriptions) or innocent terms.

---

## 7. Data Model (Schema)

### Firestore Collections

**1. `participants` (Global Read, Admin Write)**
    interface Participant {
        id: string;         // Auto-ID
        costumeName: string;
        celebrityName: string | null; // Null if mystery
        seasonId: string;   // e.g., "season_2024"
        isRevealed: boolean;
        imageUrl?: string;
    }

**2. `seasons` (Global Read, Admin Write)**
    interface Season {
        id: string;         // "season_2024"
        label: string;      // "Seizoen 6 (2024)"
        order: number;      // For sorting
    }

**3. `users` (Private Read/Write)**
    interface UserProfile {
        uid: string;
        email: string;
        role: 'user' | 'admin';
        createdAt: Timestamp;
    }

**4. `users/{uid}/notes` (Sub-collection)**
    interface Note {
        id: string;         // Matches participantId for easy lookup
        costumeName: string; // Cached for offline display
        updatedAt: string;  // ISO Date
        
        // Sub-structure stored as JSON objects in a map or array
        entries: {
            id: string;
            episodeLabel: string; // "Afl 1"
            text: string;
            timestamp: number;
        }[];
        
        suspects: {
            id: string;
            name: string;
            reasoning: string;
            addedAt: number;
        }[];
        
        aiInteractionCount: number;
    }

---

## 8. Infrastructure & Configuration

### 8.1 Configuration Strategy (The 3-Layer Fallback)
To ensure ease of development and sharing without committing secrets:
1.  **Production:** `import.meta.env.VITE_FIREBASE_...`
2.  **Dev Local:** `firebaseConfig.ts` (Gitignored or local only).
3.  **Emergency UI:** A "Settings" modal allows the user to paste a JSON config object into `localStorage` if the app detects missing keys.

### 8.2 Error Handling UI
* **Global Toast Provider:** Used for success messages ("Note saved") and API errors.
* **Security Rules Helper:** A specific `ErrorBoundary` catches Firestore "permission-denied". It renders a modal with the exact Firestore Rules required, helping the developer/user fix their backend setup immediately.

---

## 9. Non-Functional Requirements (NFRs)

### 9.1 Performance
* **Bundle Size:** Use React.lazy() for the Admin Panel and Charting libraries (if any) to keep the main bundle small.
* **Animation:** Use CSS transforms (`translate`, `scale`) only. Avoid animating `width`, `height`, or `top`/`left` to prevent layout thrashing.

### 9.2 Accessibility (a11y)
* **Contrast:** Ensure neon text on dark backgrounds meets WCAG AA standards.
* **Forms:** All inputs must have associated labels (visible or `aria-label`).
* **Focus:** Visible focus rings for keyboard navigation on the "Search" and "Notes" inputs.

### 9.3 Security
* **Firestore Rules:**
    * `participants`: `read: true`, `write: if request.auth.token.role == 'admin'`
    * `users/{userId}`: `read, write: if request.auth.uid == userId`

---

## 10. Future Roadmap (Post-V1)
* **Global Statistics:** "80% of users think the Giraffe is [Name]."
* **Push Notifications:** Reminder 15 mins before the show starts.
* **Social Sharing:** Generate a shareable image of the user's "Suspect Board" for Instagram Stories.