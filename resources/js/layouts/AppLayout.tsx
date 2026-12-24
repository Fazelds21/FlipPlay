import { ReactNode } from 'react';
import { usePage } from '@inertiajs/react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SharedProps } from '@/types';

interface Props {
    children: ReactNode;
}

export default function AppLayout({ children }: Props) {
    const { flash } = usePage<SharedProps>().props;

    return (
        <div className="min-h-screen flex flex-col bg-neutral-950 text-neutral-100 font-sans selection:bg-red-600 selection:text-white">
            <Navbar />

            {/* Global Flash notification toasts */}
            {flash?.success && (
                <div className="bg-emerald-950 border-b border-emerald-800 text-emerald-200 px-4 py-2.5 text-sm text-center font-medium animate-fadeIn">
                    ✓ {flash.success}
                </div>
            )}
            {flash?.error && (
                <div className="bg-red-950 border-b border-red-800 text-red-200 px-4 py-2.5 text-sm text-center font-medium animate-fadeIn">
                    ✕ {flash.error}
                </div>
            )}

            <main className="flex-1 pb-16">
                {children}
            </main>

            <Footer />
        </div>
    );
}
