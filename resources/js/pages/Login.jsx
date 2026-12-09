import { useEffect } from 'react';

/**
 * L’accès pro se fait depuis la vitrine : panneau de connexion sur `/`
 * (même fond, sans page intermédiaire).
 */
export default function Login() {
    useEffect(() => {
        const token = sessionStorage.getItem('batixpert_token');
        window.location.replace(token ? '/app' : '/?login=1');
    }, []);

    return (
        <div className="min-h-[100dvh] flex items-center justify-center bg-slate-950 text-slate-300 text-sm">
            Redirection…
        </div>
    );
}
