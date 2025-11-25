import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Search, Notebook, User, Users } from 'lucide-react';
import clsx from 'clsx';

const BottomNav: React.FC = () => {
    const location = useLocation();

    const navItems = [
        { path: '/', label: 'Home', icon: Home },
        { path: '/search', label: 'Zoeken', icon: Search },
        { path: '/groups', label: 'Poules', icon: Users },
        { path: '/notes', label: 'Notities', icon: Notebook },
        { path: '/profile', label: 'Profiel', icon: User },
    ];

    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-gray-900/90 backdrop-blur-lg border-t border-white/10 pb-safe pt-2 px-4 z-50 h-16 sm:h-20">
            <div className="flex justify-around items-center h-full max-w-md mx-auto">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={clsx(
                                'flex flex-col items-center justify-center w-full h-full transition-colors duration-200',
                                isActive ? 'text-neon-purple' : 'text-gray-400 hover:text-gray-200'
                            )}
                        >
                            <item.icon className={clsx('h-6 w-6 mb-1', isActive && 'drop-shadow-[0_0_5px_rgba(176,38,255,0.5)]')} />
                            <span className="text-xs font-medium">{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
};

export default BottomNav;
