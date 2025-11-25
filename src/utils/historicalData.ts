import type { Participant } from '../types';

const RAW_DATA = `
THE MASKED SINGER NEDERLAND – COMPLETE LIJST
OUD-EN-NIEUWSPECIAL 2020
• Edsilia Rombley – Champagne
• Richard Groenendijk – Oliebol
• John van den Heuvel – Klok
• Caroline Tensen – Vuurwerk
• Frans Bauer – Sneeuwpop
SEIZOEN 1 (2019)
• Tania Kross – Robot
• Tim Douwsma – Neushoorn
• Nienke Plas – Bidsprinkhaan
• Guido Spek – Leeuw
• Tineke Schouten – Zeewezen
• Rick Brandsteder – Monster
• Josje Huisman – Eenhoorn
• Eddy Zoëy – Papegaai
• Joke Bruijs – Hond
• Gers Pardoel – Konijn
• Catherine Keyl – Aartsengel
• Rintje Ritsma – Springbok
OUD-EN-NIEUWSPECIAL 2021
• Nick Schilder – Kerstboom
• Trijntje Oosterhuis – Sneeuwpop
• Quinty Trustfull – Klok
• Robert ten Brink – Oliebol
• Leontine Ruiters – Champagne
• Jack van Gelder – Vuurwerk
SEIZOEN 2 (2020)
• Jan Dulles – Neptunus
• Noortje Herlaar – Vos
• Najib Amhali – Zebra
• Nicolette van Dam – Panter
• Samantha Steenwijk – Kameleon
• Babette van Veen – Vlinder
• Joris Linssen – Lama
• Famke Louise – Aap
• Mattie Valk – Astronaut
• Ernst Daniël Smid – Yeti
• Diederik Jekel – Koning
• Kim Feenstra – Skelet
• Mariska Bauer – Muis
• Churandy Martina – Dinosaurus
• Willeke Alberti – Vuurvogel
SEIZOEN 3 (2021)
• Jamai Loman – Cupido
• Emma Heesters – Krokodil
• Xander de Buisonjé – Haai
• Tygo Gernandt – Giraffe
• Edwin Evers – Stier
• Nicolette Kluijver – Biggetje
• René van Kooten – Farao
• Marc-Marie Huijbregts – Vogelverschrikker
• Daphne Deckers – Boekenwurm
• Karin Bloemen – Lieveheersbeestje
• Isa Hoes – Elfje
• Luuk Ikink – Alien
• Jette van der Meij – Octopus
• Ron Brandsteder – Viking
• Anita Witzier – Zwaan
OUD-EN-NIEUWSPECIAL 2022
• Jim Bakkum – Sneeuwpop
• John Williams – Uurwerk
• Irene Moors – Oliebol
• Jelka van Houten – Kerstboom
• Leco van Zadelhoff – Rendier
SEIZOEN 4 (2022)
• Jeroen van der Boom – Tijger
• Henry van Loon – Joker
• Lone van Roosendaal – Pinguïn
• Monica Geuze – Flamingo
• Birgit Schuurman – Panda
• Berget Lewis – Bijenkoningin
• Everon Jackson Hooi – Olifant
• Wolter Kroes – Kikker
• Gerard Ekdom – Ridder
• Loiza Lamers – Zeemeermin
• Bridget Maasland – Paard
• Ronnie Flex – Krab
• Robèrt van Beckhoven – Teddybeer
• Toine van Peperstraten – Mummie
• Miljuschka Witzenhausen – Heks
SEIZOEN 5 (2023)
• Simone Kleinsma – Uil
• Kim-Lian van der Meij – Nijlpaard
• Edson da Graça – IJsbeer
• Mart Hoogkamer – Toffe Peer
• Walid Benmbarek – Koala
• Douwe Bob – Magiër
• Marieke Elsinga – Eekhoorn
• Guido Weijers – Stinkdier
• Ron Boszhard – Buffel
• Natacha Harlequin – Hert
• Jan Joost van Gangelen – Walrus
• Tina de Bruin – Badeend
• Anniko van Santen – Schaap
• Britt Dekker – Zeester
• William Rutten – Tuinkabouter
• Hans van Breukelen – Discobol
• Albert Verlinde – Kogelvis
• Anky van Grunsven – Bonbon
• Dionne Stax – Libelle
• Bert van Leeuwen – Druiventros
SEIZOEN 6 (2024/2025)
• Soy Kroon – Pegasus
• Bettina Holwerda – Egel
• Alex Klaasen – Baviaan
• Yuki Kempees – Kangoeroe
• Holly Mae Brood – Mammoet
• Jandino Asporaat – Marmot
• Vivienne van den Assem – Cycloop
• Numidia – Maan
• Jan Kooijman – Adelaar
• Arjan Ederveen – Blij ei
• Danny de Munk – Vampier
• Nasrdin Dchar – Schildpad
• Bob Sikkes & Roos Reedijk – Kameel
• Froukje de Both – Zeepaard
• Donnie – Wortel
• Imca Marina – Spaarvarken
• Jennifer Hoffman – Struisvogel
• Cornald Maas – Zure bom
• Eloise van Oranje – Wolf
• Jan de Hoop – Wasbeer
SPECIAL GUEST
• Patty Brard – Taart
`;

export const parseHistoricalData = (): Omit<Participant, 'id'>[] => {
    const lines = RAW_DATA.split('\n');
    const participants: Omit<Participant, 'id'>[] = [];
    let currentSeason = 'Unknown Season';

    lines.forEach(line => {
        const trimmed = line.trim();
        if (!trimmed) return;

        if (trimmed.startsWith('SEIZOEN') || trimmed.includes('SPECIAL')) {
            currentSeason = trimmed;
        } else if (trimmed.startsWith('•')) {
            const content = trimmed.substring(1).trim();
            const parts = content.split('–').map(s => s.trim());

            if (parts.length >= 2) {
                // Format: Celebrity – Costume
                // Wait, looking at the text: "Edsilia Rombley – Champagne"
                // So parts[0] is Celebrity, parts[1] is Costume
                const celebrityName = parts[0];
                const costumeName = parts[1];

                participants.push({
                    costumeName,
                    celebrityName,
                    seasonId: currentSeason,
                    isRevealed: true,
                    imageUrl: 'https://ui-avatars.com/api/?name=Mask&background=random&color=fff&size=200', // Default mask icon placeholder
                });
            }
        }
    });

    return participants;
};
