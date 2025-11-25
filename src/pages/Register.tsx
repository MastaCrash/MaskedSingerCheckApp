import React, { useState } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../services/firebase';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, User } from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

const Register: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            return setError('Wachtwoorden komen niet overeen');
        }

        if (!auth || !db) {
            setError("Firebase is niet geïnitialiseerd.");
            return;
        }

        try {
            setError('');
            setLoading(true);
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);

            // Create user profile in Firestore
            await setDoc(doc(db, 'users', userCredential.user.uid), {
                uid: userCredential.user.uid,
                email: userCredential.user.email,
                displayName: displayName,
                role: 'user',
                createdAt: serverTimestamp(),
            });

            navigate('/');
        } catch (err: any) {
            setError('Kon account niet aanmaken. ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-900 px-4">
            <div className="max-w-md w-full space-y-8 p-8 bg-gray-800/50 backdrop-blur-md rounded-2xl border border-white/10 shadow-xl">
                <div className="text-center">
                    <div className="mx-auto h-16 w-16 bg-gradient-to-br from-neon-cyan to-neon-purple rounded-full flex items-center justify-center shadow-lg shadow-neon-cyan/20">
                        <Lock className="h-8 w-8 text-gray-900" />
                    </div>
                    <h2 className="mt-6 text-3xl font-extrabold text-white">
                        Account aanmaken
                    </h2>
                    <p className="mt-2 text-sm text-gray-400">
                        Of{' '}
                        <Link to="/login" className="font-medium text-neon-purple hover:text-purple-400 transition-colors">
                            log in op je bestaande account
                        </Link>
                    </p>
                </div>
                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    {error && <div className="bg-red-500/20 text-red-200 p-3 rounded text-sm text-center">{error}</div>}
                    <div className="rounded-md shadow-sm -space-y-px">
                        <div className="relative">
                            <User className="absolute top-3 left-3 h-5 w-5 text-gray-400" />
                            <input
                                id="display-name"
                                name="displayName"
                                type="text"
                                required
                                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-700 placeholder-gray-500 text-white bg-gray-900/50 rounded-t-md focus:outline-none focus:ring-neon-cyan focus:border-neon-cyan focus:z-10 sm:text-sm transition-colors pl-10"
                                placeholder="Jouw Naam"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                            />
                        </div>
                        <div className="relative">
                            <Mail className="absolute top-3 left-3 h-5 w-5 text-gray-400" />
                            <input
                                id="email-address"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-700 placeholder-gray-500 text-white bg-gray-900/50 rounded-t-md focus:outline-none focus:ring-neon-cyan focus:border-neon-cyan focus:z-10 sm:text-sm transition-colors"
                                placeholder="E-mailadres"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor="password" className="sr-only">Wachtwoord</label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                required
                                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-700 placeholder-gray-500 text-white bg-gray-900/50 focus:outline-none focus:ring-neon-cyan focus:border-neon-cyan focus:z-10 sm:text-sm transition-colors"
                                placeholder="Wachtwoord"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor="confirm-password" className="sr-only">Bevestig Wachtwoord</label>
                            <input
                                id="confirm-password"
                                name="confirm-password"
                                type="password"
                                autoComplete="new-password"
                                required
                                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-700 placeholder-gray-500 text-white bg-gray-900/50 rounded-b-md focus:outline-none focus:ring-neon-cyan focus:border-neon-cyan focus:z-10 sm:text-sm transition-colors"
                                placeholder="Bevestig Wachtwoord"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-neon-cyan text-gray-900 hover:bg-cyan-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-neon-cyan disabled:opacity-50 transition-all duration-200"
                        >
                            {loading ? 'Account aanmaken...' : 'Registreren'}
                        </button>
                    </div>
                </form>
                <div className="text-center">
                    <p className="text-sm text-gray-400">
                        Heb je al een account?{' '}
                        <Link to="/login" className="font-medium text-neon-purple hover:text-purple-400">
                            Log in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;
